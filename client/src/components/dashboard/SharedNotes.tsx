import React, { useEffect, useState, useRef } from 'react';
import { useSocket } from '../../context/SocketContext';
import { FileText, Info, Edit, Eye } from 'lucide-react';
import { getLocalNote, saveLocalNote } from '../../utils/localStore';

interface SharedNotesProps {
  chatId: string;
}

export const SharedNotes: React.FC<SharedNotesProps> = ({ chatId }) => {
  const { socket } = useSocket();
  const [content, setContent] = useState('');
  const [lastEditor, setLastEditor] = useState('');
  const [viewMode, setViewMode] = useState<'split' | 'edit' | 'preview'>('split');
  const [isSaving, setIsSaving] = useState(false);

  const localUser = JSON.parse(localStorage.getItem('user') || '{}');
  const saveTimeoutRef = useRef<any>(null);

  const fetchNote = () => {
    try {
      const data = getLocalNote(chatId);
      setContent(data.content || '');
      if (data.updatedByName) {
        setLastEditor(data.updatedByName);
      }
    } catch (err) {
      console.error('Failed to fetch note:', err);
    }
  };

  useEffect(() => {
    fetchNote();

    if (!socket) return;

    // Join the collaborative note room
    socket.emit('join-note', chatId);

    // Listen for note changes from other users
    socket.on('note-updated', ({ content: newContent, updatedByName }) => {
      setContent(newContent);
      setLastEditor(updatedByName);
    });

    return () => {
      socket.off('note-updated');
    };
  }, [chatId, socket]);

  // Debounced API save function
  const saveNoteApi = (newContent: string) => {
    setIsSaving(true);
    try {
      saveLocalNote(chatId, newContent, localUser._id || 'unknown', localUser.username || 'Anonymous');
    } catch (err) {
      console.error('Failed to save note:', err);
    } finally {
      setIsSaving(false);
    }
  };

  const handleContentChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    setContent(val);
    setLastEditor('You');

    // 1. Broadcast changes in real-time to other sockets in note room
    socket?.emit('note-change', {
      chatId,
      content: val,
      updatedBy: localUser._id,
      updatedByName: localUser.username
    });

    // 2. Debounce database save (1.5 seconds)
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }
    saveTimeoutRef.current = setTimeout(() => {
      saveNoteApi(val);
    }, 1500);
  };

  // Basic HTML parser for rendering markdown headers, lists, code, and bold tags
  const renderMarkdown = (md: string) => {
    if (!md) return '<p class="text-slate-500 italic">No notes created yet. Start writing...</p>';
    
    // Convert headers
    let html = md
      .replace(/^# (.*$)/gim, '<h1 class="text-2xl font-extrabold text-white mt-4 mb-2">$1</h1>')
      .replace(/^## (.*$)/gim, '<h2 class="text-xl font-bold text-slate-100 mt-3 mb-2">$1</h2>')
      .replace(/^### (.*$)/gim, '<h3 class="text-lg font-bold text-slate-200 mt-2 mb-1.5">$1</h3>')
      .replace(/^\* (.*$)/gim, '<li class="list-disc ml-5 text-sm text-slate-300 my-1">$1</li>')
      .replace(/^- (.*$)/gim, '<li class="list-disc ml-5 text-sm text-slate-300 my-1">$1</li>')
      .replace(/\*\*(.*)\*\*/gim, '<strong>$1</strong>')
      .replace(/\*(.*)\*/gim, '<em>$1</em>')
      .replace(/`(.*?)`/gim, '<code class="px-1.5 py-0.5 rounded bg-slate-950 font-mono text-xs text-indigo-300">$1</code>')
      .replace(/\n$/gim, '<br />');

    // Wrap single paragraphs
    html = html.split('\n').map(p => {
      if (!p.trim()) return '';
      if (p.startsWith('<h') || p.startsWith('<li') || p.startsWith('<code')) return p;
      return `<p class="text-sm text-slate-300 leading-relaxed mb-2">${p}</p>`;
    }).join('');

    return html;
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-[#0f172a] p-6 overflow-hidden">
      {/* Note Header */}
      <div className="flex items-center justify-between mb-4 flex-shrink-0">
        <div>
          <h2 className="text-xl font-bold flex items-center">
            <FileText className="w-5 h-5 mr-2 text-indigo-400" />
            Shared Notes
          </h2>
          {lastEditor && (
            <p className="text-[10px] text-slate-400 flex items-center mt-0.5">
              <Info className="w-3 h-3 mr-1 text-slate-500" />
              Last edited by: <span className="font-semibold text-indigo-300 ml-1">{lastEditor}</span>
            </p>
          )}
        </div>
        
        <div className="flex items-center space-x-3">
          {/* Save status badge */}
          <span className="text-[10px] text-slate-500 font-medium">
            {isSaving ? 'Saving changes...' : 'All changes saved'}
          </span>

          {/* Toggle buttons */}
          <div className="flex rounded-xl bg-slate-800/60 p-0.5 border border-slate-850">
            <button
              onClick={() => setViewMode('edit')}
              className={`p-1.5 rounded-lg text-xs font-semibold flex items-center space-x-1 ${viewMode === 'edit' ? 'bg-indigo-650 text-white' : 'text-slate-400 hover:text-white'}`}
              title="Editor Only"
            >
              <Edit className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setViewMode('split')}
              className={`p-1.5 rounded-lg text-xs font-semibold flex items-center space-x-1 ${viewMode === 'split' ? 'bg-indigo-650 text-white' : 'text-slate-400 hover:text-white'}`}
              title="Split View"
            >
              <FileText className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setViewMode('preview')}
              className={`p-1.5 rounded-lg text-xs font-semibold flex items-center space-x-1 ${viewMode === 'preview' ? 'bg-indigo-650 text-white' : 'text-slate-400 hover:text-white'}`}
              title="Preview Only"
            >
              <Eye className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Editors Area */}
      <div className="flex-1 flex space-x-4 overflow-hidden">
        {/* Write Pane */}
        {(viewMode === 'edit' || viewMode === 'split') && (
          <div className="flex-1 flex flex-col h-full bg-[#1e293b]/20 border border-slate-800/80 rounded-2xl overflow-hidden p-4">
            <div className="text-[10px] font-bold text-slate-500 mb-2 uppercase tracking-wider">Markdown Editor</div>
            <textarea
              value={content}
              onChange={handleContentChange}
              placeholder="# Group Title&#10;&#10;- Add checklist bullet points here&#10;- Markdown works out-of-the-box..."
              className="flex-1 w-full bg-transparent text-slate-200 text-sm font-mono focus:outline-none resize-none leading-relaxed"
            />
          </div>
        )}

        {/* Compile Output Pane */}
        {(viewMode === 'preview' || viewMode === 'split') && (
          <div className="flex-1 flex flex-col h-full bg-[#1e293b]/40 border border-slate-800/80 rounded-2xl overflow-hidden p-4">
            <div className="text-[10px] font-bold text-slate-500 mb-2 uppercase tracking-wider">Rendered Preview</div>
            <div 
              className="flex-1 overflow-y-auto pr-1"
              dangerouslySetInnerHTML={{ __html: renderMarkdown(content) }}
            />
          </div>
        )}
      </div>
    </div>
  );
};
