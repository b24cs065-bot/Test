import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import ProtectedRoute from './components/common/ProtectedRoute';

import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import AboutPage from './pages/AboutPage';

import StudentDashboard from './pages/student/StudentDashboard';
import SubmitComplaintPage from './pages/student/SubmitComplaintPage';
import MyComplaintsPage from './pages/student/MyComplaintsPage';

import FacultyDashboard from './pages/faculty/FacultyDashboard';
import SubmitFacultyComplaintPage from './pages/faculty/SubmitFacultyComplaintPage';
import FacultyComplaintDetailsPage from './pages/faculty/FacultyComplaintDetailsPage';

import DepartmentDashboard from './pages/department/DepartmentDashboard';

import AdminDashboard from './pages/admin/AdminDashboard';
import AdminComplaintsPage from './pages/admin/AdminComplaintsPage';
import FlaggedComplaintsPage from './pages/admin/FlaggedComplaintsPage';
import DepartmentsPage from './pages/admin/DepartmentsPage';
import AdminFacultyComplaintsPage from './pages/admin/AdminFacultyComplaintsPage';
import UsersPage from './pages/admin/UsersPage';
import ReportsAnalyticsPage from './pages/admin/ReportsAnalyticsPage';
import AdminSettingsPage from './pages/admin/AdminSettingsPage';

import ComplaintDetailsPage from './pages/shared/ComplaintDetailsPage';
import ProfilePage from './pages/shared/ProfilePage';
import NotificationsPage from './pages/shared/NotificationsPage';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <Routes>
            {/* Public & Auth Routes */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/login/student" element={<LoginPage portalRole="student" />} />
            <Route path="/login/faculty" element={<LoginPage portalRole="faculty" />} />
            <Route path="/login/admin" element={<LoginPage portalRole="admin" />} />
            <Route path="/register/student" element={<RegisterPage role="student" />} />
            <Route path="/register/faculty" element={<RegisterPage role="faculty" />} />

            {/* Student Portal */}
            <Route
              path="/student"
              element={
                <ProtectedRoute allowedRoles={['student']}>
                  <StudentDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/student/submit"
              element={
                <ProtectedRoute allowedRoles={['student']}>
                  <SubmitComplaintPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/student/complaints"
              element={
                <ProtectedRoute allowedRoles={['student']}>
                  <MyComplaintsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/student/complaints/:id"
              element={
                <ProtectedRoute allowedRoles={['student']}>
                  <ComplaintDetailsPage />
                </ProtectedRoute>
              }
            />

            {/* Faculty Portal */}
            <Route
              path="/faculty"
              element={
                <ProtectedRoute allowedRoles={['faculty']}>
                  <FacultyDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/faculty/submit"
              element={
                <ProtectedRoute allowedRoles={['faculty']}>
                  <SubmitFacultyComplaintPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/faculty/complaints"
              element={
                <ProtectedRoute allowedRoles={['faculty']}>
                  <FacultyDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/faculty/complaints/:id"
              element={
                <ProtectedRoute allowedRoles={['faculty']}>
                  <FacultyComplaintDetailsPage />
                </ProtectedRoute>
              }
            />

            {/* Department Head Portal */}
            <Route
              path="/department"
              element={
                <ProtectedRoute allowedRoles={['department_head']}>
                  <DepartmentDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/department/complaints/:id"
              element={
                <ProtectedRoute allowedRoles={['department_head']}>
                  <ComplaintDetailsPage />
                </ProtectedRoute>
              }
            />

            {/* Administrator Portal */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/complaints"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminComplaintsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/complaints/:id"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <ComplaintDetailsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/flagged"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <FlaggedComplaintsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/departments"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <DepartmentsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/faculty-complaints"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminFacultyComplaintsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/faculty-complaints/:id"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <FacultyComplaintDetailsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/users"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <UsersPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/reports"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <ReportsAnalyticsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/notifications"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <NotificationsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/settings"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <AdminSettingsPage />
                </ProtectedRoute>
              }
            />

            {/* Shared Authenticated Routes */}
            <Route
              path="/profile"
              element={
                <ProtectedRoute allowedRoles={['student', 'faculty', 'department_head', 'admin']}>
                  <ProfilePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/notifications"
              element={
                <ProtectedRoute allowedRoles={['student', 'faculty', 'department_head', 'admin']}>
                  <NotificationsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/about"
              element={
                <ProtectedRoute allowedRoles={['student', 'faculty', 'department_head', 'admin']}>
                  <AboutPage />
                </ProtectedRoute>
              }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
