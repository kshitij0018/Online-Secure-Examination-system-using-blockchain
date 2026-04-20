import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiPost } from '../utils/api';

const TeacherExamCreate = () => {
  const navigate = useNavigate();
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('');
  const [date, setDate] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [duration, setDuration] = useState(60);
  const [questions, setQuestions] = useState([
    { text: '', options: ['', '', '', ''], correctIndex: 0 }
  ]);
  const [message, setMessage] = useState('');

  const handleAddQuestion = () => {
    setQuestions([...questions, { text: '', options: ['', '', '', ''], correctIndex: 0 }]);
  };

  const handleQuestionChange = (index, field, value) => {
    const newQ = [...questions];
    newQ[index][field] = value;
    setQuestions(newQ);
  };

  const handleOptionChange = (qIndex, oIndex, value) => {
    const newQ = [...questions];
    newQ[qIndex].options[oIndex] = value;
    setQuestions(newQ);
  };

  const handleCreateExam = async (e) => {
    e.preventDefault();
    try {
      const data = await apiPost('/api/exams', {
        title, subject, date, startTime, endTime, duration, questions
      });
      if (data.success) {
        setMessage('Exam published successfully!');
        setTimeout(() => navigate('/teacher/dashboard'), 1500);
      }
    } catch (err) {
      setMessage('Error creating exam.');
    }
  };

  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <button className="btn secondary" onClick={() => navigate('/teacher/dashboard')}>← Back</button>
        <h1 className="text-3xl mb-0">Create Exam</h1>
      </div>

      {message && <div className="alert alert-success">{message}</div>}

      <form onSubmit={handleCreateExam} className="glass-panel">
        <h2 className="text-2xl mb-4">Exam Details</h2>
        <div className="grid md:grid-cols-2">
          <div><label>Title</label><input required className="input-field" value={title} onChange={e=>setTitle(e.target.value)} /></div>
          <div><label>Subject</label><input required className="input-field" value={subject} onChange={e=>setSubject(e.target.value)} /></div>
          <div><label>Date</label><input required type="date" className="input-field" value={date} onChange={e=>setDate(e.target.value)} /></div>
          <div><label>Duration (mins)</label><input required type="number" className="input-field" value={duration} onChange={e=>setDuration(Number(e.target.value))} /></div>
          <div><label>Start Time</label><input required type="time" className="input-field" value={startTime} onChange={e=>setStartTime(e.target.value)} /></div>
          <div><label>End Time</label><input required type="time" className="input-field" value={endTime} onChange={e=>setEndTime(e.target.value)} /></div>
        </div>

        <h2 className="text-2xl mt-6 mb-4">Questions</h2>
        {questions.map((q, qIndex) => (
          <div key={qIndex} className="p-4 mb-4" style={{ border: '1px solid var(--border-glass)', borderRadius: '8px' }}>
            <label>Question {qIndex + 1}</label>
            <input required className="input-field" value={q.text} onChange={e => handleQuestionChange(qIndex, 'text', e.target.value)} />
            
            <div className="grid md:grid-cols-2 mt-2">
              {q.options.map((opt, oIndex) => (
                <div key={oIndex} className="flex flex-col gap-1">
                  <label style={{display: 'flex', alignItems: 'center', gap: '0.5rem'}}>
                    <input 
                      type="radio" 
                      name={`correct-${qIndex}`} 
                      checked={q.correctIndex === oIndex}
                      onChange={() => handleQuestionChange(qIndex, 'correctIndex', oIndex)} 
                    />
                    Mark as Correct Answer
                  </label>
                  <input required className="input-field mb-0 text-sm" value={opt} onChange={e => handleOptionChange(qIndex, oIndex, e.target.value)} />
                </div>
              ))}
            </div>
          </div>
        ))}

        <button type="button" className="btn secondary mb-6" onClick={handleAddQuestion}>+ Add Another Question</button>
        <div className="w-full" style={{ height: '1px', background: 'var(--border-glass)', marginBottom: '1.5rem' }}></div>
        <button type="submit" className="btn w-full text-lg">Publish Exam</button>
      </form>
    </div>
  );
};

export default TeacherExamCreate;
