// Simple UUID generator since we are client-side
const generateId = () => {
  return Math.random().toString(36).substring(2, 9) + '-' + Math.random().toString(36).substring(2, 9);
};

export interface UserProfile {
  _id: string;
  username: string;
  avatar: string;
  bio: string;
  status: string;
  email: string;
  password?: string;
}

export interface ChatChannel {
  _id: string;
  type: 'dm' | 'group';
  participants: UserProfile[];
  name?: string;
  avatar?: string;
  admins?: string[];
  createdBy?: string;
}

export interface Message {
  _id: string;
  chatId: string;
  senderId: string;
  senderName: string;
  content: string;
  type: 'text' | 'image' | 'file';
  attachmentUrl?: string;
  fileName?: string;
  readBy: string[];
  sentiment: string;
  createdAt: string;
}

export interface Task {
  _id: string;
  chatId: string;
  title: string;
  description: string;
  stage: 'todo' | 'in_progress' | 'review' | 'done';
  priority: 'low' | 'medium' | 'high';
  dueDate: string;
  assignedTo: string[];
}

export interface Note {
  chatId: string;
  content: string;
  updatedBy: string;
  updatedByName: string;
}

export interface CallLog {
  _id: string;
  chatId: string;
  initiator: string;
  initiatorName: string;
  participants: string[];
  type: 'audio' | 'video';
  startTime: string;
  endTime: string;
  duration: number; // in seconds
}

// Seed Users
const SEED_USERS: UserProfile[] = [
  {
    _id: 'alice-id',
    username: 'Alice Smith',
    email: 'alice@example.com',
    password: 'password123',
    avatar: 'https://api.dicebear.com/7.x/bottts/svg?seed=alice',
    bio: 'Lead UX Designer | Design Syndicate',
    status: 'online'
  },
  {
    _id: 'bob-id',
    username: 'Bob Chen',
    email: 'bob@example.com',
    password: 'password123',
    avatar: 'https://api.dicebear.com/7.x/bottts/svg?seed=bob',
    bio: 'Senior Backend Engineer',
    status: 'online'
  },
  {
    _id: 'gemini-id',
    username: 'Gemini Assistant',
    email: 'gemini@chatsphere.ai',
    avatar: 'https://api.dicebear.com/7.x/bottts/svg?seed=gemini',
    bio: 'Productivity AI Assistant',
    status: 'online'
  }
];

// LocalStore Keys
const KEYS = {
  USERS: 'chatsphere_users',
  CHATS: 'chatsphere_chats',
  MESSAGES: (chatId: string) => `chatsphere_messages_${chatId}`,
  TASKS: (chatId: string) => `chatsphere_tasks_${chatId}`,
  NOTES: (chatId: string) => `chatsphere_notes_${chatId}`,
  CALLS: 'chatsphere_calls'
};

// Initialize Storage with Seed Data if empty
export const initLocalStorage = (currentUser?: UserProfile) => {
  if (!localStorage.getItem(KEYS.USERS)) {
    localStorage.setItem(KEYS.USERS, JSON.stringify(SEED_USERS));
  }

  // If we have a current user, make sure they are in the users list
  if (currentUser) {
    const users = getLocalUsers();
    if (!users.some(u => u._id === currentUser._id)) {
      users.push(currentUser);
      localStorage.setItem(KEYS.USERS, JSON.stringify(users));
    }
  }

  // Seed default chats if empty
  if (!localStorage.getItem(KEYS.CHATS)) {
    const users = getLocalUsers();
    const alice = users.find(u => u._id === 'alice-id') || SEED_USERS[0];
    const bob = users.find(u => u._id === 'bob-id') || SEED_USERS[1];
    const gemini = users.find(u => u._id === 'gemini-id') || SEED_USERS[2];

    const defaultChats: ChatChannel[] = [];

    // 1. Group Chat
    const groupChat: ChatChannel = {
      _id: 'default-group-chat',
      type: 'group',
      name: 'Design Syndicate Group',
      avatar: 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=100&q=80',
      participants: currentUser ? [currentUser, alice, bob, gemini] : [alice, bob, gemini],
      admins: ['alice-id'],
      createdBy: 'alice-id'
    };
    defaultChats.push(groupChat);

    // 2. Direct Chat with Alice
    if (currentUser) {
      defaultChats.push({
        _id: 'dm-alice',
        type: 'dm',
        participants: [currentUser, alice]
      });
      defaultChats.push({
        _id: 'dm-gemini',
        type: 'dm',
        participants: [currentUser, gemini]
      });
    } else {
      defaultChats.push({
        _id: 'dm-alice-bob',
        type: 'dm',
        participants: [alice, bob]
      });
    }

    localStorage.setItem(KEYS.CHATS, JSON.stringify(defaultChats));

    // Seed Messages for Default Group Chat
    const groupMessages: Message[] = [
      {
        _id: generateId(),
        chatId: 'default-group-chat',
        senderId: 'alice-id',
        senderName: 'Alice Smith',
        content: 'Hi team! Welcome to the Design Syndicate project workspace. Let\'s use this board and notes to coordinate.',
        type: 'text',
        readBy: ['alice-id'],
        sentiment: 'positive',
        createdAt: new Date(Date.now() - 3600000 * 2).toISOString() // 2 hours ago
      },
      {
        _id: generateId(),
        chatId: 'default-group-chat',
        senderId: 'bob-id',
        senderName: 'Bob Chen',
        content: 'Hey Alice! Glad to be here. I\'ve just set up the backend server configuration. Let me know when you want to review.',
        type: 'text',
        readBy: ['alice-id', 'bob-id'],
        sentiment: 'neutral',
        createdAt: new Date(Date.now() - 3600000).toISOString() // 1 hour ago
      },
      {
        _id: generateId(),
        chatId: 'default-group-chat',
        senderId: 'gemini-id',
        senderName: 'Gemini Assistant',
        content: 'Hello! I am your Gemini productivity assistant. I can summarize discussions, suggest replies, and translate messages. Ask me anything by typing in the input box!',
        type: 'text',
        readBy: ['alice-id', 'bob-id'],
        sentiment: 'positive',
        createdAt: new Date(Date.now() - 1800000).toISOString() // 30 mins ago
      }
    ];
    localStorage.setItem(KEYS.MESSAGES('default-group-chat'), JSON.stringify(groupMessages));

    // Seed Tasks for Default Group Chat
    const defaultTasks: Task[] = [
      {
        _id: generateId(),
        chatId: 'default-group-chat',
        title: 'Draft landing page design wireframe',
        description: 'Create high-fidelity mockups for our landing page in Figma. Focus on responsive styling and glassmorphism elements.',
        stage: 'todo',
        priority: 'high',
        dueDate: new Date(Date.now() + 86400000 * 3).toISOString().split('T')[0], // 3 days from now
        assignedTo: ['alice-id']
      },
      {
        _id: generateId(),
        chatId: 'default-group-chat',
        title: 'Configure client project lint settings',
        description: 'Set up strict eslint and typescript compilation rules to ensure code consistency.',
        stage: 'in_progress',
        priority: 'medium',
        dueDate: new Date(Date.now() + 86400000).toISOString().split('T')[0], // 1 day from now
        assignedTo: ['bob-id']
      },
      {
        _id: generateId(),
        chatId: 'default-group-chat',
        title: 'Initial architecture pitch document',
        description: 'Review and compile the architecture proposal for client pitch.',
        stage: 'done',
        priority: 'low',
        dueDate: new Date(Date.now() - 86400000).toISOString().split('T')[0], // yesterday
        assignedTo: ['alice-id', 'bob-id']
      }
    ];
    localStorage.setItem(KEYS.TASKS('default-group-chat'), JSON.stringify(defaultTasks));

    // Seed Notes for Default Group Chat
    const defaultNote: Note = {
      chatId: 'default-group-chat',
      content: '# Design Syndicate Project Workspace\n\nWelcome to our shared documentation panel.\n\n## Core Guidelines\n* Use **Outfit** font for headings and **Inter** for descriptions.\n* Color theme: Slate base (`#0f172a`), Indigo actions (`#6366f1`), and Rose accents.\n* All check-ins should update the Kanban board.\n\n`Vite 8` is currently serving the client project.',
      updatedBy: 'alice-id',
      updatedByName: 'Alice Smith'
    };
    localStorage.setItem(KEYS.NOTES('default-group-chat'), JSON.stringify(defaultNote));
  }

  // Seed Calls if empty
  if (!localStorage.getItem(KEYS.CALLS)) {
    const defaultCalls: CallLog[] = [
      {
        _id: generateId(),
        chatId: 'default-group-chat',
        initiator: 'alice-id',
        initiatorName: 'Alice Smith',
        participants: ['alice-id', 'bob-id'],
        type: 'video',
        startTime: new Date(Date.now() - 3600000 * 5).toISOString(),
        endTime: new Date(Date.now() - 3600000 * 5 + 650000).toISOString(), // ~11 minutes duration
        duration: 650
      },
      {
        _id: generateId(),
        chatId: 'default-group-chat',
        initiator: 'bob-id',
        initiatorName: 'Bob Chen',
        participants: ['bob-id', 'alice-id'],
        type: 'audio',
        startTime: new Date(Date.now() - 3600000 * 2).toISOString(),
        endTime: new Date(Date.now() - 3600000 * 2 + 180000).toISOString(), // 3 mins duration
        duration: 180
      }
    ];
    localStorage.setItem(KEYS.CALLS, JSON.stringify(defaultCalls));
  }
};

// --- DATA ACCESS UTILITIES ---

// Users API
export const getLocalUsers = (): UserProfile[] => {
  return JSON.parse(localStorage.getItem(KEYS.USERS) || '[]');
};

export const registerLocalUser = (username: string, email: string, passwordHash: string): UserProfile => {
  const users = getLocalUsers();
  if (users.some(u => u.email === email)) {
    throw new Error('User already exists');
  }

  const newUser: UserProfile = {
    _id: generateId(),
    username,
    email,
    password: passwordHash, // stored simply for matching in local mock mode
    avatar: `https://api.dicebear.com/7.x/bottts/svg?seed=${username}`,
    bio: 'Hello! I am using ChatSphere AI.',
    status: 'online'
  };

  users.push(newUser);
  localStorage.setItem(KEYS.USERS, JSON.stringify(users));

  // Initialize workspace for them
  initLocalStorage(newUser);

  // Add them to default chats
  const chats = getLocalChats();
  const defaultGroup = chats.find(c => c._id === 'default-group-chat');
  if (defaultGroup && !defaultGroup.participants.some(p => p._id === newUser._id)) {
    defaultGroup.participants.push(newUser);
    localStorage.setItem(KEYS.CHATS, JSON.stringify(chats));
  }

  return newUser;
};

export const loginLocalUser = (email: string, passwordText: string): UserProfile => {
  const users = getLocalUsers();
  const user = users.find(u => u.email === email && u.password === passwordText);
  if (!user) {
    throw new Error('Invalid email or password');
  }
  user.status = 'online';
  localStorage.setItem(KEYS.USERS, JSON.stringify(users));
  return user;
};

// Chats API
export const getLocalChats = (): ChatChannel[] => {
  return JSON.parse(localStorage.getItem(KEYS.CHATS) || '[]');
};

export const createLocalChat = (type: 'dm' | 'group', arg: { recipientId?: string; name?: string; members?: string[]; createdBy?: string }): ChatChannel => {
  const chats = getLocalChats();
  const users = getLocalUsers();

  if (type === 'dm') {
    const recipient = users.find(u => u._id === arg.recipientId);
    const currentUser = JSON.parse(localStorage.getItem('user') || '{}');

    if (!recipient) throw new Error('Recipient not found');

    // Check if DM already exists
    const existing = chats.find(c => 
      c.type === 'dm' && 
      c.participants.some(p => p._id === currentUser._id) && 
      c.participants.some(p => p._id === recipient._id)
    );
    if (existing) return existing;

    const newChat: ChatChannel = {
      _id: generateId(),
      type: 'dm',
      participants: [currentUser, recipient]
    };
    chats.push(newChat);
    localStorage.setItem(KEYS.CHATS, JSON.stringify(chats));
    return newChat;
  } else {
    const currentUser = JSON.parse(localStorage.getItem('user') || '{}');
    const participantsList = [currentUser];
    (arg.members || []).forEach(id => {
      const u = users.find(userObj => userObj._id === id);
      if (u) participantsList.push(u);
    });

    const newChat: ChatChannel = {
      _id: generateId(),
      type: 'group',
      name: arg.name || 'Group Chat',
      avatar: 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=100&q=80',
      participants: participantsList,
      admins: [currentUser._id],
      createdBy: currentUser._id
    };
    chats.push(newChat);
    localStorage.setItem(KEYS.CHATS, JSON.stringify(chats));
    return newChat;
  }
};

// Messages API
export const getLocalMessages = (chatId: string): Message[] => {
  return JSON.parse(localStorage.getItem(KEYS.MESSAGES(chatId)) || '[]');
};

export const sendLocalMessage = (chatId: string, senderId: string, senderName: string, content: string, type: 'text' | 'image' | 'file' = 'text', fileDetails?: { url: string; name: string }): Message => {
  const messages = getLocalMessages(chatId);
  
  // Calculate a mock sentiment
  let sentiment = 'neutral';
  const posWords = ['good', 'great', 'awesome', 'yes', 'agree', 'perfect', 'glad', 'happy', 'cool', 'love', 'thanks', 'thank'];
  const negWords = ['bad', 'fail', 'error', 'no', 'disagree', 'sad', 'wrong', 'issue', 'problem', 'unfortunate', 'hate'];
  const lower = content.toLowerCase();
  
  if (posWords.some(w => lower.includes(w))) sentiment = 'positive';
  else if (negWords.some(w => lower.includes(w))) sentiment = 'negative';

  const newMessage: Message = {
    _id: generateId(),
    chatId,
    senderId,
    senderName,
    content,
    type,
    attachmentUrl: fileDetails?.url,
    fileName: fileDetails?.name,
    readBy: [senderId],
    sentiment,
    createdAt: new Date().toISOString()
  };

  messages.push(newMessage);
  localStorage.setItem(KEYS.MESSAGES(chatId), JSON.stringify(messages));
  return newMessage;
};

// Tasks API
export const getLocalTasks = (chatId: string): Task[] => {
  return JSON.parse(localStorage.getItem(KEYS.TASKS(chatId)) || '[]');
};

export const createLocalTask = (chatId: string, taskData: Omit<Task, '_id' | 'chatId' | 'stage'>): Task => {
  const tasks = getLocalTasks(chatId);
  const newTask: Task = {
    ...taskData,
    _id: generateId(),
    chatId,
    stage: 'todo'
  };
  tasks.push(newTask);
  localStorage.setItem(KEYS.TASKS(chatId), JSON.stringify(tasks));
  return newTask;
};

export const deleteLocalTask = (chatId: string, taskId: string): void => {
  const tasks = getLocalTasks(chatId);
  const filtered = tasks.filter(t => t._id !== taskId);
  localStorage.setItem(KEYS.TASKS(chatId), JSON.stringify(filtered));
};

export const updateLocalTaskStage = (chatId: string, taskId: string, stage: Task['stage']): Task => {
  const tasks = getLocalTasks(chatId);
  const taskIndex = tasks.findIndex(t => t._id === taskId);
  if (taskIndex === -1) throw new Error('Task not found');
  
  tasks[taskIndex].stage = stage;
  localStorage.setItem(KEYS.TASKS(chatId), JSON.stringify(tasks));
  return tasks[taskIndex];
};

// Notes API
export const getLocalNote = (chatId: string): Note => {
  const stored = localStorage.getItem(KEYS.NOTES(chatId));
  if (stored) return JSON.parse(stored);

  return {
    chatId,
    content: '# New Workspace Notes\n\nStart typing collaborative documentation here...',
    updatedBy: '',
    updatedByName: ''
  };
};

export const saveLocalNote = (chatId: string, content: string, userId: string, userName: string): Note => {
  const note: Note = {
    chatId,
    content,
    updatedBy: userId,
    updatedByName: userName
  };
  localStorage.setItem(KEYS.NOTES(chatId), JSON.stringify(note));
  return note;
};

// Call Logs API
export const getLocalCalls = (): CallLog[] => {
  return JSON.parse(localStorage.getItem(KEYS.CALLS) || '[]');
};

export const addLocalCall = (callLog: Omit<CallLog, '_id'>): CallLog => {
  const calls = getLocalCalls();
  const newCall: CallLog = {
    ...callLog,
    _id: generateId()
  };
  calls.push(newCall);
  localStorage.setItem(KEYS.CALLS, JSON.stringify(calls));
  return newCall;
};
