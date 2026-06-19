import express from 'express';
import { getSummary, getSmartReplies, translate } from '../controllers/aiController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/summary/:chatId', protect, getSummary);
router.post('/smart-replies', protect, getSmartReplies);
router.post('/translate', protect, translate);

export default router;
