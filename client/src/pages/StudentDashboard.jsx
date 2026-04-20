import { useState, useEffect } from 'react';
import { isBefore, isAfter, parseISO } from 'date-fns';
import { useNavigate } from 'react-router-dom';
import { Calendar, Clock, BookOpen, CheckCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiGet } from '../utils/api';

const StudentDashboard = () => {
  const [exams, setExams] = useState([]);
  const [tamperedBlocks, setTamperedBlocks] = useState([]);
  const navigate = useNavigate();
  const { user } = useAuth();
  
  useEffect(() => {
    fetchExams();
    fetchBlockchain();
    
    // Polling for notification
    const interval = setInterval(fetchBlockchain, 10000);
    return () => clearInterval(interval);
  }, []);

  const fetchExams = async () => {
    try {
      const data = await apiGet('/api/exams');
      if (data.success) setExams(data.exams);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchBlockchain = async () => {
    try {
      const data = await apiGet('/api/blockchain');
      if (data.success) {
        // Find if this student's submission was tampered across all exams
        const mySubmissions = [];
        if (data.blockchains) {
           Object.values(data.blockchains).forEach(chain => {
              chain.forEach(b => {
                 if (b.data && b.data.rollNo === user.id) {
                    mySubmissions.push(b);
                 }
              });
           });
        }
        const tampered = mySubmissions.filter(b => b.status === 'MODIFIED');
        setTamperedBlocks(tampered);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const getExamStatus = (exam) => {
    const now = new Date();
    const startStr = `${exam.date}T${exam.startTime}`;
    const endStr = `${exam.date}T${exam.endTime}`;
    
    const start = new Date(startStr);
    const end = new Date(endStr);
    
    if (isNaN(start.getTime()) || isNaN(end.getTime())) return 'UNKNOWN';

    if (isBefore(now, start)) return 'UPCOMING';
    if (isAfter(now, end)) return 'ENDED';
    return 'ACTIVE';
  };

  const activeExams = exams.filter(e => {
     const s = getExamStatus(e);
     return s === 'ACTIVE' || s === 'UPCOMING';
  });

  const pastExams = exams.filter(e => getExamStatus(e) === 'ENDED');

  const ExamCard = ({ exam }) => {
    const status = getExamStatus(exam);
    return (
      <div 
        className="glass-panel text-center flex flex-col justify-between"
        style={{ minHeight: '240px', transition: 'all 0.2s' }}
        onMouseOver={e => e.currentTarget.style.transform = 'translateY(-5px)'}
        onMouseOut={e => e.currentTarget.style.transform = 'translateY(0)'}
      >
        <div>
          <div className="flex justify-between items-center mb-4">
             <span className={`badge ${status}`}>{status}</span>
             <span className="text-sm font-mono text-secondary">{exam.id}</span>
          </div>
          
          <h3 className="text-2xl mb-2">{exam.title}</h3>
          <p className="text-secondary mb-4">{exam.subject}</p>
          
          <div className="flex flex-col items-center gap-1 mb-6 text-sm text-secondary">
             <div className="flex items-center gap-2"><Calendar size={14} className="text-accent-primary" /> {exam.date}</div>
             <div className="flex items-center gap-2"><Clock size={14} className="text-accent-primary" /> {exam.startTime} - {exam.endTime} ({exam.duration}m)</div>
          </div>
        </div>
        
        <button 
          className={`btn w-full ${status === 'ACTIVE' ? 'success' : 'secondary'}`}
          disabled={status !== 'ACTIVE'}
          onClick={() => status === 'ACTIVE' && navigate(`/student/exam/${exam.id}`)}
        >
          {status === 'ACTIVE' ? 'Start Exam' : status === 'UPCOMING' ? 'Exam Not Available' : 'Exam Concluded'}
        </button>
      </div>
    );
  };

  return (
    <div>
      <h1 className="text-3xl mb-8">Student Dashboard</h1>
      
      {tamperedBlocks.length > 0 && (
        <div className="alert alert-danger mb-6">
          <strong>SECURITY ALERT:</strong> We detected that your submission(s) for {tamperedBlocks.length} exam(s) were modified after submission! The blockchain signature broke.
        </div>
      )}

      <div className="mb-10">
         <h2 className="text-2xl mb-4 flex items-center gap-2">
            <BookOpen size={24} className="text-accent-primary"/> 
            Active & Upcoming Exams
         </h2>
         <div className="grid md:grid-cols-2 gap-4">
           {activeExams.length === 0 ? (
             <p className="text-secondary glass-panel flex justify-center py-6 w-full col-span-2">No active or upcoming exams currently scheduled.</p>
           ) : (
             activeExams.map((exam) => <ExamCard key={exam.id} exam={exam} />)
           )}
         </div>
      </div>

      <div className="mb-10 pt-4" style={{ borderTop: '1px solid var(--border-glass)' }}>
         <h2 className="text-2xl mb-4 flex items-center gap-2">
            <CheckCircle size={24} className="text-success"/> 
            Past Exams
         </h2>
         <div className="grid md:grid-cols-2 gap-4">
           {pastExams.length === 0 ? (
             <p className="text-secondary glass-panel flex justify-center py-6 w-full col-span-2">You have no past exams yet.</p>
           ) : (
             pastExams.map((exam) => <ExamCard key={exam.id} exam={exam} />)
           )}
         </div>
      </div>

    </div>
  );
};

export default StudentDashboard;
