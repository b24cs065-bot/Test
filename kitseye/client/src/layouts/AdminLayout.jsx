import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  Eye,
  LayoutDashboard,
  ClipboardList,
  Clock,
  Loader2,
  CheckCircle2,
  XCircle,
  Flag,
  Building2,
  Briefcase,
  Users,
  BarChart3,
  Bell,
  Settings,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import NotificationBell from '../components/common/NotificationBell';

const SIDEBAR_ITEMS = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/complaints', label: 'All Complaints', icon: ClipboardList, end: true },
  { to: '/admin/complaints?status=Pending Review', label: 'Pending Review', icon: Clock, statusMatch: 'Pending Review' },
  { to: '/admin/complaints?status=active_pipeline', label: 'In Progress', icon: Loader2, statusMatch: 'active_pipeline' },
  { to: '/admin/complaints?status=Resolved', label: 'Resolved', icon: CheckCircle2, statusMatch: 'Resolved' },
  { to: '/admin/complaints?status=Rejected', label: 'Rejected', icon: XCircle, statusMatch: 'Rejected' },
  { to: '/admin/flagged', label: 'Flagged / Inappropriate', icon: Flag },
  { to: '/admin/departments', label: 'Departments', icon: Building2 },
  { to: '/admin/faculty-complaints', label: 'Faculty Complaints', icon: Briefcase },
  { to: '/admin/users', label: 'Users', icon: Users },
  { to: '/admin/reports', label: 'Reports & Analytics', icon: BarChart3 },
  { to: '/admin/notifications', label: 'Notifications', icon: Bell },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
];

export default function AdminLayout({ children }) {
  const { user, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <div className="sidebar-layout">
      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-header">
          <NavLink to="/admin" className="brand-lockup" onClick={() => setSidebarOpen(false)}>
            <div className="brand-mark">
              <Eye size={19} />
            </div>
            <div>
              <div className="brand-name">KitsEye</div>
              <div className="brand-sub">{user?.collegeId?.code || 'ADMIN'} Governance</div>
            </div>
          </NavLink>
          <button
            type="button"
            className="btn btn-ghost mobile-only"
            style={{ padding: 6 }}
            onClick={() => setSidebarOpen(false)}
          >
            <X size={18} />
          </button>
        </div>

        <nav className="sidebar-nav" aria-label="Administrator navigation">
          <div className="sidebar-section-label">Grievance Pipeline</div>
          {SIDEBAR_ITEMS.slice(0, 7).map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.label}
                to={item.to}
                end={item.end}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) => {
                  const params = new URLSearchParams(window.location.search);
                  const currentStatus = params.get('status');
                  let active = isActive;
                  if (item.statusMatch) {
                    active = window.location.pathname === '/admin/complaints' && currentStatus === item.statusMatch;
                  } else if (item.to === '/admin/complaints') {
                    active = window.location.pathname === '/admin/complaints' && !currentStatus;
                  }
                  return `sidebar-item ${active ? 'active' : ''}`;
                }}
              >
                <span className="sidebar-item-left">
                  <Icon size={17} />
                  {item.label}
                </span>
              </NavLink>
            );
          })}

          <div className="sidebar-section-label">Institution & Insights</div>
          {SIDEBAR_ITEMS.slice(7).map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) => `sidebar-item ${isActive ? 'active' : ''}`}
              >
                <span className="sidebar-item-left">
                  <Icon size={17} />
                  {item.label}
                </span>
              </NavLink>
            );
          })}

          <div style={{ marginTop: 'auto', paddingTop: 12, borderTop: '1px solid var(--border)' }}>
            <button
              type="button"
              onClick={handleLogout}
              className="sidebar-item"
              style={{ color: 'var(--danger)' }}
            >
              <span className="sidebar-item-left">
                <LogOut size={17} />
                Logout
              </span>
            </button>
          </div>
        </nav>
      </aside>

      <div className="sidebar-main">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="btn btn-ghost mobile-only"
              style={{ padding: 6 }}
              onClick={() => setSidebarOpen(true)}
            >
              <Menu size={20} />
            </button>
            <div>
              <div style={{ fontSize: '0.92rem', fontWeight: 700 }}>{user?.collegeId?.name}</div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                Institutional Grievance Administration Console
              </div>
            </div>
          </div>

          <div className="topbar-right">
            <NotificationBell />
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: '0.84rem', fontWeight: 600 }}>{user?.name}</div>
              <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>Administrator</div>
            </div>
          </div>
        </header>

        <main className="sidebar-content">{children}</main>
      </div>
    </div>
  );
}
