import * as functions from 'firebase-functions';
import * as admin from 'firebase-admin';
import OpenAI from 'openai';

admin.initializeApp();
const db = admin.firestore();

// ─── AI 문제 생성 ─────────────────────────────────────────────────────────────

export const generateQuestions = functions
  .region('asia-northeast3')
  .runWith({ timeoutSeconds: 120, memory: '512MB' })
  .https.onCall(async (data, context) => {
    const { inputType, content, settings } = data as {
      inputType: 'topic' | 'text';
      content: string;
      settings: {
        questionCount: number;
        difficulty: string;
        questionType: string;
      };
    };

    const openai = new OpenAI({
      apiKey: functions.config().openai?.key || process.env.OPENAI_API_KEY,
    });

    const diffLabel =
      settings.difficulty === 'easy' ? '쉬움' : settings.difficulty === 'medium' ? '보통' : '어려움';

    const typeLabel =
      settings.questionType === 'multiple'
        ? '객관식 4지선다'
        : settings.questionType === 'short'
        ? '단답형'
        : '객관식과 단답형 혼합';

    const prompt = `당신은 기업 교육용 퀴즈 문제를 생성하는 전문가입니다.

[입력 내용]
${content}

[요구사항]
- 문제 수: ${settings.questionCount}개
- 난이도: ${diffLabel}
- 유형: ${typeLabel}
- 언어: 한국어

[출력 형식] JSON 배열만 출력하세요. 다른 텍스트 없이.
[
  {
    "order": 1,
    "type": "multiple",
    "question": "문제 내용",
    "options": ["보기1", "보기2", "보기3", "보기4"],
    "answer": "정답",
    "explanation": "해설 (2-3문장)"
  }
]

[주의사항]
- 정답이 항상 특정 위치(예: 첫 번째)에 오지 않도록 무작위 배치
- 오답 보기는 그럴듯하게 작성 (명백히 틀린 보기 지양)
- 해설은 왜 정답인지, 왜 다른 보기가 틀렸는지 포함`;

    const completion = await openai.chat.completions.create({
      model: 'gpt-4o',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.7,
      max_tokens: 4000,
    });

    const rawText = completion.choices[0].message.content ?? '';
    const jsonMatch = rawText.match(/\[[\s\S]*\]/);
    if (!jsonMatch) throw new functions.https.HttpsError('internal', 'AI 응답 파싱 실패');

    const questions = JSON.parse(jsonMatch[0]);
    return { questions };
  });

// ─── 퀴즈 제출 & 리더보드 업데이트 ─────────────────────────────────────────────

export const submitQuiz = functions
  .region('asia-northeast3')
  .https.onCall(async (data) => {
    const { setId, nickname, department, answers } = data as {
      setId: string;
      nickname: string;
      department: string | null;
      answers: Array<{ questionId: string; selectedAnswer: string; timeSpentMs: number }>;
    };

    // 문제 조회 및 채점
    const questionsSnap = await db
      .collection('quizSets')
      .doc(setId)
      .collection('questions')
      .get();

    const questionMap: Record<string, { answer: string; explanation: string }> = {};
    questionsSnap.forEach((d) => {
      questionMap[d.id] = { answer: d.data().answer, explanation: d.data().explanation };
    });

    let score = 0;
    const results = answers.map((a) => {
      const q = questionMap[a.questionId];
      const isCorrect = q ? a.selectedAnswer === q.answer : false;
      if (isCorrect) score++;
      return { questionId: a.questionId, isCorrect, correctAnswer: q?.answer ?? '', explanation: q?.explanation ?? '' };
    });

    const totalTimeMs = answers.reduce((sum, a) => sum + a.timeSpentMs, 0);

    // 제출 저장
    const subRef = await db.collection('quizSets').doc(setId).collection('submissions').add({
      nickname,
      department: department ?? null,
      score,
      totalQuestions: answers.length,
      totalTimeMs,
      submittedAt: admin.firestore.FieldValue.serverTimestamp(),
      answers: results.map((r, i) => ({
        ...r,
        selectedAnswer: answers[i].selectedAnswer,
        timeSpentMs: answers[i].timeSpentMs,
      })),
    });

    // 리더보드 업데이트
    const allSubsSnap = await db.collection('quizSets').doc(setId).collection('submissions').get();
    const allSubs = allSubsSnap.docs.map((d) => ({
      nickname: d.data().nickname as string,
      department: d.data().department as string | null,
      score: d.data().score as number,
      totalTimeMs: d.data().totalTimeMs as number,
      submittedAt: d.data().submittedAt as admin.firestore.Timestamp,
    }));

    const rankings = allSubs
      .sort((a, b) => b.score - a.score || a.totalTimeMs - b.totalTimeMs)
      .slice(0, 50)
      .map((s, i) => ({ rank: i + 1, ...s, submittedAt: s.submittedAt?.toDate() ?? new Date() }));

    await db.collection('leaderboards').doc(setId).set({
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
      rankings,
    });

    const rank = rankings.findIndex((r) => r.nickname === nickname) + 1;

    return { submissionId: subRef.id, score, totalQuestions: answers.length, totalTimeMs, rank, results };
  });
