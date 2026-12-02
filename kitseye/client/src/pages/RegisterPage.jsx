import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, AlertCircle, CheckCircle2, ArrowRight } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { getHomeRouteForRole } from '../components/common/ProtectedRoute';

export default function RegisterPage({ role = 'student' }) {
  const isFaculty = role === 'faculty';
  const [colleges, setColleges] = useState([]);
  const [loadingColleges, setLoadingColleges] = useState(true);
  const [form, setForm] = useState({
    name: '',
    email: '',
    collegeId: '',
    departmentId: '',
    studentId: '',
    academicYear: '1st Year B.Tech',
    facultyId: '',
    designation: 'Assistant Professor',
    password: '',
    confirmPassword: '',
  });
  const [error, setError] = useState('');
  const [pendingNotice, setPendingNotice] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { register } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    api
      .get('/public/colleges')
      .then(({ data }) => {
        const list = data.colleges || [];
        setColleges(list);
        if (list.length > 0) {
          setForm((prev) => ({
            ...prev,
            collegeId: list[0]._id,
            departmentId: list[0].departments?.[0]?._id || '',
          }));
        }
      })
      .catch(() => setError('Unable to load institutional list from server.'))
      .finally(() => setLoadingColleges(false));
  }, []);

  const selectedCollege = colleges.find((c) => c._id === form.collegeId);
  const departments = selectedCollege?.departments || [];

  const handleCollegeChange = (cid) => {
    const col = colleges.find((c) => c._id === cid);
    setForm((prev) => ({
      ...prev,
      collegeId: cid,
      departmentId: col?.departments?.[0]?._id || '',
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setPendingNotice('');

    if (form.password !== form.confirmPassword) {
      setError('Password and Confirm Password do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await register({ ...form, role });
      if (res.pendingApproval) {
        setPendingNotice(res.message);
      } else {
        navigate(getHomeRouteForRole(role), { replace: true });
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed. Please check your details.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-page)', display: 'flex', flexDirection: 'column' }}>
      <header className="topbar">
        <Link to="/" className="brand-lockup">
          <div className="brand-mark">
            <Eye size={19} />
          </div>
          <div>
            <div className="brand-name">KitsEye</div>
            <div className="brand-sub">Institutional Registration</div>
          </div>
        </Link>
        <div style={{ display: 'flex', gap: 8 }}>
          <Link to="/register/student" className={`btn btn-sm ${!isFaculty ? 'btn-primary' : 'btn-ghost'}`}>
            Student Sign Up
          </Link>
          <Link to="/register/faculty" className={`btn btn-sm ${isFaculty ? 'btn-primary' : 'btn-ghost'}`}>
            Faculty Sign Up
          </Link>
        </div>
      </header>

      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
        <div className="card" style={{ width: '100%', maxWidth: 640, padding: 30, boxShadow: 'var(--shadow-md)' }}>
          <h1 style={{ fontSize: '1.4rem', fontWeight: 800, marginBottom: 4 }}>
            {isFaculty ? 'Faculty Account Registration' : 'Student Account Registration'}
          </h1>
          <p style={{ fontSize: '0.86rem', color: 'var(--text-muted)', marginBottom: 20 }}>
            {isFaculty
              ? 'Faculty accounts require administrator verification before activation.'
              : 'Register with your college email and roll number to report and track campus grievances.'}
          </p>

          {error && (
            <div className="alert alert-error" style={{ marginBottom: 16 }}>
              <AlertCircle size={17} />
              <span>{error}</span>
            </div>
          )}

          {pendingNotice ? (
            <div className="alert alert-success" style={{ flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700 }}>
                <CheckCircle2 size={18} /> Registration Received
              </div>
              <p>{pendingNotice}</p>
              <Link to="/login/faculty" className="btn btn-primary btn-sm">
                Return to Faculty Login
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="form-grid">
              <div className="form-group">
                <label className="form-label">
                  Full Name <span className="req">*</span>
                </label>
                <input
                  type="text"
                  required
                  className="form-input"
                  placeholder="Enter your full name"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">
                  {isFaculty ? 'Official Email' : 'College Email'} <span className="req">*</span>
                </label>
                <input
                  type="email"
                  required
                  className="form-input"
                  placeholder="you@college.edu"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">
                  Institution <span className="req">*</span>
                </label>
                <select
                  className="form-select"
                  required
                  disabled={loadingColleges}
                  value={form.collegeId}
                  onChange={(e) => handleCollegeChange(e.target.value)}
                >
                  {colleges.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.name} ({c.code})
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">
                  Department <span className="req">*</span>
                </label>
                <select
                  className="form-select"
                  required
                  value={form.departmentId}
                  onChange={(e) => setForm({ ...form, departmentId: e.target.value })}
                >
                  {departments.map((d) => (
                    <option key={d._id} value={d._id}>
                      {d.name} ({d.code})
                    </option>
                  ))}
                </select>
              </div>

              {isFaculty ? (
                <>
                  <div className="form-group">
                    <label className="form-label">
                      Faculty ID <span className="req">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      className="form-input"
                      placeholder="e.g. KIT-FAC-112"
                      value={form.facultyId}
                      onChange={(e) => setForm({ ...form, facultyId: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">
                      Designation <span className="req">*</span>
                    </label>
                    <select
                      className="form-select"
                      value={form.designation}
                      onChange={(e) => setForm({ ...form, designation: e.target.value })}
                    >
                      <option>Professor</option>
                      <option>Associate Professor</option>
                      <option>Assistant Professor</option>
                      <option>Lecturer / Lab Instructor</option>
                    </select>
                  </div>
                </>
              ) : (
                <>
                  <div className="form-group">
                    <label className="form-label">
                      Student ID / Roll Number <span className="req">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      className="form-input"
                      placeholder="e.g. B22CS042"
                      value={form.studentId}
                      onChange={(e) => setForm({ ...form, studentId: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">
                      Academic Year <span className="req">*</span>
                    </label>
                    <select
                      className="form-select"
                      value={form.academicYear}
                      onChange={(e) => setForm({ ...form, academicYear: e.target.value })}
                    >
                      <option>1st Year B.Tech</option>
                      <option>2nd Year B.Tech</option>
                      <option>3rd Year B.Tech</option>
                      <option>4th Year B.Tech</option>
                      <option>M.Tech / MBA / MCA</option>
                    </select>
                  </div>
                </>
              )}

              <div className="form-group">
                <label className="form-label">
                  Password <span className="req">*</span>
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  className="form-input"
                  placeholder="Minimum 6 characters"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">
                  Confirm Password <span className="req">*</span>
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  className="form-input"
                  placeholder="Re-enter password"
                  value={form.confirmPassword}
                  onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                />
              </div>

              <div className="form-group full" style={{ marginTop: 6 }}>
                <button type="submit" className="btn btn-primary btn-lg" disabled={submitting || loadingColleges}>
                  {submitting ? 'Creating Account...' : 'Create Account'} <ArrowRight size={17} />
                </button>
              </div>
            </form>
          )}

          <div style={{ marginTop: 18, textAlign: 'center', fontSize: '0.84rem', color: 'var(--text-muted)' }}>
            Already registered?{' '}
            <Link to={isFaculty ? '/login/faculty' : '/login/student'} style={{ color: 'var(--brand-red)', fontWeight: 600 }}>
              Sign in here
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
