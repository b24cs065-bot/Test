import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { FilePlus2, Briefcase, Clock, Loader2, CheckCircle2, Lock, Search, Eye } from 'lucide-react';
import PortalLayout from '../../layouts/PortalLayout';
import api from '../../services/api';
import { StatusBadge, PriorityBadge } from '../../components/common/StatusBadge';
import { EmptyState, TableSkeleton } from '../../components/common/EmptyState';

export default function FacultyDashboard() {
  const [complaints, setComplaints] = useState([]);
  const [stats, setStats] = useState({ total: 0, pendingReview: 0, inProgress: 0, resolved: 0 });
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ q, status });
      const { data } = await api.get(`/faculty/complaints/my?${params.toString()}`);
      setComplaints(data.complaints || []);
      setStats(data.stats || { total: 0, pendingReview: 0, inProgress: 0, resolved: 0 });
    } finally {
      setLoading(false);
    }
  }, [q, status]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  return (
    <PortalLayout>
      <div
        className="card"
        style={{
          marginBottom: 22,
          padding: '24px 28px',
          borderLeft: '5px solid var(--brand-orange)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 16,
        }}
      >
        <div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.76rem', fontWeight: 700, color: 'var(--brand-orange)', textTransform: 'uppercase', marginBottom: 6 }}>
            <Lock size={13} /> Isolated Confidential Faculty Workflow
          </div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 800 }}>Faculty Grievance Portal</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: 4 }}>
            Submit workplace infrastructure, administrative, or safety concerns. Never exposed to students or other faculty.
          </p>
        </div>
        <Link to="/faculty/submit" className="btn btn-primary btn-lg">
          <FilePlus2 size={17} /> Submit Faculty Grievance
        </Link>
      </div>

      <div className="stats-grid">
        {[
          { label: 'Total Faculty Grievances', value: stats.total, Icon: Briefcase, bg: '#FEF2F2', color: '#C81016' },
          { label: 'Pending Review', value: stats.pendingReview, Icon: Clock, bg: '#FFFBEB', color: '#B45309' },
          { label: 'In Progress', value: stats.inProgress, Icon: Loader2, bg: '#F5F3FF', color: '#6D28D9' },
          { label: 'Resolved', value: stats.resolved, Icon: CheckCircle2, bg: '#ECFDF5', color: '#15803D' },
        ].map((card) => {
          const Icon = card.Icon;
          return (
            <div key={card.label} className="stat-card">
              <div>
                <div className="stat-label">{card.label}</div>
                <div className="stat-value">{card.value}</div>
              </div>
              <div className="stat-icon" style={{ background: card.bg, color: card.color }}>
                <Icon size={20} />
              </div>
            </div>
          );
        })}
      </div>

      <div className="card">
        <div className="card-header">
          <strong>My Confidential Grievances</strong>
          <div className="filters-bar">
            <div className="search-input-wrap" style={{ minWidth: 200 }}>
              <Search size={15} />
              <input
                type="text"
                className="form-input"
                placeholder="Search ID, title, category..."
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
            </div>
            <select className="form-select" style={{ width: 'auto' }} value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">All Statuses</option>
              <option value="Pending Review">Pending Review</option>
              <option value="Approved">Approved</option>
              <option value="In Progress">In Progress</option>
              <option value="Awaiting Information">Awaiting Information</option>
              <option value="Resolved">Resolved</option>
              <option value="Rejected">Rejected</option>
            </select>
          </div>
        </div>

        {loading ? (
          <TableSkeleton rows={4} />
        ) : complaints.length === 0 ? (
          <EmptyState
            title="No faculty grievances submitted"
            description="Your faculty grievance channel is strictly private between you and institutional administration."
            action={
              <Link to="/faculty/submit" className="btn btn-primary">
                Submit Faculty Grievance
              </Link>
            }
          />
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Reference ID</th>
                  <th>Title</th>
                  <th>Category</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th>Submitted</th>
                  <th style={{ textAlign: 'right' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {complaints.map((c) => (
                  <tr key={c._id}>
                    <td>
                      <strong style={{ color: 'var(--brand-red)' }}>{c.complaintId}</strong>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{c.title}</div>
                      {c.location && <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>{c.location}</div>}
                    </td>
                    <td>
                      <span className="badge badge-neutral">{c.category}</span>
                    </td>
                    <td>
                      <PriorityBadge priority={c.priority} />
                    </td>
                    <td>
                      <StatusBadge status={c.status} />
                    </td>
                    <td>{new Date(c.createdAt).toLocaleDateString()}</td>
                    <td style={{ textAlign: 'right' }}>
                      <Link to={`/faculty/complaints/${c._id}`} className="btn btn-secondary btn-sm">
                        <Eye size={14} /> View
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </PortalLayout>
  );
}
