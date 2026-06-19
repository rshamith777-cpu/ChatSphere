import React, { useEffect, useState } from 'react';
import { useSocket } from '../../context/SocketContext';
import { Plus, Trash2, Calendar, CheckSquare } from 'lucide-react';
import { getLocalTasks, createLocalTask, deleteLocalTask, updateLocalTaskStage } from '../../utils/localStore';

interface Task {
  _id: string;
  chatId: string;
  title: string;
  description: string;
  stage: 'todo' | 'in_progress' | 'review' | 'done';
  priority: 'low' | 'medium' | 'high';
  dueDate: string;
  assignedTo: string[];
}

interface TaskBoardProps {
  chatId: string;
  users: Array<{ _id: string; username: string }>;
}

export const TaskBoard: React.FC<TaskBoardProps> = ({ chatId, users }) => {
  const { socket } = useSocket();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<'low' | 'medium' | 'high'>('medium');
  const [dueDate, setDueDate] = useState('');
  const [assignedTo, setAssignedTo] = useState<string[]>([]);

  const fetchTasks = () => {
    try {
      const data = getLocalTasks(chatId);
      setTasks(data);
    } catch (err) {
      console.error('Failed to fetch tasks:', err);
    }
  };

  useEffect(() => {
    fetchTasks();

    if (!socket) return;
    
    // Listen for real-time task refreshes from socket
    socket.on('tasks-refresh', () => {
      fetchTasks();
    });

    return () => {
      socket.off('tasks-refresh');
    };
  }, [chatId, socket]);

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title) return;

    try {
      createLocalTask(chatId, {
        title,
        description,
        priority,
        dueDate,
        assignedTo
      });

      setShowModal(false);
      setTitle('');
      setDescription('');
      setPriority('medium');
      setDueDate('');
      setAssignedTo([]);
      fetchTasks();
      
      // Notify others
      socket?.emit('task-update', { chatId });
      socket?.emit('analytics-update', { chatId });
    } catch (err) {
      console.error('Error creating task:', err);
    }
  };

  const handleDeleteTask = async (taskId: string) => {
    if (!confirm('Are you sure you want to delete this task?')) return;
    try {
      deleteLocalTask(chatId, taskId);
      fetchTasks();
      socket?.emit('task-update', { chatId });
      socket?.emit('analytics-update', { chatId });
    } catch (err) {
      console.error('Error deleting task:', err);
    }
  };

  // Drag and Drop implementation
  const handleDragStart = (e: React.DragEvent, taskId: string) => {
    e.dataTransfer.setData('text/plain', taskId);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = async (e: React.DragEvent, targetStage: Task['stage']) => {
    const taskId = e.dataTransfer.getData('text/plain');
    if (!taskId) return;

    const taskToUpdate = tasks.find(t => t._id === taskId);
    if (!taskToUpdate || taskToUpdate.stage === targetStage) return;

    // Optimistic update
    setTasks(prev => prev.map(t => t._id === taskId ? { ...t, stage: targetStage } : t));

    try {
      updateLocalTaskStage(chatId, taskId, targetStage);
      fetchTasks();
      socket?.emit('task-update', { chatId });
      socket?.emit('analytics-update', { chatId });
    } catch (err) {
      console.error('Error updating task stage:', err);
      fetchTasks();
    }
  };

  const stages: Array<{ key: Task['stage']; name: string; color: string }> = [
    { key: 'todo', name: 'To Do', color: 'border-t-slate-500' },
    { key: 'in_progress', name: 'In Progress', color: 'border-t-indigo-500' },
    { key: 'review', name: 'In Review', color: 'border-t-amber-500' },
    { key: 'done', name: 'Done', color: 'border-t-emerald-500' }
  ];

  const priorityColors = {
    low: 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/25',
    medium: 'bg-amber-500/10 text-amber-400 border border-amber-500/25',
    high: 'bg-rose-500/10 text-rose-400 border border-rose-500/25'
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-[#0f172a] p-6 overflow-hidden">
      {/* Board Header */}
      <div className="flex items-center justify-between mb-6 flex-shrink-0">
        <div>
          <h2 className="text-xl font-bold flex items-center">
            <CheckSquare className="w-5 h-5 mr-2 text-indigo-400" />
            Task Board
          </h2>
          <p className="text-xs text-slate-400">Drag and drop cards between lanes to update progress</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl shadow-lg shadow-indigo-600/20 text-xs font-semibold flex items-center space-x-1.5 transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>Add Task</span>
        </button>
      </div>

      {/* lanes layout */}
      <div className="flex-1 flex space-x-4 overflow-x-auto pb-4 items-start select-none">
        {stages.map(lane => {
          const laneTasks = tasks.filter(t => t.stage === lane.key);
          return (
            <div
              key={lane.key}
              onDragOver={handleDragOver}
              onDrop={(e) => handleDrop(e, lane.key)}
              className={`w-72 flex-shrink-0 max-h-full flex flex-col rounded-2xl bg-[#1e293b]/40 border border-slate-800/80 border-t-2 ${lane.color} p-4`}
            >
              <div className="flex items-center justify-between mb-4 flex-shrink-0">
                <span className="text-sm font-bold text-slate-300">{lane.name}</span>
                <span className="px-2 py-0.5 rounded-full bg-slate-800 text-slate-400 text-xs font-mono">
                  {laneTasks.length}
                </span>
              </div>

              {/* Lane Cards Container */}
              <div className="flex-1 overflow-y-auto space-y-3 pr-1">
                {laneTasks.length === 0 ? (
                  <div className="h-24 rounded-xl border border-dashed border-slate-800 flex items-center justify-center text-xs text-slate-500 text-center px-4">
                    Drop tasks here
                  </div>
                ) : (
                  laneTasks.map(task => (
                    <div
                      key={task._id}
                      draggable
                      onDragStart={(e) => handleDragStart(e, task._id)}
                      className="p-4 rounded-xl bg-[#1e293b]/80 border border-slate-800/80 hover:border-slate-700 cursor-grab active:cursor-grabbing hover:shadow-lg transition-all group"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider ${priorityColors[task.priority]}`}>
                          {task.priority}
                        </span>
                        <button
                          onClick={() => handleDeleteTask(task._id)}
                          className="opacity-0 group-hover:opacity-100 p-1 hover:bg-slate-800 rounded text-slate-400 hover:text-rose-400 transition-all"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      
                      <h4 className="text-sm font-bold text-slate-200 mb-1 leading-snug">{task.title}</h4>
                      <p className="text-xs text-slate-400 mb-3.5 line-clamp-2 leading-relaxed">{task.description}</p>
                      
                      <div className="flex items-center justify-between text-[11px] text-slate-500 font-semibold border-t border-slate-800 pt-2.5">
                        {task.dueDate ? (
                          <span className="flex items-center text-slate-400">
                            <Calendar className="w-3 h-3 mr-1 text-slate-500" />
                            {task.dueDate}
                          </span>
                        ) : (
                          <span className="text-slate-600">No due date</span>
                        )}

                        {task.assignedTo && task.assignedTo.length > 0 && (
                          <div className="flex -space-x-1.5 overflow-hidden">
                            {task.assignedTo.map(id => {
                              const user = users.find(u => u._id === id);
                              return (
                                <div
                                  key={id}
                                  title={user?.username || 'Assignee'}
                                  className="w-5 h-5 rounded-full bg-indigo-600 border border-[#1e293b] flex items-center justify-center text-[8px] font-bold text-white uppercase"
                                >
                                  {user?.username ? user.username.substring(0, 2) : '?'}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Creation Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#1e293b] border border-slate-800 rounded-2xl shadow-2xl p-6">
            <h3 className="text-lg font-bold text-white mb-4">Create New Task</h3>
            <form onSubmit={handleCreateTask} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Task Title</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Review code architecture..."
                  className="w-full px-3.5 py-2.5 rounded-xl glass-input text-sm"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Description</label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe the task objective..."
                  rows={3}
                  className="w-full px-3.5 py-2.5 rounded-xl glass-input text-sm resize-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Priority</label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as any)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-200 text-sm focus:border-indigo-500 focus:outline-none"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Due Date</label>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-200 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Assignees</label>
                <div className="max-h-24 overflow-y-auto border border-slate-800 rounded-xl p-2 bg-slate-900/50 space-y-1.5">
                  {users.map(u => (
                    <label key={u._id} className="flex items-center space-x-2 text-xs text-slate-300 font-medium cursor-pointer">
                      <input
                        type="checkbox"
                        checked={assignedTo.includes(u._id)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setAssignedTo(prev => [...prev, u._id]);
                          } else {
                            setAssignedTo(prev => prev.filter(id => id !== u._id));
                          }
                        }}
                        className="rounded border-slate-800 bg-slate-900 text-indigo-600 focus:ring-0 focus:ring-offset-0"
                      />
                      <span>{u.username}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-end space-x-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-400 hover:text-white transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl shadow-lg text-xs font-semibold transition-all"
                >
                  Create Task
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
