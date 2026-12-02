import React, { useState, useRef, useEffect } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Eye,
  LogOut,
  User,
  ChevronDown,
  Menu,
  X,
  Home,
  FilePlus2,
  ClipboardList,
  Info,
  ShieldCheck,
  Building2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import NotificationBell from '../components/common/NotificationBell';

export default function PortalLayout({ children }) {
  const { user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);
  const dropdownRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const handler = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) setMenuOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const navItemsByRole = {
    student: [
      { to: '/student', label: 'Home', icon: Home, end: true },
      { to: '/student/submit', label: 'Submit Complaint', icon: FilePlus2 },
      { to: '/student/complaints', label: 'My Complaints', icon: ClipboardList },
      { to: '/about', label: 'About', icon: Info },
      { to: '/profile', label: 'Profile', icon: User },
    ],
    faculty: [
      { to: '/faculty', label: 'Dashboard', icon: Home, end: true },
      { to: '/faculty/submit', label: 'Submit Grievance', icon: FilePlus2 },
      { to: '/faculty/complaints', label: 'My Grievances', icon: ClipboardList },
      { to: '/about', label: 'About', icon: Info },
      { to: '/profile', label: 'Profile', icon: User },
    ],
    department_head: [
      { to: '/department', label: 'Department Portal', icon: Building2, end: true },
      { to: '/about', label: 'Guidelines', icon: Info },
      { to: '/profile', label: 'Profile', icon: User },
    ],
  };

  const navItems = navItemsByRole[user?.role] || [];

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-left">
          <button
            type="button"
            className="btn btn-ghost mobile-only"
            style={{ padding: 6 }}
            onClick={() => setMobileNav((v) => !v)}
            aria-label="Toggle navigation"
          >
            {mobileNav ? <X size={20} /> : <Menu size={20} />}
          </button>

          <Link to={navItems[0]?.to || '/'} className="brand-lockup">
            <div className="brand-mark">
              <Eye size={19} />
            </div>
            <div>
              <div className="brand-name">KitsEye</div>
              <div className="brand-sub">{user?.collegeId?.code || 'KITSW'} Campus Portal</div>
            </div>
          </Link>

          <nav className="nav-links desktop-nav" aria-label="Primary navigation">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                >
                  <Icon size={16} />
                  {item.label}
                </NavLink>
              );
            })}
          </nav>
        </div>

        <div className="topbar-right">
          <div className="desktop-nav" style={{ textAlign: 'right', marginRight: 4 }}>
            <div style={{ fontSize: '0.82rem', fontWeight: 600 }}>Welcome, {user?.name?.split(' ')[0]}</div>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
              {user?.role === 'student'
                ? `${user?.studentId || ''} • ${user?.departmentId?.code || ''}`
                : user?.role === 'department_head'
                ? `${user?.departmentId?.name || 'Department Head'}`
                : user?.designation || 'Faculty'}
            </div>
          </div>

          <NotificationBell />

          <div style={{ position: 'relative' }} ref={dropdownRef}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setMenuOpen((v) => !v)}
              style={{ gap: 6 }}
            >
              <ShieldCheck size={15} color="var(--brand-red)" />
              <span className="desktop-nav">{user?.name?.split(' ')[0]}</span>
              <ChevronDown size={14} />
            </button>
            {menuOpen && (
              <div className="popover-menu">
                <div style={{ padding: '12px 14px', borderBottom: '1px solid var(--border)' }}>
                  <div style={{ fontWeight: 700, fontSize: '0.86rem' }}>{user?.name}</div>
                  <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>{user?.email}</div>
                </div>
                <Link
                  to="/profile"
                  onClick={() => setMenuOpen(false)}
                  style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 14px', fontSize: '0.85rem' }}
                >
                  <User size={15} /> Profile & Password
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '10px 14px',
                    fontSize: '0.85rem',
                    border: 'none',
                    borderTop: '1px solid var(--border)',
                    background: 'transparent',
                    color: 'var(--danger)',
                    cursor: 'pointer',
                  }}
                >
                  <LogOut size={15} /> Logout
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {mobileNav && (
        <div
          style={{
            background: '#fff',
            borderBottom: '1px solid var(--border)',
            padding: '10px 16px',
            display: 'flex',
            flexDirection: 'column',
            gap: 4,
          }}
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setMobileNav(false)}
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              >
                <Icon size={16} />
                {item.label}
              </NavLink>
            );
          })}
        </div>
      )}

      <main className="container" style={{ flex: 1 }}>
        {children}
      </main>

      <footer
        style={{
          borderTop: '1px solid var(--border)',
          background: '#fff',
          padding: '14px 24px',
          fontSize: '0.8rem',
          color: 'var(--text-muted)',
          textAlign: 'center',
        }}
      >
        KitsEye Institutional Accountability Platform • {user?.collegeId?.name}
      </footer>
    </div>
  );
}
