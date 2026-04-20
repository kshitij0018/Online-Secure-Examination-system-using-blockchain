import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { apiGet, apiPost } from '../utils/api';

const TeacherSubmissionReview = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  
  const [exam, setExam] = useState(null);
  const [submissions, setSubmissions] = useState([]);
  const [selectedSubmission, setSelectedSubmission] = useState(null);
  const [calculatedScore, setCalculatedScore] = useState(null);
  
  // Tampering State
  const [isEditing, setIsEditing] = useState(false);
  const [newAnswersStr, setNewAnswersStr] = useState('');
  const [tamperError, setTamperError] = useState('');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const examData = await apiGet(`/api/exams/${id}`);
        if (examData.success) setExam(examData.exam);

        const bcData = await apiGet(`/api/blockchain/${id}`);
        if (bcData.success && bcData.blockchain) {
           // We filter out GENESIS and TEACHER_CORRECTION to leave only student submissions
           const subs = bcData.blockchain.filter(b => b.data && b.data.rollNo != null);
           setSubmissions(subs);
        } else {
           setSubmissions([]);
        }
      } catch (err) {
        console.error(err);
      }
    };
    fetchData();
  }, [id]);

  const handleSelectSubmission = (sub) => {
    setSelectedSubmission(sub);
    setCalculatedScore(null);
    setIsEditing(false);
    setNewAnswersStr(sub.data.answers.join(', '));
  };

  const handleCalculateScore = () => {
    if (!exam || !selectedSubmission) return;
    
    let score = 0;
    const studentAnswers = selectedSubmission.data.answers;
    
    exam.questions.forEach((q, idx) => {
       if (studentAnswers[idx] === q.correctIndex) {
         score++;
       }
    });
    
    setCalculatedScore(`${score} / ${exam.questions.length}`);
  };

  const handleTamperSubmit = async () => {
    try {
      setTamperError('');
      const answersArray = newAnswersStr.split(',').map(a => parseInt(a.trim()));

      const data = await apiPost('/api/tamper', {
        examId: id,
        blockIndex: selectedSubmission.index,
        newAnswers: answersArray
      });
      
      if (data.success) {
        // Refresh submissions locally so the UI updates
        const bcData = await apiGet(`/api/blockchain/${id}`);
        if (bcData.success && bcData.blockchain) {
           const subs = bcData.blockchain.filter(b => b.data && b.data.rollNo != null);
           setSubmissions(subs);
           
           // Keep the selection active
           const updatedSub = subs.find(s => s.index === selectedSubmission.index);
           setSelectedSubmission(updatedSub);
           setIsEditing(false);
           setCalculatedScore(null);
        }
      } else {
        setTamperError(data.message || "Failed to tamper block.");
      }
    } catch (err) {
      setTamperError('Server error.');
    }
  };

  if (!exam) return <div className="p-6">Loading Component...</div>;

  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <button className="btn secondary" onClick={() => navigate('/teacher/exams/finished')}>← Back</button>
        <h1 className="text-3xl mb-0">Review: {exam.title}</h1>
      </div>

      <div className="grid md:grid-cols-2 gap-6" style={{ alignItems: 'flex-start' }}>
        
        {/* Left Side: Student List */}
        <div className="glass-panel">
           <h2 className="text-xl mb-4">Student Submissions</h2>
           {submissions.length === 0 ? (
             <p className="text-secondary">No submissions recorded for this exam yet.</p>
           ) : (
             <div className="flex flex-col gap-3">
               {submissions.map((sub, idx) => {
                 const isSelected = selectedSubmission?.index === sub.index;
                 return (
                   <div 
                     key={idx}
                     onClick={() => handleSelectSubmission(sub)}
                     style={{ 
                        padding: '1rem', border: '1px solid var(--border-glass)', borderRadius: '8px',
                        cursor: 'pointer', background: isSelected ? 'var(--bg-glass-hover)' : 'transparent',
                        borderColor: sub.status === 'MODIFIED' ? 'var(--danger)' : (isSelected ? 'var(--accent-primary)' : 'var(--border-glass)')
                     }}
                   >
                     <div className="flex justify-between items-center">
                        <span className="font-bold">Roll No: {sub.data.rollNo}</span>
                        {sub.status === 'MODIFIED' && <span className="text-xs text-danger font-bold">TAMPERED</span>}
                     </div>
                     <div className="text-xs text-secondary mt-2 w-full truncate border-t border-glass pt-2" style={{ borderColor: 'var(--border-glass)' }}>
                        Block #{sub.index}
                     </div>
                   </div>
                 )
               })}
             </div>
           )}
        </div>

        {/* Right Side: Details & Actions */}
        {selectedSubmission ? (
           <div className="glass-panel">
              <h2 className="text-xl mb-4">Submission Details</h2>
              <p className="text-sm text-secondary mb-2">Student: {selectedSubmission.data.rollNo}</p>
              <p className="text-sm text-secondary mb-6">Recorded Answers: {JSON.stringify(selectedSubmission.data.answers)}</p>

              {tamperError && <div className="alert alert-danger mb-4">{tamperError}</div>}

              {/* EDIT OPTION */}
              <div className="mb-8 p-4" style={{ border: '1px dashed var(--warning)', borderRadius: '8px' }}>
                 <h3 className="text-lg text-warning mb-2">Edit Answer (Tamper Block)</h3>
                 
                 {!isEditing ? (
                    <button className="btn warning text-sm" style={{ background: 'var(--warning)', color: 'black' }} onClick={() => setIsEditing(true)}>
                       Enable Editing
                    </button>
                 ) : (
                    <div>
                       <label>New Answers Array (comma separated indices)</label>
                       <input 
                          className="input-field mb-2" 
                          value={newAnswersStr} 
                          onChange={e => setNewAnswersStr(e.target.value)}
                       />
                       <div className="flex gap-2">
                          <button className="btn danger text-sm" onClick={handleTamperSubmit}>Submit Tamper</button>
                          <button className="btn secondary text-sm" onClick={() => setIsEditing(false)}>Cancel</button>
                       </div>
                    </div>
                 )}
              </div>

              {/* CALCULATE SCORE OPTION */}
              <div className="pt-6" style={{ borderTop: '1px solid var(--border-glass)' }}>
                 <h3 className="text-lg mb-4">Final Evaluation</h3>
                 
                 {calculatedScore ? (
                    <div className="text-center p-6 bg-glass-hover rounded-lg">
                       <p className="text-secondary mb-2">Final Computed Score</p>
                       <p className="text-4xl text-accent-primary font-bold">{calculatedScore}</p>
                    </div>
                 ) : (
                    <button className="btn w-full" onClick={handleCalculateScore}>Calculate Score</button>
                 )}
              </div>
           </div>
        ) : (
           <div className="glass-panel flex items-center justify-center" style={{ minHeight: '300px' }}>
              <p className="text-secondary">Select a student on the left to review their submission.</p>
           </div>
        )}

      </div>
    </div>
  );
};

export default TeacherSubmissionReview;
