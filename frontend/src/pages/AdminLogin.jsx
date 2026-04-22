import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { adminApi, ADMIN_TOKEN_KEY } from '../services/adminApi'
import Button from '../components/Button'
import InputField from '../components/InputField'
import Logo from '../components/Logo'

export default function AdminLogin() {
  const navigate = useNavigate()
  const existingToken = localStorage.getItem(ADMIN_TOKEN_KEY)
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  if (existingToken) return <Navigate to="/admin/dashboard" replace />

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const { data } = await adminApi.post('/api/admin/login', { username, password })
      localStorage.setItem(ADMIN_TOKEN_KEY, data.token)
      navigate('/admin/dashboard', { replace: true })
    } catch (err) {
      const msg = err.response?.data?.message || err.response?.data?.error || 'Admin login failed'
      setError(typeof msg === 'string' ? msg : 'Invalid admin credentials')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-page">
      <header className="border-b border-borderline bg-surface px-4 py-4 shadow-sm sm:px-8">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4">
          <Logo to="/login" size="md" />
          <Link className="text-sm font-semibold text-primary hover:text-sky-600 hover:underline" to="/login">
            User login
          </Link>
        </div>
      </header>

      <main className="mx-auto flex min-h-[calc(100vh-74px)] max-w-6xl items-center px-4 py-10 sm:px-6">
        <div className="mx-auto w-full max-w-md rounded-2xl border border-borderline bg-surface p-8 shadow-lg sm:p-10">
          <h1 className="font-display text-2xl font-bold text-accent sm:text-3xl">Admin Login</h1>
          <p className="mt-2 text-sm text-slate-600">Sign in to access SmartCareer administration dashboard.</p>

          {error && (
            <div className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
              {error}
            </div>
          )}

          <form className="mt-8 space-y-5" onSubmit={handleSubmit}>
            <InputField
              label="Admin Username"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="admin"
            />
            <InputField
              label="Password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter admin password"
            />
            <Button type="submit" disabled={loading} className="w-full !py-3.5">
              {loading ? 'Signing in...' : 'Sign in to Dashboard'}
            </Button>
          </form>
        </div>
      </main>
    </div>
  )
}
