import React, { useEffect, useState } from 'react';
import { useSocket } from '../../context/SocketContext';
import { 
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, BarChart, Bar 
} from 'recharts';
import { 
  BarChart3, MessageSquare, Video, CheckSquare, 
  TrendingUp, Sparkles 
} from 'lucide-react';
import { getLocalMessages, getLocalTasks, getLocalCalls, getLocalChats } from '../../utils/localStore';


interface AnalyticsData {
  chatType: string;
  totalMessages: number;
  sentimentDistribution: { positive: number; neutral: number; negative: number };
  messageVolumeByDay: Array<{ name: string; count: number }>;
  taskSummary: { todo: number; in_progress: number; review: number; done: number };
  callSummary: {
    totalCalls: number;
    audioCount: number;
    videoCount: number;
    totalDurationSeconds: number;
  };
}

interface AnalyticsDashboardProps {
  chatId: string;
}

export const AnalyticsDashboard: React.FC<AnalyticsDashboardProps> = ({ chatId }) => {
  const { socket } = useSocket();
  const [data, setData] = useState<AnalyticsData | null>(null);

  const fetchAnalytics = () => {
    try {
      const chats = getLocalChats();
      const activeChat = chats.find(c => c._id === chatId);
      const chatType = activeChat ? activeChat.type : 'dm';

      const messages = getLocalMessages(chatId);
      const tasks = getLocalTasks(chatId);
      const allCalls = getLocalCalls();
      const chatCalls = allCalls.filter(c => c.chatId === chatId);

      // 1. Sentiment Distribution
      const sentimentDistribution = { positive: 0, neutral: 0, negative: 0 };
      messages.forEach(msg => {
        const s = msg.sentiment as 'positive' | 'neutral' | 'negative';
        if (s in sentimentDistribution) {
          sentimentDistribution[s]++;
        } else {
          sentimentDistribution.neutral++;
        }
      });

      // 2. Message Volume by Day (last 7 days)
      const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      const volumeMap: { [key: string]: number } = {};
      
      // Initialize last 7 days
      for (let i = 6; i >= 0; i--) {
        const d = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
        const name = dayNames[d.getDay()];
        volumeMap[name] = 0;
      }

      messages.forEach(msg => {
        const name = dayNames[new Date(msg.createdAt).getDay()];
        if (name in volumeMap) {
          volumeMap[name]++;
        }
      });

      const messageVolumeByDay = Object.keys(volumeMap).map(name => ({
        name,
        count: volumeMap[name]
      }));

      // 3. Task Summary
      const taskSummary = { todo: 0, in_progress: 0, review: 0, done: 0 };
      tasks.forEach(t => {
        const stage = t.stage as 'todo' | 'in_progress' | 'review' | 'done';
        if (stage in taskSummary) {
          taskSummary[stage]++;
        }
      });

      // 4. Call Summary
      let totalDurationSeconds = 0;
      let audioCount = 0;
      let videoCount = 0;

      chatCalls.forEach(call => {
        totalDurationSeconds += call.duration || 0;
        if (call.type === 'audio') audioCount++;
        if (call.type === 'video') videoCount++;
      });

      const callSummary = {
        totalCalls: chatCalls.length,
        audioCount,
        videoCount,
        totalDurationSeconds
      };

      const computedAnalytics: AnalyticsData = {
        chatType,
        totalMessages: messages.length,
        sentimentDistribution,
        messageVolumeByDay,
        taskSummary,
        callSummary
      };

      setData(computedAnalytics);
    } catch (err) {
      console.error('Failed to fetch analytics:', err);
    }
  };

  useEffect(() => {
    fetchAnalytics();

    if (!socket) return;
    
    // Live socket refresh triggers
    socket.on('analytics-refresh', () => {
      fetchAnalytics();
    });

    return () => {
      socket.off('analytics-refresh');
    };
  }, [chatId, socket]);

  if (!data) {
    return (
      <div className="flex-1 bg-[#0f172a] flex items-center justify-center">
        <div className="text-sm text-slate-500 animate-pulse font-semibold">Compiling workspace analytics...</div>
      </div>
    );
  }

  // Format sentiment data for PieChart
  const sentimentChartData = [
    { name: 'Positive', value: data.sentimentDistribution.positive, color: '#10b981' }, // emerald
    { name: 'Neutral', value: data.sentimentDistribution.neutral, color: '#6366f1' },  // indigo
    { name: 'Negative', value: data.sentimentDistribution.negative, color: '#f43f5e' }  // rose
  ].filter(s => s.value > 0);

  // Format task data for BarChart
  const taskChartData = [
    { name: 'To Do', count: data.taskSummary.todo, color: '#64748b' },
    { name: 'In Progress', count: data.taskSummary.in_progress, color: '#8b5cf6' },
    { name: 'Review', count: data.taskSummary.review, color: '#f59e0b' },
    { name: 'Done', count: data.taskSummary.done, color: '#10b981' }
  ];

  // Helper formatting for durations
  const formatCallDuration = (sec: number) => {
    const min = Math.floor(sec / 60);
    if (min === 0) return `${sec}s`;
    return `${min}m ${sec % 60}s`;
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-[#0f172a] p-6 overflow-y-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6 flex-shrink-0">
        <div>
          <h2 className="text-xl font-bold flex items-center">
            <BarChart3 className="w-5 h-5 mr-2 text-indigo-400" />
            Communication Intelligence Dashboard
          </h2>
          <p className="text-xs text-slate-400">Live communication graphs, sentiment analytics, and team progress metrics</p>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {/* Card 1 */}
        <div className="p-4 rounded-2xl bg-[#1e293b]/40 border border-slate-800/80 flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Total Messages</span>
            <span className="text-2xl font-extrabold text-white font-mono">{data.totalMessages}</span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-indigo-500/10 flex items-center justify-center text-indigo-400">
            <MessageSquare className="w-5 h-5" />
          </div>
        </div>

        {/* Card 2 */}
        <div className="p-4 rounded-2xl bg-[#1e293b]/40 border border-slate-800/80 flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Calls Logged</span>
            <span className="text-2xl font-extrabold text-white font-mono">
              {data.callSummary.totalCalls} 
              <span className="text-[10px] text-slate-500 font-normal ml-1">({data.callSummary.videoCount}v / {data.callSummary.audioCount}a)</span>
            </span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-purple-500/10 flex items-center justify-center text-purple-400">
            <Video className="w-5 h-5" />
          </div>
        </div>

        {/* Card 3 */}
        <div className="p-4 rounded-2xl bg-[#1e293b]/40 border border-slate-800/80 flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Call Duration</span>
            <span className="text-2xl font-extrabold text-white font-mono">{formatCallDuration(data.callSummary.totalDurationSeconds)}</span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-cyan-500/10 flex items-center justify-center text-cyan-400">
            <TrendingUp className="w-5 h-5" />
          </div>
        </div>

        {/* Card 4 */}
        <div className="p-4 rounded-2xl bg-[#1e293b]/40 border border-slate-800/80 flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">Completed Tasks</span>
            <span className="text-2xl font-extrabold text-white font-mono">
              {data.taskSummary.done}
              <span className="text-[10px] text-slate-500 font-normal ml-1">/ {data.taskSummary.todo + data.taskSummary.in_progress + data.taskSummary.review + data.taskSummary.done} total</span>
            </span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-400">
            <CheckSquare className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Graphs Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 flex-1">
        {/* Graph 1: Message Frequency */}
        <div className="lg:col-span-2 p-5 rounded-2xl bg-[#1e293b]/20 border border-slate-800/80 flex flex-col h-80">
          <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4 flex items-center justify-between">
            <span>Message Density by Day</span>
            <span className="text-[10px] text-slate-500 lowercase font-medium">Updates in real-time</span>
          </div>
          <div className="flex-1 w-full text-xs">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.messageVolumeByDay} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorCount" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.4}/>
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <XAxis dataKey="name" stroke="#64748b" tickLine={false} />
                <YAxis stroke="#64748b" tickLine={false} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '12px', color: '#f8fafc' }}
                  labelStyle={{ fontWeight: 'bold' }}
                />
                <Area type="monotone" dataKey="count" name="Messages" stroke="#6366f1" strokeWidth={2} fillOpacity={1} fill="url(#colorCount)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Graph 2: Sentiment Pie */}
        <div className="p-5 rounded-2xl bg-[#1e293b]/20 border border-slate-800/80 flex flex-col h-80">
          <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 flex items-center">
            <Sparkles className="w-4 h-4 mr-1.5 text-indigo-400" />
            AI Sentiment Analysis
          </div>
          
          {sentimentChartData.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center">
              <span className="text-xs text-slate-600">No chat history sentiment analyzed yet</span>
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center relative">
              <div className="w-full h-44">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={sentimentChartData}
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={70}
                      paddingAngle={3}
                      dataKey="value"
                    >
                      {sentimentChartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '12px', color: '#f8fafc' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              {/* Legends list */}
              <div className="flex items-center space-x-4 text-xs font-bold mt-2">
                {sentimentChartData.map((entry, idx) => (
                  <div key={idx} className="flex items-center">
                    <span className="w-2.5 h-2.5 rounded-full mr-1.5" style={{ backgroundColor: entry.color }} />
                    <span className="text-slate-400">{entry.name}: <span className="text-white font-mono">{entry.value}</span></span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Graph 3: Kanban Card Stages */}
        <div className="lg:col-span-3 p-5 rounded-2xl bg-[#1e293b]/20 border border-slate-800/80 flex flex-col h-80">
          <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4">
            Kanban Task Progress distribution
          </div>
          <div className="flex-1 w-full text-xs">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={taskChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <XAxis dataKey="name" stroke="#64748b" tickLine={false} />
                <YAxis stroke="#64748b" tickLine={false} allowDecimals={false} />
                <Tooltip 
                  cursor={{ fill: 'rgba(255,255,255,0.02)' }}
                  contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '12px', color: '#f8fafc' }}
                />
                <Bar dataKey="count" name="Tasks" radius={[6, 6, 0, 0]}>
                  {taskChartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};
