import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  MapPin,
  Calendar,
  Building2,
  Lock,
  User,
  Star,
  AlertTriangle,
  ShieldAlert,
  CheckCircle2,
  XCircle,
  Send,
} from 'lucide-react';
import PortalLayout from '../../layouts/PortalLayout';
import AdminLayout from '../../layouts/AdminLayout';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { StatusBadge, PriorityBadge, ModerationBadge } from '../../components/common/StatusBadge';
import Timeline from '../../components/common/Timeline';
import EvidenceViewer from '../../components/common/EvidenceViewer';

export default function ComplaintDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [complaint, setComplaint] = useState(null);
  const [history, setHistory] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Student interactions
  const [infoReply, setInfoReply] = useState('');
  const [feedbackRating, setFeedbackRating] = useState(5);
  const [feedbackComment, setFeedbackComment] = useState('');

  // Admin & Dept action states
  const [selectedDept, setSelectedDept] = useState('');
  const [selectedPriority, setSelectedPriority] = useState('Medium');
  const [selectedStatus, setSelectedStatus] = useState('');
  const [remarks, setRemarks] = useState('');
  const [resolutionDetails, setResolutionDetails] = useState('');
  const [rejectReason, setRejectReason] = useState('');
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [actionBusy, setActionBusy] = useState(false);

  // Confidential audit reveal modal (Admin only)
  const [showRevealModal, setShowRevealModal] = useState(false);
  const [revealJustification, setRevealJustification] = useState('');
  const [revealedIdentity, setRevealedIdentity] = useState(null);

  const isAdmin = user?.role === 'admin';
  const isDeptHead = user?.role === 'department_head';
  const isStudent = user?.role === 'student';

  const loadComplaint = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [{ data }, deptRes] = await Promise.all([
        api.get(`/complaints/${id}`),
        isAdmin ? api.get('/departments') : Promise.resolve({ data: { departments: [] } }),
      ]);
      setComplaint(data.complaint);
      setHistory(data.history || []);
      setDepartments(deptRes.data.departments || []);
      setSelectedDept(data.complaint.assignedDepartmentId?._id || data.complaint.suggestedDepartmentId?._id || '');
      setSelectedPriority(data.complaint.priority || 'Medium');
      setSelectedStatus(data.complaint.status || 'Pending Review');
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load complaint details.');
    } finally {
      setLoading(false);
    }
  }, [id, isAdmin]);

  useEffect(() => {
    loadComplaint();
  }, [loadComplaint]);

  const handleStudentInfoReply = async (e) => {
    e.preventDefault();
    setActionBusy(true);
    try {
      await api.post(`/complaints/${complaint._id}/respond-info`, { details: infoReply });
      showToast('Clarification sent to department.', 'success');
      setInfoReply('');
      await loadComplaint();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to send reply.', 'error');
    } finally {
      setActionBusy(false);
    }
  };

  const handleFeedbackSubmit = async (e) => {
    e.preventDefault();
    setActionBusy(true);
    try {
      await api.post(`/complaints/${complaint._id}/feedback`, {
        rating: feedbackRating,
        comment: feedbackComment,
      });
      showToast('Thank you for rating the resolution!', 'success');
      await loadComplaint();
    } catch (err) {
      showToast(err.response?.data?.message || 'Unable to submit feedback.', 'error');
    } finally {
      setActionBusy(false);
    }
  };

  const handleAdminAction = async (endpoint, payload, successMsg) => {
    setActionBusy(true);
    try {
      await api.patch(`/admin/complaints/${complaint._id}/${endpoint}`, payload);
      showToast(successMsg, 'success');
      setRemarks('');
      setResolutionDetails('');
      setShowRejectModal(false);
      setRejectReason('');
      await loadComplaint();
    } catch (err) {
      showToast(err.response?.data?.message || 'Action failed.', 'error');
    } finally {
      setActionBusy(false);
    }
  };

  const handleDeptAction = async (action) => {
    setActionBusy(true);
    try {
      await api.patch(`/departments/portal/complaints/${complaint._id}/update`, {
        action,
        remarks,
        resolutionDetails,
      });
      showToast('Department update recorded.', 'success');
      setRemarks('');
      setResolutionDetails('');
      if (action === 'forward_admin') {
        navigate('/department');
      } else {
        await loadComplaint();
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Department action failed.', 'error');
    } finally {
      setActionBusy(false);
    }
  };

  const handleRevealIdentity = async (e) => {
    e.preventDefault();
    setActionBusy(true);
    try {
      const { data } = await api.post(`/admin/complaints/${complaint._id}/confidential-identity`, {
        justification: revealJustification,
      });
      setRevealedIdentity(data.reporter);
      setShowRevealModal(false);
      setRevealJustification('');
      showToast('Confidential access audited and logged.', 'info');
    } catch (err) {
      showToast(err.response?.data?.message || 'Confidential lookup failed.', 'error');
    } finally {
      setActionBusy(false);
    }
  };

  const Layout = isAdmin ? AdminLayout : PortalLayout;

  if (loading) {
    return (
      <Layout>
        <div className="card" style={{ padding: 28 }}>
          <div className="skeleton" style={{ height: 28, width: '40%', marginBottom: 14 }} />
          <div className="skeleton" style={{ height: 120, width: '100%' }} />
        </div>
      </Layout>
    );
  }

  if (error || !complaint) {
    return (
      <Layout>
        <div className="alert alert-error">{error || 'Complaint not found.'}</div>
        <button type="button" className="btn btn-secondary" style={{ marginTop: 14 }} onClick={() => navigate(-1)}>
          <ArrowLeft size={15} /> Go Back
        </button>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="page-header">
        <div>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => navigate(-1)} style={{ marginBottom: 8, paddingLeft: 0 }}>
            <ArrowLeft size={15} /> Back to List
          </button>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <h1 className="page-title" style={{ fontSize: '1.35rem' }}>
              {complaint.complaintId}: {complaint.title}
            </h1>
            <StatusBadge status={complaint.status} />
            <PriorityBadge priority={complaint.priority} />
            {isAdmin && complaint.moderationStatus !== 'Clean' && (
              <ModerationBadge moderationStatus={complaint.moderationStatus} />
            )}
          </div>
        </div>
      </div>

      {/* Two-Column Review & Details Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(330px, 1fr))', gap: 20, alignItems: 'start' }}>
        {/* Left Section: Core Details & Evidence */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          {isAdmin && complaint.moderationStatus === 'Flagged' && (
            <div className="alert alert-warning" style={{ justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', gap: 10 }}>
                <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
                <div>
                  <strong>Flagged by Keyword Moderation</strong>
                  <div style={{ fontSize: '0.82rem' }}>{complaint.moderationReason}</div>
                </div>
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={actionBusy}
                onClick={() => handleAdminAction('moderation', { decision: 'Reviewed' }, 'Marked moderation as reviewed.')}
              >
                Mark Reviewed (Keep Active)
              </button>
            </div>
          )}

          <div className="card">
            <div className="card-header">
              <strong>Complaint Details</strong>
              <span className="badge badge-neutral">{complaint.category}</span>
            </div>
            <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 18, fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <MapPin size={15} color="var(--brand-red)" /> {complaint.location || 'Campus General'}
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <Calendar size={15} color="var(--brand-red)" /> Submitted: {new Date(complaint.createdAt).toLocaleString()}
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <Building2 size={15} color="var(--brand-red)" /> Dept:{' '}
                  <strong>{complaint.assignedDepartmentId?.name || 'Pending Assignment'}</strong>
                </span>
              </div>

              <div style={{ whiteSpace: 'pre-wrap', fontSize: '0.93rem', lineHeight: 1.65, color: 'var(--text-primary)' }}>
                {complaint.description}
              </div>

              <div>
                <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: 8, textTransform: 'uppercase' }}>
                  Supporting Evidence
                </div>
                <EvidenceViewer attachments={complaint.attachments} complaintId={complaint._id} type="student" />
              </div>

              {complaint.adminRemarks && (
                <div className="alert alert-info" style={{ flexDirection: 'column', gap: 4 }}>
                  <strong style={{ fontSize: '0.82rem' }}>Administrative Remarks</strong>
                  <span>{complaint.adminRemarks}</span>
                </div>
              )}

              {complaint.departmentRemarks && (
                <div className="alert alert-warning" style={{ flexDirection: 'column', gap: 4 }}>
                  <strong style={{ fontSize: '0.82rem' }}>Department Remarks</strong>
                  <span>{complaint.departmentRemarks}</span>
                </div>
              )}

              {complaint.rejectionReason && (
                <div className="alert alert-error" style={{ flexDirection: 'column', gap: 4 }}>
                  <strong style={{ fontSize: '0.82rem' }}>Rejection Explanation</strong>
                  <span>{complaint.rejectionReason}</span>
                </div>
              )}

              {complaint.resolutionDetails && (
                <div className="alert alert-success" style={{ flexDirection: 'column', gap: 4 }}>
                  <strong style={{ fontSize: '0.82rem' }}>Resolution Summary</strong>
                  <span>{complaint.resolutionDetails}</span>
                </div>
              )}
            </div>
          </div>

          {/* Student Clarification Reply when Awaiting Information */}
          {isStudent && complaint.status === 'Awaiting Information' && (
            <div className="card" style={{ borderLeft: '4px solid var(--brand-orange)' }}>
              <div className="card-header">
                <strong>Additional Information Requested</strong>
              </div>
              <form onSubmit={handleStudentInfoReply} className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <textarea
                  rows={3}
                  required
                  className="form-textarea"
                  placeholder="Provide the requested clarification or batch/location details..."
                  value={infoReply}
                  onChange={(e) => setInfoReply(e.target.value)}
                />
                <button type="submit" className="btn btn-accent" disabled={actionBusy} style={{ alignSelf: 'flex-end' }}>
                  <Send size={15} /> Send Clarification
                </button>
              </form>
            </div>
          )}

          {/* Student Post-Resolution Feedback */}
          {isStudent && complaint.status === 'Resolved' && (
            <div className="card">
              <div className="card-header">
                <strong>Resolution Feedback</strong>
              </div>
              <div className="card-body">
                {complaint.studentFeedback?.rating ? (
                  <div>
                    <div style={{ display: 'flex', gap: 4, marginBottom: 6 }}>
                      {[1, 2, 3, 4, 5].map((n) => (
                        <Star
                          key={n}
                          size={18}
                          fill={n <= complaint.studentFeedback.rating ? '#F59E0B' : 'none'}
                          color="#F59E0B"
                        />
                      ))}
                    </div>
                    <p style={{ fontSize: '0.9rem' }}>{complaint.studentFeedback.comment || 'No written comment.'}</p>
                  </div>
                ) : (
                  <form onSubmit={handleFeedbackSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ fontSize: '0.86rem', fontWeight: 600 }}>Rate Resolution:</span>
                      {[1, 2, 3, 4, 5].map((n) => (
                        <button
                          key={n}
                          type="button"
                          onClick={() => setFeedbackRating(n)}
                          style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 2 }}
                        >
                          <Star size={20} fill={n <= feedbackRating ? '#F59E0B' : 'none'} color="#F59E0B" />
                        </button>
                      ))}
                    </div>
                    <textarea
                      rows={2}
                      className="form-textarea"
                      placeholder="Optional feedback on resolution quality and speed..."
                      value={feedbackComment}
                      onChange={(e) => setFeedbackComment(e.target.value)}
                    />
                    <button type="submit" className="btn btn-primary btn-sm" disabled={actionBusy} style={{ alignSelf: 'flex-end' }}>
                      Submit Feedback
                    </button>
                  </form>
                )}
              </div>
            </div>
          )}

          {/* Timeline */}
          <div className="card">
            <div className="card-header">
              <strong>Complaint Progress & Audit Timeline</strong>
            </div>
            <div className="card-body">
              <Timeline
                history={history}
                currentStatus={complaint.status}
                hasDepartment={Boolean(complaint.assignedDepartmentId)}
              />
            </div>
          </div>
        </div>

        {/* Right Section: Reporter Confidentiality + Workflow Actions */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          {/* Reporter Information Card */}
          <div className="card">
            <div className="card-header">
              <strong>Reporter & Confidentiality</strong>
              {complaint.isAnonymous && (
                <span className="badge badge-rejected">
                  <Lock size={11} /> Anonymous Mode
                </span>
              )}
            </div>
            <div className="card-body" style={{ fontSize: '0.88rem' }}>
              {complaint.isAnonymous ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600 }}>
                    <Lock size={16} color="var(--brand-red)" />
                    Anonymous Reporter (Identity Protected)
                  </div>
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    Identity is isolated from ordinary records and department views.
                  </p>
                  {isAdmin && !revealedIdentity && (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => setShowRevealModal(true)}
                    >
                      <ShieldAlert size={14} /> Audited Safety Escalation Lookup
                    </button>
                  )}
                  {revealedIdentity && (
                    <div className="alert alert-warning" style={{ flexDirection: 'column', gap: 3 }}>
                      <strong>Audited Escalation Result:</strong>
                      <span>Name: {revealedIdentity.name}</span>
                      <span>Roll No: {revealedIdentity.studentId}</span>
                      <span>Email: {revealedIdentity.email}</span>
                    </div>
                  )}
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700 }}>
                    <User size={16} color="var(--brand-red)" />
                    {complaint.reporter?.name || user?.name}
                  </div>
                  {complaint.reporter?.studentId && (
                    <div style={{ color: 'var(--text-secondary)' }}>Roll No: {complaint.reporter.studentId}</div>
                  )}
                  {complaint.reporter?.academicYear && (
                    <div style={{ color: 'var(--text-secondary)' }}>{complaint.reporter.academicYear}</div>
                  )}
                  {complaint.reporter?.email && (
                    <div style={{ color: 'var(--text-muted)', fontSize: '0.82rem' }}>{complaint.reporter.email}</div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Administrator Review Actions */}
          {isAdmin && (
            <div className="card">
              <div className="card-header">
                <strong>Administrative Review & Routing</strong>
              </div>
              <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div className="form-group">
                  <label className="form-label">Assign / Forward Department</label>
                  <select className="form-select" value={selectedDept} onChange={(e) => setSelectedDept(e.target.value)}>
                    <option value="">Select Department</option>
                    {departments.map((d) => (
                      <option key={d._id} value={d._id}>
                        {d.name} ({d.code})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Priority Level</label>
                  <select className="form-select" value={selectedPriority} onChange={(e) => setSelectedPriority(e.target.value)}>
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                    <option value="Critical">Critical</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Administrative Remarks</label>
                  <textarea
                    rows={3}
                    className="form-textarea"
                    placeholder="Add review notes or instructions for the department..."
                    value={remarks}
                    onChange={(e) => setRemarks(e.target.value)}
                  />
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {complaint.status === 'Pending Review' && (
                    <>
                      <button
                        type="button"
                        className="btn btn-success"
                        disabled={actionBusy}
                        onClick={() =>
                          handleAdminAction(
                            'approve',
                            { departmentId: selectedDept, priority: selectedPriority, remarks },
                            'Complaint approved and routed.'
                          )
                        }
                      >
                        <CheckCircle2 size={15} /> Approve & Assign
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger"
                        disabled={actionBusy}
                        onClick={() => setShowRejectModal(true)}
                      >
                        <XCircle size={15} /> Reject
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    className="btn btn-secondary"
                    disabled={actionBusy || !selectedDept}
                    onClick={() =>
                      handleAdminAction(
                        'assign',
                        { departmentId: selectedDept, priority: selectedPriority, remarks },
                        'Complaint assigned / forwarded to department.'
                      )
                    }
                  >
                    Assign / Forward Dept
                  </button>
                </div>

                <hr style={{ border: 'none', borderTop: '1px solid var(--border)', margin: '4px 0' }} />

                <div className="form-group">
                  <label className="form-label">Update Status Directly</label>
                  <select className="form-select" value={selectedStatus} onChange={(e) => setSelectedStatus(e.target.value)}>
                    <option value="Pending Review">Pending Review</option>
                    <option value="Approved">Approved</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Awaiting Information">Awaiting Information</option>
                    <option value="Resolved">Resolved</option>
                  </select>
                </div>

                {selectedStatus === 'Resolved' && (
                  <div className="form-group">
                    <label className="form-label">Resolution Details</label>
                    <textarea
                      rows={2}
                      className="form-textarea"
                      placeholder="Summary of action taken to resolve..."
                      value={resolutionDetails}
                      onChange={(e) => setResolutionDetails(e.target.value)}
                    />
                  </div>
                )}

                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={actionBusy}
                  onClick={() =>
                    handleAdminAction(
                      'status',
                      { status: selectedStatus, priority: selectedPriority, remarks, resolutionDetails },
                      `Status updated to ${selectedStatus}.`
                    )
                  }
                >
                  Save Status Update
                </button>
              </div>
            </div>
          )}

          {/* Department Head Actions */}
          {isDeptHead && (
            <div className="card">
              <div className="card-header">
                <strong>Department Resolution Controls</strong>
              </div>
              <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div className="form-group">
                  <label className="form-label">Department Remarks / Action Notes</label>
                  <textarea
                    rows={3}
                    className="form-textarea"
                    placeholder="Enter inspection notes, clarification request, or forwarding reason..."
                    value={remarks}
                    onChange={(e) => setRemarks(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Resolution Summary (Required to Close)</label>
                  <textarea
                    rows={2}
                    className="form-textarea"
                    placeholder="Describe the final fix or outcome..."
                    value={resolutionDetails}
                    onChange={(e) => setResolutionDetails(e.target.value)}
                  />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {complaint.status === 'Approved' && (
                    <button
                      type="button"
                      className="btn btn-primary"
                      disabled={actionBusy}
                      onClick={() => handleDeptAction('accept')}
                    >
                      Accept & Start Progress
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn btn-secondary"
                    disabled={actionBusy}
                    onClick={() => handleDeptAction('progress')}
                  >
                    Post Progress Remark
                  </button>
                  <button
                    type="button"
                    className="btn btn-accent"
                    disabled={actionBusy}
                    onClick={() => handleDeptAction('request_info')}
                  >
                    Request Additional Info
                  </button>
                  <button
                    type="button"
                    className="btn btn-success"
                    disabled={actionBusy}
                    onClick={() => handleDeptAction('resolve')}
                  >
                    <CheckCircle2 size={15} /> Mark as Resolved
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost"
                    style={{ color: 'var(--danger)' }}
                    disabled={actionBusy}
                    onClick={() => handleDeptAction('forward_admin')}
                  >
                    Forward Back to Admin
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Reject Modal */}
      {showRejectModal && (
        <div className="modal-backdrop" onClick={() => setShowRejectModal(false)}>
          <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
            <div className="card-header">
              <strong>Reject Grievance — Mandatory Explanation</strong>
            </div>
            <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                Please provide a clear, respectful reason explaining why this grievance is invalid or out of scope.
              </p>
              <textarea
                rows={4}
                required
                className="form-textarea"
                placeholder="Reason for rejection..."
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
              />
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowRejectModal(false)}>
                  Cancel
                </button>
                <button
                  type="button"
                  className="btn btn-danger"
                  disabled={actionBusy || rejectReason.trim().length < 5}
                  onClick={() => handleAdminAction('reject', { reason: rejectReason }, 'Complaint rejected.')}
                >
                  Confirm Rejection
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Confidential Identity Reveal Audit Modal */}
      {showRevealModal && (
        <div className="modal-backdrop" onClick={() => setShowRevealModal(false)}>
          <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
            <div className="card-header">
              <strong style={{ color: 'var(--danger)' }}>Audited Confidentiality Access</strong>
            </div>
            <form onSubmit={handleRevealIdentity} className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                Accessing an anonymous reporter’s identity is permanently recorded in the institutional Audit Log. Enter
                a formal legal/safety justification (minimum 15 characters).
              </p>
              <textarea
                rows={3}
                required
                minLength={15}
                className="form-textarea"
                placeholder="Formal escalation justification..."
                value={revealJustification}
                onChange={(e) => setRevealJustification(e.target.value)}
              />
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowRevealModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-danger" disabled={actionBusy}>
                  Verify & Log Access
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </Layout>
  );
}
