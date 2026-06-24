import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getQuizSets, updateQuizSetStatus, deleteQuizSet, getSubmissions } from '../../firebase/quizService';
import type { QuizSet } from '../../types';

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [quizSets, setQuizSets] = useState<QuizSet[]>([]);
  const [submissionCounts, setSubmissionCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setLoading(true);
    try {
      const sets = await getQuizSets();
      setQuizSets(sets);
      // 응시 수 조회
      const counts: Record<string, number> = {};
      await Promise.all(
        sets.map(async (s) => {
          const subs = await getSubmissions(s.id);
          counts[s.id] = subs.length;
        })
      );
      setSubmissionCounts(counts);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleToggleStatus = async (set: QuizSet) => {
    const newStatus = set.status === 'active' ? 'closed' : 'active';
    await updateQuizSetStatus(set.id, newStatus);
    setQuizSets((prev) =>
      prev.map((s) => (s.id === set.id ? { ...s, status: newStatus } : s))
    );
  };

  const handleDelete = async (setId: string) => {
    if (!confirm('퀴즈 세트를 삭제하시겠습니까?')) return;
    await deleteQuizSet(setId);
    setQuizSets((prev) => prev.filter((s) => s.id !== setId));
  };

  const handleLogout = () => {
    sessionStorage.removeItem('isAdmin');
    navigate('/');
  };

  const statusBadge = (status: string) => {
    if (status === 'active') return <span className="bg-green-100 text-green-700 text-xs px-2 py-1 rounded-full font-medium">공개</span>;
    if (status === 'draft') return <span className="bg-yellow-100 text-yellow-700 text-xs px-2 py-1 rounded-full font-medium">초안</span>;
    return <span className="bg-gray-100 text-gray-600 text-xs px-2 py-1 rounded-full font-medium">비공개</span>;
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* 헤더 */}
      <header className="bg-gray-900 text-white px-6 py-4">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <h1 className="text-xl font-bold">🎓 퀴즈 관리자</h1>
          <div className="flex gap-3">
            <button
              onClick={() => navigate('/admin/create')}
              className="bg-indigo-600 hover:bg-indigo-700 px-4 py-2 rounded-lg text-sm font-medium transition-colors"
            >
              + 퀴즈 생성
            </button>
            <button
              onClick={handleLogout}
              className="text-gray-400 hover:text-white text-sm"
            >
              로그아웃
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto p-6">
        {loading ? (
          <div className="text-center py-20 text-gray-400">로딩 중...</div>
        ) : quizSets.length === 0 ? (
          <div className="bg-white rounded-2xl p-12 text-center shadow-sm">
            <div className="text-5xl mb-4">📭</div>
            <p className="text-gray-500 mb-6">아직 퀴즈 세트가 없습니다.</p>
            <button
              onClick={() => navigate('/admin/create')}
              className="bg-indigo-600 text-white px-6 py-3 rounded-xl font-medium hover:bg-indigo-700 transition-colors"
            >
              첫 퀴즈 세트 만들기
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {quizSets.map((set) => (
              <div key={set.id} className="bg-white rounded-2xl shadow-sm p-6">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      {statusBadge(set.status)}
                      <span className="font-mono text-sm text-gray-500 bg-gray-100 px-2 py-0.5 rounded">
                        {set.accessCode}
                      </span>
                    </div>
                    <h3 className="text-lg font-semibold text-gray-800">{set.title}</h3>
                    <div className="flex gap-4 mt-2 text-sm text-gray-500">
                      <span>{set.settings.questionCount}문제</span>
                      <span>⏱ {set.settings.timerSeconds}초</span>
                      <span>👥 {submissionCounts[set.id] ?? 0}명 응시</span>
                    </div>
                  </div>
                  <div className="flex flex-col gap-2">
                    <button
                      onClick={() => navigate(`/admin/review/${set.id}`)}
                      className="text-indigo-600 border border-indigo-200 px-3 py-1.5 rounded-lg text-sm hover:bg-indigo-50 transition-colors"
                    >
                      문제 보기
                    </button>
                    <button
                      onClick={() => handleToggleStatus(set)}
                      className={`px-3 py-1.5 rounded-lg text-sm transition-colors ${
                        set.status === 'active'
                          ? 'text-gray-600 border border-gray-200 hover:bg-gray-50'
                          : 'text-green-600 border border-green-200 hover:bg-green-50'
                      }`}
                    >
                      {set.status === 'active' ? '비공개' : '공개'}
                    </button>
                    <button
                      onClick={() => navigate(`/quiz/${set.id}/leaderboard`)}
                      className="text-purple-600 border border-purple-200 px-3 py-1.5 rounded-lg text-sm hover:bg-purple-50 transition-colors"
                    >
                      리더보드
                    </button>
                    <button
                      onClick={() => handleDelete(set.id)}
                      className="text-red-500 border border-red-200 px-3 py-1.5 rounded-lg text-sm hover:bg-red-50 transition-colors"
                    >
                      삭제
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
