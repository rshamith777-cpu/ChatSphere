import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { localDb } from './jsonDb.js';

dotenv.config();

const useMongo = process.env.MONGODB_URI ? true : false;

export const connectDB = async () => {
  if (useMongo) {
    try {
      await mongoose.connect(process.env.MONGODB_URI);
      console.log('MongoDB connected successfully.');
    } catch (err) {
      console.error('MongoDB connection failed. Falling back to local JSON database.', err);
      process.env.USE_LOCAL_DB = 'true';
    }
  } else {
    console.log('No MONGODB_URI found in env. Running with local JSON database.');
    process.env.USE_LOCAL_DB = 'true';
  }
};

const getModel = (name, schemaDefinition) => {
  if (useMongo && process.env.USE_LOCAL_DB !== 'true') {
    // Return standard Mongoose model
    const schema = new mongoose.Schema(schemaDefinition, { timestamps: true });
    return mongoose.models[name] || mongoose.model(name, schema);
  } else {
    // Return our custom JSON model matching collection name
    const collectionName = name.toLowerCase() + 's';
    return localDb.createModel(collectionName);
  }
};

// Define Schemas for Mongoose (will only run if MONGODB_URI is provided)
export const User = getModel('User', {
  username: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  avatar: { type: String, default: '' },
  bio: { type: String, default: '' },
  status: { type: String, default: 'offline' }, // online, offline, busy, away
  lastSeen: { type: Date, default: Date.now }
});

export const Chat = getModel('Chat', {
  type: { type: String, enum: ['dm', 'group'], default: 'dm' },
  participants: [{ type: String }], // Array of User IDs
  name: { type: String, default: '' }, // For group chats
  avatar: { type: String, default: '' }, // For group chats
  admins: [{ type: String }], // Admin User IDs for groups
  createdBy: { type: String }
});

export const Message = getModel('Message', {
  chatId: { type: String, required: true },
  senderId: { type: String, required: true },
  senderName: { type: String, required: true },
  content: { type: String, required: true },
  type: { type: String, enum: ['text', 'image', 'file'], default: 'text' },
  attachmentUrl: { type: String, default: '' },
  fileName: { type: String, default: '' },
  readBy: [{ type: String }], // User IDs who read this
  sentiment: { type: String, default: 'neutral' } // positive, neutral, negative
});

export const Call = getModel('Call', {
  chatId: { type: String, required: true },
  initiator: { type: String, required: true },
  initiatorName: { type: String, required: true },
  participants: [{ type: String }],
  type: { type: String, enum: ['audio', 'video'], default: 'video' },
  startTime: { type: Date, default: Date.now },
  endTime: { type: Date },
  duration: { type: Number, default: 0 } // in seconds
});

export const Notification = getModel('Notification', {
  userId: { type: String, required: true },
  title: { type: String, required: true },
  body: { type: String, required: true },
  read: { type: Boolean, default: false }
});

export const AIInsight = getModel('AIInsight', {
  chatId: { type: String, required: true },
  userId: { type: String, required: true },
  summary: { type: String, default: '' },
  sentiment: { type: String, default: 'neutral' }
});

export const Task = getModel('Task', {
  chatId: { type: String, required: true }, // Scoped to a group chat or DM
  title: { type: String, required: true },
  description: { type: String, default: '' },
  stage: { type: String, enum: ['todo', 'in_progress', 'review', 'done'], default: 'todo' },
  assignedTo: [{ type: String }], // User IDs
  dueDate: { type: String, default: '' },
  priority: { type: String, enum: ['low', 'medium', 'high'], default: 'medium' }
});

export const Note = getModel('Note', {
  chatId: { type: String, required: true, unique: true },
  content: { type: String, default: '' },
  updatedBy: { type: String }, // User ID
  updatedByName: { type: String }
});

export const Poll = getModel('Poll', {
  chatId: { type: String, required: true },
  question: { type: String, required: true },
  options: [{
    text: { type: String, required: true },
    votes: [{ type: String }] // User IDs who voted for this option
  }],
  creatorId: { type: String, required: true },
  creatorName: { type: String, required: true },
  isClosed: { type: Boolean, default: false }
});
