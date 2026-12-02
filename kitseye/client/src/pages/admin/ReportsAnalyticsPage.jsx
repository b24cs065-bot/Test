import React, { useState, useEffect, useCallback } from 'react';
import { Download, Printer, BarChart3, Lock } from 'lucide-react';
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
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { StatusBadge } from '../../components/common/StatusBadge';

const COLORS = ['#C81016', '#F47721', '#1D4ED8', '#15803D', '#6D28D9', '#0891B2', '#D97706', '#6B7280'];

export default function ReportsAnalyticsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [range, setRange] = useState('90d');
  const [filters, setFilters] = useState({
    startDate: '',
    endDate: '',
    departmentId: '',
    category: '',
    status: '',
    priority: '',
  });

  const [departments, setDepartments] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [report, setReport] = useState(null);
  const [exporting, setExporting] = useState(false);

  const categories = user?.collegeId?.settings?.complaintCategories || [
    'Academic',
    'Infrastructure',
    'Hostel',
    'Transport',
    'Cleanliness',
    'IT & Network',
    'Faculty Related',
    'Other',
  ];

  useEffect(() => {
    api.get('/departments').then(({ data }) => setDepartments(data.departments || [])).catch(() => {});
  }, []);

  const loadAnalyticsAndReport = useCallback(async () => {
    try {
      const aParams = new URLSearchParams({
        range,
        ...(range === 'custom' ? { startDate: filters.startDate, endDate: filters.endDate } : {}),
      });
      const rParams = new URLSearchParams({
        ...(filters.startDate ? { startDate: filters.startDate } : {}),
        ...(filters.endDate ? { endDate: filters.endDate } : {}),
        ...(filters.departmentId ? { departmentId: filters.departmentId } : {}),
        ...(filters.category ? { category: filters.category } : {}),
        ...(filters.status ? { status: filters.status } : {}),
        ...(filters.priority ? { priority: filters.priority } : {}),
      });

      const [aRes, rRes] = await Promise.all([
        api.get(`/admin/analytics?${aParams.toString()}`),
        api.get(`/admin/reports?${rParams.toString()}`),
      ]);
      setAnalytics(aRes.data.analytics);
      setReport(rRes.data);
    } catch {
      showToast('Unable to load analytics data.', 'error');
    }
  }, [range, filters, showToast]);

  useEffect(() => {
    loadAnalyticsAndReport();
  }, [loadAnalyticsAndReport]);

  const handleExportCsv = async () => {
    setExporting(true);
    try {
      const params = new URLSearchParams({
        ...(filters.startDate ? { startDate: filters.startDate } : {}),
        ...(filters.endDate ? { endDate: filters.endDate } : {}),
        ...(filters.departmentId ? { departmentId: filters.departmentId } : {}),
        ...(filters.category ? { category: filters.category } : {}),
        ...(filters.status ? { status: filters.status } : {}),
        ...(filters.priority ? { priority: filters.priority } : {}),
      });
      const response = await api.get(`/admin/reports/export?${params.toString()}`, {
        responseType: 'blob',
      });
      const url = URL.createObjectURL(new Blob([response.data], { type: 'text/csv;charset=utf-8;' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = `kitseye-report-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast('CSV report exported (anonymous identities protected).', 'success');
    } catch {
      showToast('CSV export failed.', 'error');
    } finally {
      setExporting(false);
    }
  };

  return (
    <AdminLayout>
      <div className="page-header no-print">
        <div>
          <h1 className="page-title">Institutional Reports & Analytics</h1>
          <p className="page-subtitle">Comprehensive grievance trends, resolution KPIs, and privacy-preserving CSV/PDF exports</p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <button type="button" className="btn btn-secondary" onClick={() => window.print()}>
            <Printer size={16} /> Print / PDF Report
          </button>
          <button type="button" className="btn btn-primary" disabled={exporting} onClick={handleExportCsv}>
            <Download size={16} /> {exporting ? 'Exporting...' : 'Export CSV'}
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="card no-print" style={{ marginBottom: 20 }}>
        <div className="card-body">
          <div className="filters-bar">
            <select className="form-select" style={{ width: 'auto' }} value={range} onChange={(e) => setRange(e.target.value)}>
              <option value="7d">Last 7 Days</option>
              <option value="30d">Last 30 Days</option>
              <option value="90d">Last 3 Months</option>
              <option value="custom">Custom Date Range</option>
            </select>

            <input
              type="date"
              className="form-input"
              style={{ width: 'auto' }}
              value={filters.startDate}
              onChange={(e) => {
                setRange('custom');
                setFilters((f) => ({ ...f, startDate: e.target.value }));
              }}
            />
            <input
              type="date"
              className="form-input"
              style={{ width: 'auto' }}
              value={filters.endDate}
              onChange={(e) => {
                setRange('custom');
                setFilters((f) => ({ ...f, endDate: e.target.value }));
              }}
            />

            <select
              className="form-select"
              style={{ width: 'auto' }}
              value={filters.departmentId}
              onChange={(e) => setFilters((f) => ({ ...f, departmentId: e.target.value }))}
            >
              <option value="">All Departments</option>
              {departments.map((d) => (
                <option key={d._id} value={d._id}>
                  {d.name}
                </option>
              ))}
            </select>

            <select
              className="form-select"
              style={{ width: 'auto' }}
              value={filters.category}
              onChange={(e) => setFilters((f) => ({ ...f, category: e.target.value }))}
            >
              <option value="">All Categories</option>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <select
              className="form-select"
              style={{ width: 'auto' }}
              value={filters.status}
              onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value }))}
            >
              <option value="">All Statuses</option>
              <option value="Pending Review">Pending Review</option>
              <option value="Approved">Approved</option>
              <option value="In Progress">In Progress</option>
              <option value="Resolved">Resolved</option>
              <option value="Rejected">Rejected</option>
            </select>
          </div>
        </div>
      </div>

      {/* KPI Summary */}
      {analytics && (
        <>
          <div className="stats-grid">
            <div className="stat-card">
              <div>
                <div className="stat-label">Resolution Rate</div>
                <div className="stat-value">{analytics.kpis.resolutionPercentage}%</div>
                <div className="stat-hint">Resolved / actionable cases</div>
              </div>
              <BarChart3 size={22} color="var(--success)" />
            </div>
            <div className="stat-card">
              <div>
                <div className="stat-label">Avg Resolution Time</div>
                <div className="stat-value">{analytics.kpis.avgResolutionDays}d</div>
                <div className="stat-hint">{analytics.kpis.avgResolutionHours} hours average</div>
              </div>
            </div>
            <div className="stat-card">
              <div>
                <div className="stat-label">Most Reported Category</div>
                <div className="stat-value" style={{ fontSize: '1.25rem' }}>
                  {analytics.kpis.mostReportedCategory?.name || 'N/A'}
                </div>
                <div className="stat-hint">{analytics.kpis.mostReportedCategory?.value || 0} complaints</div>
              </div>
            </div>
            <div className="stat-card">
              <div>
                <div className="stat-label">Top Volume Department</div>
                <div className="stat-value" style={{ fontSize: '1.25rem' }}>
                  {analytics.kpis.highestVolumeDepartment?.name || 'N/A'}
                </div>
                <div className="stat-hint">{analytics.kpis.highestVolumeDepartment?.total || 0} assigned</div>
              </div>
            </div>
          </div>

          {/* 6 Charts */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: 18, marginBottom: 22 }}>
            <div className="card">
              <div className="card-header"><strong>1. Complaints by Category (Doughnut)</strong></div>
              <div className="card-body" style={{ height: 260 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={analytics.byCategory} dataKey="value" nameKey="name" innerRadius={50} outerRadius={85}>
                      {analytics.byCategory.map((e, idx) => (
                        <Cell key={e.name} fill={COLORS[idx % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="card">
              <div className="card-header"><strong>2. Complaint Status Overview (Bar)</strong></div>
              <div className="card-body" style={{ height: 260 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.byStatus}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="status" tick={{ fontSize: 11 }} />
                    <YAxis allowDecimals={false} />
                    <Tooltip />
                    <Bar dataKey="count" name="Cases" fill="#C81016" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="card">
              <div className="card-header"><strong>3. Monthly Complaint Trends (Line)</strong></div>
              <div className="card-body" style={{ height: 260 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={analytics.monthlyTrends}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="label" />
                    <YAxis allowDecimals={false} />
                    <Tooltip />
                    <Legend />
                    <Line type="monotone" dataKey="submitted" name="Submitted" stroke="#C81016" strokeWidth={2} />
                    <Line type="monotone" dataKey="resolved" name="Resolved" stroke="#15803D" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="card">
              <div className="card-header"><strong>4. Department-wise Workload & Resolution</strong></div>
              <div className="card-body" style={{ height: 260 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.byDepartment}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis allowDecimals={false} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="total" name="Assigned" fill="#F47721" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="resolved" name="Resolved" fill="#15803D" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="card">
              <div className="card-header"><strong>5. Pending vs Resolved Performance</strong></div>
              <div className="card-body" style={{ height: 260 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={analytics.pendingVsResolved} dataKey="value" nameKey="name" outerRadius={85}>
                      <Cell fill="#15803D" />
                      <Cell fill="#F47721" />
                      <Cell fill="#991B1B" />
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="card">
              <div className="card-header"><strong>6. Recurring Complaint Patterns</strong></div>
              <div className="card-body">
                {analytics.recurringPatterns.length === 0 ? (
                  <p style={{ color: 'var(--text-muted)' }}>No recurring patterns detected in period.</p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {analytics.recurringPatterns.map((p, idx) => (
                      <div
                        key={idx}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          padding: '10px 12px',
                          background: 'var(--bg-page)',
                          borderRadius: 'var(--radius-sm)',
                        }}
                      >
                        <div>
                          <div style={{ fontWeight: 700, fontSize: '0.88rem' }}>{p.category}</div>
                          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{p.location}</div>
                        </div>
                        <span className="badge badge-pending">{p.count} case(s)</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </>
      )}

      {/* Filtered Report Records Table */}
      {report && (
        <div className="card">
          <div className="card-header">
            <div>
              <strong>Filtered Institutional Report ({report.summary.total} records)</strong>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                Resolved: {report.summary.resolved} • Pending: {report.summary.pending} • Rejected: {report.summary.rejected}
              </div>
            </div>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Complaint ID</th>
                  <th>Title</th>
                  <th>Category</th>
                  <th>Reporter</th>
                  <th>Department</th>
                  <th>Status</th>
                  <th>Submitted</th>
                </tr>
              </thead>
              <tbody>
                {report.records.slice(0, 50).map((r) => (
                  <tr key={r._id}>
                    <td><strong>{r.complaintId}</strong></td>
                    <td>{r.title}</td>
                    <td>{r.category}</td>
                    <td>
                      {r.isAnonymous ? (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: 'var(--text-muted)' }}>
                          <Lock size={11} /> Anonymous Reporter
                        </span>
                      ) : (
                        r.reporter?.name
                      )}
                    </td>
                    <td>{r.assignedDepartmentId?.name || 'Unassigned'}</td>
                    <td><StatusBadge status={r.status} /></td>
                    <td>{new Date(r.createdAt).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
