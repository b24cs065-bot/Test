import React, { useState } from 'react';
import { User, KeyRound, Save } from 'lucide-react';
import PortalLayout from '../../layouts/PortalLayout';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export default function ProfilePage() {
  const { user, refreshUser } = useAuth();
  const { showToast } = useToast();

  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    academicYear: user?.academicYear || '',
    designation: user?.designation || '',
  });
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPw, setSavingPw] = useState(false);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await api.patch('/auth/profile', profileForm);
      await refreshUser();
      showToast('Profile details updated.', 'success');
    } catch (err) {
      showToast(err.response?.data?.message || 'Unable to update profile.', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (pwForm.newPassword !== pwForm.confirm) {
      showToast('New passwords do not match.', 'error');
      return;
    }
    setSavingPw(true);
    try {
      await api.patch('/auth/password', {
        currentPassword: pwForm.currentPassword,
        newPassword: pwForm.newPassword,
      });
      setPwForm({ currentPassword: '', newPassword: '', confirm: '' });
      showToast('Password changed successfully.', 'success');
    } catch (err) {
      showToast(err.response?.data?.message || 'Password update failed.', 'error');
    } finally {
      setSavingPw(false);
    }
  };

  return (
    <PortalLayout>
      <div className="page-header">
        <div>
          <h1 className="page-title">Account Profile & Security</h1>
          <p className="page-subtitle">Manage permitted institutional profile information and password.</p>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 20 }}>
        <div className="card">
          <div className="card-header">
            <strong style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <User size={17} color="var(--brand-red)" /> Profile Information
            </strong>
          </div>
          <form onSubmit={handleSaveProfile} className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="form-group">
              <label className="form-label">Full Name</label>
              <input
                type="text"
                required
                className="form-input"
                value={profileForm.name}
                onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Institutional Email</label>
              <input type="email" disabled className="form-input" value={user?.email || ''} style={{ background: '#F9FAFB' }} />
            </div>

            <div className="form-group">
              <label className="form-label">{user?.role === 'student' ? 'Roll Number' : 'Faculty ID'}</label>
              <input
                type="text"
                disabled
                className="form-input"
                value={user?.studentId || user?.facultyId || 'N/A'}
                style={{ background: '#F9FAFB' }}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Department</label>
              <input
                type="text"
                disabled
                className="form-input"
                value={user?.departmentId?.name || 'General'}
                style={{ background: '#F9FAFB' }}
              />
            </div>

            {user?.role === 'student' ? (
              <div className="form-group">
                <label className="form-label">Academic Year</label>
                <input
                  type="text"
                  className="form-input"
                  value={profileForm.academicYear}
                  onChange={(e) => setProfileForm({ ...profileForm, academicYear: e.target.value })}
                />
              </div>
            ) : (
              <div className="form-group">
                <label className="form-label">Designation</label>
                <input
                  type="text"
                  className="form-input"
                  value={profileForm.designation}
                  onChange={(e) => setProfileForm({ ...profileForm, designation: e.target.value })}
                />
              </div>
            )}

            <div className="form-group">
              <label className="form-label">Contact Phone (Optional)</label>
              <input
                type="text"
                className="form-input"
                placeholder="+91 ..."
                value={profileForm.phone}
                onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
              />
            </div>

            <button type="submit" className="btn btn-primary" disabled={savingProfile}>
              <Save size={15} /> {savingProfile ? 'Saving...' : 'Save Changes'}
            </button>
          </form>
        </div>

        <div className="card" style={{ alignSelf: 'start' }}>
          <div className="card-header">
            <strong style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <KeyRound size={17} color="var(--brand-orange)" /> Update Password
            </strong>
          </div>
          <form onSubmit={handleChangePassword} className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="form-group">
              <label className="form-label">Current Password</label>
              <input
                type="password"
                required
                className="form-input"
                value={pwForm.currentPassword}
                onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">New Password</label>
              <input
                type="password"
                required
                minLength={6}
                className="form-input"
                value={pwForm.newPassword}
                onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Confirm New Password</label>
              <input
                type="password"
                required
                minLength={6}
                className="form-input"
                value={pwForm.confirm}
                onChange={(e) => setPwForm({ ...pwForm, confirm: e.target.value })}
              />
            </div>
            <button type="submit" className="btn btn-secondary" disabled={savingPw}>
              {savingPw ? 'Updating...' : 'Change Password'}
            </button>
          </form>
        </div>
      </div>
    </PortalLayout>
  );
}
