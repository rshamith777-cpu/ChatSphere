import { User, Message, Call } from '../config/db.js';

// Map to track active sockets and their user IDs
const activeUsers = new Map(); // userId -> socketId

export const socketHandler = (io) => {
  io.on('connection', (socket) => {
    let currentUserId = null;

    // User logs in/connects and registers their presence
    socket.on('setup', async (user) => {
      if (!user || !user._id) return;
      currentUserId = user._id;
      
      // Map user ID to socket ID
      activeUsers.set(currentUserId, socket.id);
      socket.join(currentUserId);
      
      console.log(`User connected: ${user.username} (${currentUserId})`);

      // Update user status to online
      try {
        await User.findByIdAndUpdate(currentUserId, { status: 'online' });
        // Broadcast new status to all online clients
        socket.broadcast.emit('user-status-changed', {
          userId: currentUserId,
          status: 'online'
        });
      } catch (err) {
        console.error('Error updating presence on connect:', err);
      }

      // Send list of currently online users
      const onlineIds = Array.from(activeUsers.keys());
      socket.emit('online-users-list', onlineIds);
    });

    // Join a specific chat room
    socket.on('join-chat', (room) => {
      socket.join(room);
      console.log(`Socket ${socket.id} joined chat room: ${room}`);
    });

    // Typing Indicators
    socket.on('typing', ({ chatId, username }) => {
      socket.to(chatId).emit('typing', { chatId, username });
    });

    socket.on('stop-typing', ({ chatId }) => {
      socket.to(chatId).emit('stop-typing', { chatId });
    });

    // Message sending (real-time notification & delivery)
    socket.on('new-message', (newMessageReceived) => {
      const { chatId } = newMessageReceived;
      // Broadcast to all other sockets in the chat room
      socket.to(chatId).emit('message-received', newMessageReceived);
    });

    // Message read receipts
    socket.on('messages-read', ({ chatId, userId }) => {
      socket.to(chatId).emit('messages-read', { chatId, userId });
    });

    // ==================== WebRTC SIGNALING ====================
    
    // Initiate Call
    socket.on('call-user', async ({ userToCall, signalData, from, fromName, type, chatId }) => {
      const recipientSocketId = activeUsers.get(userToCall);
      
      // Create a Call record in the database
      let callRecordId = '';
      try {
        const call = await Call.create({
          chatId,
          initiator: from,
          initiatorName: fromName,
          participants: [from, userToCall],
          type,
          startTime: new Date().toISOString()
        });
        callRecordId = call._id;
      } catch (err) {
        console.error('Failed to create call log:', err);
      }

      if (recipientSocketId) {
        // Send call offer to recipient
        io.to(recipientSocketId).emit('incoming-call', {
          signal: signalData,
          from,
          fromName,
          type,
          chatId,
          callId: callRecordId
        });
      } else {
        // Recipient offline - notify initiator
        socket.emit('call-failed', { message: 'User is offline' });
      }
    });

    // Accept Call
    socket.on('answer-call', ({ to, signal, callId }) => {
      const initiatorSocketId = activeUsers.get(to);
      if (initiatorSocketId) {
        io.to(initiatorSocketId).emit('call-accepted', { signal });
      }
    });

    // ICE Candidate Exchange
    socket.on('ice-candidate', ({ to, candidate }) => {
      const targetSocketId = activeUsers.get(to);
      if (targetSocketId) {
        io.to(targetSocketId).emit('ice-candidate', { candidate });
      }
    });

    // End/Reject Call
    socket.on('end-call', async ({ to, callId, durationSeconds }) => {
      const targetSocketId = activeUsers.get(to);
      if (targetSocketId) {
        io.to(targetSocketId).emit('call-ended');
      }

      // Update call log duration and end time
      if (callId) {
        try {
          await Call.findByIdAndUpdate(callId, {
            endTime: new Date().toISOString(),
            duration: durationSeconds || 0
          });
        } catch (err) {
          console.error('Failed to update call end details:', err);
        }
      }
    });

    // ==================== COLLABORATIVE TABS SYNC ====================

    // Real-time Shared Note Rooms
    socket.on('join-note', (chatId) => {
      socket.join(`note-${chatId}`);
      console.log(`User joined note-room: note-${chatId}`);
    });

    socket.on('note-change', ({ chatId, content, updatedBy, updatedByName }) => {
      // Broadcast note edits to others in the same note room
      socket.to(`note-${chatId}`).emit('note-updated', { content, updatedBy, updatedByName });
    });

    // Kanban Tasks Updates
    socket.on('task-update', ({ chatId }) => {
      socket.to(chatId).emit('tasks-refresh');
    });

    // Polls Updates
    socket.on('poll-update', ({ chatId }) => {
      socket.to(chatId).emit('polls-refresh');
    });

    // Live Analytics triggers
    socket.on('analytics-update', ({ chatId }) => {
      socket.to(chatId).emit('analytics-refresh');
    });

    // Disconnect
    socket.on('disconnect', async () => {
      if (currentUserId) {
        activeUsers.delete(currentUserId);
        console.log(`User disconnected: ${currentUserId}`);

        // Set status to offline after a short delay (handles brief page reloads)
        setTimeout(async () => {
          // Verify user hasn't reconnected on a new socket
          if (!activeUsers.has(currentUserId)) {
            try {
              await User.findByIdAndUpdate(currentUserId, {
                status: 'offline',
                lastSeen: new Date().toISOString()
              });
              // Broadcast status change
              io.emit('user-status-changed', {
                userId: currentUserId,
                status: 'offline',
                lastSeen: new Date().toISOString()
              });
            } catch (err) {
              console.error('Error updating presence on disconnect:', err);
            }
          }
        }, 3000);
      }
    });
  });
};
