import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const DOMAIN = import.meta.env.VITE_EMAIL_DOMAIN // optional

export default function Register() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [busy, setBusy] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setInfo('')
    if (DOMAIN && !email.toLowerCase().endsWith(DOMAIN.toLowerCase())) {
      setError(`Only ${DOMAIN} university emails are allowed.`)
      return
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters long.')
      return
    }
    setBusy(true)
    try {
      const data = await register(name.trim(), email.trim(), password)
      if (data.session) navigate('/')
      else setInfo('Account created. Please check your email to confirm it, then log in.')
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto mt-10 max-w-md card">
      <h1 className="mb-4 text-2xl font-bold">Student Registration</h1>
      {error && <p className="mb-3 rounded bg-red-100 p-2 text-sm text-red-700">{error}</p>}
      {info && <p className="mb-3 rounded bg-green-100 p-2 text-sm text-green-700">{info}</p>}
      <form onSubmit={handleSubmit} className="space-y-3">
        <div>
          <label className="label">Full Name</label>
          <input className="input" required value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div>
          <label className="label">University Email</label>
          <input className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div>
          <label className="label">Password</label>
          <input className="input" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        <button className="btn-primary w-full" disabled={busy}>{busy ? 'Please wait...' : 'Register'}</button>
      </form>
      <p className="mt-4 text-sm">
        Already have an account? <Link className="text-indigo-600 underline" to="/login">Login</Link>
      </p>
    </div>
  )
}
