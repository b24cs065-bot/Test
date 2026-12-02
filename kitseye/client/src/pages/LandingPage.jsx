import React from 'react';
import { Link } from 'react-router-dom';
import {
  Eye,
  ShieldCheck,
  Lock,
  GitBranch,
  BarChart3,
  Briefcase,
  ArrowRight,
  GraduationCap,
  Building2,
  CheckCircle2,
  FileSearch,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getHomeRouteForRole } from '../components/common/ProtectedRoute';

export default function LandingPage() {
  const { user } = useAuth();

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-page)', display: 'flex', flexDirection: 'column' }}>
      {/* Top Navbar */}
      <header className="topbar" style={{ padding: '0 32px' }}>
        <Link to="/" className="brand-lockup">
          <div className="brand-mark">
            <Eye size={19} />
          </div>
          <div>
            <div className="brand-name">KitsEye</div>
            <div className="brand-sub">Institutional Grievance Platform</div>
          </div>
        </Link>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {user ? (
            <Link to={getHomeRouteForRole(user.role)} className="btn btn-primary">
              Go to Dashboard <ArrowRight size={16} />
            </Link>
          ) : (
            <>
              <Link to="/login/student" className="btn btn-ghost">
                Student Login
              </Link>
              <Link to="/login/faculty" className="btn btn-ghost desktop-nav">
                Faculty Login
              </Link>
              <Link to="/login/admin" className="btn btn-secondary">
                Admin / Dept Portal
              </Link>
              <Link to="/register/student" className="btn btn-primary">
                Register
              </Link>
            </>
          )}
        </div>
      </header>

      {/* Hero Section */}
      <section
        style={{
          background: 'linear-gradient(180deg, #FFFFFF 0%, #F6F7F9 100%)',
          borderBottom: '1px solid var(--border)',
          padding: '64px 24px',
        }}
      >
        <div
          style={{
            maxWidth: 1200,
            margin: '0 auto',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
            gap: 48,
            alignItems: 'center',
          }}
        >
          <div>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                padding: '6px 12px',
                borderRadius: 999,
                background: 'var(--brand-red-soft)',
                color: 'var(--brand-red)',
                fontSize: '0.8rem',
                fontWeight: 700,
                marginBottom: 18,
              }}
            >
              <ShieldCheck size={15} />
              A Safer, Transparent and More Responsive College
            </div>
            <h1 style={{ fontSize: 'clamp(2rem, 3.6vw, 2.9rem)', fontWeight: 800, lineHeight: 1.15, marginBottom: 18 }}>
              Raise Your Voice.{' '}
              <span style={{ color: 'var(--brand-red)' }}>Build a Better Campus.</span>
            </h1>
            <p style={{ fontSize: '1.05rem', color: 'var(--text-secondary)', lineHeight: 1.65, marginBottom: 28, maxWidth: 560 }}>
              KitsEye replaces fragmented WhatsApp messages and paper complaint boxes with a structured,
              auditable institutional grievance platform connecting students, faculty, departments, and administration.
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
              <Link to="/login/student" className="btn btn-primary btn-lg">
                Student Portal <ArrowRight size={17} />
              </Link>
              <Link to="/login/faculty" className="btn btn-accent btn-lg">
                Faculty Portal
              </Link>
              <Link to="/login/admin" className="btn btn-secondary btn-lg">
                Admin & HOD Login
              </Link>
            </div>
          </div>

          {/* Institutional Workflow Visual Card */}
          <div className="card" style={{ padding: 28, boxShadow: 'var(--shadow-md)', borderTop: '4px solid var(--brand-red)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
              <div>
                <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--brand-red)', textTransform: 'uppercase' }}>
                  Structured Accountability
                </div>
                <h3 style={{ fontSize: '1.15rem', marginTop: 2 }}>End-to-End Grievance Lifecycle</h3>
              </div>
              <span className="badge badge-resolved">Real-Time Tracking</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {[
                { step: '01', title: 'Report Safely (Normal or Anonymous)', desc: 'Upload evidence securely with auto-suggested department routing.' },
                { step: '02', title: 'Administrative Review & Moderation', desc: 'Approve, verify, and assign cases to accountable department heads.' },
                { step: '03', title: 'Department Resolution & Audit Trail', desc: 'Track every status transition with timestamps, remarks, and feedback.' },
              ].map((item) => (
                <div
                  key={item.step}
                  style={{
                    display: 'flex',
                    gap: 14,
                    padding: '12px 14px',
                    borderRadius: 'var(--radius-md)',
                    background: 'var(--bg-page)',
                    border: '1px solid var(--border)',
                  }}
                >
                  <div
                    style={{
                      width: 34,
                      height: 34,
                      borderRadius: 8,
                      background: 'var(--brand-red)',
                      color: '#fff',
                      fontWeight: 800,
                      fontSize: '0.85rem',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    {item.step}
                  </div>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.9rem', marginBottom: 2 }}>{item.title}</div>
                    <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>{item.desc}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Role Entry Cards */}
      <section style={{ maxWidth: 1200, margin: '0 auto', padding: '52px 24px', width: '100%' }}>
        <div style={{ textAlign: 'center', marginBottom: 34 }}>
          <h2 style={{ fontSize: '1.65rem', fontWeight: 800 }}>Role-Specific Institutional Portals</h2>
          <p style={{ color: 'var(--text-muted)', marginTop: 6 }}>
            Strictly isolated workflows tailored to every campus stakeholder
          </p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(255px, 1fr))', gap: 18 }}>
          {[
            {
              title: 'Student Portal',
              icon: GraduationCap,
              color: 'var(--brand-red)',
              desc: 'Submit normal or anonymous grievances, attach evidence, and track every stage.',
              to: '/login/student',
              cta: 'Student Login',
            },
            {
              title: 'Faculty Portal',
              icon: Briefcase,
              color: 'var(--brand-orange)',
              desc: 'Dedicated confidential channel for workplace, administrative, and safety concerns.',
              to: '/login/faculty',
              cta: 'Faculty Login',
            },
            {
              title: 'Department Coordinator',
              icon: Building2,
              color: '#1D4ED8',
              desc: 'Manage department-assigned grievances, request clarifications, and log resolutions.',
              to: '/login/admin',
              cta: 'Department Login',
            },
            {
              title: 'Administration & Governance',
              icon: BarChart3,
              color: '#15803D',
              desc: 'Full institutional oversight, moderation queue, department analytics, and CSV reports.',
              to: '/login/admin',
              cta: 'Admin Console',
            },
          ].map((card) => {
            const Icon = card.icon;
            return (
              <div key={card.title} className="card" style={{ padding: 22, display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div
                  style={{
                    width: 42,
                    height: 42,
                    borderRadius: 10,
                    background: `${card.color}15`,
                    color: card.color,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Icon size={21} />
                </div>
                <h3 style={{ fontSize: '1.08rem' }}>{card.title}</h3>
                <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', flex: 1 }}>{card.desc}</p>
                <Link to={card.to} className="btn btn-secondary" style={{ width: '100%', justifyContent: 'space-between' }}>
                  {card.cta} <ArrowRight size={15} />
                </Link>
              </div>
            );
          })}
        </div>
      </section>

      {/* Capabilities Strip */}
      <section style={{ background: '#fff', borderTop: '1px solid var(--border)', borderBottom: '1px solid var(--border)', padding: '48px 24px' }}>
        <div style={{ maxWidth: 1200, margin: '0 auto', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: 24 }}>
          {[
            { icon: Lock, title: 'Separated Anonymity Vault', text: 'Anonymous identity is stored separately from complaint records and never exposed in ordinary admin or department views.' },
            { icon: GitBranch, title: 'Multi-College Isolation', text: 'Every query, department, user, and analytics chart is strictly isolated per institution.' },
            { icon: FileSearch, title: 'Moderation Without Censorship', text: 'Configurable keyword moderation flags strong language for human review without auto-rejecting genuine complaints.' },
            { icon: CheckCircle2, title: 'Protected Evidence Storage', text: 'Supporting images and PDFs are served only via authenticated, role-authorized API endpoints.' },
          ].map((feat) => {
            const Icon = feat.icon;
            return (
              <div key={feat.title} style={{ display: 'flex', gap: 12 }}>
                <Icon size={20} color="var(--brand-red)" style={{ flexShrink: 0, marginTop: 2 }} />
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.92rem', marginBottom: 4 }}>{feat.title}</div>
                  <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>{feat.text}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <footer style={{ padding: '22px 24px', textAlign: 'center', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
        KitsEye — College Grievance Management & Institutional Accountability Platform • Built for Modern Higher Education Institutions
      </footer>
    </div>
  );
}
