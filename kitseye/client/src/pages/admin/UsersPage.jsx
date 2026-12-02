import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Users, Search, UserPlus, CheckCircle2, Ban, X } from 'lucide-react';
import AdminLayout from '../../layouts/AdminLayout';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { EmptyState, TableSkeleton } from '../../components/common/EmptyState';

export default function UsersPage() {
  const { showToast } = useToast();
  const [searchParams] = useSearchParams();
  const [users, setUsers] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    q: '',
    role: '',
    accountStatus: searchParams.get('accountStatus') || '',
  });
  const [modalOpen, setModalOpen] = useState(false);
  const [newStaff, setNewStaff] = useState({
    name: '',
    email: '',
    password: '',
    role: 'department_head',
    departmentId: '',
    facultyId: '',
    designation: 'Department Coordinator',
  });
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams(filters);
      const [usersRes, deptRes] = await Promise.all([
        api.get(`/admin/users?${params.toString()}`),
        api.get('/departments'),
      ]);
      setUsers(usersRes.data.users || []);
      const depts = deptRes.data.departments || [];
      setDepartments(depts);
      if (depts.length > 0 && !newStaff.departmentId) {
        setNewStaff((s) => ({ ...s, departmentId: depts[0]._id }));
      }
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const updateStatus = async (userId, accountStatus) => {
    try {
      await api.patch(`/admin/users/${userId}/status`, { accountStatus });
      showToast(`User account ${accountStatus}.`, 'success');
      loadData();
    } catch (err) {
      showToast(err.response?.data?.message || 'Unable to update status.', 'error');
    }
  };

  const handleProvision = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/admin/users', newStaff);
      showToast('Institutional staff account provisioned.', 'success');
      setModalOpen(false);
      setNewStaff({
        name: '',
        email: '',
        password: '',
        role: 'department_head',
        departmentId: departments[0]?._id || '',
        facultyId: '',
        designation: 'Department Coordinator',
      });
      loadData();
    } catch (err) {
      showToast(err.response?.data?.message || 'Provisioning failed.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminLayout>
      <div className="page-header">
        <div>
          <h1 className="page-title">User & Access Management</h1>
          <p className="page-subtitle">Approve pending faculty registrations, provision department heads, and manage account access.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setModalOpen(true)}>
          <UserPlus size={16} /> Provision Staff Account
        </button>
      </div>

      <div className="card">
        <div className="card-header">
          <div className="filters-bar" style={{ width: '100%' }}>
            <div className="search-input-wrap">
              <Search size={15} />
              <input
                type="text"
                className="form-input"
                placeholder="Search name, email, roll no, or faculty ID..."
                value={filters.q}
                onChange={(e) => setFilters((f) => ({ ...f, q: e.target.value }))}
              />
            </div>
            <select className="form-select" style={{ width: 'auto' }} value={filters.role} onChange={(e) => setFilters((f) => ({ ...f, role: e.target.value }))}>
              <option value="">All Roles</option>
              <option value="student">Students</option>
              <option value="faculty">Faculty</option>
              <option value="department_head">Department Heads</option>
              <option value="admin">Administrators</option>
            </select>
            <select
              className="form-select"
              style={{ width: 'auto' }}
              value={filters.accountStatus}
              onChange={(e) => setFilters((f) => ({ ...f, accountStatus: e.target.value }))}
            >
              <option value="">All Account Statuses</option>
              <option value="pending">Pending Approval</option>
              <option value="active">Active</option>
              <option value="suspended">Suspended</option>
            </select>
          </div>
        </div>

        {loading ? (
          <TableSkeleton rows={6} />
        ) : users.length === 0 ? (
          <EmptyState icon={Users} title="No users found" description="Adjust role or status filters." />
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Name & Email</th>
                  <th>Role</th>
                  <th>ID / Roll No</th>
                  <th>Department</th>
                  <th>Status</th>
                  <th>Joined</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u._id}>
                    <td>
                      <div style={{ fontWeight: 700 }}>{u.name}</div>
                      <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>{u.email}</div>
                    </td>
                    <td>
                      <span className="badge badge-neutral" style={{ textTransform: 'capitalize' }}>
                        {u.role.replace('_', ' ')}
                      </span>
                    </td>
                    <td>{u.studentId || u.facultyId || '—'}</td>
                    <td>{u.departmentId?.name || 'General'}</td>
                    <td>
                      <span
                        className={`badge ${
                          u.accountStatus === 'active'
                            ? 'badge-resolved'
                            : u.accountStatus === 'pending'
                            ? 'badge-pending'
                            : 'badge-rejected'
                        }`}
                        style={{ textTransform: 'capitalize' }}
                      >
                        {u.accountStatus}
                      </span>
                    </td>
                    <td>{new Date(u.createdAt).toLocaleDateString()}</td>
                    <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                      <div style={{ display: 'inline-flex', gap: 6 }}>
                        {u.accountStatus === 'pending' && (
                          <button type="button" className="btn btn-success btn-sm" onClick={() => updateStatus(u._id, 'active')}>
                            <CheckCircle2 size={13} /> Approve
                          </button>
                        )}
                        {u.accountStatus === 'active' && u.role !== 'admin' && (
                          <button type="button" className="btn btn-secondary btn-sm" onClick={() => updateStatus(u._id, 'suspended')}>
                            <Ban size={13} /> Suspend
                          </button>
                        )}
                        {u.accountStatus === 'suspended' && (
                          <button type="button" className="btn btn-success btn-sm" onClick={() => updateStatus(u._id, 'active')}>
                            Reactivate
                          </button>
                        )}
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
              <strong>Provision Institutional Staff Account</strong>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setModalOpen(false)}>
                <X size={17} />
              </button>
            </div>
            <form onSubmit={handleProvision} className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="form-group">
                <label className="form-label">Full Name *</label>
                <input
                  type="text"
                  required
                  className="form-input"
                  value={newStaff.name}
                  onChange={(e) => setNewStaff({ ...newStaff, name: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Official Email *</label>
                <input
                  type="email"
                  required
                  className="form-input"
                  value={newStaff.email}
                  onChange={(e) => setNewStaff({ ...newStaff, email: e.target.value })}
                />
              </div>
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Role *</label>
                  <select className="form-select" value={newStaff.role} onChange={(e) => setNewStaff({ ...newStaff, role: e.target.value })}>
                    <option value="department_head">Department Head</option>
                    <option value="faculty">Faculty</option>
                    <option value="admin">Administrator</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Department</label>
                  <select
                    className="form-select"
                    value={newStaff.departmentId}
                    onChange={(e) => setNewStaff({ ...newStaff, departmentId: e.target.value })}
                  >
                    {departments.map((d) => (
                      <option key={d._id} value={d._id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label">Staff / Faculty ID</label>
                  <input
                    type="text"
                    className="form-input"
                    value={newStaff.facultyId}
                    onChange={(e) => setNewStaff({ ...newStaff, facultyId: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Temporary Password *</label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    className="form-input"
                    value={newStaff.password}
                    onChange={(e) => setNewStaff({ ...newStaff, password: e.target.value })}
                  />
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 6 }}>
                <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Creating...' : 'Create Account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
