import express from 'express';
import { protect } from '../middleware/authMiddleware.js';
import {
  getTasks,
  createTask,
  updateTaskStage,
  deleteTask,
  getNote,
  updateNote,
  getPolls,
  createPoll,
  votePoll,
  closePoll,
  getAnalytics
} from '../controllers/productivityController.js';

const router = express.Router();

// Task Routes
router.get('/tasks/:chatId', protect, getTasks);
router.post('/tasks', protect, createTask);
router.put('/tasks/:taskId', protect, updateTaskStage);
router.delete('/tasks/:taskId', protect, deleteTask);

// Notes Routes
router.get('/notes/:chatId', protect, getNote);
router.put('/notes/:chatId', protect, updateNote);

// Polls Routes
router.get('/polls/:chatId', protect, getPolls);
router.post('/polls', protect, createPoll);
router.post('/polls/vote/:pollId', protect, votePoll);
router.post('/polls/close/:pollId', protect, closePoll);

// Analytics Routes
router.get('/analytics/:chatId', protect, getAnalytics);

export default router;
