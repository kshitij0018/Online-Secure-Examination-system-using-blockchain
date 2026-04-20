import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { isBefore, isAfter } from 'date-fns';
import { apiGet } from '../utils/api';

const TeacherExamsList = () => {
  const { type } = useParams(); // 'upcoming', 'live', 'finished'
  const navigate = useNavigate();
  const [exams, setExams] = useState([]);

  useEffect(() => {
    const fetchExams = async () => {
      try {
        const data = await apiGet('/api/exams');
        if (data.success) {
          const now = new Date();
          const filtered = data.exams.filter(exam => {
            const start = new Date(`${exam.date}T${exam.startTime}`);
            const end = new Date(`${exam.date}T${exam.endTime}`);

            if (type === 'upcoming') return isBefore(now, start);
            if (type === 'finished') return isAfter(now, end);
            if (type === 'live') return !isBefore(now, start) && !isAfter(now, end);
            return false;
          });
          setExams(filtered);
        }
      } catch (err) {
        console.error(err);
      }
    };
    fetchExams();
  }, [type]);

  const getPageTitle = () => {
    if (type === 'live') return '🔴 Live Exams';
    if (type === 'upcoming') return '🕐 Upcoming Exams';
    return '✅ Finished Exams';
  };

  const handleActionClick = (examId) => {
    if (type === 'live') {
      navigate(`/teacher/exam/${examId}/live`);
    } else if (type === 'finished') {
      navigate(`/teacher/exam/${examId}/submissions`);
    }
  };

  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <button className="btn secondary" onClick={() => navigate('/teacher/dashboard')}>← Back</button>
        <h1 className="text-3xl mb-0">{getPageTitle()}</h1>
      </div>

      <div className="grid md:grid-cols-2">
        {exams.length === 0 ? (
          <p className="text-secondary">No exams found in this category.</p>
        ) : (
          exams.map((exam) => (
            <div key={exam.id} className="glass-panel">
              <h3 className="text-xl mb-2">{exam.title}</h3>
              <p className="text-secondary mb-4">{exam.subject}</p>
              
              <div className="text-sm mb-6">
                <p>Date: {exam.date}</p>
                <p>Time: {exam.startTime} - {exam.endTime} ({exam.duration}m)</p>
              </div>

              {type === 'upcoming' ? (
                <button className="btn w-full secondary" disabled>Scheduled for Future</button>
              ) : (
                <button 
                  className={`btn w-full ${type === 'live' ? 'danger' : 'success'}`} 
                  onClick={() => handleActionClick(exam.id)}
                >
                  {type === 'live' ? 'View Supervisor Grid' : 'Review & Calculate Scores'}
                </button>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default TeacherExamsList;
