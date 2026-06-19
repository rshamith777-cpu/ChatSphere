import React, { createContext, useContext, useEffect, useState } from 'react';

// Custom Client-Side Mock Socket to bypass Socket.io network calls
class MockSocket {
  private listeners: { [event: string]: Array<(...args: any[]) => void> } = {};

  on(event: string, handler: (...args: any[]) => void) {
    if (!this.listeners[event]) this.listeners[event] = [];
    this.listeners[event].push(handler);
  }

  off(event: string, handler?: (...args: any[]) => void) {
    if (!this.listeners[event]) return;
    if (handler) {
      this.listeners[event] = this.listeners[event].filter(h => h !== handler);
    } else {
      delete this.listeners[event];
    }
  }

  emit(event: string, data?: any) {
    console.log(`[MockSocket] Emitted: "${event}"`, data);

    // 1. Setup connection
    if (event === 'setup') {
      setTimeout(() => {
        this.trigger('connect', null);
        // Return online list of mocked users
        this.trigger('online-users-list', ['alice-id', 'bob-id', 'gemini-id']);
      }, 100);
    }

    // 2. Messaging bot responses
    if (event === 'new-message') {
      const message = data;
      const chatId = message.chatId;
      const senderId = message.senderId;

      // Don't reply to bot messages
      if (senderId === 'alice-id' || senderId === 'bob-id' || senderId === 'gemini-id') return;

      const recipientId = chatId.startsWith('dm-') ? chatId.replace('dm-', '') : null;
      const isGroup = chatId === 'default-group-chat';

      if (recipientId === 'alice-id' || isGroup) {
        this.simulateBotReply(chatId, 'alice-id', 'Alice Smith', 
          `Thanks for the update! I've logged the message. Let's make sure the Kanban task details are updated accordingly.`
        );
      } else if (recipientId === 'gemini-id') {
        const lower = message.content.toLowerCase();
        let reply = "I am ready to help. You can trigger tasks or type 'help' to see what I can do.";
        if (lower.includes('help') || lower.includes('hello') || lower.includes('hi')) {
          reply = "Hello! I am the Gemini Productivity Assistant. I can help summarize messages, suggest quick replies, and coordinate tasks.";
        } else if (lower.includes('task') || lower.includes('todo') || lower.includes('board')) {
          reply = "You can manage project cards on the Kanban TaskBoard tab above. Changes persist locally.";
        } else if (lower.includes('note') || lower.includes('doc')) {
          reply = "To write guidelines or documentation, switch to the Shared Doc Notes tab above.";
        }
        this.simulateBotReply(chatId, 'gemini-id', 'Gemini Assistant', reply);
      }
    }

    // 3. WebRTC Call signaling simulations
    if (event === 'call-user') {
      // Simulate answer from bot after 2 seconds
      setTimeout(() => {
        this.trigger('call-accepted', {
          signal: { type: 'answer', sdp: 'mock-sdp-answer-data' }
        });
      }, 2000);
    }

    if (event === 'end-call') {
      setTimeout(() => {
        this.trigger('call-ended', null);
      }, 50);
    }

    // 4. Note sync events
    if (event === 'note-change') {
      setTimeout(() => {
        this.trigger('note-updated', { content: data.content, updatedByName: data.updatedByName });
      }, 50);
    }

    // 5. Tasks/Analytics refresh triggers
    if (event === 'task-update') {
      setTimeout(() => {
        this.trigger('tasks-refresh', null);
      }, 100);
    }

    if (event === 'analytics-update') {
      setTimeout(() => {
        this.trigger('analytics-refresh', null);
      }, 100);
    }
  }

  trigger(event: string, data: any) {
    if (this.listeners[event]) {
      this.listeners[event].forEach(h => h(data));
    }
  }

  private simulateBotReply(chatId: string, botId: string, botName: string, replyText: string) {
    // 1. Trigger typing indicator
    setTimeout(() => {
      this.trigger('typing', { chatId, username: botName });
    }, 1200);

    // 2. Send reply and stop typing indicator
    setTimeout(() => {
      this.trigger('stop-typing', { chatId, username: botName });
      
      // Dynamic import to avoid circular dependency at module load
      import('../utils/localStore').then(({ sendLocalMessage }) => {
        const replyMsg = sendLocalMessage(chatId, botId, botName, replyText, 'text');
        this.trigger('message-received', replyMsg);
        this.trigger('analytics-refresh', null);
      });
    }, 3200);
  }

  disconnect() {
    this.listeners = {};
    console.log('[MockSocket] Disconnected.');
  }
}

interface SocketContextType {
  socket: MockSocket | null;
  onlineUsers: string[];
  typingUsers: { [chatId: string]: string[] }; // chatId -> username[]
  isConnected: boolean;
}

const SocketContext = createContext<SocketContextType | undefined>(undefined);

export const useSocket = () => {
  const context = useContext(SocketContext);
  if (!context) throw new Error('useSocket must be used within a SocketProvider');
  return context;
};

export const SocketProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [socket, setSocket] = useState<MockSocket | null>(null);
  const [onlineUsers, setOnlineUsers] = useState<string[]>([]);
  const [typingUsers, setTypingUsers] = useState<{ [chatId: string]: string[] }>({});
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    if (!storedUser) return;
    
    const user = JSON.parse(storedUser);

    // Initialize mock socket connection
    const mockSocket = new MockSocket();
    setSocket(mockSocket);

    mockSocket.on('connect', () => {
      setIsConnected(true);
    });

    mockSocket.on('disconnect', () => {
      setIsConnected(false);
    });

    // Update online users list
    mockSocket.on('online-users-list', (usersList: string[]) => {
      setOnlineUsers(usersList);
    });

    mockSocket.on('user-status-changed', ({ userId, status }) => {
      setOnlineUsers((prev) => {
        if (status === 'online' && !prev.includes(userId)) {
          return [...prev, userId];
        }
        if (status === 'offline') {
          return prev.filter((id) => id !== userId);
        }
        return prev;
      });
    });

    // Handle typing events
    mockSocket.on('typing', ({ chatId, username }) => {
      setTypingUsers((prev) => {
        const list = prev[chatId] || [];
        if (!list.includes(username)) {
          return { ...prev, [chatId]: [...list, username] };
        }
        return prev;
      });
    });

    mockSocket.on('stop-typing', ({ chatId, username }) => {
      setTypingUsers((prev) => {
        const list = prev[chatId] || [];
        return { ...prev, [chatId]: list.filter((name) => name !== username) };
      });
    });

    // Connect trigger
    mockSocket.emit('setup', user);

    return () => {
      mockSocket.disconnect();
    };
  }, []);

  return (
    <SocketContext.Provider value={{ socket, onlineUsers, typingUsers, isConnected }}>
      {children}
    </SocketContext.Provider>
  );
};
