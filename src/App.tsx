import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';

// Admin
import AdminLogin from './pages/admin/AdminLogin';
import AdminDashboard from './pages/admin/AdminDashboard';
import CreateQuiz from './pages/admin/CreateQuiz';
import ReviewQuestions from './pages/admin/ReviewQuestions';

// Quiz (Participant)
import Home from './pages/quiz/Home';
import NicknameInput from './pages/quiz/NicknameInput';
import QuizPlay from './pages/quiz/QuizPlay';
import Results from './pages/quiz/Results';
import Leaderboard from './pages/quiz/Leaderboard';

function AdminRoute({ children }: { children: React.ReactNode }) {
  const isAdmin = sessionStorage.getItem('isAdmin') === 'true';
  return isAdmin ? <>{children}</> : <Navigate to="/admin/login" replace />;
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* 공통 시작 화면 */}
        <Route path="/" element={<Home />} />

        {/* 관리자 */}
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/admin" element={<AdminRoute><AdminDashboard /></AdminRoute>} />
        <Route path="/admin/create" element={<AdminRoute><CreateQuiz /></AdminRoute>} />
        <Route path="/admin/review/:setId" element={<AdminRoute><ReviewQuestions /></AdminRoute>} />

        {/* 참가자 */}
        <Route path="/quiz/join" element={<NicknameInput />} />
        <Route path="/quiz/:setId/play" element={<QuizPlay />} />
        <Route path="/quiz/:setId/results" element={<Results />} />
        <Route path="/quiz/:setId/leaderboard" element={<Leaderboard />} />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
