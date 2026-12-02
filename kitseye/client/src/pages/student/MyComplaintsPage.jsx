import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { FilePlus2, Search, Eye, Lock } from 'lucide-react';
import PortalLayout from '../../layouts/PortalLayout';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { StatusBadge, PriorityBadge } from '../../components/common/StatusBadge';
import { EmptyState, TableSkeleton } from '../../components/common/EmptyState';

export default function MyComplaintsPage() {
  const { user } = useAuth();
  const [complaints, setComplaints] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, totalItems: 0 });
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ q: '', status: '', category: '', sort: 'newest', page: 1 });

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

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        q: filters.q,
        status: filters.status,
        category: filters.category,
        sort: filters.sort,
        page: String(filters.page),
        limit: '10',
      });
      const { data } = await api.get(`/complaints/my?${params.toString()}`);
      setComplaints(data.complaints || []);
      setPagination(data.pagination || { page: 1, totalPages: 1, totalItems: 0 });
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  return (
    <PortalLayout>
      <div className="page-header">
        <div>
          <h1 className="page-title">My Submitted Complaints</h1>
          <p className="page-subtitle">Includes both standard and anonymous grievances tracked under your account.</p>
        </div>
        <Link to="/student/submit" className="btn btn-primary">
          <FilePlus2 size={16} /> Submit New Complaint
        </Link>
      </div>

      <div className="card">
        <div className="card-header">
          <div className="filters-bar" style={{ width: '100%' }}>
            <div className="search-input-wrap">
              <Search size={15} />
              <input
                type="text"
                className="form-input"
                placeholder="Search complaint ID, title, or location..."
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
              value={filters.sort}
              onChange={(e) => setFilters((f) => ({ ...f, sort: e.target.value, page: 1 }))}
            >
              <option value="newest">Newest First</option>
              <option value="updated">Last Updated</option>
              <option value="oldest">Oldest First</option>
            </select>
          </div>
        </div>

        {loading ? (
          <TableSkeleton rows={6} />
        ) : complaints.length === 0 ? (
          <EmptyState
            title="No grievances found"
            description="You haven't submitted any grievances matching these filters yet."
            action={
              <Link to="/student/submit" className="btn btn-primary">
                Submit Your First Grievance
              </Link>
            }
          />
        ) : (
          <>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Complaint ID</th>
                    <th>Title & Location</th>
                    <th>Category</th>
                    <th>Assigned Dept</th>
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
                        {c.isAnonymous && (
                          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 4 }}>
                            <Lock size={11} /> Anonymous
                          </div>
                        )}
                      </td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{c.title}</div>
                        {c.location && <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>{c.location}</div>}
                      </td>
                      <td>
                        <span className="badge badge-neutral">{c.category}</span>
                      </td>
                      <td>{c.assignedDepartmentId?.name || c.suggestedDepartmentId?.name || 'Pending'}</td>
                      <td>
                        <PriorityBadge priority={c.priority} />
                      </td>
                      <td>
                        <StatusBadge status={c.status} />
                      </td>
                      <td>{new Date(c.createdAt).toLocaleDateString()}</td>
                      <td style={{ textAlign: 'right' }}>
                        <Link to={`/student/complaints/${c._id}`} className="btn btn-secondary btn-sm">
                          <Eye size={14} /> Track
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="pagination">
              <span>
                Showing page {pagination.page} of {pagination.totalPages} ({pagination.totalItems} grievances)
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
    </PortalLayout>
  );
}
