import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, Check, ExternalLink } from 'lucide-react';
import PortalLayout from '../../layouts/PortalLayout';
import AdminLayout from '../../layouts/AdminLayout';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { EmptyState, TableSkeleton } from '../../components/common/EmptyState';

export default function NotificationsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/notifications?limit=50');
      setNotifications(data.notifications || []);
      setUnreadCount(data.unreadCount || 0);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const markRead = async (n) => {
    if (!n.isRead) {
      await api.patch(`/notifications/${n._id}/read`);
      setNotifications((prev) => prev.map((x) => (x._id === n._id ? { ...x, isRead: true } : x)));
      setUnreadCount((c) => Math.max(0, c - 1));
    }
    if (n.complaintRef) {
      if (n.complaintModel === 'FacultyComplaint') {
        navigate(user.role === 'admin' ? `/admin/faculty-complaints/${n.complaintRef}` : `/faculty/complaints/${n.complaintRef}`);
      } else {
        const prefix =
          user.role === 'admin' ? '/admin/complaints' : user.role === 'department_head' ? '/department/complaints' : '/student/complaints';
        navigate(`${prefix}/${n.complaintRef}`);
      }
    }
  };

  const markAllRead = async () => {
    await api.patch('/notifications/read-all');
    setNotifications((prev) => prev.map((x) => ({ ...x, isRead: true })));
    setUnreadCount(0);
  };

  const Layout = user?.role === 'admin' ? AdminLayout : PortalLayout;

  return (
    <Layout>
      <div className="page-header">
        <div>
          <h1 className="page-title">Notifications Center</h1>
          <p className="page-subtitle">Real-time updates for submissions, approvals, assignments, and resolutions.</p>
        </div>
        {unreadCount > 0 && (
          <button type="button" className="btn btn-secondary" onClick={markAllRead}>
            <Check size={16} /> Mark All Read ({unreadCount})
          </button>
        )}
      </div>

      <div className="card">
        {loading ? (
          <TableSkeleton rows={5} />
        ) : notifications.length === 0 ? (
          <EmptyState icon={Bell} title="No notifications yet" description="You will see grievance status alerts here." />
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            {notifications.map((n) => (
              <div
                key={n._id}
                style={{
                  padding: '16px 20px',
                  borderBottom: '1px solid var(--border)',
                  background: n.isRead ? '#fff' : '#FEF7F7',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 16,
                  flexWrap: 'wrap',
                }}
              >
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                    {!n.isRead && <span style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--brand-red)' }} />}
                    <strong style={{ fontSize: '0.94rem' }}>{n.title}</strong>
                    {n.complaintId && <span className="badge badge-neutral">{n.complaintId}</span>}
                  </div>
                  <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>{n.message}</p>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    {new Date(n.createdAt).toLocaleString()}
                  </span>
                </div>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => markRead(n)}>
                  {n.complaintRef ? (
                    <>
                      Open Case <ExternalLink size={13} />
                    </>
                  ) : (
                    'Mark Read'
                  )}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
}
