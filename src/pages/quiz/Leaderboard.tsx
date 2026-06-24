import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { subscribeLeaderboard } from '../../firebase/quizService';
import { useQuizStore } from '../../store/quizStore';
import type { LeaderboardEntry } from '../../types';

export default function Leaderboard() {
  const { setId } = useParams<{ setId: string }>();
  const navigate = useNavigate();
  const { nickname, currentSet } = useQuizStore();
  const [rankings, setRankings] = useState<LeaderboardEntry[]>([]);

  useEffect(() => {
    if (!setId) return;
    const unsub = subscribeLeaderboard(setId, setRankings);
    return unsub;
  }, [setId]);

  const rankEmoji = (rank: number) => {
    if (rank === 1) return '🥇';
    if (rank === 2) return '🥈';
    if (rank === 3) return '🥉';
    return `${rank}`;
  };

  return (
    <div className="min-h-screen bg-gray-50 p-4">
      <div className="max-w-2xl mx-auto">
        <div className="bg-gradient-to-r from-indigo-600 to-purple-600 rounded-2xl p-6 mb-6 text-white text-center">
          <h2 className="text-2xl font-bold mb-1">🏆 리더보드</h2>
          {currentSet && <p className="text-indigo-200 text-sm">{currentSet.title}</p>}
          <p className="text-indigo-300 text-xs mt-1">실시간 업데이트</p>
        </div>

        {rankings.length === 0 ? (
          <div className="bg-white rounded-2xl p-8 text-center text-gray-400">
            <p className="text-4xl mb-3">📭</p>
            <p>아직 참가자가 없습니다.</p>
          </div>
        ) : (
          <div className="space-y-2">
            {rankings.map((entry) => {
              const isMe = entry.nickname === nickname;
              return (
                <div
                  key={entry.rank}
                  className={`bg-white rounded-xl px-5 py-4 shadow-sm flex items-center gap-4 ${
                    isMe ? 'ring-2 ring-indigo-400 bg-indigo-50' : ''
                  }`}
                >
                  <div className="w-10 text-center font-bold text-lg">
                    {rankEmoji(entry.rank)}
                  </div>
                  <div className="flex-1">
                    <div className="font-semibold text-gray-800">
                      {entry.nickname}
                      {isMe && (
                        <span className="ml-2 text-xs bg-indigo-100 text-indigo-600 px-2 py-0.5 rounded-full">
                          나
                        </span>
                      )}
                    </div>
                    {entry.department && (
                      <div className="text-xs text-gray-500">{entry.department}</div>
                    )}
                  </div>
                  <div className="text-right">
                    <div className="font-bold text-indigo-600">
                      {entry.score}/{rankings[0]?.score !== undefined ? entry.score : '?'}
                    </div>
                    <div className="text-xs text-gray-400">
                      {Math.round(entry.totalTimeMs / 1000)}초
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <button
          onClick={() => navigate('/')}
          className="w-full mt-6 bg-white text-indigo-600 font-bold py-3 rounded-xl border-2 border-indigo-200 hover:bg-indigo-50 transition-colors"
        >
          홈으로 돌아가기
        </button>
      </div>
    </div>
  );
}
