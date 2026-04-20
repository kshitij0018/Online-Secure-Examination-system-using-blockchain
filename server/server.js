import express from 'express';
import cors from 'cors';
import { createServer } from 'http';
import { Server } from 'socket.io';
import { readDB, writeDB, initDB } from './db.js';
import { ensureGenesisBlock, addBlock, tamperBlock } from './blockchain.js';

initDB();

const app = express();
app.use(cors());
app.use(express.json());

const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: "*", 
    methods: ["GET", "POST"]
  }
});

const ensureSchema = (db) => {
  if (!db.blockchains) db.blockchains = {};
  return db;
};

// WebRTC & Logging Socket Architecture
io.on('connection', (socket) => {
  console.log('A user connected: ' + socket.id);

  socket.on('join-exam-room', ({ examId, role, rollNo }) => {
    const roomName = `exam_${examId}`;
    socket.join(roomName);
    console.log(`${role} ${rollNo || socket.id} joined room ${roomName}`);
  });

  socket.on('supervisor-joined', ({ examId }) => {
    console.log(`Supervisor joined exam_${examId}, requesting streams from students...`);
    // Broadcast completely to all students to push their local stream offers
    socket.to(`exam_${examId}`).emit('request-streams');
  });

  socket.on('webrtc-offer', (data) => {
    // data: { examId, offer, socketId (from), rollNo } 
    socket.to(`exam_${data.examId}`).emit('webrtc-offer', data);
  });

  socket.on('webrtc-answer', (data) => {
    // data: { examId, answer, toSocketId }
    io.to(data.toSocketId).emit('webrtc-answer', {
        answer: data.answer,
        fromSocketId: socket.id
    });
  });

  socket.on('webrtc-ice-candidate', (data) => {
    // data: { examId, candidate, toSocketId, fromRollNo, fromSocketId }
    if (data.toSocketId) {
        io.to(data.toSocketId).emit('webrtc-ice-candidate', data);
    } else {
        // Broadcast to everyone else if generic
        socket.to(`exam_${data.examId}`).emit('webrtc-ice-candidate', {
            candidate: data.candidate,
            fromRollNo: data.fromRollNo,
            fromSocketId: socket.id
        });
    }
  });

  socket.on('student-submitted', ({ examId, rollNo }) => {
    socket.to(`exam_${examId}`).emit('student-submitted-update', { rollNo });
  });

  socket.on('disconnect', () => {
    console.log('A user disconnected: ' + socket.id);
    socket.broadcast.emit('peer-disconnected', socket.id);
  });
});


// AUTH ENDPOINT
app.post('/api/login', (req, res) => {
  const { id, password } = req.body;
  const db = ensureSchema(readDB());
  const normalizedId = String(id || '').trim().toLowerCase();
  const normalizedPassword = String(password || '');
  const user = db.users.find(
    u => String(u.id).trim().toLowerCase() === normalizedId && String(u.password) === normalizedPassword
  );
  if (user) {
    res.json({ success: true, user: { id: user.id, role: user.role, name: user.name } });
  } else {
    res.status(401).json({ success: false, message: "Invalid credentials" });
  }
});

// GET EXAMS
app.get('/api/exams', (req, res) => {
  const db = ensureSchema(readDB());
  res.json({ success: true, exams: db.exams });
});

// GET SINGLE EXAM
app.get('/api/exams/:id', (req, res) => {
  const db = ensureSchema(readDB());
  const exam = db.exams.find(e => e.id === req.params.id);
  if (exam) {
    res.json({ success: true, exam });
  } else {
    res.status(404).json({ success: false, message: "Exam not found" });
  }
});

// CREATE EXAM (Teacher)
app.post('/api/exams', (req, res) => {
  const { title, subject, date, startTime, endTime, duration, questions } = req.body;
  let db = ensureSchema(readDB());
  const newExamId = `EXAM_${Date.now()}`;
  
  const newExam = {
    id: newExamId, title, subject, date, startTime, endTime, duration, questions, status: 'ACTIVE'
  };
  
  db.exams.push(newExam);
  db.blockchains[newExamId] = ensureGenesisBlock([], newExamId);
  writeDB(db);
  res.json({ success: true, exam: newExam });
});

// GET ALL BLOCKCHAINS
app.get('/api/blockchain', (req, res) => {
  const db = ensureSchema(readDB());
  res.json({ success: true, blockchains: db.blockchains });
});

// GET SPECIFIC BLOCKCHAIN
app.get('/api/blockchain/:examId', (req, res) => {
  const db = ensureSchema(readDB());
  const chain = db.blockchains[req.params.examId];
  if (chain) {
     res.json({ success: true, blockchain: chain });
  } else {
     res.status(404).json({ success: false, message: "Blockchain not found for this exam" });
  }
});

// SUBMIT EXAM (Student)
app.post('/api/submissions', (req, res) => {
  const { rollNo, examId, answers } = req.body;
  let db = ensureSchema(readDB());
  
  if (!db.blockchains[examId]) {
    db.blockchains[examId] = ensureGenesisBlock([], examId);
  }
  
  const newBlock = addBlock(db.blockchains[examId], { rollNo, examId, answers });
  writeDB(db);
  res.json({ success: true, block: newBlock });
});

// TAMPER BLOCK (Teacher Edit Answer)
app.post('/api/tamper', (req, res) => {
  const { examId, blockIndex, newAnswers } = req.body;
  let db = ensureSchema(readDB());
  
  const chain = db.blockchains[examId];
  if (!chain) return res.status(404).json({ success: false, message: "Exam blockchain not found" });
  
  const success = tamperBlock(chain, parseInt(blockIndex), newAnswers);
  if (success) {
    writeDB(db);
    res.json({ success: true, message: "Block tampered", blockchain: chain });
  } else {
    res.status(400).json({ success: false, message: "Invalid block index" });
  }
});

const PORT = 5000;
httpServer.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
