import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Camera, AlertCircle } from 'lucide-react';
import { io } from 'socket.io-client';
import { apiGet, apiPost } from '../utils/api';
import { SOCKET_BASE_URL } from '../utils/config';

const rtcConfig = {
  iceServers: [{ urls: 'stun:stun.l.google.com:19302' }]
};

const ExamRoom = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  
  const [exam, setExam] = useState(null);
  const [cameraEnabled, setCameraEnabled] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [timeLeft, setTimeLeft] = useState(0);
  const [answers, setAnswers] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [blockHash, setBlockHash] = useState('');
  
  const videoRef = useRef(null);
  const timerRef = useRef(null);
  const socketRef = useRef(null);
  const peerConnectionRef = useRef(null);

  useEffect(() => {
    const fetchExam = async () => {
      const data = await apiGet(`/api/exams/${id}`);
      if (data.success) {
        setExam(data.exam);
        setTimeLeft(data.exam.duration * 60);
      } else {
        navigate('/student/dashboard');
      }
    };
    fetchExam();
  }, [id, navigate]);

  useEffect(() => {
    if (!exam || submitted) return;

    // Connect to WebRTC & Socket signaling immediately when exam starts
    const startCameraAndWebRTC = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        setCameraEnabled(true);
        setCameraError('');
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }

        // Initialize Socket
        const socket = io(SOCKET_BASE_URL);
        socketRef.current = socket;

        socket.emit('join-exam-room', { examId: id, role: 'student', rollNo: user.id });

        // Initialize RTCPeerConnection
        const pc = new RTCPeerConnection(rtcConfig);
        peerConnectionRef.current = pc;

        // Add local stream tracks to PC
        stream.getTracks().forEach(track => pc.addTrack(track, stream));

        // When ICE candidates are generated, send them to the room
        pc.onicecandidate = (event) => {
          if (event.candidate) {
            socket.emit('webrtc-ice-candidate', {
              examId: id,
              candidate: event.candidate,
              fromRollNo: user.id
            });
          }
        };

        // When supervisor joins late and explicitly asks for streams
        socket.on('request-streams', async () => {
           console.log("Supervisor explicitly requested video transmission. Generating webRTC payload.");
           const currentOffer = await pc.createOffer();
           await pc.setLocalDescription(currentOffer);
           socket.emit('webrtc-offer', {
             examId: id,
             offer: currentOffer,
             rollNo: user.id,
             socketId: socket.id
           });
        });

        // Create an offer and send it to supervisors immediately (if they are already there)
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        
        socket.emit('webrtc-offer', {
          examId: id,
          offer: offer,
          rollNo: user.id,
          socketId: socket.id
        });

        // Listen for the supervisor's answer
        socket.on('webrtc-answer', async (data) => {
          if (pc.signalingState !== 'stable') {
            await pc.setRemoteDescription(new RTCSessionDescription(data.answer));
          }
        });

        // Listen for supervisor ICE candidates
        socket.on('webrtc-ice-candidate', async (data) => {
          if (data.candidate && data.fromRollNo !== user.id) {
            try {
              await pc.addIceCandidate(new RTCIceCandidate(data.candidate));
            } catch (e) {
              console.error('Error adding received ice candidate', e);
            }
          }
        });

      } catch (err) {
        setCameraError("Camera permission denied. Please allow camera access in your browser settings to proceed with the exam.");
      }
    };
    
    startCameraAndWebRTC();
    
    return () => {
      if (videoRef.current && videoRef.current.srcObject) {
         videoRef.current.srcObject.getTracks().forEach(t => t.stop());
      }
      if (peerConnectionRef.current) peerConnectionRef.current.close();
      if (socketRef.current) socketRef.current.disconnect();
    };
  }, [exam, submitted, id, user.id]);

  useEffect(() => {
    if (cameraEnabled && timeLeft > 0 && !submitted) {
      timerRef.current = setInterval(() => {
        setTimeLeft(prev => {
          if (prev <= 1) {
            clearInterval(timerRef.current);
            handleAutoSubmit();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(timerRef.current);
  }, [cameraEnabled, timeLeft, submitted]);

  const handleAutoSubmit = async () => {
    if (submitted) return;
    submitExam();
  };

  const getFormatTime = () => {
    const m = Math.floor(timeLeft / 60).toString().padStart(2, '0');
    const s = (timeLeft % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  const submitExam = async () => {
    setSubmitted(true);
    
    if (videoRef.current && videoRef.current.srcObject) {
      videoRef.current.srcObject.getTracks().forEach(t => t.stop());
    }
    if (peerConnectionRef.current) peerConnectionRef.current.close();
    
    // Notify room of submission
    if (socketRef.current) {
        socketRef.current.emit('student-submitted', { examId: id, rollNo: user.id });
        socketRef.current.disconnect();
    }

    try {
      const answerArray = exam.questions.map((q, idx) => answers[idx] ?? -1);
      
      const data = await apiPost('/api/submissions', {
        rollNo: user.id,
        examId: exam.id,
        answers: answerArray
      });

      if (data.success) {
        setBlockHash(data.block.hash);
      }
    } catch (err) {
      console.error(err);
    }
  };

  if (!exam) return <div className="p-6">Loading...</div>;

  // Blocking overlay if camera fails
  if (!cameraEnabled || cameraError) {
    return (
      <div className="flex justify-center mt-6">
        <div className="glass-panel text-center" style={{ maxWidth: '500px' }}>
          <Camera size={48} className="mx-auto text-accent-primary mb-4" />
          <h2 className="text-2xl mb-4">Initializing Proctoring</h2>
          {cameraError ? (
            <div className="alert alert-danger mb-4 text-left">
              <strong>Error:</strong> {cameraError}
            </div>
          ) : (
            <p className="text-secondary mb-6 text-warning">Requesting camera access globally to start exam transmission...</p>
          )}
          <button className="btn secondary w-full" onClick={() => window.location.reload()}>Retry Permission</button>
        </div>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="flex justify-center items-center" style={{ minHeight: '80vh' }}>
        <div className="glass-panel text-center" style={{ maxWidth: '600px' }}>
          <h2 className="text-3xl text-success mb-4">Exam Completed!</h2>
          <p className="mb-4">Your answers have been securely recorded on the blockchain.</p>
          <div className="p-4 mb-6" style={{ background: 'rgba(0,0,0,0.3)', borderRadius: '8px', wordBreak: 'break-all' }}>
            <p className="text-sm text-secondary mb-2">Submission Signature (SHA-256 Hash):</p>
            <p className="font-bold text-accent-primary">{blockHash || 'Generating...'}</p>
          </div>
          <button className="btn" onClick={() => navigate('/student/dashboard')}>Return to Dashboard</button>
        </div>
      </div>
    );
  }

  return (
    <div className="grid md:grid-cols-3 gap-6" style={{ gridTemplateColumns: 'minmax(0, 1fr) 300px' }}>
      <div className="glass-panel col-span-1" style={{ gridColumn: window.innerWidth > 768 ? '1 / 3' : '1' }}>
         <div className="flex justify-between items-center mb-6">
            <h1 className="text-2xl mb-0">{exam.title}</h1>
         </div>

         {exam.questions.map((q, qIndex) => (
           <div key={qIndex} className="mb-8 pl-4" style={{ borderLeft: '3px solid var(--accent-primary)'}}>
             <h3 className="text-lg font-medium mb-4">{qIndex + 1}. {q.text}</h3>
             <div className="flex flex-col gap-3">
               {q.options.map((opt, oIndex) => (
                 <label 
                   key={oIndex} 
                   style={{ 
                     display: 'flex', alignItems: 'center', gap: '0.75rem', 
                     padding: '0.75rem 1rem', background: 'rgba(255,255,255,0.05)', 
                     borderRadius: '8px', cursor: 'pointer', transition: 'background 0.2s'
                   }}
                   className={answers[qIndex] === oIndex ? 'bg-glass-hover' : ''}
                 >
                   <input 
                     type="radio" 
                     name={`question-${qIndex}`}
                     checked={answers[qIndex] === oIndex}
                     onChange={() => setAnswers({...answers, [qIndex]: oIndex})}
                   />
                   {opt}
                 </label>
               ))}
             </div>
           </div>
         ))}
         
         <div className="mt-8 flex justify-end">
            <button className="btn text-lg" onClick={submitExam}>Submit / End Exam</button>
         </div>
      </div>

      <div className="flex flex-col gap-6" style={{ position: 'sticky', top: '100px', alignSelf: 'start' }}>
        <div className="glass-panel text-center">
          <h3 className="text-sm text-secondary mb-2">Time Remaining</h3>
          <div className="text-3xl font-bold font-mono" style={{ color: timeLeft < 60 ? 'var(--danger)' : 'var(--text-primary)' }}>
            {getFormatTime()}
          </div>
        </div>
        
        <div className="glass-panel" style={{ padding: '1rem' }}>
          <h3 className="text-sm text-secondary mb-2 flex items-center gap-1 justify-center"><AlertCircle size={14}/> Live Proctoring</h3>
          <video 
            ref={videoRef} 
            autoPlay 
            muted 
            playsInline 
            className="camera-feed"
          ></video>
        </div>
      </div>
    </div>
  );
};

export default ExamRoom;
