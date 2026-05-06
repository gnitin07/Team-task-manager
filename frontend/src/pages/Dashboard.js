import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';

const statusBadge = (task) => {
  if (task.isOverdue) return <span className="badge badge-overdue">Overdue</span>;
  if (task.status === 'done') return <span className="badge badge-done">Done</span>;
  if (task.status === 'in-progress') return <span className="badge badge-inprogress">In Progress</span>;
  return <span className="badge badge-todo">To Do</span>;
};

const priorityBadge = (p) => {
  const cls = { low: 'badge-low', medium: 'badge-medium', high: 'badge-high' }[p] || 'badge-low';
  return <span className={`badge ${cls}`}>{p}</span>;
};

export default function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/dashboard').then(({ data }) => {
      setStats(data.stats);
      setTasks(data.recentTasks);
    }).catch(console.error).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="loading-screen"><div className="spinner" /></div>;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Welcome, {user?.name?.split(' ')[0]} 👋</h1>
          <p>Here's what's happening across your projects</p>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card blue">
          <div className="stat-number">{stats?.totalTasks ?? 0}</div>
          <div className="stat-label">Total tasks</div>
        </div>
        <div className="stat-card yellow">
          <div className="stat-number">{stats?.todoTasks ?? 0}</div>
          <div className="stat-label">To do</div>
        </div>
        <div className="stat-card purple">
          <div className="stat-number">{stats?.inProgressTasks ?? 0}</div>
          <div className="stat-label">In progress</div>
        </div>
        <div className="stat-card green">
          <div className="stat-number">{stats?.doneTasks ?? 0}</div>
          <div className="stat-label">Completed</div>
        </div>
        <div className="stat-card red">
          <div className="stat-number">{stats?.overdueTasks ?? 0}</div>
          <div className="stat-label">Overdue</div>
        </div>
        <div className="stat-card blue">
          <div className="stat-number">{stats?.totalProjects ?? 0}</div>
          <div className="stat-label">Projects</div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h2>Recent Tasks</h2>
          <Link to="/tasks" className="btn btn-ghost btn-sm">View all</Link>
        </div>
        {tasks.length === 0 ? (
          <div className="empty-state">
            <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            </svg>
            <h3>No tasks yet</h3>
            <p>Create a project and add tasks to get started</p>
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
                </tr>
              </thead>
              <tbody>
                {tasks.map(task => (
                  <tr key={task._id}>
                    <td style={{ fontWeight: 500 }}>{task.title}</td>
                    <td style={{ color: 'var(--gray-500)' }}>{task.project?.name || '—'}</td>
                    <td>{priorityBadge(task.priority)}</td>
                    <td>{statusBadge(task)}</td>
                    <td style={{ color: 'var(--gray-500)', fontSize: '0.8rem' }}>
                      {task.dueDate ? new Date(task.dueDate).toLocaleDateString() : '—'}
                    </td>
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
