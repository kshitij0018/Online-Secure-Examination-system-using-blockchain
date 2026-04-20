import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';

import Login from './pages/Login';
import StudentDashboard from './pages/StudentDashboard';
import ExamRoom from './pages/ExamRoom';
import TeacherDashboard from './pages/TeacherDashboard';
import TeacherExamCreate from './pages/TeacherExamCreate';
import TeacherExamsList from './pages/TeacherExamsList';
import TeacherSupervisorView from './pages/TeacherSupervisorView';
import TeacherSubmissionReview from './pages/TeacherSubmissionReview';
import BlockchainExplorer from './pages/BlockchainExplorer';

function App() {
  const { user } = useAuth();

  return (
    <>
      {user && <Navbar />}
      <div className="page-container">
        <Routes>
          <Route path="/" element={!user ? <Login /> : (user.role === 'student' ? <Navigate to="/student/dashboard" /> : <Navigate to="/teacher/dashboard" />)} />
          
          <Route path="/student/dashboard" element={user?.role === 'student' ? <StudentDashboard /> : <Navigate to="/" />} />
          <Route path="/student/exam/:id" element={user?.role === 'student' ? <ExamRoom /> : <Navigate to="/" />} />
          
          <Route path="/teacher/dashboard" element={user?.role === 'teacher' ? <TeacherDashboard /> : <Navigate to="/" />} />
          <Route path="/teacher/exam/create" element={user?.role === 'teacher' ? <TeacherExamCreate /> : <Navigate to="/" />} />
          <Route path="/teacher/exams/:type" element={user?.role === 'teacher' ? <TeacherExamsList /> : <Navigate to="/" />} />
          <Route path="/teacher/exam/:id/live" element={user?.role === 'teacher' ? <TeacherSupervisorView /> : <Navigate to="/" />} />
          <Route path="/teacher/exam/:id/submissions" element={user?.role === 'teacher' ? <TeacherSubmissionReview /> : <Navigate to="/" />} />
          
          <Route path="/blockchain" element={<BlockchainExplorer />} />
        </Routes>
      </div>
    </>
  );
}

export default App;
