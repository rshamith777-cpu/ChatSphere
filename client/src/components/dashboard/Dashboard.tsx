import React, { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSocket } from '../../context/SocketContext';
import { useCall } from '../../context/CallContext';
import { TaskBoard } from './TaskBoard';
import { SharedNotes } from './SharedNotes';
import { AnalyticsDashboard } from './AnalyticsDashboard';
import { 
  MessageSquare, Video, Phone, Send, Image, File, Plus, 
  LogOut, Sparkles, Smile, Globe, Check,
  X, CheckSquare, FileText, BarChart3,
  Mic, MicOff, VideoOff, Monitor, PhoneOff, Users
} from 'lucide-react';
import { 
  initLocalStorage, 
  getLocalChats, 
  createLocalChat, 
  getLocalMessages, 
  sendLocalMessage, 
  getLocalUsers 
} from '../../utils/localStore';

interface UserProfile {
  _id: string;
  username: string;
  avatar: string;
  bio: string;
  status: string;
  email: string;
}

interface ChatChannel {
  _id: string;
  type: 'dm' | 'group';
  participants: UserProfile[];
  name?: string;
  avatar?: string;
  admins?: string[];
  createdBy?: string;
}

interface Message {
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

export const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const { socket, onlineUsers, typingUsers } = useSocket();
  const {
    callState, callType, callerName, myStream,
    isMuted, isCamOff, isScreenSharing, initiateCall,
    answerCall, declineCall, endCall, toggleMute, toggleCam,
    toggleScreenShare, localVideoRef, remoteVideoRef
  } = useCall();

  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [chats, setChats] = useState<ChatChannel[]>([]);
  const [activeChat, setActiveChat] = useState<ChatChannel | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [activeTab, setActiveTab] = useState<'chat' | 'tasks' | 'notes' | 'analytics'>('chat');
  
  // User list modal (start new chat)
  const [usersList, setUsersList] = useState<UserProfile[]>([]);
  const [showNewChatModal, setShowNewChatModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Group creation modal
  const [showGroupModal, setShowGroupModal] = useState(false);
  const [groupName, setGroupName] = useState('');
  const [selectedGroupMembers, setSelectedGroupMembers] = useState<string[]>([]);

  // AI Assistant States
  const [aiSummary, setAiSummary] = useState('');
  const [aiReplies, setAiReplies] = useState<string[]>([]);
  const [translateTarget, setTranslateTarget] = useState('es');
  const [translatedText, setTranslatedText] = useState('');
  const [summarizing, setSummarizing] = useState(false);

  // File attachments
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const token = localStorage.getItem('token');

  // Emoji helper
  const emojis = ['👍', '❤️', '😂', '😮', '😢', '🙏', '🔥', '🚀', '💡', '✅'];

  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    if (!storedUser || !token) {
      navigate('/login');
      return;
    }
    const user = JSON.parse(storedUser);
    setCurrentUser(user);
    initLocalStorage(user);
  }, [navigate]);

  const fetchChats = async () => {
    try {
      const data = getLocalChats();
      setChats(data);
    } catch (err) {
      console.error('Failed to load chats:', err);
    }
  };

  const fetchUsers = async () => {
    try {
      const data = getLocalUsers().filter(u => u._id !== currentUser?._id);
      setUsersList(data);
    } catch (err) {
      console.error('Failed to load users:', err);
    }
  };

  useEffect(() => {
    if (token) {
      fetchChats();
      fetchUsers();
    }
  }, [token, currentUser]);

  // Load chat messages when active chat changes
  useEffect(() => {
    if (!activeChat) return;

    const fetchMessages = () => {
      try {
        const data = getLocalMessages(activeChat._id);
        setMessages(data);
        // Scroll to bottom
        setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
      } catch (err) {
        console.error('Failed to load messages:', err);
      }
    };

    fetchMessages();
    setActiveTab('chat');
    setAiSummary('');
    setAiReplies([]);
    setTranslatedText('');

    if (socket) {
      socket.emit('join-chat', activeChat._id);
      
      // Mark messages as read in local storage
      const localMsgs = getLocalMessages(activeChat._id);
      const updated = localMsgs.map(m => {
        if (currentUser && !m.readBy.includes(currentUser._id)) {
          return { ...m, readBy: [...m.readBy, currentUser._id] };
        }
        return m;
      });
      localStorage.setItem(`chatsphere_messages_${activeChat._id}`, JSON.stringify(updated));
      setMessages(updated);

      socket.emit('messages-read', { chatId: activeChat._id, userId: currentUser?._id });
    }
  }, [activeChat, socket, currentUser]);

  // Socket event listener for real-time messages
  useEffect(() => {
    if (!socket) return;

    socket.on('message-received', (message: Message) => {
      if (activeChat && message.chatId === activeChat._id) {
        setMessages((prev) => [...prev, message]);
        setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 50);

        // Mark as read
        socket.emit('messages-read', { chatId: activeChat._id, userId: currentUser?._id });
        
        // Fetch smart replies for this new message if sender is not current user
        if (message.senderId !== currentUser?._id) {
          fetchSmartReplies(message.content);
        }
      } else {
        // Increment badge or show live notification (simulated for simplicity)
        fetchChats();
      }
    });

    socket.on('messages-read', ({ chatId, userId }) => {
      if (activeChat && chatId === activeChat._id) {
        setMessages((prev) => 
          prev.map(m => !m.readBy.includes(userId) ? { ...m, readBy: [...m.readBy, userId] } : m)
        );
      }
    });

    return () => {
      socket.off('message-received');
      socket.off('messages-read');
    };
  }, [socket, activeChat, currentUser]);

  // Typing indicators timer trigger
  const [typing, setTyping] = useState(false);
  const typingTimeoutRef = useRef<any>(null);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInputText(e.target.value);
    
    if (!socket || !activeChat || !currentUser) return;

    if (!typing) {
      setTyping(true);
      socket.emit('typing', { chatId: activeChat._id, username: currentUser.username });
    }

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    typingTimeoutRef.current = setTimeout(() => {
      socket.emit('stop-typing', { chatId: activeChat._id });
      setTyping(false);
    }, 2000);
  };

  // 1. Send Message
  const handleSendMessage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!inputText && !selectedFile) return;

    try {
      let type: 'text' | 'image' | 'file' = 'text';
      let fileDetails;

      if (selectedFile) {
        type = selectedFile.type.startsWith('image/') ? 'image' : 'file';
        const mockUrl = URL.createObjectURL(selectedFile);
        fileDetails = {
          url: mockUrl,
          name: selectedFile.name
        };
      }

      if (!activeChat || !currentUser) return;

      const data = sendLocalMessage(
        activeChat._id,
        currentUser._id,
        currentUser.username,
        inputText,
        type,
        fileDetails
      );

      setMessages((prev) => [...prev, data]);
      setInputText('');
      setSelectedFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';

      // Broadcast over sockets
      socket?.emit('new-message', data);
      socket?.emit('analytics-update', { chatId: activeChat?._id });
      
      // Stop typing
      socket?.emit('stop-typing', { chatId: activeChat?._id });
      setTyping(false);
      
      setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 50);
    } catch (err) {
      console.error('Failed to send message:', err);
    }
  };

  // Start direct chat
  const handleStartDirectChat = async (recipient: UserProfile) => {
    try {
      const data = createLocalChat('dm', { recipientId: recipient._id });
      setShowNewChatModal(false);
      fetchChats();
      
      // Set dynamic recipient name for visual lookup
      const populatedChat: ChatChannel = {
        ...data,
        participants: [currentUser!, recipient]
      };
      setActiveChat(populatedChat);
    } catch (err) {
      console.error('Error starting direct chat:', err);
    }
  };

  // Start group chat
  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!groupName || selectedGroupMembers.length === 0) return;

    try {
      const data = createLocalChat('group', {
        name: groupName,
        members: selectedGroupMembers
      });
      setShowGroupModal(false);
      setGroupName('');
      setSelectedGroupMembers([]);
      fetchChats();
      setActiveChat(data);
    } catch (err) {
      console.error('Error creating group chat:', err);
    }
  };

  // AI assistant summarizer trigger
  const handleGenerateSummary = async () => {
    if (!activeChat) return;
    setSummarizing(true);
    try {
      const chatMessages = getLocalMessages(activeChat._id);
      if (chatMessages.length === 0) {
        setAiSummary("No message history available to summarize.");
        return;
      }
      const senders = Array.from(new Set(chatMessages.map(m => m.senderName)));
      const summary = `Discussion summary: Senders (${senders.join(', ')}) discussed recent project status. Key sentiments were mostly positive. There are ${chatMessages.length} total messages in the history.`;
      setAiSummary(summary);
    } catch (err) {
      console.error(err);
      setAiSummary('Failed to generate unread message summary.');
    } finally {
      setSummarizing(false);
    }
  };

  // AI smart replies trigger
  const fetchSmartReplies = async (msgText: string) => {
    try {
      const lower = msgText.toLowerCase();
      let replies = ["Thanks for the info!", "Sounds good.", "Let me check that."];
      if (lower.includes('deadline') || lower.includes('date') || lower.includes('when')) {
        replies = ["Friday works best.", "I will update the task due date.", "Let's check the board."];
      } else if (lower.includes('figma') || lower.includes('design') || lower.includes('ui')) {
        replies = ["Checking wireframes.", "Looks great!", "Let's review during call."];
      }
      setAiReplies(replies);
    } catch (err) {
      console.error(err);
    }
  };

  // AI translator trigger
  const handleTranslateText = async (text: string) => {
    try {
      const dict: any = {
        es: "Spanish translation: " + text.replace(/hello/gi, 'hola').replace(/thanks/gi, 'gracias').replace(/good/gi, 'bueno'),
        fr: "French translation: " + text.replace(/hello/gi, 'bonjour').replace(/thanks/gi, 'merci').replace(/good/gi, 'bon'),
        de: "German translation: " + text.replace(/hello/gi, 'hallo').replace(/thanks/gi, 'danke').replace(/good/gi, 'gut'),
        ja: "Japanese translation: " + text.replace(/hello/gi, 'Konnichiwa').replace(/thanks/gi, 'Arigatou'),
        zh: "Chinese translation: " + text.replace(/hello/gi, 'Nǐ hǎo').replace(/thanks/gi, 'Xièxiè')
      };
      setTranslatedText(dict[translateTarget] || `[${translateTarget.toUpperCase()}] ${text}`);
    } catch (err) {
      console.error(err);
    }
  };

  // Logout handler
  const handleLogout = () => {
    localStorage.removeItem('user');
    localStorage.removeItem('token');
    window.location.href = '/';
  };

  // Chat display helpers
  const getChatDetails = (chat: ChatChannel) => {
    if (chat.type === 'group') {
      return {
        name: chat.name || 'Group Chat',
        avatar: chat.avatar || '',
        isOnline: false
      };
    }
    const otherParticipant = chat.participants.find(p => p._id !== currentUser?._id);
    return {
      name: otherParticipant?.username || 'Direct Chat',
      avatar: otherParticipant?.avatar || '',
      isOnline: otherParticipant ? onlineUsers.includes(otherParticipant._id) : false
    };
  };

  // Filter users based on query
  const filteredUsers = usersList.filter(u => 
    u.username.toLowerCase().includes(searchQuery.toLowerCase()) ||
    u.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="h-screen w-screen flex bg-[#0f172a] text-slate-100 overflow-hidden relative font-sans">
      
      {/* 1. SIDEBAR COLUMN */}
      <div className="w-80 border-r border-slate-900 bg-[#0c1222] flex flex-col flex-shrink-0 h-full">
        {/* Sidebar Header */}
        <div className="h-16 px-4 flex items-center justify-between border-b border-slate-900">
          <div className="flex items-center space-x-2.5">
            <div className="w-8.5 h-8.5 rounded-lg bg-gradient-to-tr from-indigo-500 to-purple-600 flex items-center justify-center">
              <MessageSquare className="w-4 h-4 text-white" />
            </div>
            <span className="font-bold text-sm tracking-tight text-white">ChatSphere</span>
          </div>
          <div className="flex space-x-2">
            <button 
              onClick={() => setShowNewChatModal(true)}
              className="p-2 bg-slate-800/60 hover:bg-slate-800 text-slate-300 hover:text-white rounded-lg transition-all"
              title="New DM"
            >
              <Plus className="w-4 h-4" />
            </button>
            <button 
              onClick={() => setShowGroupModal(true)}
              className="p-2 bg-slate-800/60 hover:bg-slate-800 text-slate-300 hover:text-white rounded-lg transition-all"
              title="New Group"
            >
              <Users className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Chats Channel Threads */}
        <div className="flex-1 overflow-y-auto p-3 space-y-4">
          <div>
            <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider px-2 mb-2">Conversations</div>
            {chats.length === 0 ? (
              <div className="text-[11px] text-slate-600 px-2 italic">No active chats. Start a new DM above!</div>
            ) : (
              <div className="space-y-1">
                {chats.map(chat => {
                  const details = getChatDetails(chat);
                  const isSelected = activeChat?._id === chat._id;
                  return (
                    <div
                      key={chat._id}
                      onClick={() => setActiveChat(chat)}
                      className={`flex items-center justify-between p-2.5 rounded-xl cursor-pointer transition-all ${isSelected ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/15' : 'hover:bg-slate-800/40 text-slate-400 hover:text-slate-200'}`}
                    >
                      <div className="flex items-center space-x-3">
                        <div className="relative flex-shrink-0">
                          <img 
                            src={details.avatar} 
                            alt={details.name} 
                            className="w-9 h-9 rounded-xl object-cover bg-slate-800" 
                          />
                          {details.isOnline && (
                            <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-[#0c1222] online-pulse" />
                          )}
                        </div>
                        <div className="text-sm font-bold truncate max-w-[130px]">{details.name}</div>
                      </div>
                      
                      {chat.type === 'group' && (
                        <span className="text-[9px] px-1.5 py-0.5 rounded-md bg-indigo-550/15 text-indigo-400 font-bold uppercase">
                          Group
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Active Chat scoped tabs */}
          {activeChat && (
            <div>
              <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider px-2 mb-2">Workspace Tabs</div>
              <div className="space-y-1">
                <button
                  onClick={() => setActiveTab('chat')}
                  className={`w-full flex items-center space-x-2.5 p-2 rounded-xl text-xs font-semibold ${activeTab === 'chat' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/20'}`}
                >
                  <MessageSquare className="w-4 h-4 text-indigo-400" />
                  <span>Smart Chat Room</span>
                </button>
                
                {activeChat.type === 'group' && (
                  <>
                    <button
                      onClick={() => setActiveTab('tasks')}
                      className={`w-full flex items-center space-x-2.5 p-2 rounded-xl text-xs font-semibold ${activeTab === 'tasks' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/20'}`}
                    >
                      <CheckSquare className="w-4 h-4 text-purple-400" />
                      <span>Kanban TaskBoard</span>
                    </button>
                    
                    <button
                      onClick={() => setActiveTab('notes')}
                      className={`w-full flex items-center space-x-2.5 p-2 rounded-xl text-xs font-semibold ${activeTab === 'notes' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/20'}`}
                    >
                      <FileText className="w-4 h-4 text-cyan-400" />
                      <span>Shared Doc Notes</span>
                    </button>
                  </>
                )}

                <button
                  onClick={() => setActiveTab('analytics')}
                  className={`w-full flex items-center space-x-2.5 p-2 rounded-xl text-xs font-semibold ${activeTab === 'analytics' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/20'}`}
                >
                  <BarChart3 className="w-4 h-4 text-emerald-400" />
                  <span>Room Insights</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Sidebar Footer Profile */}
        <div className="h-16 px-4 bg-[#0a0f1d] border-t border-slate-900 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center space-x-2.5">
            <img 
              src={currentUser?.avatar} 
              alt={currentUser?.username} 
              className="w-9 h-9 rounded-xl object-cover bg-slate-800" 
            />
            <div className="text-left">
              <div className="text-xs font-bold text-slate-200 leading-snug">{currentUser?.username}</div>
              <div className="text-[9px] text-slate-500 font-semibold truncate max-w-[120px]">{currentUser?.bio}</div>
            </div>
          </div>
          <button 
            onClick={handleLogout}
            className="p-2 hover:bg-slate-800/60 rounded-lg text-slate-400 hover:text-rose-400 transition-colors"
            title="Log Out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 2. MAIN WINDOW COLUMN */}
      <div className="flex-1 flex flex-col h-full bg-[#0f172a]">
        
        {/* If no chat is active */}
        {!activeChat ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-8 bg-[#0f172a] relative">
            <div className="absolute top-[30%] left-[20%] w-[350px] h-[350px] bg-indigo-950/15 rounded-full blur-[90px] pointer-events-none" />
            <div className="w-16 h-16 rounded-2xl bg-indigo-500/10 flex items-center justify-center text-indigo-400 mb-6">
              <MessageSquare className="w-8 h-8" />
            </div>
            <h2 className="text-2xl font-extrabold text-white mb-2">Welcome to ChatSphere Workspace</h2>
            <p className="text-slate-400 max-w-sm text-sm leading-relaxed mb-6">
              Create a group or select a contact thread from the sidebar to start intelligent collaboration and calls.
            </p>
            <button
              onClick={() => setShowNewChatModal(true)}
              className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl shadow-lg font-bold text-xs transition-all"
            >
              Start conversation
            </button>
          </div>
        ) : (
          <>
            {/* Active Workspace tabs rendering */}
            {activeTab === 'tasks' && (
              <TaskBoard chatId={activeChat._id} users={activeChat.participants} />
            )}
            
            {activeTab === 'notes' && (
              <SharedNotes chatId={activeChat._id} />
            )}
            
            {activeTab === 'analytics' && (
              <AnalyticsDashboard chatId={activeChat._id} />
            )}

            {/* Default Smart Chat View */}
            {activeTab === 'chat' && (
              <div className="flex-1 flex h-full overflow-hidden">
                {/* Chat Message Flow + Inputs */}
                <div className="flex-1 flex flex-col h-full border-r border-slate-900">
                  {/* Chat header */}
                  <div className="h-16 px-6 border-b border-slate-900 bg-[#0c1222]/30 flex items-center justify-between flex-shrink-0">
                    <div className="flex items-center space-x-3">
                      <img 
                        src={getChatDetails(activeChat).avatar} 
                        alt={getChatDetails(activeChat).name} 
                        className="w-9 h-9 rounded-xl object-cover bg-slate-800" 
                      />
                      <div>
                        <div className="text-sm font-bold text-white leading-snug">{getChatDetails(activeChat).name}</div>
                        {activeChat.type === 'dm' ? (
                          <div className="text-[10px] text-slate-500 font-semibold flex items-center">
                            <span className={`w-1.5 h-1.5 rounded-full mr-1 ${getChatDetails(activeChat).isOnline ? 'bg-emerald-500' : 'bg-slate-600'}`} />
                            {getChatDetails(activeChat).isOnline ? 'Online' : 'Offline'}
                          </div>
                        ) : (
                          <div className="text-[10px] text-slate-500 font-semibold">
                            {activeChat.participants.length} members
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Calling features */}
                    <div className="flex items-center space-x-2">
                      <button 
                        onClick={() => {
                          const other = activeChat.participants.find(p => p._id !== currentUser?._id);
                          if (other) initiateCall(other._id, other.username, 'audio', activeChat._id);
                        }}
                        className="p-2 bg-slate-800/50 hover:bg-slate-800 text-slate-300 hover:text-white rounded-lg transition-all"
                        title="Voice Call"
                      >
                        <Phone className="w-4 h-4" />
                      </button>
                      <button 
                        onClick={() => {
                          const other = activeChat.participants.find(p => p._id !== currentUser?._id);
                          if (other) initiateCall(other._id, other.username, 'video', activeChat._id);
                        }}
                        className="p-2 bg-slate-800/50 hover:bg-slate-800 text-slate-300 hover:text-white rounded-lg transition-all"
                        title="Video Call"
                      >
                        <Video className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Messages container list */}
                  <div className="flex-1 overflow-y-auto p-6 space-y-4">
                    {messages.length === 0 ? (
                      <div className="h-full flex flex-col items-center justify-center text-center">
                        <MessageSquare className="w-8 h-8 text-slate-700 mb-2" />
                        <span className="text-xs text-slate-600 italic">No messages sent yet. Start the conversation!</span>
                      </div>
                    ) : (
                      messages.map((msg) => {
                        const isMe = msg.senderId === currentUser?._id;
                        
                        // Sentiment colors mapping
                        const sentimentColors: any = {
                          positive: 'border-emerald-500/30 text-emerald-400 bg-emerald-500/5',
                          negative: 'border-rose-500/30 text-rose-400 bg-rose-500/5',
                          neutral: 'border-slate-800 text-slate-400 bg-slate-800/20'
                        };

                        return (
                          <div key={msg._id} className={`flex items-start gap-3 ${isMe ? 'justify-end' : ''}`}>
                            {!isMe && (
                              <div className="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center text-xs font-bold text-white uppercase flex-shrink-0">
                                {msg.senderName.substring(0, 2)}
                              </div>
                            )}

                            <div className="space-y-1 max-w-[70%]">
                              {/* Sender name badge */}
                              {!isMe && (
                                <div className="text-[10px] font-bold text-slate-400">{msg.senderName}</div>
                              )}
                              
                              <div className={`p-3 rounded-2xl relative border ${isMe ? 'bg-indigo-600 border-indigo-500 text-white rounded-tr-none' : 'bg-slate-900/60 border-slate-800 text-slate-200 rounded-tl-none'}`}>
                                {msg.type === 'text' && (
                                  <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                                )}

                                {msg.type === 'image' && (
                                   <div className="rounded-xl overflow-hidden max-w-sm">
                                     <img 
                                       src={msg.attachmentUrl?.startsWith('blob:') || msg.attachmentUrl?.startsWith('data:') || msg.attachmentUrl?.startsWith('http') ? msg.attachmentUrl : `http://localhost:5000${msg.attachmentUrl}`} 
                                       alt="attachment" 
                                       className="w-full h-auto object-cover max-h-60" 
                                     />
                                     {msg.content && <p className="text-xs text-slate-400 mt-2">{msg.content}</p>}
                                   </div>
                                 )}

                                 {msg.type === 'file' && (
                                   <a 
                                     href={msg.attachmentUrl?.startsWith('blob:') || msg.attachmentUrl?.startsWith('data:') || msg.attachmentUrl?.startsWith('http') ? msg.attachmentUrl : `http://localhost:5000${msg.attachmentUrl}`} 
                                     target="_blank" 
                                     rel="noopener noreferrer" 
                                     className="flex items-center space-x-2.5 p-2 rounded-xl bg-slate-950/40 hover:bg-slate-950/80 border border-slate-800/40 transition-colors text-xs text-indigo-300"
                                   >
                                     <File className="w-4 h-4" />
                                     <span className="truncate max-w-[150px]">{msg.fileName}</span>
                                   </a>
                                 )}

                                {/* Hover trigger inline translation dropdown */}
                                <button
                                  onClick={() => handleTranslateText(msg.content)}
                                  className="absolute -bottom-2 -left-2 p-1 rounded-full bg-slate-900 border border-slate-800 text-[10px] text-slate-500 hover:text-indigo-400 opacity-0 hover:opacity-100 focus:opacity-100 transition-opacity"
                                  title="Translate inline"
                                >
                                  <Globe className="w-3 h-3" />
                                </button>
                              </div>
                              
                              <div className="flex items-center space-x-2.5 justify-end px-1 text-[9px] text-slate-500 font-semibold font-mono">
                                <span>{new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                                
                                {/* Read indicators */}
                                {isMe && (
                                  <span>
                                    {msg.readBy.length > 1 ? (
                                      <Check className="w-3.5 h-3.5 text-indigo-400" />
                                    ) : (
                                      <Check className="w-3.5 h-3.5 text-slate-600" />
                                    )}
                                  </span>
                                )}

                                {/* Sentiment status tag badge */}
                                {msg.sentiment && (
                                  <span className={`px-1.5 py-0.5 rounded border text-[8px] uppercase tracking-wider font-extrabold ${sentimentColors[msg.sentiment]}`}>
                                    {msg.sentiment}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })
                    )}
                    <div ref={messagesEndRef} />
                  </div>

                  {/* Typing indicators */}
                  {typingUsers[activeChat._id] && typingUsers[activeChat._id].length > 0 && (
                    <div className="px-6 py-1.5 text-[10px] text-slate-500 italic font-medium flex items-center">
                      <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 mr-2 animate-bounce" />
                      {typingUsers[activeChat._id].join(', ')} is typing...
                    </div>
                  )}

                  {/* Attachment indicator */}
                  {selectedFile && (
                    <div className="px-6 py-2 border-t border-slate-900 bg-slate-950/20 flex items-center justify-between text-xs text-indigo-400">
                      <span className="flex items-center">
                        <File className="w-4 h-4 mr-2" />
                        Selected file: {selectedFile.name} ({(selectedFile.size / 1024).toFixed(1)} KB)
                      </span>
                      <button 
                        onClick={() => {
                          setSelectedFile(null);
                          if (fileInputRef.current) fileInputRef.current.value = '';
                        }}
                        className="p-1 hover:bg-slate-800 rounded text-slate-400 hover:text-white"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  )}

                  {/* Input container box */}
                  <form onSubmit={handleSendMessage} className="p-4 border-t border-slate-900 bg-[#0c1222]/20 flex items-center space-x-3.5 flex-shrink-0">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="p-2.5 bg-slate-850 hover:bg-slate-800 text-slate-400 hover:text-white rounded-xl transition-all"
                      title="Upload file"
                    >
                      <Image className="w-4.5 h-4.5" />
                    </button>
                    <input
                      type="file"
                      ref={fileInputRef}
                      onChange={(e) => {
                        if (e.target.files && e.target.files[0]) {
                          setSelectedFile(e.target.files[0]);
                        }
                      }}
                      className="hidden"
                    />

                    {/* Emoji Quick selector */}
                    <div className="relative group">
                      <button
                        type="button"
                        className="p-2.5 bg-slate-850 hover:bg-slate-800 text-slate-400 hover:text-white rounded-xl transition-all"
                      >
                        <Smile className="w-4.5 h-4.5" />
                      </button>
                      <div className="absolute bottom-12 left-0 p-2 rounded-xl bg-slate-900 border border-slate-800 shadow-2xl space-x-1 hidden group-hover:flex">
                        {emojis.map(e => (
                          <button
                            key={e}
                            type="button"
                            onClick={() => setInputText(prev => prev + e)}
                            className="p-1 hover:bg-slate-800 rounded text-sm"
                          >
                            {e}
                          </button>
                        ))}
                      </div>
                    </div>

                    <input
                      type="text"
                      value={inputText}
                      onChange={handleInputChange}
                      placeholder="Ask Gemini AI or type a message..."
                      className="flex-1 py-3 px-4 rounded-xl glass-input text-sm focus:outline-none"
                    />
                    
                    <button
                      type="submit"
                      className="p-3 bg-indigo-650 hover:bg-indigo-600 text-white rounded-xl shadow-lg shadow-indigo-600/10 active:scale-95 transition-all"
                    >
                      <Send className="w-4.5 h-4.5" />
                    </button>
                  </form>
                </div>

                {/* 3. AI ASSISTANT PANEL COLUMN (RIGHT SIDEBAR) */}
                <div className="w-64 bg-[#0a0f1d] flex flex-col flex-shrink-0 h-full p-4 overflow-y-auto border-l border-slate-900">
                  <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-4 flex items-center">
                    <Sparkles className="w-4 h-4 text-indigo-400 mr-2" />
                    Gemini AI Assistant
                  </div>

                  <div className="space-y-4">
                    {/* Summarization */}
                    <div className="p-3.5 rounded-2xl bg-[#1e293b]/20 border border-slate-850 flex flex-col space-y-3">
                      <div className="text-xs font-bold text-indigo-300">Message Summarizer</div>
                      <button
                        onClick={handleGenerateSummary}
                        disabled={summarizing}
                        className="py-2 px-3 bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-800 text-white rounded-xl font-bold text-[10px] transition-all flex items-center justify-center space-x-1.5 cursor-pointer shadow-lg"
                      >
                        {summarizing ? 'Analyzing...' : 'Generate Unread Summary'}
                      </button>
                      {aiSummary && (
                        <div className="p-2.5 rounded-lg bg-slate-950/40 border border-slate-900 text-[11px] text-slate-300 leading-relaxed font-semibold italic">
                          "{aiSummary}"
                        </div>
                      )}
                    </div>

                    {/* Translater */}
                    <div className="p-3.5 rounded-2xl bg-[#1e293b]/20 border border-slate-850 flex flex-col space-y-3">
                      <div className="text-xs font-bold text-cyan-300">Translate Engine</div>
                      <div className="flex items-center justify-between gap-2">
                        <select
                          value={translateTarget}
                          onChange={(e) => setTranslateTarget(e.target.value)}
                          className="flex-1 text-[10px] font-bold px-2 py-1.5 rounded-lg bg-slate-950 border border-slate-900 text-slate-300 focus:outline-none"
                        >
                          <option value="es">Spanish (ES)</option>
                          <option value="fr">French (FR)</option>
                          <option value="de">German (DE)</option>
                          <option value="ja">Japanese (JA)</option>
                          <option value="zh">Chinese (ZH)</option>
                        </select>
                      </div>
                      
                      {translatedText && (
                        <div className="p-2.5 rounded-lg bg-slate-950/40 border border-slate-900 text-[11px] text-slate-300 leading-relaxed font-semibold">
                          <div className="text-[9px] text-slate-500 mb-1">Translation:</div>
                          {translatedText}
                        </div>
                      )}
                    </div>

                    {/* Smart replies (Injected into input area on click) */}
                    <div className="p-3.5 rounded-2xl bg-[#1e293b]/20 border border-slate-850 flex flex-col space-y-2.5">
                      <div className="text-xs font-bold text-purple-300">Smart Replies</div>
                      {aiReplies.length === 0 ? (
                        <span className="text-[10px] text-slate-600 italic">No incoming replies generated</span>
                      ) : (
                        <div className="space-y-1.5">
                          {aiReplies.map((reply, idx) => (
                            <button
                              key={idx}
                              onClick={() => setInputText(reply)}
                              className="w-full text-left p-2 rounded-xl bg-slate-950/40 hover:bg-indigo-650 border border-slate-900 text-[11px] text-slate-300 font-semibold cursor-pointer transition-all hover:translate-x-1 hover:text-white"
                            >
                              {reply}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* ==================== WebRTC OVERLAYS ==================== */}

      {/* Calling Ringing Overlay */}
      {callState === 'calling' && (
        <div className="fixed inset-0 z-50 bg-[#0c1222]/90 backdrop-blur-md flex flex-col items-center justify-center text-center">
          <div className="w-24 h-24 rounded-full bg-indigo-500/10 flex items-center justify-center text-indigo-400 mb-6 online-pulse">
            <Phone className="w-10 h-10" />
          </div>
          <h2 className="text-xl font-bold mb-1">Calling {callerName}...</h2>
          <p className="text-slate-400 text-sm mb-8">Waiting for recipient to answer</p>
          <button 
            onClick={endCall}
            className="p-4 bg-rose-600 hover:bg-rose-500 text-white rounded-full shadow-lg transition-transform active:scale-90"
          >
            <PhoneOff className="w-6 h-6" />
          </button>
        </div>
      )}

      {/* Ringing Incoming Call Overlay */}
      {callState === 'ringing' && (
        <div className="fixed inset-0 z-50 bg-[#0c1222]/95 backdrop-blur-md flex flex-col items-center justify-center text-center">
          <div className="w-24 h-24 rounded-full bg-indigo-500/10 flex items-center justify-center text-indigo-400 mb-6 online-pulse">
            <Video className="w-10 h-10" />
          </div>
          <h2 className="text-xl font-bold mb-1">Incoming Call</h2>
          <p className="text-slate-400 text-sm mb-8">{callerName} is calling you via {callType} call...</p>
          <div className="flex space-x-6">
            <button 
              onClick={declineCall}
              className="p-4 bg-rose-600 hover:bg-rose-500 text-white rounded-full shadow-lg transition-transform active:scale-90"
              title="Decline"
            >
              <PhoneOff className="w-6 h-6" />
            </button>
            <button 
              onClick={answerCall}
              className="p-4 bg-emerald-600 hover:bg-emerald-500 text-white rounded-full shadow-lg transition-transform active:scale-90"
              title="Answer"
            >
              <Video className="w-6 h-6" />
            </button>
          </div>
        </div>
      )}

      {/* Connected Audio/Video Calls Streams Grid Overlay */}
      {callState === 'connected' && (
        <div className="fixed inset-0 z-50 bg-slate-950 flex flex-col overflow-hidden">
          {/* Main streams canvas area */}
          <div className="flex-1 relative flex items-center justify-center p-6 bg-slate-950">
            {/* Remote Peer Stream */}
            {callType === 'video' ? (
              <video 
                ref={remoteVideoRef} 
                autoPlay 
                playsInline
                className="w-full h-full object-contain max-h-[85vh] rounded-2xl border border-slate-800 bg-[#0a0f1d]" 
              />
            ) : (
              <div className="flex flex-col items-center justify-center text-center">
                <div className="w-32 h-32 rounded-full bg-indigo-650 flex items-center justify-center text-white text-3xl font-extrabold uppercase mb-4">
                  {callerName.substring(0, 2)}
                </div>
                <div className="text-xl font-bold text-white mb-1">{callerName}</div>
                <div className="text-sm text-slate-500">Audio call connected</div>
              </div>
            )}

            {/* Local Stream - PIP (Picture In Picture) */}
            {callType === 'video' && myStream && (
              <div className="absolute bottom-10 right-10 w-44 h-32 rounded-xl overflow-hidden border-2 border-indigo-500 shadow-2xl bg-black">
                <video 
                  ref={localVideoRef} 
                  autoPlay 
                  playsInline 
                  muted 
                  className="w-full h-full object-cover" 
                />
              </div>
            )}
          </div>

          {/* Connected Call Media Control Center Toolbar */}
          <div className="h-20 bg-slate-900 border-t border-slate-800 px-8 flex items-center justify-between">
            <div className="text-slate-400 text-xs font-semibold">
              Connected with <span className="text-white font-bold">{callerName}</span>
            </div>

            <div className="flex items-center space-x-4">
              {/* Mic toggle */}
              <button 
                onClick={toggleMute}
                className={`p-3.5 rounded-full transition-all ${isMuted ? 'bg-rose-600 text-white' : 'bg-slate-800 text-slate-350 hover:bg-slate-700'}`}
              >
                {isMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
              </button>

              {/* Video Camera Toggle */}
              {callType === 'video' && (
                <button 
                  onClick={toggleCam}
                  className={`p-3.5 rounded-full transition-all ${isCamOff ? 'bg-rose-600 text-white' : 'bg-slate-800 text-slate-350 hover:bg-slate-700'}`}
                >
                  {isCamOff ? <VideoOff className="w-5 h-5" /> : <Video className="w-5 h-5" />}
                </button>
              )}

              {/* Screen Share Toggle */}
              {callType === 'video' && (
                <button 
                  onClick={toggleScreenShare}
                  className={`p-3.5 rounded-full transition-all ${isScreenSharing ? 'bg-indigo-600 text-white' : 'bg-slate-800 text-slate-350 hover:bg-slate-700'}`}
                  title="Share screen"
                >
                  <Monitor className="w-5 h-5" />
                </button>
              )}

              {/* End/Hangup Call */}
              <button 
                onClick={endCall}
                className="p-3.5 bg-rose-600 hover:bg-rose-500 text-white rounded-full shadow-lg transition-transform active:scale-90"
                title="Hang up"
              >
                <PhoneOff className="w-5 h-5" />
              </button>
            </div>

            <div className="w-32" /> {/* alignment spacer */}
          </div>
        </div>
      )}

      {/* ==================== MODALS ==================== */}

      {/* Start New DM Conversation Modal */}
      {showNewChatModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-[#1e293b] border border-slate-800 rounded-2xl shadow-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-md font-bold text-white">Start Conversation</h3>
              <button onClick={() => setShowNewChatModal(false)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search users by name or email..."
              className="w-full px-3 py-2.5 mb-4 rounded-xl glass-input text-xs"
            />

            <div className="max-h-60 overflow-y-auto space-y-2 pr-1">
              {filteredUsers.length === 0 ? (
                <span className="text-xs text-slate-500 italic block text-center py-4">No contacts found</span>
              ) : (
                filteredUsers.map(user => (
                  <div
                    key={user._id}
                    onClick={() => handleStartDirectChat(user)}
                    className="flex items-center space-x-3 p-2 rounded-xl cursor-pointer hover:bg-slate-800/40 transition-colors"
                  >
                    <img src={user.avatar} alt={user.username} className="w-8.5 h-8.5 rounded-lg bg-slate-850 object-cover" />
                    <div className="text-left">
                      <div className="text-xs font-bold text-slate-200 leading-none mb-0.5">{user.username}</div>
                      <div className="text-[10px] text-slate-500 font-semibold">{user.email}</div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Create Group Modal */}
      {showGroupModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-[#1e293b] border border-slate-800 rounded-2xl shadow-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-md font-bold text-white">Create Group</h3>
              <button onClick={() => setShowGroupModal(false)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            
            <form onSubmit={handleCreateGroup} className="space-y-4">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Group Name</label>
                <input
                  type="text"
                  required
                  value={groupName}
                  onChange={(e) => setGroupName(e.target.value)}
                  placeholder="Design Syndicate"
                  className="w-full px-3 py-2.5 rounded-xl glass-input text-xs"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Select Members</label>
                <div className="max-h-40 overflow-y-auto border border-slate-800 rounded-xl p-2 bg-slate-900/50 space-y-2">
                  {usersList.map(u => (
                    <label key={u._id} className="flex items-center space-x-2.5 text-xs text-slate-300 font-medium cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedGroupMembers.includes(u._id)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedGroupMembers(prev => [...prev, u._id]);
                          } else {
                            setSelectedGroupMembers(prev => prev.filter(id => id !== u._id));
                          }
                        }}
                        className="rounded border-slate-800 bg-slate-900 text-indigo-650 focus:ring-0 focus:ring-offset-0"
                      />
                      <img src={u.avatar} alt={u.username} className="w-6 h-6 rounded bg-slate-800 object-cover" />
                      <span>{u.username}</span>
                    </label>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3 bg-indigo-600 hover:bg-indigo-500 font-bold text-xs rounded-xl shadow-lg transition-all"
              >
                Create Group
              </button>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
