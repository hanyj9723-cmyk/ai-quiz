import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createQuizSet, saveQuestions } from '../../firebase/quizService';
import type { Question, QuizSettings } from '../../types';

function generateCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return Array.from({ length: 6 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
}

const OPENAI_KEY = '';  // Cloud Functions에서 처리

export default function CreateQuiz() {
  const navigate = useNavigate();

  const [title, setTitle] = useState('');
  const [inputType, setInputType] = useState<'topic' | 'text'>('topic');
  const [content, setContent] = useState('');
  const [settings, setSettings] = useState<QuizSettings>({
    questionCount: 10,
    difficulty: 'medium',
    questionType: 'multiple',
    timerSeconds: 30,
    retryLimit: null,
  });
  const [generating, setGenerating] = useState(false);
  const [questions, setQuestions] = useState<Omit<Question, 'id'>[]>([]);
  const [step, setStep] = useState<'form' | 'review'>('form');
  const [error, setError] = useState('');

  const handleGenerate = async () => {
    if (!title.trim() || !content.trim()) {
      setError('제목과 내용을 입력해주세요.');
      return;
    }
    setGenerating(true);
    setError('');
    try {
      // OpenAI API 직접 호출 (Cloud Functions 대신 임시 클라이언트 호출)
      const apiKey = import.meta.env.VITE_OPENAI_API_KEY || OPENAI_KEY;
      
      const prompt = `당신은 기업 교육용 퀴즈 문제를 생성하는 전문가입니다.

[입력 내용]
${content}

[요구사항]
- 문제 수: ${settings.questionCount}개
- 난이도: ${settings.difficulty === 'easy' ? '쉬움' : settings.difficulty === 'medium' ? '보통' : '어려움'}
- 유형: ${settings.questionType === 'multiple' ? '객관식 4지선다' : '단답형'}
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
- 정답이 항상 특정 위치에 오지 않도록 무작위 배치
- 오답 보기는 그럴듯하게 작성`;

      const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: 'gpt-4o',
          messages: [{ role: 'user', content: prompt }],
          temperature: 0.7,
          max_tokens: 4000,
        }),
      });

      if (!res.ok) throw new Error(`OpenAI 오류: ${res.status}`);
      const data = await res.json();
      const rawText = data.choices[0].message.content as string;
      const jsonMatch = rawText.match(/\[[\s\S]*\]/);
      if (!jsonMatch) throw new Error('JSON 파싱 실패');
      const generated = JSON.parse(jsonMatch[0]) as Omit<Question, 'id'>[];
      setQuestions(generated);
      setStep('review');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setError(`문제 생성 실패: ${msg}`);
    } finally {
      setGenerating(false);
    }
  };

  const handleSave = async () => {
    if (!title.trim()) return;
    try {
      const code = generateCode();
      const setId = await createQuizSet({
        title: title.trim(),
        description: content.slice(0, 100),
        status: 'active',
        settings,
        accessCode: code,
        shareUrl: `${window.location.origin}?code=${code}`,
      });
      await saveQuestions(setId, questions);
      alert(`퀴즈 세트 저장 완료!\n코드: ${code}`);
      navigate('/admin');
    } catch (err) {
      console.error(err);
      setError('저장 중 오류가 발생했습니다.');
    }
  };

  const updateQuestion = (idx: number, field: keyof Question, value: string) => {
    setQuestions((prev) =>
      prev.map((q, i) => (i === idx ? { ...q, [field]: value } : q))
    );
  };

  const removeQuestion = (idx: number) => {
    setQuestions((prev) => prev.filter((_, i) => i !== idx));
  };

  if (step === 'review') {
    return (
      <div className="min-h-screen bg-gray-50">
        <header className="bg-gray-900 text-white px-6 py-4">
          <div className="max-w-3xl mx-auto flex items-center justify-between">
            <h1 className="text-xl font-bold">문제 검토 & 편집</h1>
            <div className="flex gap-3">
              <button
                onClick={() => setStep('form')}
                className="text-gray-400 hover:text-white text-sm"
              >
                ← 돌아가기
              </button>
              <button
                onClick={handleSave}
                className="bg-indigo-600 hover:bg-indigo-700 px-5 py-2 rounded-lg font-medium transition-colors"
              >
                저장 & 공개
              </button>
            </div>
          </div>
        </header>

        <main className="max-w-3xl mx-auto p-6 space-y-4">
          <div className="bg-white rounded-xl p-4 shadow-sm flex items-center justify-between">
            <div>
              <h2 className="font-semibold text-gray-800">{title}</h2>
              <p className="text-sm text-gray-500">{questions.length}문제 · {settings.timerSeconds}초/문제</p>
            </div>
            <button
              onClick={() => setStep('form')}
              className="text-indigo-600 text-sm hover:text-indigo-800"
            >
              설정 수정
            </button>
          </div>

          {error && <p className="text-red-500 text-sm">{error}</p>}

          {questions.map((q, idx) => (
            <div key={idx} className="bg-white rounded-2xl shadow-sm p-6">
              <div className="flex items-start justify-between mb-4">
                <span className="bg-indigo-100 text-indigo-700 text-sm font-bold px-3 py-1 rounded-full">
                  Q{idx + 1}
                </span>
                <button
                  onClick={() => removeQuestion(idx)}
                  className="text-red-400 hover:text-red-600 text-sm"
                >
                  삭제
                </button>
              </div>
              <textarea
                value={q.question}
                onChange={(e) => updateQuestion(idx, 'question', e.target.value)}
                className="w-full border border-gray-200 rounded-xl p-3 text-sm resize-none focus:outline-none focus:border-indigo-400 mb-3"
                rows={2}
              />
              {q.type === 'multiple' && (
                <div className="grid grid-cols-2 gap-2 mb-3">
                  {(q.options || []).map((opt, oi) => (
                    <input
                      key={oi}
                      value={opt}
                      onChange={(e) => {
                        const newOpts = [...(q.options || [])];
                        newOpts[oi] = e.target.value;
                        setQuestions((prev) =>
                          prev.map((qq, i) => (i === idx ? { ...qq, options: newOpts } : qq))
                        );
                      }}
                      className={`border rounded-lg p-2 text-sm focus:outline-none ${
                        opt === q.answer
                          ? 'border-green-400 bg-green-50'
                          : 'border-gray-200'
                      }`}
                      placeholder={`보기 ${oi + 1}`}
                    />
                  ))}
                </div>
              )}
              <div className="flex gap-3">
                <div className="flex-1">
                  <label className="text-xs text-gray-500 mb-1 block">정답</label>
                  <input
                    value={q.answer}
                    onChange={(e) => updateQuestion(idx, 'answer', e.target.value)}
                    className="w-full border border-green-300 bg-green-50 rounded-lg p-2 text-sm focus:outline-none"
                  />
                </div>
              </div>
              <div className="mt-3">
                <label className="text-xs text-gray-500 mb-1 block">해설</label>
                <textarea
                  value={q.explanation}
                  onChange={(e) => updateQuestion(idx, 'explanation', e.target.value)}
                  className="w-full border border-gray-200 rounded-lg p-2 text-sm resize-none focus:outline-none focus:border-indigo-400"
                  rows={2}
                />
              </div>
            </div>
          ))}

          <button
            onClick={handleSave}
            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-4 rounded-xl transition-colors"
          >
            💾 저장 & 공개하기
          </button>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-gray-900 text-white px-6 py-4">
        <div className="max-w-3xl mx-auto flex items-center justify-between">
          <h1 className="text-xl font-bold">퀴즈 세트 생성</h1>
          <button
            onClick={() => navigate('/admin')}
            className="text-gray-400 hover:text-white text-sm"
          >
            ← 대시보드
          </button>
        </div>
      </header>

      <main className="max-w-3xl mx-auto p-6 space-y-6">
        {/* 제목 */}
        <div className="bg-white rounded-2xl shadow-sm p-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">퀴즈 세트 제목 *</label>
          <input
            type="text"
            placeholder="예: 개인정보보호법 기초 퀴즈"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-indigo-500"
          />
        </div>

        {/* 입력 방식 */}
        <div className="bg-white rounded-2xl shadow-sm p-6">
          <label className="block text-sm font-medium text-gray-700 mb-3">입력 방식</label>
          <div className="flex gap-3 mb-4">
            <button
              onClick={() => setInputType('topic')}
              className={`flex-1 py-2 rounded-xl border-2 font-medium text-sm transition-colors ${
                inputType === 'topic'
                  ? 'border-indigo-500 bg-indigo-50 text-indigo-600'
                  : 'border-gray-200 text-gray-600 hover:border-gray-300'
              }`}
            >
              주제 입력
            </button>
            <button
              onClick={() => setInputType('text')}
              className={`flex-1 py-2 rounded-xl border-2 font-medium text-sm transition-colors ${
                inputType === 'text'
                  ? 'border-indigo-500 bg-indigo-50 text-indigo-600'
                  : 'border-gray-200 text-gray-600 hover:border-gray-300'
              }`}
            >
              텍스트 붙여넣기
            </button>
          </div>
          <textarea
            placeholder={
              inputType === 'topic'
                ? '예: 직장 내 개인정보보호 및 정보보안 규정'
                : '학습 자료 텍스트를 여기에 붙여넣으세요...'
            }
            value={content}
            onChange={(e) => setContent(e.target.value)}
            className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-indigo-500 resize-none"
            rows={inputType === 'text' ? 8 : 3}
          />
        </div>

        {/* 설정 */}
        <div className="bg-white rounded-2xl shadow-sm p-6 space-y-5">
          <h3 className="font-semibold text-gray-800">퀴즈 설정</h3>

          <div>
            <label className="text-sm font-medium text-gray-700 mb-2 block">문제 수</label>
            <div className="flex gap-3">
              {[5, 10, 20].map((n) => (
                <button
                  key={n}
                  onClick={() => setSettings((s) => ({ ...s, questionCount: n }))}
                  className={`flex-1 py-2 rounded-xl border-2 font-medium text-sm transition-colors ${
                    settings.questionCount === n
                      ? 'border-indigo-500 bg-indigo-50 text-indigo-600'
                      : 'border-gray-200 text-gray-600'
                  }`}
                >
                  {n}문제
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-sm font-medium text-gray-700 mb-2 block">난이도</label>
            <div className="flex gap-3">
              {(['easy', 'medium', 'hard'] as const).map((d) => (
                <button
                  key={d}
                  onClick={() => setSettings((s) => ({ ...s, difficulty: d }))}
                  className={`flex-1 py-2 rounded-xl border-2 font-medium text-sm transition-colors ${
                    settings.difficulty === d
                      ? 'border-indigo-500 bg-indigo-50 text-indigo-600'
                      : 'border-gray-200 text-gray-600'
                  }`}
                >
                  {d === 'easy' ? '쉬움' : d === 'medium' ? '보통' : '어려움'}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-sm font-medium text-gray-700 mb-2 block">
              문제당 타이머: <span className="text-indigo-600 font-bold">{settings.timerSeconds}초</span>
            </label>
            <div className="flex gap-2 flex-wrap">
              {[15, 30, 60, 90].map((sec) => (
                <button
                  key={sec}
                  onClick={() => setSettings((s) => ({ ...s, timerSeconds: sec }))}
                  className={`px-4 py-2 rounded-xl border-2 font-medium text-sm transition-colors ${
                    settings.timerSeconds === sec
                      ? 'border-indigo-500 bg-indigo-50 text-indigo-600'
                      : 'border-gray-200 text-gray-600'
                  }`}
                >
                  {sec}초
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-sm font-medium text-gray-700 mb-2 block">재도전</label>
            <div className="flex gap-3">
              {[
                { label: '무제한', value: null },
                { label: '1회', value: 1 },
                { label: '3회', value: 3 },
              ].map(({ label, value }) => (
                <button
                  key={label}
                  onClick={() => setSettings((s) => ({ ...s, retryLimit: value }))}
                  className={`flex-1 py-2 rounded-xl border-2 font-medium text-sm transition-colors ${
                    settings.retryLimit === value
                      ? 'border-indigo-500 bg-indigo-50 text-indigo-600'
                      : 'border-gray-200 text-gray-600'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {error && <p className="text-red-500 text-sm">{error}</p>}

        <button
          onClick={handleGenerate}
          disabled={generating}
          className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-bold py-4 rounded-xl transition-colors text-lg"
        >
          {generating ? '🤖 AI가 문제를 생성하고 있습니다...' : '🤖 AI 문제 생성'}
        </button>

        {generating && (
          <p className="text-center text-gray-500 text-sm">
            GPT-4o가 문제를 생성 중입니다. 최대 30초 소요됩니다.
          </p>
        )}
      </main>
    </div>
  );
}
