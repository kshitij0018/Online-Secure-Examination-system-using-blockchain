import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DB_FILE = path.join(__dirname, 'db.json');

const DEFAULT_USERS = [
  { id: 'prof_1', role: 'teacher', password: 'pass123', name: 'Professor 1' },
  { id: 'prof_2', role: 'teacher', password: 'pass123', name: 'Professor 2' },
  { id: 'stud_1', role: 'student', password: 'pass123', name: 'Student 1' },
  { id: 'stud_2', role: 'student', password: 'pass123', name: 'Student 2' },
  { id: 'stud_3', role: 'student', password: 'pass123', name: 'Student 3' }
];

export const readDB = () => {
  try {
    return JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
  } catch (error) {
    console.error("Error reading db.json", error);
    return { users: [], exams: [], blockchains: {} };
  }
};

export const writeDB = (data) => {
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf8');
};

export const initDB = () => {
  if (!fs.existsSync(DB_FILE)) {
    writeDB({ users: DEFAULT_USERS, exams: [], blockchains: {} });
    return;
  }

  const db = readDB();
  if (!Array.isArray(db.users) || db.users.length === 0) {
    writeDB({
      ...db,
      users: DEFAULT_USERS,
      exams: Array.isArray(db.exams) ? db.exams : [],
      blockchains: db.blockchains || {}
    });
  }
};
