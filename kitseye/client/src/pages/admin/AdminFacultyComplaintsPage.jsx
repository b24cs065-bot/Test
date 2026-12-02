import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Briefcase, Lock, Eye, Search } from 'lucide-react';
import AdminLayout from '../../layouts/AdminLayout';
import api from '../../services/api';
import { StatusBadge, PriorityBadge } from '../../components/common/StatusBadge';
import { EmptyState, TableSkeleton } from '../../components/common/EmptyState';

export default function AdminFacultyComplaintsPage() {
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ q, status });
      const { data } = await api.get(`/admin/faculty-complaints?${params.toString()}`);
      setComplaints(data.complaints || []);
    } finally {
      setLoading(false);
    }
  }, [q, status]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  return (
    <AdminLayout>
      <div className="page-header">
        <div>
          <h1 className="page-title">Faculty Grievances (Confidential Queue)</h1>
          <p className="page-subtitle">Strictly isolated from student complaints and department coordinators.</p>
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
                placeholder="Search faculty grievance ID, title, category..."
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
          <EmptyState icon={Briefcase} title="No faculty grievances found" description="Submitted faculty grievances appear here." />
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Reference ID</th>
                  <th>Title</th>
                  <th>Faculty Member</th>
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
                      {c.isConfidential && (
                        <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 4 }}>
                          <Lock size={11} /> Confidential
                        </div>
                      )}
                    </td>
                    <td style={{ fontWeight: 600 }}>{c.title}</td>
                    <td>
                      <div>{c.reporterId?.name}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        {c.reporterId?.designation} • {c.reporterId?.departmentId?.code}
                      </div>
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
                      <Link to={`/admin/faculty-complaints/${c._id}`} className="btn btn-primary btn-sm">
                        <Eye size={13} /> Review
                      </Link>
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
