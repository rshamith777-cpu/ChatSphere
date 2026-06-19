import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Lock, Mail, User, MessageSquare, ArrowLeft, Loader2 } from 'lucide-react';
import { registerLocalUser, loginLocalUser } from '../../utils/localStore';

export const AuthPages: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialTab = searchParams.get('tab') === 'register' ? 'register' : 'login';
  
  const [tab, setTab] = useState<'login' | 'register'>(initialTab);
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const isRegister = searchParams.get('tab') === 'register';
    setTab(isRegister ? 'register' : 'login');
    setError('');
  }, [searchParams]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      let data;
      if (tab === 'login') {
        data = loginLocalUser(email, password);
      } else {
        data = registerLocalUser(username, email, password);
      }

      // Generate a mock token
      const mockToken = `mock-jwt-token-${data._id}-${Date.now()}`;

      // Save user to localStorage
      localStorage.setItem('user', JSON.stringify(data));
      localStorage.setItem('token', mockToken);

      // Force reload or redirect to dashboard (setup socket)
      window.location.href = '/dashboard';
    } catch (err: any) {
      setError(err.message || 'An error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0f172a] text-slate-100 flex flex-col items-center justify-center p-6 relative overflow-hidden">
      {/* Background decoration */}
      <div className="absolute top-[20%] left-[-10%] w-[450px] h-[450px] bg-indigo-900/20 rounded-full blur-[100px] pointer-events-none" />
      <div className="absolute bottom-[20%] right-[-10%] w-[450px] h-[450px] bg-purple-900/15 rounded-full blur-[100px] pointer-events-none" />

      {/* Back to Home Button */}
      <button 
        onClick={() => navigate('/')} 
        className="absolute top-6 left-6 flex items-center text-sm font-semibold text-slate-400 hover:text-white transition-colors group"
      >
        <ArrowLeft className="w-4 h-4 mr-2 group-hover:-translate-x-1 transition-transform" />
        Back to Home
      </button>

      {/* Main Container */}
      <div className="w-full max-w-md z-10">
        <div className="flex items-center justify-center space-x-3 mb-8">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-500 via-purple-500 to-cyan-400 flex items-center justify-center shadow-lg">
            <MessageSquare className="w-4.5 h-4.5 text-white" />
          </div>
          <span className="text-xl font-bold tracking-tight">
            ChatSphere <span className="text-indigo-400 font-extrabold">AI</span>
          </span>
        </div>

        {/* Card */}
        <div className="glass-panel-heavy p-8 rounded-2xl shadow-2xl relative">
          <h2 className="text-2xl font-bold text-center mb-1 text-white">
            {tab === 'login' ? 'Welcome Back' : 'Create Account'}
          </h2>
          <p className="text-slate-400 text-sm text-center mb-6">
            {tab === 'login' ? 'Sign in to access your secure smart chats' : 'Get started with your collaborative AI hub'}
          </p>

          {error && (
            <div className="p-3 mb-4 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-400 text-xs text-center font-medium">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {tab === 'register' && (
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Username</label>
                <div className="relative">
                  <User className="absolute left-3.5 top-3.5 w-4 h-4 text-slate-500" />
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="john_doe"
                    className="w-full pl-10 pr-4 py-3 rounded-xl glass-input text-sm"
                  />
                </div>
              </div>
            )}

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Email Address</label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-3.5 w-4 h-4 text-slate-500" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.com"
                  className="w-full pl-10 pr-4 py-3 rounded-xl glass-input text-sm"
                />
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex justify-between items-center">
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Password</label>
                {tab === 'login' && (
                  <span className="text-[11px] font-semibold text-indigo-400 hover:text-indigo-300 cursor-pointer">
                    Forgot?
                  </span>
                )}
              </div>
              <div className="relative">
                <Lock className="absolute left-3.5 top-3.5 w-4 h-4 text-slate-500" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-4 py-3 rounded-xl glass-input text-sm"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 mt-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl shadow-lg shadow-indigo-600/20 font-semibold text-sm transition-all active:scale-95 flex items-center justify-center space-x-2"
            >
              {loading ? (
                <Loader2 className="w-5 h-5 animate-spin text-white" />
              ) : (
                <span>{tab === 'login' ? 'Sign In' : 'Register Account'}</span>
              )}
            </button>
          </form>

          {/* Toggle */}
          <div className="mt-6 text-center text-xs text-slate-400">
            {tab === 'login' ? (
              <span>
                Don't have an account?{' '}
                <button 
                  onClick={() => navigate('/login?tab=register')}
                  className="font-semibold text-indigo-400 hover:text-indigo-300"
                >
                  Create one here
                </button>
              </span>
            ) : (
              <span>
                Already have an account?{' '}
                <button 
                  onClick={() => navigate('/login')}
                  className="font-semibold text-indigo-400 hover:text-indigo-300"
                >
                  Sign in instead
                </button>
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
