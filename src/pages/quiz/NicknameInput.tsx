import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuizStore } from '../../store/quizStore';
import { getQuestions } from '../../firebase/quizService';

export default function NicknameInput() {
  const navigate = useNavigate();
  const { currentSet, setNickname, setDepartment, setQuestions, startQuiz } = useQuizStore();
  const [nicknameInput, setNicknameInput] = useState('');
  const [deptInput, setDeptInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!currentSet) {
    navigate('/');
    return null;
  }

  const handleStart = async () => {
    const trimmed = nicknameInput.trim();
    if (trimmed.length < 2 || trimmed.length > 10) {
      setError('닉네임은 2~10자로 입력해주세요.');
      return;
    }
    setLoading(true);
    try {
      const questions = await getQuestions(currentSet.id);
      if (questions.length === 0) {
        setError('이 퀴즈에 문제가 없습니다.');
        return;
      }
      setNickname(trimmed);
      setDepartment(deptInput.trim());
      setQuestions(questions);
      startQuiz();
      navigate(`/quiz/${currentSet.id}/play`);
    } catch {
      setError('오류가 발생했습니다.');
    } finally {
      setLoading(false);
    }
  };

  const diffLabel = { easy: '쉬움', medium: '보통', hard: '어려움' };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-600 to-purple-700 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-8">
        <div className="text-center mb-6">
          <h2 className="text-2xl font-bold text-gray-800">{currentSet.title}</h2>
          <div className="flex justify-center gap-3 mt-3 text-sm text-gray-500">
            <span className="bg-indigo-50 text-indigo-600 px-3 py-1 rounded-full">
              {currentSet.settings.questionCount}문제
            </span>
            <span className="bg-purple-50 text-purple-600 px-3 py-1 rounded-full">
              {diffLabel[currentSet.settings.difficulty]}
            </span>
            <span className="bg-orange-50 text-orange-600 px-3 py-1 rounded-full">
              ⏱ {currentSet.settings.timerSeconds}초/문제
            </span>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">닉네임 *</label>
            <input
              type="text"
              placeholder="2~10자 입력"
              value={nicknameInput}
              onChange={(e) => setNicknameInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleStart()}
              className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-indigo-500"
              maxLength={10}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">부서 (선택)</label>
            <input
              type="text"
              placeholder="예: 개발팀"
              value={deptInput}
              onChange={(e) => setDeptInput(e.target.value)}
              className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-indigo-500"
            />
          </div>
          {error && <p className="text-red-500 text-sm">{error}</p>}
          <button
            onClick={handleStart}
            disabled={loading}
            className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-bold py-3 rounded-xl transition-colors"
          >
            {loading ? '로딩 중...' : '퀴즈 시작 →'}
          </button>
        </div>
      </div>
    </div>
  );
}
