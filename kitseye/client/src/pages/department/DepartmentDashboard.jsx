import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Building2, Clock, Loader2, CheckCircle2, AlertTriangle, Search, Eye, Lock } from 'lucide-react';
import PortalLayout from '../../layouts/PortalLayout';
import api from '../../services/api';
import { StatusBadge, PriorityBadge } from '../../components/common/StatusBadge';
import { EmptyState, TableSkeleton } from '../../components/common/EmptyState';

export default function DepartmentDashboard() {
  const [department, setDepartment] = useState(null);
  const [stats, setStats] = useState({ assigned: 0, pending: 0, inProgress: 0, resolved: 0, overdue: 0 });
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ q, status });
      const { data } = await api.get(`/departments/portal/dashboard?${params.toString()}`);
      setDepartment(data.department);
      setStats(data.stats || { assigned: 0, pending: 0, inProgress: 0, resolved: 0, overdue: 0 });
      setComplaints(data.complaints || []);
    } finally {
      setLoading(false);
    }
  }, [q, status]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  return (
    <PortalLayout>
      <div className="page-header">
        <div>
          <h1 className="page-title">{department?.name || 'Department'} Grievance Portal</h1>
          <p className="page-subtitle">
            Review and resolve grievances officially assigned to your department ({department?.code}). Unrelated departments are isolated.
          </p>
        </div>
      </div>

      <div className="stats-grid">
        {[
          { label: 'Assigned Complaints', value: stats.assigned, Icon: Building2, bg: '#FEF2F2', color: '#C81016' },
          { label: 'Pending Acceptance', value: stats.pending, Icon: Clock, bg: '#EFF6FF', color: '#1D4ED8' },
          { label: 'In Progress', value: stats.inProgress, Icon: Loader2, bg: '#F5F3FF', color: '#6D28D9' },
          { label: 'Resolved', value: stats.resolved, Icon: CheckCircle2, bg: '#ECFDF5', color: '#15803D' },
          { label: 'Overdue Cases', value: stats.overdue, Icon: AlertTriangle, bg: '#FFF7ED', color: '#C2410C' },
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
          <strong>Assigned Department Grievances</strong>
          <div className="filters-bar">
            <div className="search-input-wrap" style={{ minWidth: 200 }}>
              <Search size={15} />
              <input
                type="text"
                className="form-input"
                placeholder="Search ID, title, location..."
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
            </div>
            <select className="form-select" style={{ width: 'auto' }} value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">All Statuses</option>
              <option value="Approved">Approved (Awaiting Acceptance)</option>
              <option value="In Progress">In Progress</option>
              <option value="Awaiting Information">Awaiting Information</option>
              <option value="Resolved">Resolved</option>
            </select>
          </div>
        </div>

        {loading ? (
          <TableSkeleton rows={5} />
        ) : complaints.length === 0 ? (
          <EmptyState
            title="No assigned grievances found"
            description="When administrators assign grievances to your department, they will appear here."
          />
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Complaint ID</th>
                  <th>Title & Location</th>
                  <th>Category</th>
                  <th>Reporter</th>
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
                      {c.isAnonymous ? (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: 'var(--text-muted)', fontSize: '0.82rem' }}>
                          <Lock size={12} /> Anonymous Reporter
                        </span>
                      ) : (
                        <span>{c.reporter?.name || 'Student'}</span>
                      )}
                    </td>
                    <td>
                      <PriorityBadge priority={c.priority} />
                    </td>
                    <td>
                      <StatusBadge status={c.status} />
                    </td>
                    <td>{new Date(c.createdAt).toLocaleDateString()}</td>
                    <td style={{ textAlign: 'right' }}>
                      <Link to={`/department/complaints/${c._id}`} className="btn btn-primary btn-sm">
                        <Eye size={14} /> Manage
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
