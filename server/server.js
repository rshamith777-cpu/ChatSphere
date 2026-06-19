import express from 'express';
import http from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

import { connectDB } from './config/db.js';
import { socketHandler } from './sockets/socketHandler.js';

import authRoutes from './routes/authRoutes.js';
import chatRoutes from './routes/chatRoutes.js';
import messageRoutes from './routes/messageRoutes.js';
import aiRoutes from './routes/aiRoutes.js';
import productivityRoutes from './routes/productivityRoutes.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const server = http.createServer(app);

// Initialize Socket.IO with CORS settings
const io = new Server(server, {
  pingTimeout: 60000,
  cors: {
    origin: '*', // For local development, allow all origins
    methods: ['GET', 'POST', 'PUT', 'DELETE']
  }
});

// Middlewares
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Static directory for file/image uploads
app.use('/uploads', express.static(path.join(__dirname, './uploads')));

// Mount API Routes
app.use('/api/auth', authRoutes);
app.use('/api/chats', chatRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/productivity', productivityRoutes);

// Root path diagnostic
app.get('/health', (req, res) => {
  res.json({
    status: 'online',
    database: process.env.USE_LOCAL_DB === 'true' ? 'local-json' : 'mongodb',
    timestamp: new Date().toISOString()
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    message: err.message || 'An internal server error occurred'
  });
});

// Start Server
const PORT = process.env.PORT || 5000;

const startServer = async () => {
  // Connect to DB
  await connectDB();

  // Attach Sockets
  socketHandler(io);

  server.listen(PORT, () => {
    console.log(`ChatSphere AI server running on port ${PORT}`);
  });
};

startServer();
