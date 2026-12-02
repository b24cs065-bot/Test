import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  ClipboardList,
  Clock,
  Loader2,
  CheckCircle2,
  XCircle,
  Flag,
  AlertTriangle,
  TrendingUp,
  Eye,
  Lock,
  Check,
  Users,
} from 'lucide-react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  LineChart,
  Line,
  Legend,
} from 'recharts';
import AdminLayout from '../../layouts/AdminLayout';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { StatusBadge, PriorityBadge } from '../../components/common/StatusBadge';
import { TableSkeleton } from '../../components/common/EmptyState';

const CHART_COLORS = ['#C81016', '#F47721', '#1D4ED8', '#15803D', '#6D28D9', '#0891B2', '#D97706', '#6B7280'];

export default function AdminDashboard() {
  const { showToast } = useToast();
  const [overview, setOverview] = useState(null);
  const [recentComplaints, setRecentComplaints] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [range, setRange] = useState('90d');
  const [loading, setLoading] = useState(true);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const [dashRes, analyticsRes] = await Promise.all([
        api.get('/admin/dashboard'),
        api.get(`/admin/analytics?range=${range}`),
      ]);
      setOverview(dashRes.data.overview);
      setRecentComplaints(dashRes.data.recentComplaints || []);
      setAnalytics(analyticsRes.data.analytics);
    } finally {
      setLoading(false);
    }
  }, [range]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleQuickApprove = async (complaint) => {
    try {
      await api.patch(`/admin/complaints/${complaint._id}/approve`, {
        departmentId: complaint.suggestedDepartmentId?._id || '',
        remarks: 'Quick-approved by Administrator.',
      });
      showToast(`${complaint.complaintId} approved.`, 'success');
      loadDashboard();
    } catch (err) {
      showToast(err.response?.data?.message || 'Unable to approve.', 'error');
    }
  };

  const cards = overview
    ? [
        { label: 'Total Complaints', value: overview.total, Icon: ClipboardList, bg: '#FEF2F2', color: '#C81016' },
        { label: 'Pending Review', value: overview.pendingReview, Icon: Clock, bg: '#FFFBEB', color: '#B45309' },
        { label: 'In Progress', value: overview.inProgress, Icon: Loader2, bg: '#F5F3FF', color: '#6D28D9' },
        { label: 'Resolved', value: overview.resolved, Icon: CheckCircle2, bg: '#ECFDF5', color: '#15803D' },
        { label: 'Rejected', value: overview.rejected, Icon: XCircle, bg: '#FEF2F2', color: '#991B1B' },
        { label: 'Flagged Complaints', value: overview.flagged, Icon: Flag, bg: '#FFF7ED', color: '#C2410C' },
      ]
    : [];

  return (
    <AdminLayout>
      <div className="page-header">
        <div>
          <h1 className="page-title">Institutional Governance Overview</h1>
          <p className="page-subtitle">Real-time grievance pipeline, SLA metrics, and campus department analytics</p>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <select className="form-select" style={{ width: 'auto' }} value={range} onChange={(e) => setRange(e.target.value)}>
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
            <option value="90d">Last 3 Months</option>
          </select>
          <Link to="/admin/reports" className="btn btn-primary">
            Reports & CSV Export
          </Link>
        </div>
      </div>

      {/* 6 Overview Cards */}
      {loading && !overview ? (
        <div className="stats-grid">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="skeleton" style={{ height: 98 }} />
          ))}
        </div>
      ) : (
        <div className="stats-grid">
          {cards.map((c) => {
            const Icon = c.Icon;
            return (
              <div key={c.label} className="stat-card">
                <div>
                  <div className="stat-label">{c.label}</div>
                  <div className="stat-value">{c.value}</div>
                </div>
                <div className="stat-icon" style={{ background: c.bg, color: c.color }}>
                  <Icon size={20} />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Performance Indicators Strip */}
      {overview && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
            gap: 14,
            marginBottom: 22,
          }}
        >
          <div className="card" style={{ padding: '14px 18px', display: 'flex', alignItems: 'center', gap: 12 }}>
            <TrendingUp size={20} color="var(--success)" />
            <div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600 }}>Resolution Rate</div>
              <div style={{ fontSize: '1.15rem', fontWeight: 800 }}>{overview.resolutionRate}%</div>
            </div>
          </div>

          <div className="card" style={{ padding: '14px 18px', display: 'flex', alignItems: 'center', gap: 12 }}>
            <Clock size={20} color="#1D4ED8" />
            <div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600 }}>Avg Resolution Time</div>
              <div style={{ fontSize: '1.15rem', fontWeight: 800 }}>
                {overview.avgResolutionDays} days ({overview.avgResolutionHours} hrs)
              </div>
            </div>
          </div>

          <Link to="/admin/complaints?overdue=true" className="card" style={{ padding: '14px 18px', display: 'flex', alignItems: 'center', gap: 12 }}>
            <AlertTriangle size={20} color="var(--brand-orange)" />
            <div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                Overdue (&gt;{overview.overdueThresholdDays}d)
              </div>
              <div style={{ fontSize: '1.15rem', fontWeight: 800 }}>{overview.overdue} cases</div>
            </div>
          </Link>

          <Link to="/admin/users?accountStatus=pending" className="card" style={{ padding: '14px 18px', display: 'flex', alignItems: 'center', gap: 12 }}>
            <Users size={20} color="var(--brand-red)" />
            <div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600 }}>Pending Faculty Approvals</div>
              <div style={{ fontSize: '1.15rem', fontWeight: 800 }}>{overview.pendingFacultyApprovals}</div>
            </div>
          </Link>
        </div>
      )}

      {/* Charts Grid */}
      {analytics && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: 18, marginBottom: 22 }}>
          <div className="card">
            <div className="card-header">
              <strong>Complaints by Category</strong>
            </div>
            <div className="card-body" style={{ height: 280 }}>
              {analytics.byCategory.length === 0 ? (
                <div style={{ textAlign: 'center', paddingTop: 90, color: 'var(--text-muted)' }}>No data in selected range</div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={analytics.byCategory} dataKey="value" nameKey="name" innerRadius={55} outerRadius={90} paddingAngle={3}>
                      {analytics.byCategory.map((entry, idx) => (
                        <Cell key={entry.name} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <strong>Monthly Complaint Trends</strong>
            </div>
            <div className="card-body" style={{ height: 280 }}>
              {analytics.monthlyTrends.length === 0 ? (
                <div style={{ textAlign: 'center', paddingTop: 90, color: 'var(--text-muted)' }}>No trend data in range</div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={analytics.monthlyTrends}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                    <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Legend />
                    <Line type="monotone" dataKey="submitted" name="Submitted" stroke="#C81016" strokeWidth={2.5} />
                    <Line type="monotone" dataKey="resolved" name="Resolved" stroke="#15803D" strokeWidth={2.5} />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <strong>Department-wise Complaints</strong>
            </div>
            <div className="card-body" style={{ height: 280 }}>
              {analytics.byDepartment.length === 0 ? (
                <div style={{ textAlign: 'center', paddingTop: 90, color: 'var(--text-muted)' }}>No department data</div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.byDepartment}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                    <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="total" name="Total" fill="#F47721" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="resolved" name="Resolved" fill="#15803D" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <strong>Complaint Status Overview</strong>
            </div>
            <div className="card-body" style={{ height: 280 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.byStatus}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                  <XAxis dataKey="status" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="count" name="Complaints" fill="#C81016" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* Recent Complaints Table */}
      <div className="card">
        <div className="card-header">
          <div>
            <strong>Recent Institutional Complaints</strong>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Latest submissions across campus departments</div>
          </div>
          <Link to="/admin/complaints" className="btn btn-secondary btn-sm">
            View All Complaints
          </Link>
        </div>

        {loading && recentComplaints.length === 0 ? (
          <TableSkeleton rows={5} />
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Complaint ID</th>
                  <th>Title</th>
                  <th>Category</th>
                  <th>Location</th>
                  <th>Reporter</th>
                  <th>Department</th>
                  <th>Date</th>
                  <th>Status</th>
                  <th>Priority</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {recentComplaints.map((c, idx) => (
                  <tr key={c._id}>
                    <td>{idx + 1}</td>
                    <td>
                      <strong style={{ color: 'var(--brand-red)' }}>{c.complaintId}</strong>
                    </td>
                    <td style={{ maxWidth: 210, fontWeight: 600 }}>{c.title}</td>
                    <td>
                      <span className="badge badge-neutral">{c.category}</span>
                    </td>
                    <td>{c.location || '—'}</td>
                    <td>
                      {c.isAnonymous ? (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: 'var(--text-muted)' }}>
                          <Lock size={12} /> Anonymous
                        </span>
                      ) : (
                        c.reporter?.name || 'Student'
                      )}
                    </td>
                    <td>{c.assignedDepartmentId?.code || c.suggestedDepartmentId?.code || 'Unassigned'}</td>
                    <td>{new Date(c.createdAt).toLocaleDateString()}</td>
                    <td>
                      <StatusBadge status={c.status} />
                    </td>
                    <td>
                      <PriorityBadge priority={c.priority} />
                    </td>
                    <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                      <div style={{ display: 'inline-flex', gap: 6 }}>
                        {c.status === 'Pending Review' && (
                          <button
                            type="button"
                            className="btn btn-success btn-sm"
                            title="Quick Approve"
                            onClick={() => handleQuickApprove(c)}
                          >
                            <Check size={13} />
                          </button>
                        )}
                        <Link to={`/admin/complaints/${c._id}`} className="btn btn-secondary btn-sm">
                          <Eye size={13} /> Review
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
