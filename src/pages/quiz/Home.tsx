import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getQuizSetByCode, getQuizSets } from '../../firebase/quizService';
import { useQuizStore } from '../../store/quizStore';
import type { QuizSet } from '../../types';

const diffLabel: Record<string, string> = { easy: '쉬움', medium: '보통', hard: '어려움' };
const diffColor: Record<string, string> = {
  easy: 'bg-green-100 text-green-700',
  medium: 'bg-yellow-100 text-yellow-700',
  hard: 'bg-red-100 text-red-700',
};

export default function Home() {
  const navigate = useNavigate();
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [listLoading, setListLoading] = useState(true);
  const [activeSets, setActiveSets] = useState<QuizSet[]>([]);
  const { setCurrentSet } = useQuizStore();

  useEffect(() => {
    getQuizSets()
      .then((sets) => setActiveSets(sets.filter((s) => s.status === 'active')))
      .catch(() => {})
      .finally(() => setListLoading(false));
  }, []);

  const enterQuiz = (quizSet: QuizSet) => {
    setCurrentSet(quizSet);
    navigate('/quiz/join');
  };

  const handleJoin = async () => {
    if (!code.trim()) return;
    setLoading(true);
    setError('');
    try {
      const quizSet = await getQuizSetByCode(code.trim());
      if (!quizSet) {
        setError('해당 코드의 퀴즈를 찾을 수 없습니다.');
        return;
      }
      enterQuiz(quizSet);
    } catch {
      setError('오류가 발생했습니다. 다시 시도해주세요.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-600 to-purple-700 p-4">
      <div className="max-w-md mx-auto pt-8 pb-16">
        {/* 헤더 */}
        <div className="text-center mb-8">
          <div className="text-5xl mb-3">🧠</div>
          <h1 className="text-3xl font-bold text-white">AI 퀴즈</h1>
          <p className="text-indigo-200 mt-2">코드 입력 또는 목록에서 퀴즈를 선택하세요</p>
        </div>

        {/* 코드 입력 */}
        <div className="bg-white rounded-2xl shadow-2xl p-6 mb-4">
          <p className="text-sm font-semibold text-gray-500 mb-3">코드로 참여하기</p>
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="퀴즈 코드 (예: QUIZ01)"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              onKeyDown={(e) => e.key === 'Enter' && handleJoin()}
              className="flex-1 px-4 py-3 border-2 border-gray-200 rounded-xl text-center text-lg font-bold tracking-widest focus:outline-none focus:border-indigo-500 uppercase"
              maxLength={10}
            />
            <button
              onClick={handleJoin}
              disabled={loading || !code.trim()}
              className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-bold px-5 rounded-xl transition-colors"
            >
              {loading ? '...' : '참여'}
            </button>
          </div>
          {error && <p className="text-red-500 text-sm mt-2">{error}</p>}
        </div>

        {/* 전체 목록 */}
        <div className="bg-white rounded-2xl shadow-2xl p-6">
          <p className="text-sm font-semibold text-gray-500 mb-4">전체 퀴즈 목록</p>

          {listLoading ? (
            <div className="text-center py-8 text-gray-400">
              <div className="text-3xl mb-2">⏳</div>
              <p className="text-sm">목록 불러오는 중...</p>
            </div>
          ) : activeSets.length === 0 ? (
            <div className="text-center py-8 text-gray-400">
              <div className="text-3xl mb-2">📭</div>
              <p className="text-sm">공개된 퀴즈가 없습니다.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {activeSets.map((set) => (
                <button
                  key={set.id}
                  onClick={() => enterQuiz(set)}
                  className="w-full text-left bg-gray-50 hover:bg-indigo-50 border-2 border-transparent hover:border-indigo-300 rounded-xl p-4 transition-all group"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-gray-800 group-hover:text-indigo-700 truncate">
                        {set.title}
                      </p>
                      <div className="flex items-center gap-2 mt-2 flex-wrap">
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${diffColor[set.settings.difficulty]}`}>
                          {diffLabel[set.settings.difficulty]}
                        </span>
                        <span className="text-xs text-gray-500">
                          {set.settings.questionCount}문제
                        </span>
                        <span className="text-xs text-gray-500">
                          ⏱ {set.settings.timerSeconds}초
                        </span>
                        <span className="font-mono text-xs text-gray-400 bg-gray-200 px-2 py-0.5 rounded">
                          {set.accessCode}
                        </span>
                      </div>
                    </div>
                    <span className="text-indigo-400 group-hover:text-indigo-600 text-lg mt-1">→</span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* 관리자 링크 */}
        <div className="text-center mt-6">
          <button
            onClick={() => navigate('/admin/login')}
            className="text-indigo-200 hover:text-white text-sm transition-colors"
          >
            교육담당자 관리자 페이지 →
          </button>
        </div>
      </div>
    </div>
  );
}
