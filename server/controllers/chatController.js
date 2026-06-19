import { Chat, User } from '../config/db.js';

export const createChat = async (req, res) => {
  const { type, recipientId, name, avatar, members } = req.body;

  try {
    if (type === 'dm') {
      if (!recipientId) {
        return res.status(400).json({ message: 'Recipient ID is required for DM' });
      }

      // Check if DM already exists
      const existing = await Chat.findOne({
        type: 'dm',
        participants: { $all: [req.user._id, recipientId] }
      });

      if (existing) {
        return res.json(existing);
      }

      const newChat = await Chat.create({
        type: 'dm',
        participants: [req.user._id, recipientId],
        createdBy: req.user._id
      });
      return res.status(201).json(newChat);
    } 

    if (type === 'group') {
      if (!name) {
        return res.status(400).json({ message: 'Group name is required' });
      }

      const groupMembers = members || [];
      if (!groupMembers.includes(req.user._id)) {
        groupMembers.push(req.user._id);
      }

      const newGroup = await Chat.create({
        type: 'group',
        name,
        avatar: avatar || `https://api.dicebear.com/7.x/identicon/svg?seed=${encodeURIComponent(name)}`,
        participants: groupMembers,
        admins: [req.user._id],
        createdBy: req.user._id
      });

      return res.status(201).json(newGroup);
    }

    return res.status(400).json({ message: 'Invalid chat type' });
  } catch (error) {
    console.error('Create chat error:', error);
    return res.status(500).json({ message: 'Server error' });
  }
};

export const getChats = async (req, res) => {
  try {
    const userId = req.user._id;
    // Find all chats where the user is a participant
    const chats = await Chat.find({});
    const userChats = chats.filter(c => c.participants.includes(userId));

    // Populate user profiles for each participant
    const allUsers = await User.find({});
    const userMap = {};
    allUsers.forEach(u => {
      userMap[u._id] = {
        _id: u._id,
        username: u.username,
        avatar: u.avatar,
        status: u.status,
        bio: u.bio
      };
    });

    const populated = userChats.map(chat => {
      const populatedParticipants = chat.participants.map(pid => userMap[pid] || { _id: pid, username: 'Unknown User' });
      return {
        ...chat,
        participants: populatedParticipants
      };
    });

    return res.json(populated);
  } catch (error) {
    console.error('Get chats error:', error);
    return res.status(500).json({ message: 'Server error' });
  }
};

export const addGroupMembers = async (req, res) => {
  const { chatId, memberIds } = req.body;

  try {
    const chat = await Chat.findById(chatId);
    if (!chat) {
      return res.status(404).json({ message: 'Chat not found' });
    }

    if (chat.type !== 'group') {
      return res.status(400).json({ message: 'Not a group chat' });
    }

    // Verify requesting user is admin
    if (!chat.admins.includes(req.user._id)) {
      return res.status(403).json({ message: 'Only admins can add members' });
    }

    memberIds.forEach(id => {
      if (!chat.participants.includes(id)) {
        chat.participants.push(id);
      }
    });

    await Chat.findByIdAndUpdate(chatId, { participants: chat.participants });
    return res.json(chat);
  } catch (error) {
    console.error('Add group members error:', error);
    return res.status(500).json({ message: 'Server error' });
  }
};
