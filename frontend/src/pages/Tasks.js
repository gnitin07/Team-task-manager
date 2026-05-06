import React, { useEffect, useState, useCallback } from 'react';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';

const statusBadge = (task) => {
  if (task.isOverdue) return <span className="badge badge-overdue">Overdue</span>;
  if (task.status === 'done') return <span className="badge badge-done">Done</span>;
  if (task.status === 'in-progress') return <span className="badge badge-inprogress">In Progress</span>;
  return <span className="badge badge-todo">To Do</span>;
};

export default function Tasks() {
  const { user } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ status: '', priority: '' });

  const fetchTasks = useCallback(() => {
    const params = new URLSearchParams();
    if (filters.status) params.set('status', filters.status);
    if (filters.priority) params.set('priority', filters.priority);
    api.get(`/tasks?${params}`).then(({ data }) => setTasks(data.tasks))
      .catch(console.error).finally(() => setLoading(false));
  }, [filters]);

  useEffect(() => { fetchTasks(); }, [fetchTasks]);

  const handleStatusChange = async (taskId, currentStatus) => {
    const next = currentStatus === 'todo' ? 'in-progress' : 'done';
    try {
      await api.patch(`/tasks/${taskId}/status`, { status: next });
      fetchTasks();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update status');
    }
  };

  const filtered = tasks.filter(t => {
    if (filters.status && t.status !== filters.status) return false;
    if (filters.priority && t.priority !== filters.priority) return false;
    return true;
  });

  if (loading) return <div className="loading-screen"><div className="spinner" /></div>;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>My Tasks</h1>
          <p>{filtered.length} task{filtered.length !== 1 ? 's' : ''}</p>
        </div>
      </div>

      <div className="filter-bar">
        <select value={filters.status} onChange={e => setFilters({ ...filters, status: e.target.value })}>
          <option value="">All statuses</option>
          <option value="todo">To Do</option>
          <option value="in-progress">In Progress</option>
          <option value="done">Done</option>
        </select>
        <select value={filters.priority} onChange={e => setFilters({ ...filters, priority: e.target.value })}>
          <option value="">All priorities</option>
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
        </select>
      </div>

      <div className="card">
        {filtered.length === 0 ? (
          <div className="empty-state">
            <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5} style={{ width: 48, height: 48, color: 'var(--gray-300)', margin: '0 auto 1rem', display: 'block' }}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
            </svg>
            <h3>No tasks found</h3>
            <p>Try adjusting the filters or wait to be assigned a task</p>
          </div>
        ) : (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Task</th>
                  <th>Project</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th>Due date</th>
                  {user?.role === 'member' && <th>Action</th>}
                </tr>
              </thead>
              <tbody>
                {filtered.map(task => (
                  <tr key={task._id}>
                    <td>
                      <div style={{ fontWeight: 500 }}>{task.title}</div>
                      {task.description && <div style={{ fontSize: '0.775rem', color: 'var(--gray-500)', marginTop: 2 }}>{task.description.slice(0, 60)}{task.description.length > 60 ? '...' : ''}</div>}
                    </td>
                    <td style={{ color: 'var(--gray-500)', fontSize: '0.825rem' }}>{task.project?.name || '—'}</td>
                    <td><span className={`badge badge-${task.priority}`}>{task.priority}</span></td>
                    <td>{statusBadge(task)}</td>
                    <td style={{ color: task.isOverdue ? 'var(--danger)' : 'var(--gray-500)', fontSize: '0.8rem', fontWeight: task.isOverdue ? 600 : 400 }}>
                      {task.dueDate ? new Date(task.dueDate).toLocaleDateString() : '—'}
                    </td>
                    {user?.role === 'member' && (
                      <td>
                        {task.status !== 'done' && (
                          <button className="btn btn-success btn-sm" onClick={() => handleStatusChange(task._id, task.status)}>
                            {task.status === 'todo' ? 'Start' : 'Mark done'}
                          </button>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
