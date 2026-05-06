import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';

const statusBadge = (task) => {
  if (task.isOverdue) return <span className="badge badge-overdue">Overdue</span>;
  if (task.status === 'done') return <span className="badge badge-done">Done</span>;
  if (task.status === 'in-progress') return <span className="badge badge-inprogress">In Progress</span>;
  return <span className="badge badge-todo">To Do</span>;
};

export default function ProjectDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [showMemberModal, setShowMemberModal] = useState(false);
  const [taskForm, setTaskForm] = useState({ title: '', description: '', assignedTo: '', dueDate: '', priority: 'medium', status: 'todo' });
  const [memberUserId, setMemberUserId] = useState('');
  const [saving, setSaving] = useState(false);
  const [taskError, setTaskError] = useState('');
  const [editTask, setEditTask] = useState(null);

  const fetchData = useCallback(async () => {
    try {
      const [projRes, taskRes] = await Promise.all([
        api.get(`/projects/${id}`),
        api.get(`/tasks?project=${id}`)
      ]);
      setProject(projRes.data.project);
      setTasks(taskRes.data.tasks);
    } catch (err) {
      if (err.response?.status === 404 || err.response?.status === 403) navigate('/projects');
    } finally {
      setLoading(false);
    }
  }, [id, navigate]);

  useEffect(() => {
    fetchData();
    if (user?.role === 'admin') {
      api.get('/auth/users').then(({ data }) => setAllUsers(data.users));
    }
  }, [fetchData, user]);

  const handleCreateTask = async (e) => {
    e.preventDefault();
    setTaskError('');
    setSaving(true);
    try {
      const payload = { ...taskForm, project: id };
      if (!payload.assignedTo) delete payload.assignedTo;
      if (!payload.dueDate) delete payload.dueDate;
      if (editTask) {
        await api.put(`/tasks/${editTask._id}`, payload);
      } else {
        await api.post('/tasks', payload);
      }
      setShowTaskModal(false);
      setEditTask(null);
      setTaskForm({ title: '', description: '', assignedTo: '', dueDate: '', priority: 'medium', status: 'todo' });
      fetchData();
    } catch (err) {
      setTaskError(err.response?.data?.message || 'Failed to save task');
    } finally {
      setSaving(false);
    }
  };

  const openEditTask = (task) => {
    setEditTask(task);
    setTaskForm({
      title: task.title,
      description: task.description || '',
      assignedTo: task.assignedTo?._id || '',
      dueDate: task.dueDate ? task.dueDate.slice(0, 10) : '',
      priority: task.priority,
      status: task.status
    });
    setShowTaskModal(true);
  };

  const handleDeleteTask = async (taskId) => {
    if (!window.confirm('Delete this task?')) return;
    await api.delete(`/tasks/${taskId}`);
    fetchData();
  };

  const handleStatusChange = async (taskId, status) => {
    await api.patch(`/tasks/${taskId}/status`, { status });
    fetchData();
  };

  const handleAddMember = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post(`/projects/${id}/members`, { userId: memberUserId });
      setShowMemberModal(false);
      setMemberUserId('');
      fetchData();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to add member');
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveMember = async (userId) => {
    if (!window.confirm('Remove this member?')) return;
    await api.delete(`/projects/${id}/members/${userId}`);
    fetchData();
  };

  const isAdmin = user?.role === 'admin';
  const memberOptions = project ? allUsers.filter(u =>
    u._id !== project.owner?._id && !project.members?.some(m => m._id === u._id)
  ) : [];

  const projectMembers = project ? [project.owner, ...(project.members || [])] : [];

  if (loading) return <div className="loading-screen"><div className="spinner" /></div>;
  if (!project) return null;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>{project.name}</h1>
          <p>{project.description || 'No description'}</p>
        </div>
        {isAdmin && (
          <div style={{ display: 'flex', gap: '0.75rem' }}>
            <button className="btn btn-ghost" onClick={() => setShowMemberModal(true)}>+ Add member</button>
            <button className="btn btn-indigo" onClick={() => { setEditTask(null); setTaskForm({ title: '', description: '', assignedTo: '', dueDate: '', priority: 'medium', status: 'todo' }); setShowTaskModal(true); }}>+ New task</button>
          </div>
        )}
      </div>

      {/* Members */}
      <div className="card">
        <div className="card-header"><h2>Team members</h2></div>
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          {projectMembers.map(m => m && (
            <div key={m._id} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'var(--gray-50)', padding: '0.5rem 0.875rem', borderRadius: '99px', border: '1px solid var(--gray-200)' }}>
              <div style={{ width: 28, height: 28, borderRadius: '50%', background: 'var(--primary)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.75rem', fontWeight: 700 }}>
                {m.name?.charAt(0).toUpperCase()}
              </div>
              <span style={{ fontSize: '0.875rem', fontWeight: 500 }}>{m.name}</span>
              <span className={`badge ${m._id === project.owner?._id ? 'badge-admin' : 'badge-member'}`}>
                {m._id === project.owner?._id ? 'owner' : 'member'}
              </span>
              {isAdmin && m._id !== project.owner?._id && (
                <button onClick={() => handleRemoveMember(m._id)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--danger)', fontSize: '1rem', lineHeight: 1 }}>×</button>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Tasks */}
      <div className="card">
        <div className="card-header">
          <h2>Tasks ({tasks.length})</h2>
        </div>
        {tasks.length === 0 ? (
          <div className="empty-state">
            <h3>No tasks yet</h3>
            <p>{isAdmin ? 'Create the first task for this project' : 'No tasks assigned to you in this project'}</p>
          </div>
        ) : (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Assigned to</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th>Due date</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {tasks.map(task => (
                  <tr key={task._id}>
                    <td style={{ fontWeight: 500, maxWidth: 200 }}>{task.title}</td>
                    <td style={{ color: 'var(--gray-500)', fontSize: '0.825rem' }}>{task.assignedTo?.name || '—'}</td>
                    <td><span className={`badge badge-${task.priority}`}>{task.priority}</span></td>
                    <td>{statusBadge(task)}</td>
                    <td style={{ color: task.isOverdue ? 'var(--danger)' : 'var(--gray-500)', fontSize: '0.8rem' }}>
                      {task.dueDate ? new Date(task.dueDate).toLocaleDateString() : '—'}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.375rem', flexWrap: 'wrap' }}>
                        {(isAdmin || task.assignedTo?._id === user._id) && task.status !== 'done' && (
                          <button className="btn btn-success btn-sm" onClick={() => handleStatusChange(task._id, task.status === 'todo' ? 'in-progress' : 'done')}>
                            {task.status === 'todo' ? 'Start' : 'Complete'}
                          </button>
                        )}
                        {isAdmin && (
                          <>
                            <button className="btn btn-ghost btn-sm" onClick={() => openEditTask(task)}>Edit</button>
                            <button className="btn btn-danger btn-sm" onClick={() => handleDeleteTask(task._id)}>Delete</button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Task Modal */}
      {showTaskModal && (
        <div className="modal-overlay" onClick={() => setShowTaskModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 520 }}>
            <h2>{editTask ? 'Edit task' : 'Create task'}</h2>
            {taskError && <div className="error-msg">{taskError}</div>}
            <form onSubmit={handleCreateTask}>
              <div className="form-group">
                <label>Title *</label>
                <input value={taskForm.title} onChange={e => setTaskForm({ ...taskForm, title: e.target.value })} required />
              </div>
              <div className="form-group">
                <label>Description</label>
                <textarea value={taskForm.description} onChange={e => setTaskForm({ ...taskForm, description: e.target.value })} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div className="form-group">
                  <label>Assign to</label>
                  <select value={taskForm.assignedTo} onChange={e => setTaskForm({ ...taskForm, assignedTo: e.target.value })}>
                    <option value="">Unassigned</option>
                    {projectMembers.map(m => m && <option key={m._id} value={m._id}>{m.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Priority</label>
                  <select value={taskForm.priority} onChange={e => setTaskForm({ ...taskForm, priority: e.target.value })}>
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Status</label>
                  <select value={taskForm.status} onChange={e => setTaskForm({ ...taskForm, status: e.target.value })}>
                    <option value="todo">To Do</option>
                    <option value="in-progress">In Progress</option>
                    <option value="done">Done</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Due date</label>
                  <input type="date" value={taskForm.dueDate} onChange={e => setTaskForm({ ...taskForm, dueDate: e.target.value })} />
                </div>
              </div>
              <div className="modal-actions">
                <button type="button" className="btn btn-ghost" onClick={() => setShowTaskModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-indigo" disabled={saving}>
                  {saving ? 'Saving...' : editTask ? 'Save changes' : 'Create task'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Member Modal */}
      {showMemberModal && (
        <div className="modal-overlay" onClick={() => setShowMemberModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h2>Add team member</h2>
            <form onSubmit={handleAddMember}>
              <div className="form-group">
                <label>Select user</label>
                <select value={memberUserId} onChange={e => setMemberUserId(e.target.value)} required>
                  <option value="">Choose a user...</option>
                  {memberOptions.map(u => (
                    <option key={u._id} value={u._id}>{u.name} ({u.email}) — {u.role}</option>
                  ))}
                </select>
              </div>
              {memberOptions.length === 0 && (
                <p style={{ color: 'var(--gray-500)', fontSize: '0.875rem' }}>All users are already members of this project.</p>
              )}
              <div className="modal-actions">
                <button type="button" className="btn btn-ghost" onClick={() => setShowMemberModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-indigo" disabled={saving || memberOptions.length === 0}>
                  {saving ? 'Adding...' : 'Add member'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
