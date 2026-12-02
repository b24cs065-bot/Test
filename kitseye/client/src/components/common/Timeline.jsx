import React from 'react';
import { CheckCircle2, Clock, FileCheck, UserCheck, Wrench, XCircle, HelpCircle } from 'lucide-react';

const LIFECYCLE_STEPS = [
  'Complaint Submitted',
  'Under Administrative Review',
  'Approved',
  'Assigned to Department',
  'Work in Progress',
  'Resolved',
];

function getStepIndex(status, hasDepartment) {
  if (status === 'Rejected') return 1;
  if (status === 'Pending Review') return 1;
  if (status === 'Approved') return hasDepartment ? 3 : 2;
  if (status === 'In Progress' || status === 'Awaiting Information') return 4;
  if (status === 'Resolved') return 5;
  return 0;
}

export default function Timeline({ history = [], currentStatus, hasDepartment }) {
  const activeStep = getStepIndex(currentStatus, hasDepartment);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      {/* Visual Lifecycle Stepper */}
      <div>
        <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: 12, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
          Resolution Lifecycle
        </div>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))',
            gap: 8,
          }}
        >
          {LIFECYCLE_STEPS.map((label, idx) => {
            const isRejected = currentStatus === 'Rejected' && idx > 1;
            const completed = currentStatus !== 'Rejected' && idx <= activeStep;
            const isCurrent = idx === activeStep;
            return (
              <div
                key={label}
                style={{
                  padding: '10px 10px',
                  borderRadius: 'var(--radius-sm)',
                  border: `1px solid ${completed ? 'var(--brand-red)' : 'var(--border)'}`,
                  background: completed ? (isCurrent ? 'var(--brand-red-soft)' : '#FFF') : '#FAFAFB',
                  opacity: isRejected ? 0.45 : 1,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                  {completed ? (
                    <CheckCircle2 size={14} color="var(--brand-red)" />
                  ) : (
                    <Clock size={14} color="var(--text-muted)" />
                  )}
                  <span style={{ fontSize: '0.72rem', fontWeight: 700, color: completed ? 'var(--brand-red)' : 'var(--text-muted)' }}>
                    Step {idx + 1}
                  </span>
                </div>
                <div style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-primary)', lineHeight: 1.25 }}>
                  {label}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Chronological Action History */}
      <div>
        <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: 14, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
          Chronological Action Log
        </div>
        {history.length === 0 ? (
          <p style={{ fontSize: '0.86rem', color: 'var(--text-muted)' }}>No timeline events recorded yet.</p>
        ) : (
          <div className="timeline">
            {history.map((item) => {
              let Icon = FileCheck;
              if (item.newStatus === 'Rejected') Icon = XCircle;
              else if (item.newStatus === 'In Progress') Icon = Wrench;
              else if (item.newStatus === 'Awaiting Information') Icon = HelpCircle;
              else if (item.newStatus === 'Approved') Icon = UserCheck;
              else if (item.newStatus === 'Resolved') Icon = CheckCircle2;

              return (
                <div key={item._id} className="timeline-item">
                  <div className="timeline-rail">
                    <div className="timeline-dot">
                      <Icon size={14} />
                    </div>
                    <div className="timeline-line" />
                  </div>
                  <div style={{ flex: 1, paddingBottom: 4 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
                      <strong style={{ fontSize: '0.9rem' }}>{item.action}</strong>
                      <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                        {new Date(item.timestamp).toLocaleString()}
                      </span>
                    </div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: 2 }}>
                      Actor: <strong>{item.actorLabel}</strong> • Status: <strong>{item.newStatus}</strong>
                    </div>
                    {item.remarks && (
                      <div
                        style={{
                          marginTop: 6,
                          padding: '8px 11px',
                          background: 'var(--bg-page)',
                          borderRadius: 'var(--radius-sm)',
                          fontSize: '0.83rem',
                          color: 'var(--text-primary)',
                          borderLeft: '3px solid var(--border-strong)',
                        }}
                      >
                        {item.remarks}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
