/* src/pages/AdminPanel.js — Full admin dashboard */
import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import {
  getAdminDashboard,
  getAdminUsers,
  getAdminVideos,
  updateUserRole,
  updateUserStatus,
  adminDeleteUser,
  adminDeleteVideo,
} from '../utils/api';
import { formatViews, timeAgo } from '../utils/format';
import './AdminPanel.css';

function formatBytes(bytes) {
  if (!bytes) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
}

const TABS = ['Dashboard', 'Users', 'Videos'];

export default function AdminPanel() {
  const { user, token } = useAuth();
  const navigate = useNavigate();

  const [tab, setTab] = useState('Dashboard');
  const [dashboard, setDashboard] = useState(null);
  const [users, setUsers] = useState([]);
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionMsg, setActionMsg] = useState('');

  // Guard: non-admin or not logged in
  useEffect(() => {
    if (!user) {
      navigate('/login');
    } else if (user.role !== 'admin') {
      navigate('/');
    }
  }, [user, navigate]);

  // Fetch data for current tab
  useEffect(() => {
    if (!token || !user || user.role !== 'admin') return;

    setLoading(true);
    setError('');

    const fetchData = async () => {
      try {
        if (tab === 'Dashboard') {
          const data = await getAdminDashboard(token);
          setDashboard(data);
        } else if (tab === 'Users') {
          const data = await getAdminUsers(token);
          setUsers(data);
        } else if (tab === 'Videos') {
          const data = await getAdminVideos(token);
          setVideos(data);
        }
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [tab, token, user]);

  const showAction = (msg) => {
    setActionMsg(msg);
    setTimeout(() => setActionMsg(''), 3000);
  };

  // ── User actions ──────────────────────────────────────────
  const handleRoleChange = async (userId, currentRole) => {
    const newRole = currentRole === 'admin' ? 'user' : 'admin';
    if (!window.confirm(`Change role to "${newRole}"?`)) return;
    try {
      const updated = await updateUserRole(userId, newRole, token);
      setUsers((prev) => prev.map((u) => (u._id === userId ? { ...u, role: updated.role } : u)));
      showAction(`Role updated to ${newRole}`);
    } catch (err) {
      alert(err.message);
    }
  };

  const handleStatusChange = async (userId, currentStatus) => {
    const newStatus = currentStatus === 'active' ? 'suspended' : 'active';
    if (!window.confirm(`${newStatus === 'suspended' ? 'Suspend' : 'Activate'} this user?`)) return;
    try {
      const updated = await updateUserStatus(userId, newStatus, token);
      setUsers((prev) => prev.map((u) => (u._id === userId ? { ...u, status: updated.status } : u)));
      showAction(`User ${newStatus}`);
    } catch (err) {
      alert(err.message);
    }
  };

  const handleDeleteUser = async (userId, username) => {
    if (!window.confirm(`DELETE user "${username}" and ALL their content? This cannot be undone!`)) return;
    try {
      await adminDeleteUser(userId, token);
      setUsers((prev) => prev.filter((u) => u._id !== userId));
      showAction(`User "${username}" deleted`);
    } catch (err) {
      alert(err.message);
    }
  };

  // ── Video actions ──────────────────────────────────────────
  const handleDeleteVideo = async (videoId, title) => {
    if (!window.confirm(`Delete video "${title}"?`)) return;
    try {
      await adminDeleteVideo(videoId, token);
      setVideos((prev) => prev.filter((v) => v._id !== videoId));
      showAction(`Video deleted`);
    } catch (err) {
      alert(err.message);
    }
  };

  if (!user || user.role !== 'admin') return null;

  return (
    <div className="admin">
      <div className="admin__header">
        <h1 className="admin__title"><ShieldIcon /> Admin Panel</h1>
        <p className="admin__subtitle">Manage users, videos, and platform settings</p>
      </div>

      {actionMsg && <div className="admin__action-msg">{actionMsg}</div>}

      {/* Tab navigation */}
      <div className="admin__tabs">
        {TABS.map((t) => (
          <button
            key={t}
            className={`admin__tab${tab === t ? ' admin__tab--active' : ''}`}
            onClick={() => setTab(t)}
          >
            {t === 'Dashboard' && <DashIcon />}
            {t === 'Users' && <UsersIcon />}
            {t === 'Videos' && <VideoIcon />}
            {t}
          </button>
        ))}
      </div>

      {error && <div className="admin__error">⚠️ {error}</div>}

      <div className="admin__body">
        {loading ? (
          <div className="admin__loading">
            <div className="admin__spinner" />
            Loading…
          </div>
        ) : (
          <>
            {tab === 'Dashboard' && dashboard && <DashboardTab data={dashboard} />}
            {tab === 'Users' && (
              <UsersTab
                users={users}
                currentUserId={user._id}
                onRoleChange={handleRoleChange}
                onStatusChange={handleStatusChange}
                onDelete={handleDeleteUser}
              />
            )}
            {tab === 'Videos' && (
              <VideosTab videos={videos} onDelete={handleDeleteVideo} />
            )}
          </>
        )}
      </div>
    </div>
  );
}

/* ── Dashboard Tab ────────────────────────────────────────── */
function DashboardTab({ data }) {
  const { stats, recentUsers, recentVideos } = data;

  return (
    <div className="admin-dash">
      <div className="admin-dash__cards">
        <StatCard icon={<UsersIcon />} label="Total Users" value={stats.totalUsers} color="#6366f1" />
        <StatCard icon={<VideoIcon />} label="Total Videos" value={stats.totalVideos} color="#ef4444" />
        <StatCard icon={<ChatIcon />} label="Comments" value={stats.totalComments} color="#f59e0b" />
        <StatCard icon={<EyeIcon />} label="Total Views" value={formatViews(stats.totalViews)} color="#10b981" />
        <StatCard icon={<StorageIcon />} label="Storage Used" value={formatBytes(stats.totalStorage)} color="#8b5cf6" />
        <StatCard icon={<ShieldIcon />} label="Admins" value={stats.adminCount} color="#3b82f6" />
        <StatCard icon={<BanIcon />} label="Suspended" value={stats.suspendedCount} color="#ef4444" />
      </div>

      <div className="admin-dash__sections">
        <div className="admin-dash__section">
          <h3>Recent Sign-ups</h3>
          <div className="admin-dash__list">
            {recentUsers.map((u) => (
              <div key={u._id} className="admin-dash__list-item">
                <div className="admin-dash__avatar">{u.username.charAt(0).toUpperCase()}</div>
                <div>
                  <strong>{u.username}</strong>
                  <span className="admin-dash__meta">{u.email} · {timeAgo(u.createdAt)}</span>
                </div>
                <span className={`admin-badge admin-badge--${u.role}`}>{u.role}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="admin-dash__section">
          <h3>Recent Uploads</h3>
          <div className="admin-dash__list">
            {recentVideos.map((v) => (
              <div key={v._id} className="admin-dash__list-item">
                <div className="admin-dash__avatar admin-dash__avatar--vid">▶</div>
                <div>
                  <strong>{v.title}</strong>
                  <span className="admin-dash__meta">
                    by {v.uploaderName} · {v.category} · {formatViews(v.views)} views · {formatBytes(v.fileSize)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({ icon, label, value, color }) {
  return (
    <div className="stat-card" style={{ '--accent': color }}>
      <div className="stat-card__icon">{icon}</div>
      <div className="stat-card__value">{value}</div>
      <div className="stat-card__label">{label}</div>
    </div>
  );
}

/* ── Users Tab ────────────────────────────────────────────── */
function UsersTab({ users, currentUserId, onRoleChange, onStatusChange, onDelete }) {
  const [search, setSearch] = useState('');

  const filtered = users.filter(
    (u) =>
      u.username.toLowerCase().includes(search.toLowerCase()) ||
      u.email.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="admin-users">
      <div className="admin-users__toolbar">
        <input
          className="admin-users__search"
          placeholder="Search users…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <span className="admin-users__count">{filtered.length} users</span>
      </div>

      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>User</th>
              <th>Role</th>
              <th>Status</th>
              <th>Videos</th>
              <th>Comments</th>
              <th>Joined</th>
              <th>Last Login</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((u) => {
              const isSelf = u._id === currentUserId;
              return (
                <tr key={u._id} className={u.status === 'suspended' ? 'admin-table__row--suspended' : ''}>
                  <td>
                    <div className="admin-table__user">
                      <div className="admin-table__avatar">{u.username.charAt(0).toUpperCase()}</div>
                      <div>
                        <div className="admin-table__username">{u.username}</div>
                        <div className="admin-table__email">{u.email}</div>
                      </div>
                    </div>
                  </td>
                  <td><span className={`admin-badge admin-badge--${u.role}`}>{u.role}</span></td>
                  <td><span className={`admin-badge admin-badge--${u.status}`}>{u.status}</span></td>
                  <td>{u.videoCount}</td>
                  <td>{u.commentCount}</td>
                  <td className="admin-table__date">{new Date(u.createdAt).toLocaleDateString()}</td>
                  <td className="admin-table__date">{u.lastLogin ? timeAgo(u.lastLogin) : 'Never'}</td>
                  <td>
                    {!isSelf && (
                      <div className="admin-table__actions">
                        <button
                          className="admin-act-btn admin-act-btn--role"
                          onClick={() => onRoleChange(u._id, u.role)}
                          title={u.role === 'admin' ? 'Demote to user' : 'Promote to admin'}
                        >
                          {u.role === 'admin' ? '↓' : '↑'}
                        </button>
                        <button
                          className={`admin-act-btn ${u.status === 'active' ? 'admin-act-btn--warn' : 'admin-act-btn--ok'}`}
                          onClick={() => onStatusChange(u._id, u.status)}
                          title={u.status === 'active' ? 'Suspend' : 'Activate'}
                        >
                          {u.status === 'active' ? <BanIcon /> : <CheckIcon />}
                        </button>
                        <button
                          className="admin-act-btn admin-act-btn--danger"
                          onClick={() => onDelete(u._id, u.username)}
                          title="Delete user"
                        >
                          <TrashIcon />
                        </button>
                      </div>
                    )}
                    {isSelf && <span className="admin-table__you">You</span>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ── Videos Tab ───────────────────────────────────────────── */
function VideosTab({ videos, onDelete }) {
  const [search, setSearch] = useState('');

  const filtered = videos.filter(
    (v) =>
      v.title.toLowerCase().includes(search.toLowerCase()) ||
      (v.uploaderName || '').toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="admin-videos">
      <div className="admin-users__toolbar">
        <input
          className="admin-users__search"
          placeholder="Search videos…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <span className="admin-users__count">{filtered.length} videos</span>
      </div>

      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Title</th>
              <th>Uploader</th>
              <th>Category</th>
              <th>Views</th>
              <th>Likes</th>
              <th>Size</th>
              <th>Date</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((v) => (
              <tr key={v._id}>
                <td>
                  <div className="admin-table__title" title={v.title}>
                    {v.title}
                  </div>
                  {v.originalFilename && (
                    <div className="admin-table__filename">{v.originalFilename}</div>
                  )}
                </td>
                <td>{v.uploaderName || v.uploader?.username || '—'}</td>
                <td><span className="admin-badge admin-badge--cat">{v.category}</span></td>
                <td>{formatViews(v.views)}</td>
                <td>{formatViews(v.likes)}</td>
                <td>{formatBytes(v.fileSize)}</td>
                <td className="admin-table__date">{new Date(v.createdAt).toLocaleDateString()}</td>
                <td>
                  <button
                    className="admin-act-btn admin-act-btn--danger"
                    onClick={() => onDelete(v._id, v.title)}
                    title="Delete video"
                  >
                    <TrashIcon />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ── Icons ────────────────────────────────────────────────── */
const ShieldIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
  </svg>
);
const DashIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/>
    <rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/>
  </svg>
);
const UsersIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/>
    <path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>
  </svg>
);
const VideoIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2" ry="2"/>
  </svg>
);
const ChatIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
  </svg>
);
const EyeIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>
  </svg>
);
const StorageIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/>
    <path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/>
  </svg>
);
const BanIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="10"/><line x1="4.93" y1="4.93" x2="19.07" y2="19.07"/>
  </svg>
);
const CheckIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="20 6 9 17 4 12"/>
  </svg>
);
const TrashIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/>
    <path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/>
  </svg>
);
