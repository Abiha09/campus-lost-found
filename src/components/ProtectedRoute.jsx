import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function ProtectedRoute({ children, role }) {
  const { session, profile, loading } = useAuth()
  if (loading) return <p className="p-6">Loading...</p>
  if (!session) return <Navigate to="/login" replace />
  if (!profile) return <p className="p-6">Loading profile...</p>
  if (role && profile.role !== role) return <Navigate to="/" replace />
  return children
}
