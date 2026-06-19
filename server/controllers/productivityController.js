import { Task, Note, Poll, Message, Call, User, Chat } from '../config/db.js';

// ==================== KANBAN TASKS ====================
export const getTasks = async (req, res) => {
  const { chatId } = req.params;
  try {
    const tasks = await Task.find({ chatId });
    return res.json(tasks);
  } catch (error) {
    console.error('Get tasks error:', error);
    return res.status(500).json({ message: 'Server error' });
  }
};

export const createTask = async (req, res) => {
  const { chatId, title, description, priority, dueDate, assignedTo } = req.body;
  try {
    const task = await Task.create({
      chatId,
      title,
      description: description || '',
      priority: priority || 'medium',
      stage: 'todo',
      dueDate: dueDate || '',
      assignedTo: assignedTo || []
    });
    return res.status(201).json(task);
  } catch (error) {
    console.error('Create task error:', error);
    return res.status(500).json({ message: 'Server error' });
  }
};

export const updateTaskStage = async (req, res) => {
  const { taskId } = req.params;
  const { stage, title, description, priority, assignedTo, dueDate } = req.body;
  try {
    const updated = await Task.findByIdAndUpdate(taskId, {
      stage,
      title,
      description,
      priority,
      assignedTo,
      dueDate
    }, { new: true });
    return res.json(updated);
  } catch (error) {
    console.error('Update task stage error:', error);
    return res.status(500).json({ message: 'Server error' });
  }
};

export const deleteTask = async (req, res) => {
  const { taskId } = req.params;
  try {
    await Task.deleteOne({ _id: taskId });
    return res.json({ message: 'Task deleted successfully' });
  } catch (error) {
    console.error('Delete task error:', error);
    return res.status(500).json({ message: 'Server error' });
  }
};

// ==================== SHARED NOTES ====================
export const getNote = async (req, res) => {
  const { chatId } = req.params;
  try {
    let note = await Note.findOne({ chatId });
    if (!note) {
      note = await Note.create({
        chatId,
        content: '# Collaborative Notes\n\nType here to collaborate in real-time with group members!',
        updatedBy: req.user._id,
        updatedByName: req.user.username
      });
    }
    return res.json(note);
  } catch (error) {
    console.error('Get note error:', error);
    return res.status(500).json({ message: 'Server error' });
  }
};

export const updateNote = async (req, res) => {
  const { chatId } = req.params;
  const { content } = req.body;
  try {
    const updated = await Note.updateOne(
      { chatId },
      { 
        content, 
        updatedBy: req.user._id, 
        updatedByName: req.user.username 
      }
    );
    return res.json({ message: 'Note updated successfully' });
  } catch (error) {
    console.error('Update note error:', error);
    return res.status(500).json({ message: 'Server error' });
  }
};

// ==================== POLLS ====================
export const getPolls = async (req, res) => {
  const { chatId } = req.params;
  try {
    const polls = await Poll.find({ chatId });
    return res.json(polls);
  } catch (error) {
    console.error('Get polls error:', error);
    return res.status(500).json({ message: 'Server error' });
  }
};

export const createPoll = async (req, res) => {
  const { chatId, question, options } = req.body;
  try {
    if (!question || !options || options.length < 2) {
      return res.status(400).json({ message: 'Question and at least 2 options are required' });
    }

    const formattedOptions = options.map(opt => ({
      text: opt,
      votes: []
    }));

    const poll = await Poll.create({
      chatId,
      question,
      options: formattedOptions,
      creatorId: req.user._id,
      creatorName: req.user.username,
      isClosed: false
    });
    return res.status(201).json(poll);
  } catch (error) {
    console.error('Create poll error:', error);
    return res.status(500).json({ message: 'Server error' });
  }
};

export const votePoll = async (req, res) => {
  const { pollId } = req.params;
  const { optionIndex } = req.body;
  const userId = req.user._id;

  try {
    const poll = await Poll.findById(pollId);
    if (!poll) {
      return res.status(404).json({ message: 'Poll not found' });
    }

    if (poll.isClosed) {
      return res.status(400).json({ message: 'Poll is closed' });
    }

    // Remove user's vote from all other options (single-choice poll)
    poll.options.forEach((opt) => {
      opt.votes = opt.votes.filter(id => id !== userId);
    });

    // Add user's vote to the selected option
    poll.options[optionIndex].votes.push(userId);

    await Poll.findByIdAndUpdate(pollId, { options: poll.options });
    return res.json(poll);
  } catch (error) {
    console.error('Vote poll error:', error);
    return res.status(500).json({ message: 'Server error' });
  }
};

export const closePoll = async (req, res) => {
  const { pollId } = req.params;
  try {
    const poll = await Poll.findById(pollId);
    if (!poll) {
      return res.status(404).json({ message: 'Poll not found' });
    }

    if (poll.creatorId !== req.user._id) {
      return res.status(403).json({ message: 'Only creator can close the poll' });
    }

    poll.isClosed = true;
    await Poll.findByIdAndUpdate(pollId, { isClosed: true });
    return res.json(poll);
  } catch (error) {
    console.error('Close poll error:', error);
    return res.status(500).json({ message: 'Server error' });
  }
};

// ==================== REAL-TIME ANALYTICS ====================
export const getAnalytics = async (req, res) => {
  const { chatId } = req.params;

  try {
    const messages = await Message.find({ chatId });
    const tasks = await Task.find({ chatId });
    const calls = await Call.find({ chatId });
    const chat = await Chat.findById(chatId);

    if (!chat) {
      return res.status(404).json({ message: 'Chat not found' });
    }

    // Message sentiment distribution
    let positive = 0;
    let neutral = 0;
    let negative = 0;

    messages.forEach(m => {
      if (m.sentiment === 'positive') positive++;
      else if (m.sentiment === 'negative') negative++;
      else neutral++;
    });

    // Message frequency by day/hour
    // For mock/analytics display, we can aggregate messages over the last 7 days
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const messageVolumeByDay = days.map(d => ({ name: d, count: 0 }));

    messages.forEach(m => {
      const dayName = days[new Date(m.createdAt).getDay()];
      const dayObj = messageVolumeByDay.find(d => d.name === dayName);
      if (dayObj) dayObj.count++;
    });

    // Task board stage counts
    const taskSummary = {
      todo: tasks.filter(t => t.stage === 'todo').length,
      in_progress: tasks.filter(t => t.stage === 'in_progress').length,
      review: tasks.filter(t => t.stage === 'review').length,
      done: tasks.filter(t => t.stage === 'done').length
    };

    // Call summaries
    const totalCallDuration = calls.reduce((acc, c) => acc + (c.duration || 0), 0);
    const audioCount = calls.filter(c => c.type === 'audio').length;
    const videoCount = calls.filter(c => c.type === 'video').length;

    return res.json({
      chatType: chat.type,
      totalMessages: messages.length,
      sentimentDistribution: { positive, neutral, negative },
      messageVolumeByDay,
      taskSummary,
      callSummary: {
        totalCalls: calls.length,
        audioCount,
        videoCount,
        totalDurationSeconds: totalCallDuration
      }
    });
  } catch (error) {
    console.error('Get analytics error:', error);
    return res.status(500).json({ message: 'Server error' });
  }
};
