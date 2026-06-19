import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { useSocket } from './SocketContext';

interface CallContextType {
  callState: 'idle' | 'calling' | 'ringing' | 'connected';
  callType: 'audio' | 'video' | null;
  callerName: string;
  callerId: string;
  myStream: MediaStream | null;
  userStream: MediaStream | null;
  isMuted: boolean;
  isCamOff: boolean;
  isScreenSharing: boolean;
  initiateCall: (recipientId: string, recipientName: string, type: 'audio' | 'video', chatId: string) => Promise<void>;
  answerCall: () => Promise<void>;
  declineCall: () => void;
  endCall: () => void;
  toggleMute: () => void;
  toggleCam: () => void;
  toggleScreenShare: () => Promise<void>;
  localVideoRef: React.RefObject<HTMLVideoElement | null>;
  remoteVideoRef: React.RefObject<HTMLVideoElement | null>;
}

const CallContext = createContext<CallContextType | undefined>(undefined);

export const useCall = () => {
  const context = useContext(CallContext);
  if (!context) throw new Error('useCall must be used within a CallProvider');
  return context;
};

// Canvas generators to create beautiful, fully client-side mock media streams
const createMockLocalStream = (_type: 'audio' | 'video') => {
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 480;
  const ctx = canvas.getContext('2d');
  
  let angle = 0;
  const intervalId = setInterval(() => {
    if (!ctx) return;
    ctx.fillStyle = '#0f172a'; // dark slate
    ctx.fillRect(0, 0, 640, 480);
    
    // Rotating orbit
    ctx.strokeStyle = '#6366f1'; // indigo
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(320, 240, 100, 0, Math.PI * 2);
    ctx.stroke();
    
    ctx.fillStyle = '#8b5cf6'; // purple dot
    ctx.beginPath();
    const x = 320 + Math.cos(angle) * 100;
    const y = 240 + Math.sin(angle) * 100;
    ctx.arc(x, y, 15, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.fillStyle = '#f1f5f9';
    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Your Camera Feed (Simulated)', 320, 240);
    
    angle += 0.05;
  }, 33);
  
  const stream = canvas.captureStream(30);
  
  const originalGetTracks = stream.getTracks.bind(stream);
  stream.getTracks = () => {
    const tracks = originalGetTracks();
    tracks.forEach(track => {
      const originalStop = track.stop.bind(track);
      track.stop = () => {
        clearInterval(intervalId);
        originalStop();
      };
    });
    return tracks;
  };
  
  return stream;
};

const createMockRemoteStream = (name: string) => {
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 480;
  const ctx = canvas.getContext('2d');
  
  let size = 80;
  let growing = true;
  const intervalId = setInterval(() => {
    if (!ctx) return;
    ctx.fillStyle = '#0a0f1d';
    ctx.fillRect(0, 0, 640, 480);
    
    // Grid pattern
    ctx.strokeStyle = 'rgba(99, 102, 241, 0.1)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 640; i += 40) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 480);
      ctx.stroke();
    }
    
    // Pulse circle
    ctx.fillStyle = 'rgba(139, 92, 246, 0.08)';
    ctx.beginPath();
    ctx.arc(320, 200, size, 0, Math.PI * 2);
    ctx.fill();
    
    // Outer border
    ctx.strokeStyle = '#8b5cf6';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(320, 200, 80, 0, Math.PI * 2);
    ctx.stroke();
    
    // Initials
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 44px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(name.substring(0, 2).toUpperCase(), 320, 200);
    
    // Label
    ctx.fillStyle = '#c084fc';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText(name, 320, 310);
    
    ctx.fillStyle = '#64748b';
    ctx.font = '14px sans-serif';
    ctx.fillText('Live Video Feed (Connected)', 320, 355);
    
    if (growing) {
      size += 0.6;
      if (size > 96) growing = false;
    } else {
      size -= 0.6;
      if (size < 80) growing = true;
    }
  }, 40);
  
  const stream = canvas.captureStream(25);
  
  const originalGetTracks = stream.getTracks.bind(stream);
  stream.getTracks = () => {
    const tracks = originalGetTracks();
    tracks.forEach(track => {
      const originalStop = track.stop.bind(track);
      track.stop = () => {
        clearInterval(intervalId);
        originalStop();
      };
    });
    return tracks;
  };
  
  return stream;
};

export const CallProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { socket } = useSocket();
  const [callState, setCallState] = useState<'idle' | 'calling' | 'ringing' | 'connected'>('idle');
  const [callType, setCallType] = useState<'audio' | 'video' | null>(null);
  const [callerName, setCallerName] = useState('');
  const [callerId, setCallerId] = useState('');
  const [myStream, setMyStream] = useState<MediaStream | null>(null);
  const [userStream, setUserStream] = useState<MediaStream | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [isCamOff, setIsCamOff] = useState(false);
  const [isScreenSharing, setIsScreenSharing] = useState(false);

  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);
  const activeChatIdRef = useRef<string>('');

  useEffect(() => {
    if (!socket) return;

    // Listen for mock call events from socket
    socket.on('incoming-call', ({ from, fromName, type, chatId }) => {
      setCallState('ringing');
      setCallerId(from);
      setCallerName(fromName);
      setCallType(type);
      activeChatIdRef.current = chatId;
    });

    socket.on('call-accepted', async () => {
      setCallState('connected');
      
      // Create mock remote stream
      const remoteStream = createMockRemoteStream(callerName || 'Remote User');
      setUserStream(remoteStream);

      // Give browsers a small delay to mount remote video element
      setTimeout(() => {
        if (remoteVideoRef.current) {
          remoteVideoRef.current.srcObject = remoteStream;
        }
      }, 100);
    });

    socket.on('call-ended', () => {
      cleanupCall();
    });

    return () => {
      socket.off('incoming-call');
      socket.off('call-accepted');
      socket.off('call-ended');
    };
  }, [socket, callerName]);

  const cleanupCall = () => {
    if (myStream) {
      myStream.getTracks().forEach((track) => track.stop());
    }
    if (userStream) {
      userStream.getTracks().forEach((track) => track.stop());
    }
    setMyStream(null);
    setUserStream(null);
    setCallState('idle');
    setCallType(null);
    setCallerName('');
    setCallerId('');
    setIsMuted(false);
    setIsCamOff(false);
    setIsScreenSharing(false);
  };

  // 1. Initiate Call
  const initiateCall = async (recipientId: string, recipientName: string, type: 'audio' | 'video', chatId: string) => {
    setCallState('calling');
    setCallerId(recipientId);
    setCallerName(recipientName);
    setCallType(type);
    activeChatIdRef.current = chatId;

    try {
      // 1. Try to get actual user media
      const stream = await navigator.mediaDevices.getUserMedia({
        video: type === 'video',
        audio: true
      });
      setMyStream(stream);
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = stream;
      }
    } catch (err) {
      console.warn('Could not access real camera/mic, falling back to mock stream', err);
      // Fallback to simulated canvas stream
      const stream = createMockLocalStream(type);
      setMyStream(stream);
      setTimeout(() => {
        if (localVideoRef.current) {
          localVideoRef.current.srcObject = stream;
        }
      }, 100);
    }

    // Save call to localStore log for analytics
    import('../utils/localStore').then(({ addLocalCall }) => {
      addLocalCall({
        chatId,
        initiator: 'current-user-id',
        initiatorName: 'You',
        participants: ['current-user-id', recipientId],
        type,
        startTime: new Date().toISOString(),
        endTime: new Date(Date.now() + 60000).toISOString(), // mock 1 min
        duration: 60
      });
    });

    // Send call trigger over mock socket
    socket?.emit('call-user', {
      userToCall: recipientId,
      from: 'current-user-id',
      fromName: 'You',
      type,
      chatId
    });
  };

  // 2. Answer Call
  const answerCall = async () => {
    setCallState('connected');
    
    // Create mock remote stream
    const remoteStream = createMockRemoteStream(callerName || 'Caller');
    setUserStream(remoteStream);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: callType === 'video',
        audio: true
      });
      setMyStream(stream);
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = stream;
      }
    } catch (err) {
      console.warn('Could not access real camera/mic, falling back to mock stream', err);
      const stream = createMockLocalStream(callType || 'video');
      setMyStream(stream);
      setTimeout(() => {
        if (localVideoRef.current) {
          localVideoRef.current.srcObject = stream;
        }
      }, 100);
    }

    setTimeout(() => {
      if (remoteVideoRef.current) {
        remoteVideoRef.current.srcObject = remoteStream;
      }
    }, 100);
  };

  // 3. Decline Call
  const declineCall = () => {
    socket?.emit('end-call', { to: callerId });
    cleanupCall();
  };

  // 4. End Call
  const endCall = () => {
    socket?.emit('end-call', { to: callerId });
    cleanupCall();
  };

  // Controls
  const toggleMute = () => {
    if (myStream) {
      const audioTrack = myStream.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = !audioTrack.enabled;
        setIsMuted(!audioTrack.enabled);
      }
    }
  };

  const toggleCam = () => {
    if (myStream && callType === 'video') {
      const videoTrack = myStream.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.enabled = !videoTrack.enabled;
        setIsCamOff(!videoTrack.enabled);
      }
    }
  };

  const toggleScreenShare = async () => {
    setIsScreenSharing(!isScreenSharing);
  };

  return (
    <CallContext.Provider
      value={{
        callState,
        callType,
        callerName,
        callerId,
        myStream,
        userStream,
        isMuted,
        isCamOff,
        isScreenSharing,
        initiateCall,
        answerCall,
        declineCall,
        endCall,
        toggleMute,
        toggleCam,
        toggleScreenShare,
        localVideoRef,
        remoteVideoRef
      }}
    >
      {children}
    </CallContext.Provider>
  );
};
