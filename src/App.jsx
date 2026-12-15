import { Routes, Route, Navigate } from 'react-router-dom'
import Navbar from './components/Navbar.jsx'
import ProtectedRoute from './components/ProtectedRoute.jsx'
import Login from './pages/Login.jsx'
import Register from './pages/Register.jsx'
import Home from './pages/Home.jsx'
import ReportItem from './pages/ReportItem.jsx'
import Dashboard from './pages/Dashboard.jsx'
import ClaimItem from './pages/ClaimItem.jsx'
import AdminLayout from './pages/admin/AdminLayout.jsx'
import AdminSummary from './pages/admin/AdminSummary.jsx'
import AdminStudents from './pages/admin/AdminStudents.jsx'
import AdminReports from './pages/admin/AdminReports.jsx'
import AdminCategories from './pages/admin/AdminCategories.jsx'
import AdminClaims from './pages/admin/AdminClaims.jsx'
import AdminReturned from './pages/admin/AdminReturned.jsx'

export default function App() {
  return (
    <>
      <Navbar />
      <main className="mx-auto max-w-6xl p-4">
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          {/* Student pages */}
          <Route path="/" element={<ProtectedRoute><Home /></ProtectedRoute>} />
          <Route path="/report" element={<ProtectedRoute><ReportItem /></ProtectedRoute>} />
          <Route path="/report/:id/edit" element={<ProtectedRoute><ReportItem /></ProtectedRoute>} />
          <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
          <Route path="/claim/:id" element={<ProtectedRoute><ClaimItem /></ProtectedRoute>} />

          {/* Admin pages */}
          <Route path="/admin" element={<ProtectedRoute role="admin"><AdminLayout /></ProtectedRoute>}>
            <Route index element={<AdminSummary />} />
            <Route path="students" element={<AdminStudents />} />
            <Route path="reports" element={<AdminReports />} />
            <Route path="categories" element={<AdminCategories />} />
            <Route path="claims" element={<AdminClaims />} />
            <Route path="returned" element={<AdminReturned />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </>
  )
}
