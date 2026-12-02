import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, Lock, Mail, ArrowRight, GraduationCap, Briefcase, ShieldCheck, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getHomeRouteForRole } from '../components/common/ProtectedRoute';

const PORTAL_META = {
  student: {
    title: 'Student Portal Login',
    subtitle: 'Report campus issues, track progress, and view official responses.',
    icon: GraduationCap,
    demoAccounts: [{ label: 'Demo Student (KITSW)', email: 'student@kitsw.edu', password: 'Student@123' }],
    registerTo: '/register/student',
    registerLabel: 'New student? Register here',
  },
  faculty: {
    title: 'Faculty Grievance Portal',
    subtitle: 'Access your isolated, confidential workplace and administrative grievance portal.',
    icon: Briefcase,
    demoAccounts: [{ label: 'Demo Faculty (KITSW)', email: 'faculty@kitsw.edu', password: 'Faculty@123' }],
    registerTo: '/register/faculty',
    registerLabel: 'New faculty member? Request account',
  },
  admin: {
    title: 'Administration & Department Portal',
    subtitle: 'Institutional sign-in for College Administrators and Department Heads.',
    icon: ShieldCheck,
    demoAccounts: [
      { label: 'Demo Admin (KITSW)', email: 'admin@kitsw.edu', password: 'Admin@123' },
      { label: 'Demo Dept Head (Hostel)', email: 'hostel.head@kitsw.edu', password: 'Dept@123' },
    ],
    registerTo: null,
    registerLabel: 'Administrator accounts are provisioned internally.',
  },
};

export default function LoginPage({ portalRole = 'student' }) {
  const meta = PORTAL_META[portalRole] || PORTAL_META.student;
  const Icon = meta.icon;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const loggedInUser = await login({ email, password, portalRole });
      navigate(getHomeRouteForRole(loggedInUser.role), { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to sign in. Please verify your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-page)', display: 'flex', flexDirection: 'column' }}>
      <header className="topbar">
        <Link to="/" className="brand-lockup">
          <div className="brand-mark">
            <Eye size={19} />
          </div>
          <div>
            <div className="brand-name">KitsEye</div>
            <div className="brand-sub">College Grievance Platform</div>
          </div>
        </Link>
        <div style={{ display: 'flex', gap: 8 }}>
          <Link to="/login/student" className={`btn btn-sm ${portalRole === 'student' ? 'btn-primary' : 'btn-ghost'}`}>
            Student
          </Link>
          <Link to="/login/faculty" className={`btn btn-sm ${portalRole === 'faculty' ? 'btn-primary' : 'btn-ghost'}`}>
            Faculty
          </Link>
          <Link to="/login/admin" className={`btn btn-sm ${portalRole === 'admin' ? 'btn-primary' : 'btn-ghost'}`}>
            Admin / Dept
          </Link>
        </div>
      </header>

      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
        <div className="card" style={{ width: '100%', maxWidth: 450, padding: 30, boxShadow: 'var(--shadow-md)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 18 }}>
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: 11,
                background: 'var(--brand-red-soft)',
                color: 'var(--brand-red)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Icon size={22} />
            </div>
            <div>
              <h1 style={{ fontSize: '1.3rem', fontWeight: 800 }}>{meta.title}</h1>
              <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>{meta.subtitle}</p>
            </div>
          </div>

          {error && (
            <div className="alert alert-error" style={{ marginBottom: 16 }}>
              <AlertCircle size={17} style={{ flexShrink: 0, marginTop: 1 }} />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 15 }}>
            <div className="form-group">
              <label className="form-label" htmlFor="login-email">
                Institutional Email <span className="req">*</span>
              </label>
              <div className="search-input-wrap">
                <Mail size={16} />
                <input
                  id="login-email"
                  type="email"
                  required
                  className="form-input"
                  placeholder="name@college.edu"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="login-password">
                Password <span className="req">*</span>
              </label>
              <div className="search-input-wrap">
                <Lock size={16} />
                <input
                  id="login-password"
                  type="password"
                  required
                  className="form-input"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
            </div>

            <button type="submit" className="btn btn-primary btn-lg" disabled={submitting} style={{ width: '100%' }}>
              {submitting ? 'Signing In...' : 'Sign In'} <ArrowRight size={17} />
            </button>
          </form>

          {/* Demo Autofill Helper */}
          <div
            style={{
              marginTop: 20,
              padding: 12,
              borderRadius: 'var(--radius-sm)',
              background: 'var(--bg-page)',
              border: '1px solid var(--border)',
            }}
          >
            <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: 8, textTransform: 'uppercase' }}>
              Seed Demo Quick-Fill
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {meta.demoAccounts.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => {
                    setEmail(acc.email);
                    setPassword(acc.password);
                    setError('');
                  }}
                >
                  {acc.label}
                </button>
              ))}
            </div>
          </div>

          <div style={{ marginTop: 18, textAlign: 'center', fontSize: '0.84rem', color: 'var(--text-muted)' }}>
            {meta.registerTo ? (
              <Link to={meta.registerTo} style={{ color: 'var(--brand-red)', fontWeight: 600 }}>
                {meta.registerLabel}
              </Link>
            ) : (
              <span>{meta.registerLabel}</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
