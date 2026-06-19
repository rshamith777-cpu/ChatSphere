import { Message, AIInsight } from '../config/db.js';
import * as aiService from '../services/aiService.js';

export const getSummary = async (req, res) => {
  const { chatId } = req.params;

  try {
    const messages = await Message.find({ chatId });
    if (messages.length === 0) {
      return res.json({ summary: 'No messages in this chat to summarize.' });
    }

    // Get the last 50 messages for context
    const recentMessages = messages
      .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
      .slice(-50);

    const summaryText = await aiService.summarizeMessages(recentMessages);

    // Save to AI Insights
    await AIInsight.create({
      chatId,
      userId: req.user._id,
      summary: summaryText,
      sentiment: 'neutral'
    });

    return res.json({ summary: summaryText });
  } catch (error) {
    console.error('AI summary controller error:', error);
    return res.status(500).json({ message: 'Failed to generate summary' });
  }
};

export const getSmartReplies = async (req, res) => {
  const { messageText } = req.body;

  try {
    if (!messageText) {
      return res.status(400).json({ message: 'messageText is required' });
    }

    const replies = await aiService.generateSmartReplies(messageText);
    return res.json(replies);
  } catch (error) {
    console.error('AI smart replies controller error:', error);
    return res.status(500).json({ message: 'Failed to generate smart replies' });
  }
};

export const translate = async (req, res) => {
  const { text, targetLang } = req.body;

  try {
    if (!text || !targetLang) {
      return res.status(400).json({ message: 'text and targetLang are required' });
    }

    const translatedText = await aiService.translateMessage(text, targetLang);
    return res.json({ translatedText });
  } catch (error) {
    console.error('AI translation controller error:', error);
    return res.status(500).json({ message: 'Failed to translate' });
  }
};
