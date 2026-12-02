import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bell, Check, ExternalLink } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';

export default function NotificationBell() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const ref = useRef(null);
  const navigate = useNavigate();

  const fetchNotifications = async () => {
    try {
      const { data } = await api.get('/notifications?limit=8');
      setNotifications(data.notifications || []);
      setUnreadCount(data.unreadCount || 0);
    } catch {
      // silent
    }
  };

  useEffect(() => {
    if (user) {
      fetchNotifications();
      const timer = setInterval(fetchNotifications, 30000);
      return () => clearInterval(timer);
    }
  }, [user]);

  useEffect(() => {
    const onDocClick = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const handleOpenItem = async (notif) => {
    if (!notif.isRead) {
      try {
        await api.patch(`/notifications/${notif._id}/read`);
        setUnreadCount((c) => Math.max(0, c - 1));
        setNotifications((prev) => prev.map((n) => (n._id === notif._id ? { ...n, isRead: true } : n)));
      } catch {
        // ignore
      }
    }
    setOpen(false);
    if (notif.complaintRef) {
      if (notif.complaintModel === 'FacultyComplaint') {
        navigate(user.role === 'admin' ? `/admin/faculty-complaints/${notif.complaintRef}` : `/faculty/complaints/${notif.complaintRef}`);
      } else {
        const prefix =
          user.role === 'admin' ? '/admin/complaints' : user.role === 'department_head' ? '/department/complaints' : '/student/complaints';
        navigate(`${prefix}/${notif.complaintRef}`);
      }
    } else {
      navigate(user.role === 'admin' ? '/admin/notifications' : '/notifications');
    }
  };

  const handleMarkAll = async () => {
    try {
      await api.patch('/notifications/read-all');
      setUnreadCount(0);
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    } catch {
      // ignore
    }
  };

  return (
    <div style={{ position: 'relative' }} ref={ref}>
      <button
        type="button"
        className="btn btn-ghost"
        style={{ padding: 8, position: 'relative' }}
        onClick={() => {
          setOpen((v) => !v);
          if (!open) fetchNotifications();
        }}
        aria-label="Notifications"
      >
        <Bell size={19} />
        {unreadCount > 0 && (
          <span
            style={{
              position: 'absolute',
              top: 3,
              right: 3,
              minWidth: 17,
              height: 17,
              padding: '0 4px',
              borderRadius: 999,
              background: 'var(--brand-red)',
              color: '#fff',
              fontSize: '0.68rem',
              fontWeight: 700,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="popover-menu" style={{ width: 340, maxWidth: '90vw' }}>
          <div
            style={{
              padding: '12px 14px',
              borderBottom: '1px solid var(--border)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <strong style={{ fontSize: '0.88rem' }}>Notifications ({unreadCount} unread)</strong>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAll}
                className="btn btn-ghost btn-sm"
                style={{ fontSize: '0.75rem', padding: '4px 8px' }}
              >
                <Check size={13} /> Mark all read
              </button>
            )}
          </div>
          <div style={{ maxHeight: 330, overflowY: 'auto' }}>
            {notifications.length === 0 ? (
              <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.84rem' }}>
                No notifications yet.
              </div>
            ) : (
              notifications.map((n) => (
                <button
                  key={n._id}
                  type="button"
                  onClick={() => handleOpenItem(n)}
                  style={{
                    width: '100%',
                    textAlign: 'left',
                    padding: '11px 14px',
                    border: 'none',
                    borderBottom: '1px solid var(--border)',
                    background: n.isRead ? '#fff' : '#FEF7F7',
                    cursor: 'pointer',
                    display: 'block',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, marginBottom: 3 }}>
                    <span style={{ fontWeight: n.isRead ? 500 : 700, fontSize: '0.83rem', color: 'var(--text-primary)' }}>
                      {n.title}
                    </span>
                    {!n.isRead && (
                      <span
                        style={{
                          width: 7,
                          height: 7,
                          borderRadius: '50%',
                          background: 'var(--brand-red)',
                          marginTop: 5,
                          flexShrink: 0,
                        }}
                      />
                    )}
                  </div>
                  <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', lineHeight: 1.4 }}>{n.message}</p>
                  <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: 4, display: 'inline-block' }}>
                    {new Date(n.createdAt).toLocaleString()}
                  </span>
                </button>
              ))
            )}
          </div>
          <div style={{ padding: '10px 14px', borderTop: '1px solid var(--border)', textAlign: 'center' }}>
            <Link
              to={user.role === 'admin' ? '/admin/notifications' : '/notifications'}
              onClick={() => setOpen(false)}
              style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--brand-red)', display: 'inline-flex', alignItems: 'center', gap: 5 }}
            >
              View all notifications <ExternalLink size={13} />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
