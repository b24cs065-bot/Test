import React, { useState, useEffect, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, Eye, Lock, Check } from 'lucide-react';
import AdminLayout from '../../layouts/AdminLayout';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { StatusBadge, PriorityBadge } from '../../components/common/StatusBadge';
import { EmptyState, TableSkeleton } from '../../components/common/EmptyState';

export default function AdminComplaintsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [searchParams] = useSearchParams();

  const initialStatus = searchParams.get('status') || '';
  const initialOverdue = searchParams.get('overdue') || '';

  const [complaints, setComplaints] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, totalItems: 0 });
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    q: '',
    status: initialStatus,
    category: '',
    departmentId: '',
    priority: '',
    overdue: initialOverdue,
    page: 1,
  });

  useEffect(() => {
    setFilters((f) => ({
      ...f,
      status: searchParams.get('status') || '',
      overdue: searchParams.get('overdue') || '',
      page: 1,
    }));
  }, [searchParams]);

  useEffect(() => {
    api.get('/departments').then(({ data }) => setDepartments(data.departments || [])).catch(() => {});
  }, []);

  const loadComplaints = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        q: filters.q,
        status: filters.status,
        category: filters.category,
        departmentId: filters.departmentId,
        priority: filters.priority,
        overdue: filters.overdue,
        page: String(filters.page),
        limit: '12',
      });
      const { data } = await api.get(`/admin/complaints?${params.toString()}`);
      setComplaints(data.complaints || []);
      setPagination(data.pagination || { page: 1, totalPages: 1, totalItems: 0 });
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadComplaints();
  }, [loadComplaints]);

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

  const handleQuickApprove = async (c) => {
    try {
      await api.patch(`/admin/complaints/${c._id}/approve`, {
        departmentId: c.suggestedDepartmentId?._id || '',
      });
      showToast(`Approved ${c.complaintId}.`, 'success');
      loadComplaints();
    } catch (err) {
      showToast(err.response?.data?.message || 'Approval failed.', 'error');
    }
  };

  const titleLabel =
    filters.status === 'active_pipeline'
      ? 'In Progress & Active Grievances'
      : filters.overdue === 'true'
      ? 'Overdue Grievances'
      : filters.status
      ? `${filters.status} Grievances`
      : 'All Institutional Complaints';

  return (
    <AdminLayout>
      <div className="page-header">
        <div>
          <h1 className="page-title">{titleLabel}</h1>
          <p className="page-subtitle">Server-side filtered grievance directory across all campus departments</p>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <div className="filters-bar" style={{ width: '100%' }}>
            <div className="search-input-wrap">
              <Search size={15} />
              <input
                type="text"
                className="form-input"
                placeholder="Search ID, title, location..."
                value={filters.q}
                onChange={(e) => setFilters((f) => ({ ...f, q: e.target.value, page: 1 }))}
              />
            </div>

            <select
              className="form-select"
              style={{ width: 'auto' }}
              value={filters.status}
              onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value, page: 1 }))}
            >
              <option value="">All Statuses</option>
              <option value="Pending Review">Pending Review</option>
              <option value="Approved">Approved</option>
              <option value="In Progress">In Progress</option>
              <option value="Awaiting Information">Awaiting Information</option>
              <option value="Resolved">Resolved</option>
              <option value="Rejected">Rejected</option>
            </select>

            <select
              className="form-select"
              style={{ width: 'auto' }}
              value={filters.category}
              onChange={(e) => setFilters((f) => ({ ...f, category: e.target.value, page: 1 }))}
            >
              <option value="">All Categories</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            <select
              className="form-select"
              style={{ width: 'auto' }}
              value={filters.departmentId}
              onChange={(e) => setFilters((f) => ({ ...f, departmentId: e.target.value, page: 1 }))}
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
              value={filters.priority}
              onChange={(e) => setFilters((f) => ({ ...f, priority: e.target.value, page: 1 }))}
            >
              <option value="">All Priorities</option>
              <option value="Critical">Critical</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>
          </div>
        </div>

        {loading ? (
          <TableSkeleton rows={7} />
        ) : complaints.length === 0 ? (
          <EmptyState title="No grievances match these filters" description="Try clearing search or filter criteria." />
        ) : (
          <>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>S.No</th>
                    <th>Complaint ID</th>
                    <th>Title</th>
                    <th>Category</th>
                    <th>Location</th>
                    <th>Reporter</th>
                    <th>Department</th>
                    <th>Submitted</th>
                    <th>Status</th>
                    <th>Priority</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {complaints.map((c, idx) => (
                    <tr key={c._id}>
                      <td>{(pagination.page - 1) * 12 + idx + 1}</td>
                      <td>
                        <strong style={{ color: 'var(--brand-red)' }}>{c.complaintId}</strong>
                      </td>
                      <td style={{ maxWidth: 220, fontWeight: 600 }}>{c.title}</td>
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
                      <td>{c.assignedDepartmentId?.name || <span style={{ color: 'var(--text-muted)' }}>Unassigned</span>}</td>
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
                            <Eye size={13} /> Open
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="pagination">
              <span>
                Page {pagination.page} of {pagination.totalPages} ({pagination.totalItems} complaints)
              </span>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={pagination.page <= 1}
                  onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))}
                >
                  Previous
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </AdminLayout>
  );
}
