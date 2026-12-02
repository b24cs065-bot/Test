import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  FilePlus2,
  ClipboardList,
  Clock,
  Loader2,
  CheckCircle2,
  Search,
  BookOpen,
  Headphones,
  ArrowRight,
  Eye,
  Lock,
} from 'lucide-react';
import PortalLayout from '../../layouts/PortalLayout';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { StatusBadge } from '../../components/common/StatusBadge';
import { EmptyState, TableSkeleton } from '../../components/common/EmptyState';

export default function StudentDashboard() {
  const { user } = useAuth();
  const [complaints, setComplaints] = useState([]);
  const [stats, setStats] = useState({ total: 0, pendingReview: 0, inProgress: 0, resolved: 0 });
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, totalItems: 0 });
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ q: '', status: '', category: '', sort: 'newest', page: 1 });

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

  const fetchComplaints = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        q: filters.q,
        status: filters.status,
        category: filters.category,
        sort: filters.sort,
        page: String(filters.page),
        limit: '6',
      });
      const { data } = await api.get(`/complaints/my?${params.toString()}`);
      setComplaints(data.complaints || []);
      setStats(data.stats || { total: 0, pendingReview: 0, inProgress: 0, resolved: 0 });
      setPagination(data.pagination || { page: 1, totalPages: 1, totalItems: 0 });
    } catch {
      // handled gracefully
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchComplaints();
  }, [fetchComplaints]);

  return (
    <PortalLayout>
      {/* Hero Banner */}
      <section
        className="card"
        style={{
          marginBottom: 22,
          padding: '28px 30px',
          background: 'linear-gradient(120deg, #FFFFFF 0%, #FFF8F7 65%, #FFF2EB 100%)',
          borderLeft: '5px solid var(--brand-red)',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
          gap: 24,
          alignItems: 'center',
        }}
      >
        <div>
          <div style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--brand-red)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 8 }}>
            {user?.collegeId?.name || 'Campus Grievance Portal'}
          </div>
          <h1 style={{ fontSize: 'clamp(1.45rem, 2.5vw, 2rem)', fontWeight: 800, marginBottom: 10 }}>
            Raise Your Voice for a Better Campus.
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.94rem', marginBottom: 20, maxWidth: 540 }}>
            Report issues, track progress, and help build a better campus for everyone.
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            <Link to="/student/submit" className="btn btn-primary btn-lg">
              <FilePlus2 size={18} /> Submit a Complaint
            </Link>
            <Link to="/student/complaints" className="btn btn-secondary btn-lg">
              Track My Complaints <ArrowRight size={16} />
            </Link>
          </div>
        </div>

        {/* Clean SVG Campus Illustration */}
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <svg viewBox="0 0 340 165" width="100%" style={{ maxWidth: 340 }} aria-hidden="true">
            <rect x="12" y="138" width="316" height="8" rx="4" fill="#E5E7EB" />
            <rect x="40" y="68" width="84" height="70" rx="4" fill="#FFFFFF" stroke="#D1D5DB" strokeWidth="2" />
            <rect x="124" y="34" width="92" height="104" rx="4" fill="#FFFFFF" stroke="#C81016" strokeWidth="2" />
            <rect x="216" y="68" width="84" height="70" rx="4" fill="#FFFFFF" stroke="#D1D5DB" strokeWidth="2" />
            <polygon points="116,34 170,10 224,34" fill="#C81016" />
            <circle cx="170" cy="58" r="12" fill="#FEF2F2" stroke="#F47721" strokeWidth="2" />
            <rect x="155" y="102" width="30" height="36" rx="3" fill="#F47721" />
            <rect x="55" y="82" width="18" height="16" rx="2" fill="#F1F3F6" />
            <rect x="85" y="82" width="18" height="16" rx="2" fill="#F1F3F6" />
            <rect x="55" y="108" width="18" height="16" rx="2" fill="#F1F3F6" />
            <rect x="85" y="108" width="18" height="16" rx="2" fill="#F1F3F6" />
            <rect x="231" y="82" width="18" height="16" rx="2" fill="#F1F3F6" />
            <rect x="261" y="82" width="18" height="16" rx="2" fill="#F1F3F6" />
            <rect x="231" y="108" width="18" height="16" rx="2" fill="#F1F3F6" />
            <rect x="261" y="108" width="18" height="16" rx="2" fill="#F1F3F6" />
            <circle cx="290" cy="28" r="16" fill="#FFF7ED" stroke="#F47721" strokeWidth="2" />
            <path d="M283 28 L288 33 L298 23" fill="none" stroke="#15803D" strokeWidth="2.5" strokeLinecap="round" />
          </svg>
        </div>
      </section>

      {/* Personal Grievance Statistics */}
      <div className="stats-grid">
        {[
          { label: 'Total Complaints', value: stats.total, Icon: ClipboardList, bg: '#FEF2F2', color: '#C81016', hint: 'All submitted grievances' },
          { label: 'Pending Review', value: stats.pendingReview, Icon: Clock, bg: '#FFFBEB', color: '#B45309', hint: 'Awaiting admin verification' },
          { label: 'In Progress', value: stats.inProgress, Icon: Loader2, bg: '#F5F3FF', color: '#6D28D9', hint: 'Assigned or being resolved' },
          { label: 'Resolved', value: stats.resolved, Icon: CheckCircle2, bg: '#ECFDF5', color: '#15803D', hint: 'Completed & closed' },
        ].map((card) => {
          const Icon = card.Icon;
          return (
            <div key={card.label} className="stat-card">
              <div>
                <div className="stat-label">{card.label}</div>
                <div className="stat-value">{card.value}</div>
                <div className="stat-hint">{card.hint}</div>
              </div>
              <div className="stat-icon" style={{ background: card.bg, color: card.color }}>
                <Icon size={20} />
              </div>
            </div>
          );
        })}
      </div>

      {/* Quick Actions */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
          gap: 12,
          marginBottom: 22,
        }}
      >
        <Link to="/student/submit" className="card" style={{ padding: '14px 16px', display: 'flex', alignItems: 'center', gap: 12 }}>
          <div className="stat-icon" style={{ background: 'var(--brand-red-soft)', color: 'var(--brand-red)', width: 36, height: 36 }}>
            <FilePlus2 size={18} />
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>Submit New Complaint</div>
            <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>Normal or anonymous mode</div>
          </div>
        </Link>

        <Link to="/student/complaints" className="card" style={{ padding: '14px 16px', display: 'flex', alignItems: 'center', gap: 12 }}>
          <div className="stat-icon" style={{ background: 'var(--info-bg)', color: 'var(--info)', width: 36, height: 36 }}>
            <ClipboardList size={18} />
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>View Complaint History</div>
            <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>Full status & audit timeline</div>
          </div>
        </Link>

        <Link to="/about" className="card" style={{ padding: '14px 16px', display: 'flex', alignItems: 'center', gap: 12 }}>
          <div className="stat-icon" style={{ background: 'var(--brand-orange-soft)', color: 'var(--brand-orange)', width: 36, height: 36 }}>
            <BookOpen size={18} />
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>View Guidelines</div>
            <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>Privacy & SLA standards</div>
          </div>
        </Link>

        <a
          href={`mailto:${user?.collegeId?.contactEmail || 'grievance@kitsw.edu'}`}
          className="card"
          style={{ padding: '14px 16px', display: 'flex', alignItems: 'center', gap: 12 }}
        >
          <div className="stat-icon" style={{ background: 'var(--success-bg)', color: 'var(--success)', width: 36, height: 36 }}>
            <Headphones size={18} />
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>Contact Support</div>
            <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>{user?.collegeId?.contactEmail || 'Helpdesk'}</div>
          </div>
        </a>
      </div>

      {/* Recent Complaints Table */}
      <div className="card">
        <div className="card-header">
          <div>
            <h2 style={{ fontSize: '1.1rem', fontWeight: 700 }}>Recent Complaints</h2>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Track progress and official institutional responses</p>
          </div>
          <div className="filters-bar">
            <div className="search-input-wrap" style={{ minWidth: 200 }}>
              <Search size={15} />
              <input
                type="text"
                className="form-input"
                placeholder="Search ID, title, location..."
                value={filters.q}
                onChange={(e) => setFilters((f) => ({ ...f, q: e.target.value, page: 1 }))}
              />
            </div>
            <select
              className="form-select"
              style={{ width: 'auto' }}
              value={filters.status}
              onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value, page: 1 }))}
            >
              <option value="">All Statuses</option>
              <option value="Pending Review">Pending Review</option>
              <option value="Approved">Approved</option>
              <option value="In Progress">In Progress</option>
              <option value="Awaiting Information">Awaiting Information</option>
              <option value="Resolved">Resolved</option>
              <option value="Rejected">Rejected</option>
            </select>
            <select
              className="form-select"
              style={{ width: 'auto' }}
              value={filters.category}
              onChange={(e) => setFilters((f) => ({ ...f, category: e.target.value, page: 1 }))}
            >
              <option value="">All Categories</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
            <select
              className="form-select"
              style={{ width: 'auto' }}
              value={filters.sort}
              onChange={(e) => setFilters((f) => ({ ...f, sort: e.target.value, page: 1 }))}
            >
              <option value="newest">Newest First</option>
              <option value="updated">Recently Updated</option>
              <option value="oldest">Oldest First</option>
            </select>
          </div>
        </div>

        {loading ? (
          <TableSkeleton rows={5} />
        ) : complaints.length === 0 ? (
          <EmptyState
            title="No complaints match your criteria"
            description="Submit a new grievance or clear your active filters to view your complaint history."
            action={
              <Link to="/student/submit" className="btn btn-primary">
                <FilePlus2 size={16} /> Submit a Complaint
              </Link>
            }
          />
        ) : (
          <>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Complaint ID</th>
                    <th>Title</th>
                    <th>Category</th>
                    <th>Submitted</th>
                    <th>Status</th>
                    <th>Last Updated</th>
                    <th style={{ textAlign: 'right' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {complaints.map((c) => (
                    <tr key={c._id}>
                      <td>
                        <strong style={{ color: 'var(--brand-red)' }}>{c.complaintId}</strong>
                        {c.isAnonymous && (
                          <span title="Submitted anonymously" style={{ marginLeft: 6, color: 'var(--text-muted)' }}>
                            <Lock size={12} />
                          </span>
                        )}
                      </td>
                      <td style={{ maxWidth: 280 }}>
                        <div style={{ fontWeight: 600 }}>{c.title}</div>
                        {c.location && <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>{c.location}</div>}
                      </td>
                      <td>
                        <span className="badge badge-neutral">{c.category}</span>
                      </td>
                      <td>{new Date(c.createdAt).toLocaleDateString()}</td>
                      <td>
                        <StatusBadge status={c.status} />
                      </td>
                      <td>{new Date(c.updatedAt).toLocaleDateString()}</td>
                      <td style={{ textAlign: 'right' }}>
                        <Link to={`/student/complaints/${c._id}`} className="btn btn-secondary btn-sm">
                          <Eye size={14} /> View Details
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="pagination">
              <span>
                Page {pagination.page} of {pagination.totalPages} ({pagination.totalItems} total)
              </span>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={pagination.page <= 1}
                  onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))}
                >
                  Previous
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </PortalLayout>
  );
}
