import { Message, Chat } from '../config/db.js';
import { detectSentiment } from '../services/aiService.js';
import path from 'path';

export const getMessages = async (req, res) => {
  const { chatId } = req.params;

  try {
    const chat = await Chat.findById(chatId);
    if (!chat) {
      return res.status(404).json({ message: 'Chat not found' });
    }

    if (!chat.participants.includes(req.user._id)) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const messages = await Message.find({ chatId });
    // Sort by createdAt ascending (local DB or Mongo might return different orders)
    const sorted = messages.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    return res.json(sorted);
  } catch (error) {
    console.error('Get messages error:', error);
    return res.status(500).json({ message: 'Server error' });
  }
};

export const sendMessage = async (req, res) => {
  const { chatId, content, type } = req.body;

  try {
    const chat = await Chat.findById(chatId);
    if (!chat) {
      return res.status(404).json({ message: 'Chat not found' });
    }

    if (!chat.participants.includes(req.user._id)) {
      return res.status(403).json({ message: 'Access denied' });
    }

    // Auto-detect sentiment
    const sentiment = await detectSentiment(content || '');

    let attachmentUrl = '';
    let fileName = '';

    if (req.file) {
      // Set attachment path (local server upload)
      attachmentUrl = `/uploads/${req.file.filename}`;
      fileName = req.file.originalname;
    }

    const message = await Message.create({
      chatId,
      senderId: req.user._id,
      senderName: req.user.username,
      content: content || fileName,
      type: type || (req.file ? 'file' : 'text'),
      attachmentUrl,
      fileName,
      readBy: [req.user._id],
      sentiment
    });

    return res.status(201).json(message);
  } catch (error) {
    console.error('Send message error:', error);
    return res.status(500).json({ message: 'Server error' });
  }
};

export const markAsRead = async (req, res) => {
  const { chatId } = req.body;
  const userId = req.user._id;

  try {
    const messages = await Message.find({ chatId });
    
    // Find unread messages for this user and add their ID to readBy array
    for (const msg of messages) {
      if (!msg.readBy.includes(userId)) {
        msg.readBy.push(userId);
        await Message.findByIdAndUpdate(msg._id, { readBy: msg.readBy });
      }
    }

    return res.json({ message: 'Messages marked as read' });
  } catch (error) {
    console.error('Mark read error:', error);
    return res.status(500).json({ message: 'Server error' });
  }
};
