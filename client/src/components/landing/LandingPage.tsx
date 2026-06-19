import React from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  MessageSquare, 
  Video, 
  Sparkles, 
  Trello, 
  FileText, 
  BarChart3, 
  ShieldCheck, 
  ArrowRight, 
  Activity, 
  Lock 
} from 'lucide-react';

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-[#0f172a] text-slate-100 flex flex-col selection:bg-indigo-500 selection:text-white relative overflow-hidden">
      {/* Dynamic Background Blurs */}
      <div className="absolute top-[-20%] left-[-10%] w-[600px] h-[600px] bg-indigo-900/20 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[650px] h-[650px] bg-violet-900/15 rounded-full blur-[150px] pointer-events-none" />

      {/* Header */}
      <header className="w-full max-w-7xl mx-auto px-6 py-5 flex items-center justify-between z-10">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-500 via-purple-500 to-cyan-400 flex items-center justify-center shadow-lg shadow-indigo-500/25">
            <MessageSquare className="w-5 h-5 text-white" />
          </div>
          <span className="text-xl font-bold tracking-tight bg-gradient-to-r from-white via-slate-100 to-indigo-300 bg-clip-text text-transparent">
            ChatSphere <span className="text-indigo-400 font-extrabold">AI</span>
          </span>
        </div>
        <div className="flex items-center space-x-4">
          <button 
            onClick={() => navigate('/login')} 
            className="px-4 py-2 text-sm font-semibold text-slate-300 hover:text-white transition-colors"
          >
            Sign In
          </button>
          <button 
            onClick={() => navigate('/login?tab=register')} 
            className="px-5 py-2.5 text-sm font-semibold bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl shadow-lg shadow-indigo-600/30 transition-all active:scale-95"
          >
            Get Started Free
          </button>
        </div>
      </header>

      {/* Hero Section */}
      <section className="flex-1 max-w-7xl mx-auto px-6 pt-16 pb-24 flex flex-col items-center text-center z-10">
        <div className="inline-flex items-center space-x-2 px-3 py-1.5 rounded-full bg-indigo-950/60 border border-indigo-500/30 text-indigo-300 text-xs font-semibold uppercase tracking-wider mb-8 shadow-inner">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Intelligent Communication Hub</span>
        </div>
        
        <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight max-w-4xl leading-[1.15] mb-6">
          The Real-Time Chat Platform <br />
          <span className="bg-gradient-to-r from-indigo-400 via-purple-400 to-cyan-400 bg-clip-text text-transparent">
            Powered by Collaboration AI
          </span>
        </h1>
        
        <p className="text-lg md:text-xl text-slate-400 max-w-2xl mb-10 leading-relaxed">
          ChatSphere AI consolidates instant messaging, WebRTC calling, shared Kanban boards, collaborative markdown notes, and AI intelligence into one sleek interface.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-16">
          <button 
            onClick={() => navigate('/login?tab=register')}
            className="w-full sm:w-auto px-8 py-4 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-bold rounded-2xl shadow-xl shadow-indigo-500/20 transition-all flex items-center justify-center space-x-2.5 group active:scale-95 cursor-pointer"
          >
            <span>Launch ChatSphere AI</span>
            <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
          </button>
          <a 
            href="#features" 
            className="w-full sm:w-auto px-8 py-4 bg-slate-800/80 hover:bg-slate-700/80 border border-slate-700 text-slate-200 font-semibold rounded-2xl transition-all text-center"
          >
            Learn More
          </a>
        </div>

        {/* Dashboard Mockup Preview */}
        <div className="w-full max-w-5xl rounded-2xl border border-slate-800/80 bg-slate-900/60 p-4 shadow-2xl relative group overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-tr from-indigo-500/10 via-purple-500/5 to-cyan-500/10 opacity-60 pointer-events-none" />
          <div className="w-full h-[500px] rounded-xl bg-[#0f172a] border border-slate-800 overflow-hidden flex flex-col text-left">
            {/* Mock Header */}
            <div className="h-12 border-b border-slate-800/80 bg-slate-900/40 px-4 flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <span className="w-3 h-3 rounded-full bg-rose-500" />
                <span className="w-3 h-3 rounded-full bg-amber-500" />
                <span className="w-3 h-3 rounded-full bg-emerald-500" />
                <span className="text-xs text-slate-500 ml-4 font-mono">https://chatsphere.ai/dashboard</span>
              </div>
              <div className="flex items-center space-x-2">
                <div className="h-6 w-24 rounded-full bg-slate-800" />
              </div>
            </div>
            {/* Mock Content Layout */}
            <div className="flex-1 flex overflow-hidden">
              {/* Mock Sidebar */}
              <div className="w-56 border-r border-slate-800/80 bg-[#121b2e] p-3 flex flex-col space-y-4">
                <div className="h-6 w-full rounded bg-slate-800/60" />
                <div className="space-y-2 flex-1">
                  <div className="h-8 w-full rounded bg-indigo-950/50 border-l-2 border-indigo-500 flex items-center px-2">
                    <div className="w-4 h-4 rounded-full bg-indigo-400 mr-2" />
                    <div className="h-3 w-20 rounded bg-indigo-300/60" />
                  </div>
                  <div className="h-8 w-full rounded hover:bg-slate-800/40 flex items-center px-2">
                    <div className="w-4 h-4 rounded-full bg-slate-700 mr-2" />
                    <div className="h-3 w-24 rounded bg-slate-600" />
                  </div>
                  <div className="h-8 w-full rounded hover:bg-slate-800/40 flex items-center px-2">
                    <div className="w-4 h-4 rounded-full bg-slate-700 mr-2" />
                    <div className="h-3 w-16 rounded bg-slate-600" />
                  </div>
                </div>
                <div className="h-10 w-full rounded-xl bg-slate-800/50 flex items-center px-2">
                  <div className="w-6 h-6 rounded-full bg-indigo-500" />
                  <div className="ml-2 h-3 w-20 rounded bg-slate-600" />
                </div>
              </div>
              {/* Mock Chat */}
              <div className="flex-1 bg-[#0F172A] p-4 flex flex-col">
                <div className="flex-1 space-y-4 overflow-hidden">
                  <div className="flex items-start space-x-3">
                    <div className="w-8 h-8 rounded-full bg-purple-500 flex-shrink-0" />
                    <div className="space-y-1 bg-slate-900/60 p-3 rounded-2xl max-w-md border border-slate-800">
                      <div className="text-xs font-semibold text-purple-400">Sarah Jenkins</div>
                      <div className="text-sm text-slate-300">Hey team, has anyone reviewed the new deadline proposed by the client?</div>
                    </div>
                  </div>
                  <div className="flex items-start space-x-3 justify-end">
                    <div className="space-y-1 bg-indigo-600 p-3 rounded-2xl max-w-md text-right">
                      <div className="text-xs font-semibold text-indigo-200">You</div>
                      <div className="text-sm text-white">Yes, I just reviewed it. I think Friday works better for us.</div>
                    </div>
                    <div className="w-8 h-8 rounded-full bg-indigo-500 flex-shrink-0" />
                  </div>
                  <div className="flex items-start space-x-3">
                    <div className="w-8 h-8 rounded-full bg-cyan-500 flex-shrink-0" />
                    <div className="space-y-1 bg-slate-900/60 p-3 rounded-2xl max-w-md border border-slate-800">
                      <div className="text-xs font-semibold text-cyan-400">AI Assistant</div>
                      <div className="text-sm text-slate-300">💡 <span className="font-semibold text-indigo-300">Summary:</span> Discussion about project deadline shifted to Friday due to client requirements. Tasks created on Task Board.</div>
                    </div>
                  </div>
                </div>
                {/* Mock Input */}
                <div className="mt-4 h-12 w-full rounded-xl bg-slate-900/50 border border-slate-800 flex items-center px-3 justify-between">
                  <div className="text-sm text-slate-500">Ask Gemini AI or send a message...</div>
                  <div className="flex items-center space-x-2">
                    <div className="w-6 h-6 rounded bg-slate-800" />
                    <div className="w-12 h-8 rounded-lg bg-indigo-600" />
                  </div>
                </div>
              </div>
              {/* Mock AI Panel */}
              <div className="w-60 border-l border-slate-800/80 bg-[#121b2e] p-3 flex flex-col space-y-4">
                <div className="text-xs font-bold text-slate-400 uppercase tracking-wider">AI INSIGHTS</div>
                <div className="p-3.5 rounded-xl bg-[#0f172a] border border-indigo-500/20">
                  <div className="text-xs text-indigo-300 font-bold mb-1">Sentiment detected</div>
                  <div className="inline-flex items-center px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 text-xs font-semibold">
                    😊 Positive (85%)
                  </div>
                </div>
                <div className="p-3.5 rounded-xl bg-[#0f172a] border border-slate-800">
                  <div className="text-xs text-slate-400 font-bold mb-2">Smart Replies</div>
                  <div className="space-y-1.5">
                    <div className="p-2 rounded bg-slate-800/40 border border-slate-800 text-[11px] text-indigo-300 font-semibold cursor-pointer">I will check that now.</div>
                    <div className="p-2 rounded bg-slate-800/40 border border-slate-800 text-[11px] text-indigo-300 font-semibold cursor-pointer">Sounds perfect!</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section id="features" className="py-24 bg-slate-950/40 border-t border-slate-900 relative">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="text-3xl md:text-5xl font-bold tracking-tight mb-4">
              Everything You Need in One Unified Workspace
            </h2>
            <p className="text-slate-400">
              Stop switching between Slack, Zoom, Trello, and Google Docs. ChatSphere AI brings all collaboration channels under one single panel.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {/* Feature 1 */}
            <div className="p-8 rounded-2xl bg-[#1e293b]/40 border border-slate-800 hover:border-indigo-500/30 transition-all group relative">
              <div className="w-12 h-12 rounded-xl bg-indigo-500/10 flex items-center justify-center text-indigo-400 mb-6 group-hover:scale-110 transition-transform">
                <MessageSquare className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-semibold mb-3">Instant Messaging</h3>
              <p className="text-slate-400 text-sm leading-relaxed">
                Connect via secure 1-to-1 DMs or Group channels with rich support for text, attachments, images, emojis, and read indicators.
              </p>
            </div>

            {/* Feature 2 */}
            <div className="p-8 rounded-2xl bg-[#1e293b]/40 border border-slate-800 hover:border-indigo-500/30 transition-all group relative">
              <div className="w-12 h-12 rounded-xl bg-purple-500/10 flex items-center justify-center text-purple-400 mb-6 group-hover:scale-110 transition-transform">
                <Video className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-semibold mb-3">WebRTC Video & Screen Share</h3>
              <p className="text-slate-400 text-sm leading-relaxed">
                Start lag-free, peer-to-peer video/audio calls and share your screen directly from your browser without installing downloads.
              </p>
            </div>

            {/* Feature 3 */}
            <div className="p-8 rounded-2xl bg-[#1e293b]/40 border border-slate-800 hover:border-indigo-500/30 transition-all group relative">
              <div className="w-12 h-12 rounded-xl bg-cyan-500/10 flex items-center justify-center text-cyan-400 mb-6 group-hover:scale-110 transition-transform">
                <Sparkles className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-semibold mb-3">Gemini Productivity AI</h3>
              <p className="text-slate-400 text-sm leading-relaxed">
                Instantly summarize unread threads, receive dynamic smart reply recommendations, translate chat boxes, and detect message sentiments.
              </p>
            </div>

            {/* Feature 4 */}
            <div className="p-8 rounded-2xl bg-[#1e293b]/40 border border-slate-800 hover:border-indigo-500/30 transition-all group relative">
              <div className="w-12 h-12 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-400 mb-6 group-hover:scale-110 transition-transform">
                <Trello className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-semibold mb-3">Kanban Task Board</h3>
              <p className="text-slate-400 text-sm leading-relaxed">
                Create, delegate, and move tasks between lanes in real-time. Changes are instantly synchronized across all group members.
              </p>
            </div>

            {/* Feature 5 */}
            <div className="p-8 rounded-2xl bg-[#1e293b]/40 border border-slate-800 hover:border-indigo-500/30 transition-all group relative">
              <div className="w-12 h-12 rounded-xl bg-rose-500/10 flex items-center justify-center text-rose-400 mb-6 group-hover:scale-110 transition-transform">
                <FileText className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-semibold mb-3">Shared Document Notes</h3>
              <p className="text-slate-400 text-sm leading-relaxed">
                Edit notes and documentation simultaneously. Shows active editors and merges changes instantly with markdown styling.
              </p>
            </div>

            {/* Feature 6 */}
            <div className="p-8 rounded-2xl bg-[#1e293b]/40 border border-slate-800 hover:border-indigo-500/30 transition-all group relative">
              <div className="w-12 h-12 rounded-xl bg-amber-500/10 flex items-center justify-center text-amber-400 mb-6 group-hover:scale-110 transition-transform">
                <BarChart3 className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-semibold mb-3">Real-Time Analytics</h3>
              <p className="text-slate-400 text-sm leading-relaxed">
                Visualize workspace activities, message volumes, chat sentiment percentages, calling minutes, and project task completion rates.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section className="py-24 max-w-7xl mx-auto px-6">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <h2 className="text-3xl md:text-5xl font-bold tracking-tight mb-4">Pricing Plans</h2>
          <p className="text-slate-400">Choose the perfect plan for you or your team.</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 max-w-4xl mx-auto gap-8">
          {/* Plan 1 */}
          <div className="p-8 rounded-2xl bg-[#1e293b]/40 border border-slate-800 flex flex-col justify-between">
            <div>
              <h3 className="text-xl font-bold mb-2">Developer Free</h3>
              <p className="text-slate-400 text-sm mb-6">Perfect for building out your portfolio, testing calling APIs, and small teams.</p>
              <div className="text-4xl font-extrabold mb-6">$0 <span className="text-sm text-slate-500 font-normal">/ month</span></div>
              <ul className="space-y-3.5 text-sm text-slate-300 mb-8">
                <li className="flex items-center"><ShieldCheck className="w-4 h-4 text-emerald-400 mr-2.5" /> Full access to Messaging</li>
                <li className="flex items-center"><ShieldCheck className="w-4 h-4 text-emerald-400 mr-2.5" /> WebRTC Audio & Video Calls</li>
                <li className="flex items-center"><ShieldCheck className="w-4 h-4 text-emerald-400 mr-2.5" /> Core Kanban & Shared Notes</li>
                <li className="flex items-center"><ShieldCheck className="w-4 h-4 text-emerald-400 mr-2.5" /> In-Memory Database Fallback</li>
              </ul>
            </div>
            <button 
              onClick={() => navigate('/login?tab=register')}
              className="w-full py-3 bg-slate-800 hover:bg-slate-700 font-semibold rounded-xl transition-all"
            >
              Get Started
            </button>
          </div>

          {/* Plan 2 */}
          <div className="p-8 rounded-2xl bg-indigo-950/20 border border-indigo-500/30 flex flex-col justify-between relative shadow-indigo-500/5 shadow-2xl">
            <div className="absolute top-4 right-4 px-2.5 py-1 bg-indigo-500 text-[10px] uppercase font-bold tracking-wider rounded-md text-white">Popular</div>
            <div>
              <h3 className="text-xl font-bold mb-2">AI Pro</h3>
              <p className="text-slate-400 text-sm mb-6">Designed for heavy users, teams, and enterprises seeking full communication insights.</p>
              <div className="text-4xl font-extrabold mb-6">$9 <span className="text-sm text-slate-500 font-normal">/ month</span></div>
              <ul className="space-y-3.5 text-sm text-slate-300 mb-8">
                <li className="flex items-center"><ShieldCheck className="w-4 h-4 text-indigo-400 mr-2.5" /> Everything in Developer Free</li>
                <li className="flex items-center"><ShieldCheck className="w-4 h-4 text-indigo-400 mr-2.5" /> Gemini AI Summarizer Engine</li>
                <li className="flex items-center"><ShieldCheck className="w-4 h-4 text-indigo-400 mr-2.5" /> Live Sentiment Analysis</li>
                <li className="flex items-center"><ShieldCheck className="w-4 h-4 text-indigo-400 mr-2.5" /> Shared Notes + Screen Share</li>
              </ul>
            </div>
            <button 
              onClick={() => navigate('/login?tab=register')}
              className="w-full py-3 bg-indigo-600 hover:bg-indigo-500 font-semibold rounded-xl text-white shadow-lg shadow-indigo-600/20 transition-all"
            >
              Start Trial
            </button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto py-8 border-t border-slate-900 bg-slate-950/50">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row items-center justify-between text-slate-500 text-sm">
          <div>© 2026 ChatSphere AI. Built as a flagship portfolio project.</div>
          <div className="flex items-center space-x-6 mt-4 md:mt-0">
            <div className="flex items-center"><Lock className="w-3.5 h-3.5 mr-1" /> AES Encrypted</div>
            <div className="flex items-center"><Activity className="w-3.5 h-3.5 mr-1" /> 99.9% Uptime</div>
          </div>
        </div>
      </footer>
    </div>
  );
};
