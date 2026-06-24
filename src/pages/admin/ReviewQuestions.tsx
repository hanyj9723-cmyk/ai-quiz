import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { getQuestions, getQuizSet, updateQuestion, deleteQuestion } from '../../firebase/quizService';
import type { Question, QuizSet } from '../../types';

export default function ReviewQuestions() {
  const { setId } = useParams<{ setId: string }>();
  const navigate = useNavigate();
  const [quizSet, setQuizSet] = useState<QuizSet | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editBuf, setEditBuf] = useState<Partial<Question>>({});

  useEffect(() => {
    if (!setId) return;
    Promise.all([getQuizSet(setId), getQuestions(setId)]).then(([set, qs]) => {
      setQuizSet(set);
      setQuestions(qs);
      setLoading(false);
    });
  }, [setId]);

  const startEdit = (q: Question) => {
    setEditingId(q.id);
    setEditBuf({ ...q });
  };

  const saveEdit = async () => {
    if (!setId || !editingId) return;
    await updateQuestion(setId, editingId, editBuf);
    setQuestions((prev) => prev.map((q) => (q.id === editingId ? { ...q, ...editBuf } : q)));
    setEditingId(null);
    setEditBuf({});
  };

  const handleDelete = async (qId: string) => {
    if (!setId || !confirm('이 문제를 삭제하시겠습니까?')) return;
    await deleteQuestion(setId, qId);
    setQuestions((prev) => prev.filter((q) => q.id !== qId));
  };

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center text-gray-400">로딩 중...</div>;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-gray-900 text-white px-6 py-4">
        <div className="max-w-3xl mx-auto flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold">문제 관리</h1>
            {quizSet && <p className="text-gray-400 text-sm">{quizSet.title}</p>}
          </div>
          <button
            onClick={() => navigate('/admin')}
            className="text-gray-400 hover:text-white text-sm"
          >
            ← 대시보드
          </button>
        </div>
      </header>

      <main className="max-w-3xl mx-auto p-6 space-y-4">
        {questions.map((q, idx) => (
          <div key={q.id} className="bg-white rounded-2xl shadow-sm p-6">
            {editingId === q.id ? (
              <div className="space-y-3">
                <textarea
                  className="w-full border border-gray-200 rounded-xl p-3 text-sm resize-none focus:outline-none focus:border-indigo-400"
                  value={editBuf.question ?? q.question}
                  onChange={(e) => setEditBuf((b) => ({ ...b, question: e.target.value }))}
                  rows={2}
                />
                {q.type === 'multiple' && (
                  <div className="grid grid-cols-2 gap-2">
                    {(editBuf.options ?? q.options).map((opt, oi) => (
                      <input
                        key={oi}
                        value={opt}
                        onChange={(e) => {
                          const newOpts = [...(editBuf.options ?? q.options)];
                          newOpts[oi] = e.target.value;
                          setEditBuf((b) => ({ ...b, options: newOpts }));
                        }}
                        className={`border rounded-lg p-2 text-sm ${
                          opt === (editBuf.answer ?? q.answer) ? 'border-green-400 bg-green-50' : 'border-gray-200'
                        }`}
                      />
                    ))}
                  </div>
                )}
                <input
                  className="w-full border border-green-300 bg-green-50 rounded-lg p-2 text-sm"
                  value={editBuf.answer ?? q.answer}
                  onChange={(e) => setEditBuf((b) => ({ ...b, answer: e.target.value }))}
                  placeholder="정답"
                />
                <textarea
                  className="w-full border border-gray-200 rounded-lg p-2 text-sm resize-none"
                  value={editBuf.explanation ?? q.explanation}
                  onChange={(e) => setEditBuf((b) => ({ ...b, explanation: e.target.value }))}
                  rows={2}
                  placeholder="해설"
                />
                <div className="flex gap-2">
                  <button onClick={saveEdit} className="flex-1 bg-indigo-600 text-white py-2 rounded-lg text-sm font-medium">
                    저장
                  </button>
                  <button onClick={() => setEditingId(null)} className="flex-1 border border-gray-200 py-2 rounded-lg text-sm">
                    취소
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="flex items-start justify-between mb-3">
                  <span className="bg-indigo-100 text-indigo-700 text-sm font-bold px-3 py-1 rounded-full">Q{idx + 1}</span>
                  <div className="flex gap-2">
                    <button onClick={() => startEdit(q)} className="text-blue-500 text-sm hover:text-blue-700">
                      편집
                    </button>
                    <button onClick={() => handleDelete(q.id)} className="text-red-400 text-sm hover:text-red-600">
                      삭제
                    </button>
                  </div>
                </div>
                <p className="font-medium text-gray-800 mb-3">{q.question}</p>
                {q.type === 'multiple' && (
                  <div className="grid grid-cols-2 gap-2 mb-3">
                    {q.options.map((opt, oi) => (
                      <div
                        key={oi}
                        className={`text-sm px-3 py-2 rounded-lg border ${
                          opt === q.answer ? 'border-green-400 bg-green-50 text-green-700 font-medium' : 'border-gray-200 text-gray-600'
                        }`}
                      >
                        {opt}
                      </div>
                    ))}
                  </div>
                )}
                <p className="text-xs text-gray-500 bg-gray-50 p-3 rounded-lg">💡 {q.explanation}</p>
              </>
            )}
          </div>
        ))}

        {questions.length === 0 && (
          <div className="bg-white rounded-2xl p-8 text-center text-gray-400">
            <p>문제가 없습니다.</p>
          </div>
        )}
      </main>
    </div>
  );
}
