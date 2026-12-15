import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function Navbar() {
  const { session, profile, logout } = useAuth()
  const navigate = useNavigate()

  async function handleLogout() {
    await logout()
    navigate('/login')
  }

  return (
    <nav className="bg-indigo-700 text-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-4 p-4">
        <Link to="/" className="text-lg font-bold">Campus Lost &amp; Found</Link>
        <div className="ml-auto flex flex-wrap items-center gap-4 text-sm">
          {session && profile ? (
            <>
              {profile.role === 'student' && (
                <>
                  <Link to="/">Browse</Link>
                  <Link to="/report">Report Item</Link>
                  <Link to="/dashboard">My Dashboard</Link>
                </>
              )}
              {profile.role === 'admin' && <Link to="/admin">Admin Panel</Link>}
              <span className="opacity-80">{profile.name} ({profile.role})</span>
              <button onClick={handleLogout} className="rounded bg-white/20 px-3 py-1 hover:bg-white/30">Logout</button>
            </>
          ) : (
            <>
              <Link to="/login">Login</Link>
              <Link to="/register">Register</Link>
            </>
          )}
        </div>
      </div>
    </nav>
  )
}
