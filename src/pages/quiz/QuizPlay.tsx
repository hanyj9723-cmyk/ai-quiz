import { useEffect, useCallback, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuizStore } from '../../store/quizStore';
import { submitQuiz, updateLeaderboard, getSubmissions } from '../../firebase/quizService';
import Timer from '../../components/Timer';
import type { LeaderboardEntry } from '../../types';

export default function QuizPlay() {
  const { setId } = useParams<{ setId: string }>();
  const navigate = useNavigate();
  const {
    currentSet,
    questions,
    currentIndex,
    answers,
    nickname,
    department,
    questionStartTimeMs,
    startTimeMs,
    incrementIndex,
    addAnswer,
    startQuestion,
    setLastSubmission,
  } = useQuizStore();

  const [selected, setSelected] = useState<string | null>(null);
  const [timerKey, setTimerKey] = useState(0);
  const [showTimeout, setShowTimeout] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const currentQuestion = questions[currentIndex];

  useEffect(() => {
    if (!currentSet || !currentQuestion) return;
    setSelected(null);
    setTimerKey((k) => k + 1);
    startQuestion();
  }, [currentIndex, currentQuestion, currentSet, startQuestion]);

  const handleFinish = useCallback(
    async (finalAnswers: typeof answers) => {
      if (!setId || submitting) return;
      setSubmitting(true);

      const correctCount = finalAnswers.filter((a) => a.isCorrect).length;
      const totalTimeMs = Date.now() - startTimeMs;

      const submission = {
        nickname,
        department: department || null,
        score: correctCount,
        totalQuestions: questions.length,
        totalTimeMs,
        submittedAt: new Date(),
        answers: finalAnswers,
      };

      try {
        const submissionId = await submitQuiz(setId, submission);
        setLastSubmission({ ...submission, id: submissionId });

        // 리더보드 업데이트
        const allSubs = await getSubmissions(setId);
        const sorted = allSubs
          .sort((a, b) => b.score - a.score || a.totalTimeMs - b.totalTimeMs)
          .slice(0, 50)
          .map((s, i) => ({
            rank: i + 1,
            nickname: s.nickname,
            department: s.department,
            score: s.score,
            totalTimeMs: s.totalTimeMs,
            submittedAt: s.submittedAt,
          } as LeaderboardEntry));
        await updateLeaderboard(setId, sorted);

        navigate(`/quiz/${setId}/results`);
      } catch (err) {
        console.error(err);
        setSubmitting(false);
      }
    },
    [setId, submitting, startTimeMs, nickname, department, questions.length, setLastSubmission, navigate]
  );

  const handleAnswer = useCallback(
    (option: string, timedOut = false) => {
      if (selected !== null || submitting) return;
      const isCorrect = option === currentQuestion.answer;
      const timeSpentMs = Date.now() - questionStartTimeMs;

      setSelected(option);

      const newAnswer = {
        questionId: currentQuestion.id,
        selectedAnswer: timedOut ? '' : option,
        isCorrect: timedOut ? false : isCorrect,
        timeSpentMs,
      };

      const updatedAnswers = [...answers, newAnswer];

      if (currentIndex + 1 >= questions.length) {
        setTimeout(() => handleFinish(updatedAnswers), 300);
      } else {
        addAnswer(newAnswer);
        setTimeout(() => {
          incrementIndex();
        }, 400);
      }
    },
    [
      selected,
      submitting,
      currentQuestion,
      questionStartTimeMs,
      answers,
      currentIndex,
      questions.length,
      addAnswer,
      incrementIndex,
      handleFinish,
    ]
  );

  const handleTimerExpire = useCallback(() => {
    if (selected !== null) return;
    setShowTimeout(true);
    setTimeout(() => {
      setShowTimeout(false);
      handleAnswer('', true);
    }, 600);
  }, [selected, handleAnswer]);

  if (!currentSet || !currentQuestion) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-gray-500">로딩 중...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4">
      {/* 상단 바 */}
      <div className="max-w-2xl mx-auto">
        <div className="flex items-center justify-between mb-4">
          <div className="text-sm font-medium text-gray-600">
            {currentIndex + 1} / {questions.length}
          </div>
          <Timer
            key={timerKey}
            seconds={currentSet.settings.timerSeconds}
            onExpire={handleTimerExpire}
            running={!submitting && selected === null}
          />
          <div className="text-sm text-gray-500 text-right">
            <span className="font-medium text-indigo-600">{nickname}</span>
          </div>
        </div>

        {/* 진행률 바 */}
        <div className="w-full bg-gray-200 rounded-full h-2 mb-6">
          <div
            className="bg-indigo-600 h-2 rounded-full transition-all"
            style={{ width: `${((currentIndex + 1) / questions.length) * 100}%` }}
          />
        </div>

        {/* 문제 카드 */}
        <div className="bg-white rounded-2xl shadow-sm p-6 mb-6">
          <p className="text-lg font-semibold text-gray-800 leading-relaxed">
            Q{currentIndex + 1}. {currentQuestion.question}
          </p>
        </div>

        {/* 보기 */}
        {currentQuestion.type === 'multiple' && (
          <div className="space-y-3">
            {currentQuestion.options.map((opt, idx) => {
              let cls =
                'w-full text-left px-5 py-4 rounded-xl border-2 font-medium transition-all ';
              if (selected === null) {
                cls += 'border-gray-200 bg-white hover:border-indigo-400 hover:bg-indigo-50 cursor-pointer';
              } else if (opt === currentQuestion.answer) {
                cls += 'border-green-500 bg-green-50 text-green-700';
              } else if (opt === selected) {
                cls += 'border-red-400 bg-red-50 text-red-600';
              } else {
                cls += 'border-gray-200 bg-gray-50 text-gray-400';
              }

              return (
                <button
                  key={idx}
                  onClick={() => handleAnswer(opt)}
                  className={cls}
                  disabled={selected !== null}
                >
                  <span className="inline-block w-7 h-7 rounded-full bg-gray-100 text-center text-sm mr-3 leading-7">
                    {['①', '②', '③', '④'][idx]}
                  </span>
                  {opt}
                </button>
              );
            })}
          </div>
        )}

        {currentQuestion.type === 'short' && (
          <div>
            <input
              type="text"
              placeholder="답을 입력하세요"
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  handleAnswer((e.target as HTMLInputElement).value);
                }
              }}
              disabled={selected !== null}
              className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-indigo-500"
            />
            <p className="text-sm text-gray-400 mt-2 text-center">Enter 키로 제출</p>
          </div>
        )}

        {/* 시간 초과 팝업 */}
        {showTimeout && (
          <div className="fixed inset-0 flex items-center justify-center z-50 bg-black/30">
            <div className="bg-red-500 text-white text-2xl font-bold px-8 py-6 rounded-2xl shadow-2xl animate-bounce">
              ⏰ 시간 초과!
            </div>
          </div>
        )}

        {submitting && (
          <div className="fixed inset-0 flex items-center justify-center z-50 bg-white/80">
            <div className="text-center">
              <div className="text-4xl mb-4">⏳</div>
              <p className="text-gray-600 font-medium">결과 저장 중...</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
