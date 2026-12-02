import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, MapPin, Calendar, Lock } from 'lucide-react';
import PortalLayout from '../../layouts/PortalLayout';
import AdminLayout from '../../layouts/AdminLayout';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { StatusBadge, PriorityBadge } from '../../components/common/StatusBadge';
import Timeline from '../../components/common/Timeline';
import EvidenceViewer from '../../components/common/EvidenceViewer';

export default function FacultyComplaintDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();
  const isAdmin = user?.role === 'admin';

  const [complaint, setComplaint] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState('Pending Review');
  const [priority, setPriority] = useState('Medium');
  const [remarks, setRemarks] = useState('');
  const [resolutionDetails, setResolutionDetails] = useState('');
  const [busy, setBusy] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const endpoint = isAdmin ? `/admin/faculty-complaints/${id}` : `/faculty/complaints/${id}`;
      const { data } = await api.get(endpoint);
      setComplaint(data.complaint);
      setHistory(data.history || []);
      setStatus(data.complaint.status);
      setPriority(data.complaint.priority);
    } catch (err) {
      showToast(err.response?.data?.message || 'Unable to load faculty grievance.', 'error');
    } finally {
      setLoading(false);
    }
  }, [id, isAdmin, showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleAdminUpdate = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api.patch(`/admin/faculty-complaints/${complaint._id}/status`, {
        status,
        priority,
        remarks,
        resolutionDetails,
      });
      showToast('Faculty grievance updated.', 'success');
      setRemarks('');
      setResolutionDetails('');
      await loadData();
    } catch (err) {
      showToast(err.response?.data?.message || 'Update failed.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const Layout = isAdmin ? AdminLayout : PortalLayout;

  if (loading || !complaint) {
    return (
      <Layout>
        <div className="card" style={{ padding: 24 }}>
          <div className="skeleton" style={{ height: 26, width: '40%', marginBottom: 12 }} />
          <div className="skeleton" style={{ height: 100 }} />
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="page-header">
        <div>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => navigate(-1)} style={{ paddingLeft: 0, marginBottom: 6 }}>
            <ArrowLeft size={15} /> Back
          </button>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <h1 className="page-title" style={{ fontSize: '1.35rem' }}>
              {complaint.complaintId}: {complaint.title}
            </h1>
            <StatusBadge status={complaint.status} />
            <PriorityBadge priority={complaint.priority} />
            {complaint.isConfidential && (
              <span className="badge badge-rejected">
                <Lock size={11} /> Confidential
              </span>
            )}
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 20 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div className="card">
            <div className="card-header">
              <strong>Faculty Grievance Details</strong>
              <span className="badge badge-neutral">{complaint.category}</span>
            </div>
            <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <MapPin size={14} color="var(--brand-red)" /> {complaint.location || 'Campus'}
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <Calendar size={14} color="var(--brand-red)" /> {new Date(complaint.createdAt).toLocaleString()}
                </span>
              </div>
              <p style={{ whiteSpace: 'pre-wrap', fontSize: '0.93rem', lineHeight: 1.6 }}>{complaint.description}</p>

              <div>
                <strong style={{ fontSize: '0.8rem', color: 'var(--text-muted)', textTransform: 'uppercase', display: 'block', marginBottom: 6 }}>
                  Attachments
                </strong>
                <EvidenceViewer attachments={complaint.attachments} complaintId={complaint._id} type="faculty" />
              </div>

              {complaint.adminRemarks && (
                <div className="alert alert-info">
                  <div>
                    <strong>Administrative Remarks:</strong> {complaint.adminRemarks}
                  </div>
                </div>
              )}
              {complaint.resolutionDetails && (
                <div className="alert alert-success">
                  <div>
                    <strong>Resolution:</strong> {complaint.resolutionDetails}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <strong>Workflow Timeline</strong>
            </div>
            <div className="card-body">
              <Timeline history={history} currentStatus={complaint.status} hasDepartment={false} />
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div className="card">
            <div className="card-header">
              <strong>Submitting Faculty Member</strong>
            </div>
            <div className="card-body" style={{ fontSize: '0.88rem' }}>
              <div><strong>{complaint.reporterId?.name || user?.name}</strong></div>
              <div style={{ color: 'var(--text-secondary)' }}>{complaint.reporterId?.designation || user?.designation}</div>
              <div style={{ color: 'var(--text-muted)' }}>ID: {complaint.reporterId?.facultyId || user?.facultyId}</div>
            </div>
          </div>

          {isAdmin && (
            <div className="card">
              <div className="card-header">
                <strong>Administrative Action</strong>
              </div>
              <form onSubmit={handleAdminUpdate} className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-select" value={status} onChange={(e) => setStatus(e.target.value)}>
                    <option value="Pending Review">Pending Review</option>
                    <option value="Approved">Approved</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Awaiting Information">Awaiting Information</option>
                    <option value="Resolved">Resolved</option>
                    <option value="Rejected">Rejected</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Priority</label>
                  <select className="form-select" value={priority} onChange={(e) => setPriority(e.target.value)}>
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                    <option value="Critical">Critical</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Remarks {status === 'Rejected' && <span className="req">*</span>}</label>
                  <textarea
                    rows={3}
                    required={status === 'Rejected'}
                    className="form-textarea"
                    placeholder="Official remarks..."
                    value={remarks}
                    onChange={(e) => setRemarks(e.target.value)}
                  />
                </div>
                {status === 'Resolved' && (
                  <div className="form-group">
                    <label className="form-label">Resolution Summary</label>
                    <textarea
                      rows={2}
                      className="form-textarea"
                      placeholder="Outcome summary..."
                      value={resolutionDetails}
                      onChange={(e) => setResolutionDetails(e.target.value)}
                    />
                  </div>
                )}
                <button type="submit" className="btn btn-primary" disabled={busy}>
                  {busy ? 'Saving...' : 'Update Faculty Grievance'}
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
