import React from 'react';
import { ShieldCheck, Lock, Clock, HelpCircle, Mail } from 'lucide-react';
import PortalLayout from '../layouts/PortalLayout';
import { useAuth } from '../context/AuthContext';

export default function AboutPage() {
  const { user } = useAuth();

  return (
    <PortalLayout>
      <div className="page-header">
        <div>
          <h1 className="page-title">About KitsEye & Grievance Guidelines</h1>
          <p className="page-subtitle">
            Institutional accountability standards and submission guidelines for {user?.collegeId?.name}
          </p>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 18 }}>
        <div className="card">
          <div className="card-header">
            <strong style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <ShieldCheck size={18} color="var(--brand-red)" /> Core Objectives
            </strong>
          </div>
          <div className="card-body" style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: 10 }}>
            <p>
              KitsEye centralizes academic, hostel, IT, transport, cleanliness, and campus grievances into a single
              transparent workflow so no concern is lost across informal groups or paper registers.
            </p>
            <p>
              Every submission receives a unique tracking ID, enters administrative verification, routes to the
              accountable department, and maintains an immutable action history.
            </p>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <strong style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Lock size={18} color="var(--brand-orange)" /> Anonymous Reporting Privacy
            </strong>
          </div>
          <div className="card-body" style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: 10 }}>
            <p>
              When you toggle <strong>Anonymous Reporting</strong>, your identity is excluded from ordinary grievance
              records, department-facing views, analytics, and CSV exports.
            </p>
            <p>
              You can still track progress and reply to clarification requests from your authenticated account. Only an
              audited institutional escalation procedure can access confidential links when strictly required for safety
              or compliance.
            </p>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <strong style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Clock size={18} color="#1D4ED8" /> Expected Resolution SLA
            </strong>
          </div>
          <div className="card-body" style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div>• <strong>Initial Review:</strong> Within 24–48 working hours.</div>
            <div>• <strong>Critical Safety / Hygiene:</strong> Prioritized for immediate assignment.</div>
            <div>• <strong>Overdue Monitoring:</strong> Cases open beyond {user?.collegeId?.settings?.overdueThresholdDays || 7} days are flagged for administrative escalation.</div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <strong style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <HelpCircle size={18} color="#15803D" /> Institutional Support Desk
            </strong>
          </div>
          <div className="card-body" style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: 10 }}>
            <p>Need assistance with account access or urgent campus emergencies?</p>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600, color: 'var(--text-primary)' }}>
              <Mail size={16} color="var(--brand-red)" />
              {user?.collegeId?.contactEmail || 'grievance@kitsw.edu'}
            </div>
          </div>
        </div>
      </div>
    </PortalLayout>
  );
}
