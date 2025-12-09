import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import todosRouter from './routes/todos.js';

const PORT = process.env.PORT || 5000;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/todo';

const app = express();

// 미들웨어
app.use(cors()); // 모든 도메인에서의 요청 허용
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// MongoDB 연결
mongoose.connect(MONGODB_URI)
  .then(() => {
    console.log('연결성공');
  })
  .catch((error) => {
    console.error('MongoDB 연결 실패:', error);
    process.exit(1);
  });

// 라우터
app.use('/api/todos', todosRouter);

// 기본 라우트
app.get('/', (req, res) => {
  res.json({
    message: 'Todo Backend Server is running!',
    timestamp: new Date().toISOString(),
  });
});

// 서버 시작
app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});

