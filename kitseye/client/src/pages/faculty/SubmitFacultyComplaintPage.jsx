import React, { useState, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { UploadCloud, X, FileText, Lock, AlertCircle, Send } from 'lucide-react';
import PortalLayout from '../../layouts/PortalLayout';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';

const FACULTY_CATEGORIES = [
  'Workplace Infrastructure',
  'Administrative Issues',
  'Departmental Concerns',
  'Workplace Safety',
  'Facilities',
  'Other',
];

export default function SubmitFacultyComplaintPage() {
  const { showToast } = useToast();
  const navigate = useNavigate();
  const fileRef = useRef(null);

  const [form, setForm] = useState({
    title: '',
    category: FACULTY_CATEGORIES[0],
    location: '',
    priority: 'Medium',
    description: '',
    isConfidential: true,
  });
  const [files, setFiles] = useState([]);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const addFiles = (incoming) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
    const next = [...files];
    for (const f of Array.from(incoming)) {
      if (!allowed.includes(f.type)) {
        setError(`Unsupported file type: ${f.name}`);
        continue;
      }
      if (f.size > 5 * 1024 * 1024) {
        setError(`"${f.name}" exceeds 5 MB.`);
        continue;
      }
      if (next.length >= 5) break;
      next.push(f);
    }
    setFiles(next);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const payload = new FormData();
      Object.entries(form).forEach(([k, v]) => payload.append(k, String(v)));
      files.forEach((f) => payload.append('attachments', f));

      const { data } = await api.post('/faculty/complaints', payload, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      showToast(`Faculty grievance ${data.complaint.complaintId} submitted.`, 'success');
      navigate(`/faculty/complaints/${data.complaint._id}`);
    } catch (err) {
      setError(err.response?.data?.message || 'Submission failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PortalLayout>
      <div className="page-header">
        <div>
          <h1 className="page-title">Submit Faculty Grievance</h1>
          <p className="page-subtitle">Isolated from student records; accessible only to you and authorized college administration.</p>
        </div>
      </div>

      <div className="card" style={{ maxWidth: 840 }}>
        <div className="card-body" style={{ padding: 26 }}>
          {error && (
            <div className="alert alert-error" style={{ marginBottom: 16 }}>
              <AlertCircle size={17} /> <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="form-grid">
            <div className="form-group full">
              <label className="form-label">
                Grievance Title <span className="req">*</span>
              </label>
              <input
                type="text"
                required
                className="form-input"
                placeholder="Concise summary of workplace or administrative concern"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label className="form-label">
                Category <span className="req">*</span>
              </label>
              <select
                className="form-select"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              >
                {FACULTY_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Priority</label>
              <select className="form-select" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
                <option value="Critical">Critical</option>
              </select>
            </div>

            <div className="form-group full">
              <label className="form-label">Office / Lab / Department Location</label>
              <input
                type="text"
                className="form-input"
                placeholder="e.g. Research Block R-202 or Faculty Cabin"
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
              />
            </div>

            <div className="form-group full">
              <label className="form-label">
                Detailed Description <span className="req">*</span>
              </label>
              <textarea
                rows={5}
                required
                className="form-textarea"
                placeholder="Describe the concern and impact..."
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>

            <div className="form-group full">
              <label className="form-label">Supporting Documents (Optional — Images or PDF)</label>
              <div className="dropzone" onClick={() => fileRef.current?.click()}>
                <UploadCloud size={26} color="var(--brand-red)" style={{ marginBottom: 6 }} />
                <div style={{ fontWeight: 600, fontSize: '0.88rem' }}>Click to attach supporting files</div>
                <input
                  ref={fileRef}
                  type="file"
                  multiple
                  accept=".jpg,.jpeg,.png,.webp,.pdf"
                  style={{ display: 'none' }}
                  onChange={(e) => addFiles(e.target.files)}
                />
              </div>
              {files.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
                  {files.map((f, i) => (
                    <span key={i} className="badge badge-neutral" style={{ padding: '6px 10px' }}>
                      <FileText size={13} /> {f.name}
                      <button
                        type="button"
                        onClick={() => setFiles((prev) => prev.filter((_, idx) => idx !== i))}
                        style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, marginLeft: 4 }}
                      >
                        <X size={13} />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="form-group full">
              <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', fontSize: '0.88rem' }}>
                <input
                  type="checkbox"
                  checked={form.isConfidential}
                  onChange={(e) => setForm({ ...form, isConfidential: e.target.checked })}
                  style={{ width: 17, height: 17, accentColor: 'var(--brand-red)' }}
                />
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <Lock size={14} color="var(--brand-red)" /> Mark as high-confidentiality administrative handling
                </span>
              </label>
            </div>

            <div className="form-group full" style={{ display: 'flex', flexDirection: 'row', justifyContent: 'flex-end', gap: 10 }}>
              <Link to="/faculty" className="btn btn-secondary">
                Cancel
              </Link>
              <button type="submit" className="btn btn-primary btn-lg" disabled={submitting}>
                <Send size={16} /> {submitting ? 'Submitting...' : 'Submit Grievance'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </PortalLayout>
  );
}
