import React, { useState, useEffect } from 'react';
import { Settings, Save, ShieldCheck } from 'lucide-react';
import AdminLayout from '../../layouts/AdminLayout';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export default function AdminSettingsPage() {
  const { refreshUser } = useAuth();
  const { showToast } = useToast();

  const [collegeForm, setCollegeForm] = useState({
    name: '',
    address: '',
    contactEmail: '',
    brandingTagline: '',
    overdueThresholdDays: 7,
    allowAnonymous: true,
    requireFacultyApproval: true,
    categoriesText: '',
    keywordsText: '',
  });
  const [auditLogs, setAuditLogs] = useState([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    Promise.all([api.get('/admin/settings'), api.get('/admin/audit-logs')]).then(([setRes, logRes]) => {
      const c = setRes.data.college;
      if (c) {
        setCollegeForm({
          name: c.name || '',
          address: c.address || '',
          contactEmail: c.contactEmail || '',
          brandingTagline: c.settings?.brandingTagline || '',
          overdueThresholdDays: c.settings?.overdueThresholdDays || 7,
          allowAnonymous: c.settings?.allowAnonymous !== false,
          requireFacultyApproval: c.settings?.requireFacultyApproval !== false,
          categoriesText: (c.settings?.complaintCategories || []).join(', '),
          keywordsText: (c.settings?.moderationKeywords || []).join(', '),
        });
      }
      setAuditLogs(logRes.data.logs || []);
    });
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.patch('/admin/settings', {
        name: collegeForm.name,
        address: collegeForm.address,
        contactEmail: collegeForm.contactEmail,
        settings: {
          brandingTagline: collegeForm.brandingTagline,
          overdueThresholdDays: Number(collegeForm.overdueThresholdDays) || 7,
          allowAnonymous: collegeForm.allowAnonymous,
          requireFacultyApproval: collegeForm.requireFacultyApproval,
          complaintCategories: collegeForm.categoriesText
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          moderationKeywords: collegeForm.keywordsText
            .split(',')
            .map((s) => s.trim().toLowerCase())
            .filter(Boolean),
        },
      });
      await refreshUser();
      showToast('Institutional settings saved.', 'success');
    } catch (err) {
      showToast(err.response?.data?.message || 'Unable to save settings.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminLayout>
      <div className="page-header">
        <div>
          <h1 className="page-title">Institutional Settings & Audit Logs</h1>
          <p className="page-subtitle">Configure college identity, complaint categories, moderation keywords, and view audit history</p>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 20, alignItems: 'start' }}>
        <div className="card">
          <div className="card-header">
            <strong style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Settings size={17} color="var(--brand-red)" /> Institution & Moderation Config
            </strong>
          </div>
          <form onSubmit={handleSave} className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="form-group">
              <label className="form-label">College / Institution Name</label>
              <input
                type="text"
                required
                className="form-input"
                value={collegeForm.name}
                onChange={(e) => setCollegeForm({ ...collegeForm, name: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Support Contact Email</label>
              <input
                type="email"
                required
                className="form-input"
                value={collegeForm.contactEmail}
                onChange={(e) => setCollegeForm({ ...collegeForm, contactEmail: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Campus Address</label>
              <input
                type="text"
                className="form-input"
                value={collegeForm.address}
                onChange={(e) => setCollegeForm({ ...collegeForm, address: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Overdue SLA Threshold (Days)</label>
              <input
                type="number"
                min={1}
                max={60}
                className="form-input"
                value={collegeForm.overdueThresholdDays}
                onChange={(e) => setCollegeForm({ ...collegeForm, overdueThresholdDays: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Complaint Categories (comma-separated)</label>
              <textarea
                rows={2}
                className="form-textarea"
                value={collegeForm.categoriesText}
                onChange={(e) => setCollegeForm({ ...collegeForm, categoriesText: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Moderation Flagging Keywords (comma-separated, multilingual foundation)</label>
              <textarea
                rows={3}
                className="form-textarea"
                value={collegeForm.keywordsText}
                onChange={(e) => setCollegeForm({ ...collegeForm, keywordsText: e.target.value })}
              />
            </div>

            <label style={{ display: 'flex', alignItems: 'center', gap: 9, fontSize: '0.88rem', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={collegeForm.allowAnonymous}
                onChange={(e) => setCollegeForm({ ...collegeForm, allowAnonymous: e.target.checked })}
              />
              Allow Anonymous Student Reporting
            </label>

            <label style={{ display: 'flex', alignItems: 'center', gap: 9, fontSize: '0.88rem', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={collegeForm.requireFacultyApproval}
                onChange={(e) => setCollegeForm({ ...collegeForm, requireFacultyApproval: e.target.checked })}
              />
              Require Administrator Approval for New Faculty Accounts
            </label>

            <button type="submit" className="btn btn-primary" disabled={saving}>
              <Save size={15} /> {saving ? 'Saving...' : 'Save Configuration'}
            </button>
          </form>
        </div>

        <div className="card">
          <div className="card-header">
            <strong style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <ShieldCheck size={17} color="var(--brand-orange)" /> Institutional Audit Log (Recent 100)
            </strong>
          </div>
          <div className="table-wrap" style={{ maxHeight: 540, overflowY: 'auto' }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Action</th>
                  <th>Actor</th>
                  <th>Entity</th>
                  <th>Time</th>
                </tr>
              </thead>
              <tbody>
                {auditLogs.map((log) => (
                  <tr key={log._id}>
                    <td>
                      <strong style={{ fontSize: '0.8rem' }}>{log.action}</strong>
                    </td>
                    <td style={{ fontSize: '0.8rem' }}>
                      {log.actorId?.name || (log.actorRole === 'anonymous_student' ? 'Anonymous Reporter' : 'System')}
                    </td>
                    <td style={{ fontSize: '0.8rem' }}>
                      {log.entityType}: {log.entityId}
                    </td>
                    <td style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      {new Date(log.timestamp).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
