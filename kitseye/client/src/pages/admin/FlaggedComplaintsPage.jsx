import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Flag, Eye, CheckCircle2, ShieldAlert } from 'lucide-react';
import AdminLayout from '../../layouts/AdminLayout';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { StatusBadge, ModerationBadge } from '../../components/common/StatusBadge';
import { EmptyState, TableSkeleton } from '../../components/common/EmptyState';

export default function FlaggedComplaintsPage() {
  const { showToast } = useToast();
  const [complaints, setComplaints] = useState([]);
  const [filterMode, setFilterMode] = useState('Flagged');
  const [loading, setLoading] = useState(true);

  const loadFlagged = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/admin/complaints?moderationStatus=${filterMode}&limit=30`);
      setComplaints(data.complaints || []);
    } finally {
      setLoading(false);
    }
  }, [filterMode]);

  useEffect(() => {
    loadFlagged();
  }, [loadFlagged]);

  const markReviewed = async (id) => {
    try {
      await api.patch(`/admin/complaints/${id}/moderation`, {
        decision: 'Reviewed',
        notes: 'Reviewed by administrator; genuine grievance retained in active pipeline.',
      });
      showToast('Marked as reviewed and kept active.', 'success');
      loadFlagged();
    } catch (err) {
      showToast(err.response?.data?.message || 'Unable to update moderation status.', 'error');
    }
  };

  return (
    <AdminLayout>
      <div className="page-header">
        <div>
          <h1 className="page-title">Moderation & Flagged Complaints</h1>
          <p className="page-subtitle">
            Flagged submissions are never auto-rejected so legitimate grievances describing urgent issues are preserved for review.
          </p>
        </div>
        <select className="form-select" style={{ width: 'auto' }} value={filterMode} onChange={(e) => setFilterMode(e.target.value)}>
          <option value="Flagged">Awaiting Moderation Review</option>
          <option value="Reviewed">Previously Reviewed</option>
        </select>
      </div>

      <div className="alert alert-info" style={{ marginBottom: 18 }}>
        <ShieldAlert size={18} style={{ flexShrink: 0, marginTop: 2 }} />
        <div>
          <strong>Human-in-the-Loop Moderation Foundation:</strong> Uses configurable multilingual keyword rules
          (managed in Settings) with an adapter interface ready for future AI context-aware moderation.
        </div>
      </div>

      <div className="card">
        {loading ? (
          <TableSkeleton rows={4} />
        ) : complaints.length === 0 ? (
          <EmptyState
            icon={Flag}
            title="No complaints in this moderation queue"
            description="All flagged submissions have been reviewed."
          />
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Complaint ID</th>
                  <th>Title & Matched Reason</th>
                  <th>Category</th>
                  <th>Moderation</th>
                  <th>Status</th>
                  <th>Submitted</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {complaints.map((c) => (
                  <tr key={c._id}>
                    <td>
                      <strong style={{ color: 'var(--brand-red)' }}>{c.complaintId}</strong>
                    </td>
                    <td style={{ maxWidth: 340 }}>
                      <div style={{ fontWeight: 600 }}>{c.title}</div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--danger)', marginTop: 3 }}>
                        {c.moderationReason || 'Flagged keyword detected'}
                      </div>
                    </td>
                    <td>
                      <span className="badge badge-neutral">{c.category}</span>
                    </td>
                    <td>
                      <ModerationBadge moderationStatus={c.moderationStatus} />
                    </td>
                    <td>
                      <StatusBadge status={c.status} />
                    </td>
                    <td>{new Date(c.createdAt).toLocaleDateString()}</td>
                    <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                      <div style={{ display: 'inline-flex', gap: 6 }}>
                        {c.moderationStatus === 'Flagged' && (
                          <button type="button" className="btn btn-success btn-sm" onClick={() => markReviewed(c._id)}>
                            <CheckCircle2 size={13} /> Mark Reviewed
                          </button>
                        )}
                        <Link to={`/admin/complaints/${c._id}`} className="btn btn-secondary btn-sm">
                          <Eye size={13} /> Inspect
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
