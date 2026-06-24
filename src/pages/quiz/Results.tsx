import { useNavigate, useParams } from 'react-router-dom';
import { useQuizStore } from '../../store/quizStore';

export default function Results() {
  const { setId } = useParams<{ setId: string }>();
  const navigate = useNavigate();
  const { lastSubmission, questions, currentSet, resetQuiz } = useQuizStore();

  if (!lastSubmission || !currentSet) {
    navigate('/');
    return null;
  }

  const pct = Math.round((lastSubmission.score / lastSubmission.totalQuestions) * 100);
  const totalSec = Math.round(lastSubmission.totalTimeMs / 1000);

  const emoji = pct >= 80 ? '🏆' : pct >= 60 ? '🎉' : pct >= 40 ? '😅' : '💪';

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-600 to-purple-700 p-4">
      <div className="max-w-2xl mx-auto">
        {/* 점수 카드 */}
        <div className="bg-white rounded-2xl shadow-2xl p-8 mb-6 text-center">
          <div className="text-6xl mb-4">{emoji}</div>
          <h2 className="text-2xl font-bold text-gray-800 mb-2">퀴즈 완료!</h2>
          <p className="text-5xl font-black text-indigo-600 mb-2">
            {lastSubmission.score}/{lastSubmission.totalQuestions}
          </p>
          <p className="text-xl text-gray-500 mb-4">정답률 {pct}%</p>
          <div className="flex justify-center gap-4 text-sm text-gray-500">
            <span>⏱ {totalSec}초 소요</span>
            <span>👤 {lastSubmission.nickname}</span>
          </div>
        </div>

        {/* 문제별 결과 */}
        <div className="space-y-3 mb-6">
          {questions.map((q, idx) => {
            const ans = lastSubmission.answers[idx];
            const isCorrect = ans?.isCorrect ?? false;
            return (
              <div
                key={q.id}
                className={`bg-white rounded-xl p-5 shadow-sm border-l-4 ${
                  isCorrect ? 'border-green-500' : 'border-red-400'
                }`}
              >
                <div className="flex items-start gap-3">
                  <span className={`text-xl ${isCorrect ? '✅' : '❌'}`}>
                    {isCorrect ? '✅' : '❌'}
                  </span>
                  <div className="flex-1">
                    <p className="font-medium text-gray-800 text-sm">
                      Q{idx + 1}. {q.question}
                    </p>
                    {!isCorrect && (
                      <div className="mt-2 space-y-1">
                        {ans?.selectedAnswer && (
                          <p className="text-xs text-red-500">내 답: {ans.selectedAnswer}</p>
                        )}
                        {!ans?.selectedAnswer && (
                          <p className="text-xs text-red-500">시간 초과</p>
                        )}
                        <p className="text-xs text-green-600 font-medium">정답: {q.answer}</p>
                      </div>
                    )}
                    <p className="text-xs text-gray-500 mt-2 bg-gray-50 p-2 rounded-lg">
                      💡 {q.explanation}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* 버튼 */}
        <div className="flex gap-3">
          <button
            onClick={() => navigate(`/quiz/${setId}/leaderboard`)}
            className="flex-1 bg-white text-indigo-600 font-bold py-3 rounded-xl hover:bg-indigo-50 transition-colors"
          >
            🏅 리더보드
          </button>
          {currentSet.settings.retryLimit !== 0 && (
            <button
              onClick={() => {
                resetQuiz();
                navigate('/');
              }}
              className="flex-1 bg-indigo-600 text-white font-bold py-3 rounded-xl hover:bg-indigo-700 transition-colors"
            >
              🔄 다시 도전
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
