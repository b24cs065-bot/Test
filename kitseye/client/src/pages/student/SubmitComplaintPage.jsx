import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  UploadCloud,
  X,
  FileText,
  Image as ImageIcon,
  Lock,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  Send,
} from 'lucide-react';
import PortalLayout from '../../layouts/PortalLayout';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

const CATEGORY_TO_DEPT_CODE = {
  Academic: 'CSE',
  Infrastructure: 'ADMIN',
  Hostel: 'HOSTEL',
  Transport: 'TRANS',
  Cleanliness: 'ADMIN',
  'IT & Network': 'IT',
  'Faculty Related': 'ADMIN',
  Other: 'ADMIN',
};

const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];

export default function SubmitComplaintPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const fileInputRef = useRef(null);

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

  const [departments, setDepartments] = useState([]);
  const [form, setForm] = useState({
    title: '',
    category: categories[0] || 'Academic',
    location: '',
    suggestedDepartmentId: '',
    priority: 'Medium',
    description: '',
    isAnonymous: false,
    isGenuineConfirmed: false,
  });
  const [files, setFiles] = useState([]);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedComplaint, setSubmittedComplaint] = useState(null);

  useEffect(() => {
    api
      .get('/departments')
      .then(({ data }) => {
        const depts = data.departments || [];
        setDepartments(depts);
        const defaultCode = CATEGORY_TO_DEPT_CODE[form.category] || 'ADMIN';
        const match = depts.find((d) => d.code === defaultCode) || depts[0];
        if (match) {
          setForm((prev) => ({ ...prev, suggestedDepartmentId: match._id }));
        }
      })
      .catch(() => {});
  }, []);

  const handleCategoryChange = (newCat) => {
    const code = CATEGORY_TO_DEPT_CODE[newCat] || 'ADMIN';
    const match = departments.find((d) => d.code === code);
    setForm((prev) => ({
      ...prev,
      category: newCat,
      suggestedDepartmentId: match?._id || prev.suggestedDepartmentId,
    }));
  };

  const addFiles = (incomingList) => {
    setError('');
    const next = [...files];
    for (const f of Array.from(incomingList)) {
      if (!ALLOWED_TYPES.includes(f.type)) {
        setError(`"${f.name}" is not a supported format. Only JPG, PNG, WEBP images and PDFs are allowed.`);
        continue;
      }
      if (f.size > MAX_BYTES) {
        setError(`"${f.name}" exceeds the 5 MB file size limit.`);
        continue;
      }
      if (next.length >= 5) {
        setError('Maximum 5 attachments allowed per complaint.');
        break;
      }
      const previewUrl = f.type.startsWith('image/') ? URL.createObjectURL(f) : null;
      next.push({ file: f, previewUrl });
    }
    setFiles(next);
  };

  const removeFile = (idx) => {
    setFiles((prev) => {
      const target = prev[idx];
      if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((_, i) => i !== idx);
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!form.isGenuineConfirmed) {
      setError('Please confirm that the submitted grievance information is genuine.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = new FormData();
      payload.append('title', form.title.trim());
      payload.append('category', form.category);
      payload.append('location', form.location.trim());
      payload.append('suggestedDepartmentId', form.suggestedDepartmentId);
      payload.append('priority', form.priority);
      payload.append('description', form.description.trim());
      payload.append('isAnonymous', String(form.isAnonymous));
      payload.append('isGenuineConfirmed', String(form.isGenuineConfirmed));
      files.forEach((item) => payload.append('attachments', item.file));

      const { data } = await api.post('/complaints', payload, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      setSubmittedComplaint(data.complaint);
      showToast('Grievance submitted successfully!', 'success');
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to submit grievance. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedComplaint) {
    return (
      <PortalLayout>
        <div style={{ maxWidth: 660, margin: '28px auto' }}>
          <div className="card" style={{ padding: 34, textAlign: 'center', boxShadow: 'var(--shadow-md)' }}>
            <div
              style={{
                width: 60,
                height: 60,
                borderRadius: '50%',
                background: 'var(--success-bg)',
                color: 'var(--success)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: 16,
              }}
            >
              <CheckCircle2 size={32} />
            </div>
            <h1 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: 8 }}>
              Your grievance has been successfully submitted.
            </h1>
            <p style={{ color: 'var(--text-secondary)', marginBottom: 22 }}>
              Keep your complaint reference ID for tracking institutional updates and responses.
            </p>

            <div
              style={{
                background: 'var(--bg-page)',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius-md)',
                padding: 18,
                marginBottom: 24,
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                gap: 12,
                textAlign: 'left',
              }}
            >
              <div>
                <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', fontWeight: 600 }}>COMPLAINT ID</div>
                <div style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--brand-red)' }}>
                  {submittedComplaint.complaintId}
                </div>
              </div>
              <div>
                <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', fontWeight: 600 }}>SUBMISSION DATE</div>
                <div style={{ fontWeight: 600 }}>{new Date(submittedComplaint.createdAt).toLocaleString()}</div>
              </div>
              <div>
                <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)', fontWeight: 600 }}>INITIAL STATUS</div>
                <div style={{ fontWeight: 700, color: 'var(--warning)' }}>{submittedComplaint.status}</div>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'center', gap: 12, flexWrap: 'wrap' }}>
              <Link to={`/student/complaints/${submittedComplaint._id}`} className="btn btn-primary btn-lg">
                Track Complaint <ArrowRight size={17} />
              </Link>
              <Link to="/student" className="btn btn-secondary btn-lg">
                Return to Dashboard
              </Link>
            </div>
          </div>
        </div>
      </PortalLayout>
    );
  }

  return (
    <PortalLayout>
      <div className="page-header">
        <div>
          <h1 className="page-title">Submit a Campus Grievance</h1>
          <p className="page-subtitle">
            Provide clear details and optional supporting evidence. Normal or anonymous reporting supported.
          </p>
        </div>
      </div>

      <div className="card" style={{ maxWidth: 880 }}>
        <div className="card-body" style={{ padding: 26 }}>
          {error && (
            <div className="alert alert-error" style={{ marginBottom: 18 }}>
              <AlertCircle size={17} style={{ flexShrink: 0 }} />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="form-grid">
            <div className="form-group full">
              <label className="form-label">
                Complaint Title <span className="req">*</span>
              </label>
              <input
                type="text"
                required
                maxLength={200}
                className="form-input"
                placeholder="Brief summary of the issue (e.g. Broken drinking water cooler in Block-B)"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label className="form-label">
                Complaint Category <span className="req">*</span>
              </label>
              <select
                className="form-select"
                required
                value={form.category}
                onChange={(e) => handleCategoryChange(e.target.value)}
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">
                Suggested Department <span className="form-help">(Auto-suggested; admin may refine)</span>
              </label>
              <select
                className="form-select"
                value={form.suggestedDepartmentId}
                onChange={(e) => setForm({ ...form, suggestedDepartmentId: e.target.value })}
              >
                {departments.map((d) => (
                  <option key={d._id} value={d._id}>
                    {d.name} ({d.code})
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">
                Campus Location <span className="req">*</span>
              </label>
              <input
                type="text"
                required
                maxLength={200}
                className="form-input"
                placeholder="Building, room number, hostel block, or bus route"
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Urgency / Priority</label>
              <select
                className="form-select"
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value })}
              >
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
                <option value="Critical">Critical (Safety / Urgent Sanitation)</option>
              </select>
            </div>

            <div className="form-group full">
              <label className="form-label">
                Detailed Description <span className="req">*</span>
              </label>
              <textarea
                required
                rows={5}
                maxLength={5000}
                className="form-textarea"
                placeholder="Describe what happened, when it started, and how it affects students..."
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>

            {/* Drag and drop upload */}
            <div className="form-group full">
              <label className="form-label">Supporting Evidence (Optional — Images or PDF, max 5 files, 5 MB each)</label>
              <div
                className={`dropzone ${dragging ? 'dragging' : ''}`}
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragging(false);
                  addFiles(e.dataTransfer.files);
                }}
              >
                <UploadCloud size={28} color="var(--brand-red)" style={{ marginBottom: 8 }} />
                <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>
                  Drag & drop evidence here, or click to browse
                </div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: 4 }}>
                  Stored privately behind authenticated role checks — never exposed on public URLs.
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept=".jpg,.jpeg,.png,.webp,.pdf"
                  style={{ display: 'none' }}
                  onChange={(e) => addFiles(e.target.files)}
                />
              </div>

              {files.length > 0 && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 10, marginTop: 10 }}>
                  {files.map((item, idx) => (
                    <div
                      key={`${item.file.name}-${idx}`}
                      style={{
                        border: '1px solid var(--border)',
                        borderRadius: 'var(--radius-sm)',
                        padding: 10,
                        display: 'flex',
                        alignItems: 'center',
                        gap: 10,
                        background: '#fff',
                      }}
                    >
                      {item.previewUrl ? (
                        <img
                          src={item.previewUrl}
                          alt={item.file.name}
                          style={{ width: 40, height: 40, objectFit: 'cover', borderRadius: 4 }}
                        />
                      ) : item.file.type === 'application/pdf' ? (
                        <FileText size={26} color="var(--brand-orange)" />
                      ) : (
                        <ImageIcon size={26} color="var(--brand-red)" />
                      )}
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: '0.8rem', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {item.file.name}
                        </div>
                        <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                          {(item.file.size / 1024).toFixed(1)} KB
                        </div>
                      </div>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        style={{ padding: 4 }}
                        onClick={() => removeFile(idx)}
                        aria-label={`Remove ${item.file.name}`}
                      >
                        <X size={15} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Anonymous Toggle */}
            {user?.collegeId?.settings?.allowAnonymous !== false && (
              <div
                className="form-group full"
                style={{
                  padding: 16,
                  borderRadius: 'var(--radius-md)',
                  background: form.isAnonymous ? '#FEF7F7' : 'var(--bg-page)',
                  border: `1px solid ${form.isAnonymous ? 'var(--brand-red)' : 'var(--border)'}`,
                }}
              >
                <label style={{ display: 'flex', alignItems: 'flex-start', gap: 12, cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={form.isAnonymous}
                    onChange={(e) => setForm({ ...form, isAnonymous: e.target.checked })}
                    style={{ marginTop: 4, width: 17, height: 17, accentColor: 'var(--brand-red)' }}
                  />
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.92rem', display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Lock size={15} color="var(--brand-red)" /> Submit Anonymously
                    </div>
                    <p style={{ fontSize: '0.81rem', color: 'var(--text-secondary)', marginTop: 3 }}>
                      Your name and roll number are stored in a separated confidentiality vault and hidden from
                      ordinary administrator and department views. You can still track progress from your account.
                    </p>
                  </div>
                </label>
              </div>
            )}

            {/* Genuine Confirmation */}
            <div className="form-group full">
              <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', fontSize: '0.88rem' }}>
                <input
                  type="checkbox"
                  required
                  checked={form.isGenuineConfirmed}
                  onChange={(e) => setForm({ ...form, isGenuineConfirmed: e.target.checked })}
                  style={{ width: 17, height: 17, accentColor: 'var(--brand-red)' }}
                />
                <span>
                  I confirm that the information submitted in this grievance is genuine and accurate to the best of my
                  knowledge. <span className="req">*</span>
                </span>
              </label>
            </div>

            <div className="form-group full" style={{ display: 'flex', flexDirection: 'row', gap: 12, justifyContent: 'flex-end' }}>
              <Link to="/student" className="btn btn-secondary">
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
