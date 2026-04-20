import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { io } from 'socket.io-client';
import { apiGet } from '../utils/api';
import { SOCKET_BASE_URL } from '../utils/config';

const rtcConfig = {
  iceServers: [{ urls: 'stun:stun.l.google.com:19302' }]
};

const TeacherSupervisorView = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [exam, setExam] = useState(null);
  
  const [activeStudents, setActiveStudents] = useState([]);
  
  const peersRef = useRef({});
  const socketRef = useRef(null);

  useEffect(() => {
    const fetchExam = async () => {
      try {
            const data = await apiGet(`/api/exams/${id}`);
        if (data.success) {
          setExam(data.exam);
        }
      } catch (err) {
        console.error(err);
      }
    };
    fetchExam();
  }, [id]);

  useEffect(() => {
   const socket = io(SOCKET_BASE_URL);
    socketRef.current = socket;

    socket.emit('join-exam-room', { examId: id, role: 'teacher' });
    
    // Explicitly ask students already in the room to beam their data!
    setTimeout(() => {
       socket.emit('supervisor-joined', { examId: id });
    }, 1000);

    socket.on('webrtc-offer', async (data) => {
       const { offer, rollNo, socketId } = data;
       
       // Drop any old stale connection instances mathematically avoiding glitches
       if (peersRef.current[socketId]) {
           peersRef.current[socketId].close();
       }
       
       const pc = new RTCPeerConnection(rtcConfig);
       peersRef.current[socketId] = pc;

       pc.ontrack = (event) => {
         const incomingStream = event.streams[0];
         console.log('Received Teacher feed for student: ', rollNo);
         setActiveStudents(prev => {
            const exists = prev.find(s => s.socketId === socketId);
            if (exists) {
                // Update stream object just in case it mutated
                return prev.map(s => s.socketId === socketId ? { ...s, stream: incomingStream } : s);
            }
            return [...prev, { rollNo, socketId, stream: incomingStream }];
         });
       };

       pc.onicecandidate = (event) => {
         if (event.candidate) {
           socket.emit('webrtc-ice-candidate', {
             examId: id,
             candidate: event.candidate,
             toSocketId: socketId,
             fromRollNo: 'Teacher'
           });
         }
       };

       await pc.setRemoteDescription(new RTCSessionDescription(offer));
       const answer = await pc.createAnswer();
       await pc.setLocalDescription(answer);

       socket.emit('webrtc-answer', {
         examId: id,
         answer,
         toSocketId: socketId
       });
    });

    socket.on('webrtc-ice-candidate', async (data) => {
       const { candidate, fromSocketId } = data;
       const pc = peersRef.current[fromSocketId];
       if (pc && candidate) {
          try {
             await pc.addIceCandidate(new RTCIceCandidate(candidate));
          } catch (e) {
             console.error("Error adding ice candidate", e);
          }
       }
    });

    socket.on('student-submitted-update', ({ rollNo }) => {
       setActiveStudents(prev => 
         prev.map(s => s.rollNo === rollNo ? { ...s, submitted: true } : s)
       );
    });

    socket.on('peer-disconnected', (socketId) => {
       if (peersRef.current[socketId]) {
          peersRef.current[socketId].close();
          delete peersRef.current[socketId];
       }
       setActiveStudents(prev => prev.filter(s => s.socketId !== socketId));
    });

    return () => {
      Object.keys(peersRef.current).forEach(key => peersRef.current[key].close());
      socket.disconnect();
    };
  }, [id]);

  const setVideoRef = (socketId, el, stream) => {
     if(el && stream) {
        el.srcObject = stream;
        // Make sure it automatically begins playback silently
        el.play().catch(e => console.error("Autoplay prevents execution:", e));
     }
  };

  if (!exam) return <div className="p-6">Loading Exam Details...</div>;

  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <button className="btn secondary" onClick={() => navigate('/teacher/exams/live')}>← Back</button>
        <h1 className="text-3xl mb-0">Supervisor View: {exam.title}</h1>
      </div>

      <div className="glass-panel mb-8 p-4 bg-glass-hover border-l-4" style={{ borderLeftColor: 'var(--accent-primary)' }}>
         <h2 className="text-xl mb-2">Passive Observer Node Active</h2>
         <p className="text-sm text-secondary">Subject: {exam.subject} | ID: {exam.id}</p>
         <p className="text-sm text-secondary mt-2 text-warning">
            WebRTC Engine Initialized. You are not broadcasting video. Gathering dynamic feeds from active students.
         </p>
      </div>

      <h2 className="text-2xl mb-4">Live Network Connections</h2>
      
      {activeStudents.length === 0 ? (
         <div className="glass-panel text-center py-10">
            <p className="text-secondary">Awaiting incoming student P2P connections.</p>
         </div>
      ) : (
         <div className="grid md:grid-cols-3 gap-6">
           {activeStudents.map((student) => (
              <div key={student.socketId} className="glass-panel text-center p-4" style={{ position: 'relative' }}>
                 {student.submitted && (
                    <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.8)', zIndex: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '1rem' }}>
                       <span className="text-success font-bold text-xl">Exam Submitted</span>
                    </div>
                 )}
                 <div className="flex justify-between items-center mb-2">
                    <span className="font-bold">Roll No: {student.rollNo}</span>
                 </div>
                 
                 <div style={{ width: '100%', aspectRatio: '16/9', backgroundColor: '#000', borderRadius: '8px', overflow: 'hidden' }}>
                    <video 
                      ref={el => setVideoRef(student.socketId, el, student.stream)}
                      autoPlay 
                      muted 
                      playsInline 
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    ></video>
                 </div>
              </div>
           ))}
         </div>
      )}
    </div>
  );
};

export default TeacherSupervisorView;
