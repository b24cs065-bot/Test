import React, { useState, useEffect, useCallback } from 'react';
import { Building2, Plus, Edit2, Trash2, X } from 'lucide-react';
import AdminLayout from '../../layouts/AdminLayout';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { TableSkeleton } from '../../components/common/EmptyState';

export default function DepartmentsPage() {
  const { showToast } = useToast();
  const [departments, setDepartments] = useState([]);
  const [staffUsers, setStaffUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingDept, setEditingDept] = useState(null);
  const [form, setForm] = useState({ name: '', code: '', description: '', headId: '' });
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [deptRes, usersRes] = await Promise.all([api.get('/departments'), api.get('/admin/users')]);
      setDepartments(deptRes.data.departments || []);
      const eligible = (usersRes.data.users || []).filter((u) =>
        ['department_head', 'faculty', 'admin'].includes(u.role)
      );
      setStaffUsers(eligible);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openCreate = () => {
    setEditingDept(null);
    setForm({ name: '', code: '', description: '', headId: '' });
    setModalOpen(true);
  };

  const openEdit = (dept) => {
    setEditingDept(dept);
    setForm({
      name: dept.name,
      code: dept.code,
      description: dept.description || '',
      headId: dept.headId?._id || '',
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingDept) {
        await api.patch(`/departments/${editingDept._id}`, form);
        showToast('Department updated.', 'success');
      } else {
        await api.post('/departments', form);
        showToast('Department created.', 'success');
      }
      setModalOpen(false);
      await loadData();
    } catch (err) {
      showToast(err.response?.data?.message || 'Unable to save department.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (dept) => {
    if (!window.confirm(`Delete department "${dept.name}"? This is only permitted if no complaints or users reference it.`)) {
      return;
    }
    try {
      await api.delete(`/departments/${dept._id}`);
      showToast('Department deleted safely.', 'success');
      loadData();
    } catch (err) {
      showToast(err.response?.data?.message || 'Cannot delete department.', 'error');
    }
  };

  return (
    <AdminLayout>
      <div className="page-header">
        <div>
          <h1 className="page-title">Department Management</h1>
          <p className="page-subtitle">Manage academic and operational departments, assign heads, and monitor resolution metrics.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openCreate}>
          <Plus size={16} /> Add Department
        </button>
      </div>

      <div className="card">
        {loading ? (
          <TableSkeleton rows={6} />
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Department</th>
                  <th>Code</th>
                  <th>Department Head</th>
                  <th>Total</th>
                  <th>Pending</th>
                  <th>In Progress</th>
                  <th>Resolved</th>
                  <th>Overdue</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {departments.map((d) => (
                  <tr key={d._id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700 }}>
                        <Building2 size={16} color="var(--brand-red)" />
                        {d.name}
                      </div>
                      {d.description && <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>{d.description}</div>}
                    </td>
                    <td>
                      <span className="badge badge-neutral">{d.code}</span>
                    </td>
                    <td>
                      {d.headId ? (
                        <div>
                          <div style={{ fontWeight: 600 }}>{d.headId.name}</div>
                          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{d.headId.email}</div>
                        </div>
                      ) : (
                        <span style={{ color: 'var(--text-muted)', fontSize: '0.82rem' }}>Not Assigned</span>
                      )}
                    </td>
                    <td><strong>{d.stats?.total || 0}</strong></td>
                    <td>{d.stats?.pending || 0}</td>
                    <td>{d.stats?.inProgress || 0}</td>
                    <td style={{ color: 'var(--success)', fontWeight: 700 }}>{d.stats?.resolved || 0}</td>
                    <td style={{ color: d.stats?.overdue > 0 ? 'var(--danger)' : 'var(--text-muted)', fontWeight: 700 }}>
                      {d.stats?.overdue || 0}
                    </td>
                    <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                      <div style={{ display: 'inline-flex', gap: 6 }}>
                        <button type="button" className="btn btn-secondary btn-sm" onClick={() => openEdit(d)}>
                          <Edit2 size={13} /> Edit
                        </button>
                        <button type="button" className="btn btn-ghost btn-sm" style={{ color: 'var(--danger)' }} onClick={() => handleDelete(d)}>
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modalOpen && (
        <div className="modal-backdrop" onClick={() => setModalOpen(false)}>
          <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
            <div className="card-header">
              <strong>{editingDept ? 'Edit Department' : 'Add New Department'}</strong>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setModalOpen(false)}>
                <X size={17} />
              </button>
            </div>
            <form onSubmit={handleSave} className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="form-group">
                <label className="form-label">Department Name <span className="req">*</span></label>
                <input
                  type="text"
                  required
                  className="form-input"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Department Code <span className="req">*</span></label>
                <input
                  type="text"
                  required
                  className="form-input"
                  placeholder="e.g. CSE, HOSTEL"
                  value={form.code}
                  onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Assign Department Head</label>
                <select className="form-select" value={form.headId} onChange={(e) => setForm({ ...form, headId: e.target.value })}>
                  <option value="">Unassigned</option>
                  {staffUsers.map((u) => (
                    <option key={u._id} value={u._id}>
                      {u.name} ({u.role.replace('_', ' ')})
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  rows={2}
                  className="form-textarea"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Saving...' : 'Save Department'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
