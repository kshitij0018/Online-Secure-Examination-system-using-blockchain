import { useNavigate } from 'react-router-dom';
import { PenTool, Radio, Clock, CheckCircle } from 'lucide-react';

const TeacherDashboard = () => {
  const navigate = useNavigate();

  return (
    <div>
      <h1 className="text-3xl mb-8">Teacher Dashboard</h1>
      
      <div className="grid md:grid-cols-2 gap-6">
        <div 
          className="glass-panel text-center" 
          style={{ cursor: 'pointer', transition: 'all 0.2s' }}
          onClick={() => navigate('/teacher/exam/create')}
          onMouseOver={e => e.currentTarget.style.transform = 'translateY(-5px)'}
          onMouseOut={e => e.currentTarget.style.transform = 'translateY(0)'}
        >
          <PenTool size={48} className="mx-auto text-accent-primary mb-4" />
          <h2 className="text-2xl">📝 Create Exam</h2>
          <p className="text-secondary">Draft and schedule a new examination</p>
        </div>

        <div 
          className="glass-panel text-center" 
          style={{ cursor: 'pointer', transition: 'all 0.2s' }}
          onClick={() => navigate('/teacher/exams/live')}
          onMouseOver={e => e.currentTarget.style.transform = 'translateY(-5px)'}
          onMouseOut={e => e.currentTarget.style.transform = 'translateY(0)'}
        >
          <Radio size={48} className="mx-auto text-danger mb-4" />
          <h2 className="text-2xl">🔴 Live Exams</h2>
          <p className="text-secondary">Monitor active exams in real-time</p>
        </div>

        <div 
          className="glass-panel text-center" 
          style={{ cursor: 'pointer', transition: 'all 0.2s' }}
          onClick={() => navigate('/teacher/exams/upcoming')}
          onMouseOver={e => e.currentTarget.style.transform = 'translateY(-5px)'}
          onMouseOut={e => e.currentTarget.style.transform = 'translateY(0)'}
        >
          <Clock size={48} className="mx-auto text-warning mb-4" />
          <h2 className="text-2xl">🕐 Upcoming Exams</h2>
          <p className="text-secondary">View and edit scheduled exams</p>
        </div>

        <div 
          className="glass-panel text-center" 
          style={{ cursor: 'pointer', transition: 'all 0.2s' }}
          onClick={() => navigate('/teacher/exams/finished')}
          onMouseOver={e => e.currentTarget.style.transform = 'translateY(-5px)'}
          onMouseOut={e => e.currentTarget.style.transform = 'translateY(0)'}
        >
          <CheckCircle size={48} className="mx-auto text-success mb-4" />
          <h2 className="text-2xl">✅ Finished Exams</h2>
          <p className="text-secondary">Review submissions, edit answers, calculate scores</p>
        </div>
      </div>
    </div>
  );
};

export default TeacherDashboard;
