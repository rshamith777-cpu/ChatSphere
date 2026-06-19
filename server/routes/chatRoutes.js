import express from 'express';
import { createChat, getChats, addGroupMembers } from '../controllers/chatController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/', protect, createChat);
router.get('/', protect, getChats);
router.post('/add-members', protect, addGroupMembers);

export default router;
