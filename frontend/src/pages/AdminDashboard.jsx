/* eslint-disable react/prop-types */
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { adminApi, ADMIN_TOKEN_KEY } from '../services/adminApi'

const PAGE_SIZE = 8

function formatDate(value) {
  if (!value) return '-'
  return new Date(value).toLocaleString()
}

function TableCard({ title, children }) {
  return (
    <section className="rounded-2xl border border-borderline bg-surface p-5 shadow-card">
      <h2 className="mb-4 rounded-xl bg-sky-100 px-4 py-2 font-display text-lg font-semibold text-accent">{title}</h2>
      {children}
    </section>
  )
}

function Pagination({ page, totalPages, onPrev, onNext }) {
  return (
    <div className="mt-4 flex items-center justify-between text-sm text-slate-600">
      <span>
        Page {page} of {totalPages}
      </span>
      <div className="flex gap-2">
        <button
          className="rounded-lg border border-borderline bg-page px-3 py-1.5 hover:bg-sky-100 disabled:cursor-not-allowed disabled:opacity-50"
          onClick={onPrev}
          disabled={page <= 1}
        >
          Previous
        </button>
        <button
          className="rounded-lg border border-borderline bg-page px-3 py-1.5 hover:bg-sky-100 disabled:cursor-not-allowed disabled:opacity-50"
          onClick={onNext}
          disabled={page >= totalPages}
        >
          Next
        </button>
      </div>
    </div>
  )
}

export default function AdminDashboard() {
  const navigate = useNavigate()
  const [activeSection, setActiveSection] = useState('users')
  const [users, setUsers] = useState([])
  const [predictions, setPredictions] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [userPage, setUserPage] = useState(1)
  const [predictionPage, setPredictionPage] = useState(1)

  const [filters, setFilters] = useState({
    search: '',
    branch: '',
    career: '',
    fromDate: '',
    toDate: '',
  })

  const token = localStorage.getItem(ADMIN_TOKEN_KEY)

  useEffect(() => {
    if (!token) {
      navigate('/admin/login', { replace: true })
      return
    }
    let cancelled = false
    ;(async () => {
      try {
        setLoading(true)
        setError('')
        const [usersRes, predictionsRes] = await Promise.all([
          adminApi.get('/api/admin/users', {
            params: {
              search: filters.search || undefined,
              branch: filters.branch || undefined,
            },
          }),
          adminApi.get('/api/admin/predictions', {
            params: {
              search: filters.search || undefined,
              branch: filters.branch || undefined,
              career: filters.career || undefined,
              fromDate: filters.fromDate || undefined,
              toDate: filters.toDate || undefined,
            },
          }),
        ])
        if (!cancelled) {
          setUsers(usersRes.data || [])
          setPredictions(predictionsRes.data || [])
        }
      } catch (err) {
        if (!cancelled) {
          if (err.response?.status === 401) {
            localStorage.removeItem(ADMIN_TOKEN_KEY)
            navigate('/admin/login', { replace: true })
            return
          }
          const msg = err.response?.data?.message || err.response?.data?.error || 'Failed to load admin data'
          setError(msg)
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [navigate, token, filters])

  useEffect(() => {
    setUserPage(1)
    setPredictionPage(1)
  }, [users.length, predictions.length])

  const branches = useMemo(() => {
    const set = new Set()
    users.forEach((u) => u.branch && set.add(String(u.branch).toUpperCase()))
    predictions.forEach((p) => p.branch && set.add(String(p.branch).toUpperCase()))
    return Array.from(set).sort((a, b) => a.localeCompare(b))
  }, [users, predictions])

  const careers = useMemo(() => {
    const set = new Set()
    predictions.forEach((p) => p.predictedCareer && set.add(p.predictedCareer))
    return Array.from(set).sort((a, b) => a.localeCompare(b))
  }, [predictions])

  const paginatedUsers = useMemo(() => {
    const start = (userPage - 1) * PAGE_SIZE
    return users.slice(start, start + PAGE_SIZE)
  }, [users, userPage])

  const paginatedPredictions = useMemo(() => {
    const start = (predictionPage - 1) * PAGE_SIZE
    return predictions.slice(start, start + PAGE_SIZE)
  }, [predictions, predictionPage])

  const userPages = Math.max(1, Math.ceil(users.length / PAGE_SIZE))
  const predictionPages = Math.max(1, Math.ceil(predictions.length / PAGE_SIZE))

  const logoutAdmin = () => {
    localStorage.removeItem(ADMIN_TOKEN_KEY)
    navigate('/admin/login', { replace: true })
  }

  return (
    <div className="min-h-screen bg-page">
      <header className="border-b border-borderline bg-surface px-4 py-4 shadow-sm sm:px-8">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <div>
            <h1 className="font-display text-2xl font-bold text-accent">SmartCareer Admin Dashboard</h1>
            <p className="text-sm text-slate-600">Monitor users and career predictions.</p>
          </div>
          <button
            onClick={logoutAdmin}
            className="rounded-lg border border-borderline bg-page px-4 py-2 text-sm font-semibold text-accent hover:bg-sky-100"
          >
            Logout
          </button>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-6 px-4 py-6 md:grid-cols-[220px_1fr]">
        <aside className="rounded-2xl border border-borderline bg-surface p-4 shadow-card">
          <p className="px-2 pb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Sections</p>
          <button
            className={`mb-2 w-full rounded-lg px-3 py-2 text-left text-sm font-medium ${
              activeSection === 'users' ? 'bg-sky-100 text-accent' : 'hover:bg-page'
            }`}
            onClick={() => setActiveSection('users')}
          >
            Users
          </button>
          <button
            className={`w-full rounded-lg px-3 py-2 text-left text-sm font-medium ${
              activeSection === 'predictions' ? 'bg-sky-100 text-accent' : 'hover:bg-page'
            }`}
            onClick={() => setActiveSection('predictions')}
          >
            Predictions
          </button>
        </aside>

        <main className="space-y-6">
          <section className="rounded-2xl border border-borderline bg-surface p-5 shadow-card">
            <h2 className="mb-4 rounded-xl bg-sky-100 px-4 py-2 font-display text-lg font-semibold text-accent">Filters & Search</h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              <input
                className="rounded-lg border border-borderline bg-page px-3 py-2 text-sm"
                placeholder="Search by user name"
                value={filters.search}
                onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))}
              />
              <select
                className="rounded-lg border border-borderline bg-page px-3 py-2 text-sm"
                value={filters.branch}
                onChange={(e) => setFilters((f) => ({ ...f, branch: e.target.value }))}
              >
                <option value="">All branches</option>
                {branches.map((branch) => (
                  <option key={branch} value={branch}>
                    {branch}
                  </option>
                ))}
              </select>
              <select
                className="rounded-lg border border-borderline bg-page px-3 py-2 text-sm"
                value={filters.career}
                onChange={(e) => setFilters((f) => ({ ...f, career: e.target.value }))}
              >
                <option value="">All careers</option>
                {careers.map((career) => (
                  <option key={career} value={career}>
                    {career}
                  </option>
                ))}
              </select>
              <input
                type="date"
                className="rounded-lg border border-borderline bg-page px-3 py-2 text-sm"
                value={filters.fromDate}
                onChange={(e) => setFilters((f) => ({ ...f, fromDate: e.target.value }))}
              />
              <input
                type="date"
                className="rounded-lg border border-borderline bg-page px-3 py-2 text-sm"
                value={filters.toDate}
                onChange={(e) => setFilters((f) => ({ ...f, toDate: e.target.value }))}
              />
            </div>
          </section>

          {error && <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

          {(activeSection === 'users' || activeSection === 'all') && (
            <TableCard title="All Users">
              {loading ? (
                <p className="text-sm text-slate-600">Loading users...</p>
              ) : (
                <>
                  <div className="overflow-x-auto">
                    <table className="min-w-full overflow-hidden rounded-xl">
                      <thead className="bg-sky-200/80 text-sm text-accent">
                        <tr>
                          <th className="px-4 py-3 text-left">Name</th>
                          <th className="px-4 py-3 text-left">Branch</th>
                          <th className="px-4 py-3 text-left">Email</th>
                          <th className="px-4 py-3 text-left">Date Joined</th>
                        </tr>
                      </thead>
                      <tbody>
                        {paginatedUsers.map((u, idx) => (
                          <tr
                            key={u.id}
                            className={`${idx % 2 === 0 ? 'bg-white' : 'bg-slate-50'} border-b border-borderline transition hover:bg-sky-50`}
                          >
                            <td className="px-4 py-3 text-sm text-slate-700">{u.name}</td>
                            <td className="px-4 py-3 text-sm text-slate-700">{u.branch || '-'}</td>
                            <td className="px-4 py-3 text-sm text-slate-700">{u.email || '-'}</td>
                            <td className="px-4 py-3 text-sm text-slate-700">{formatDate(u.dateJoined)}</td>
                          </tr>
                        ))}
                        {!paginatedUsers.length && (
                          <tr>
                            <td colSpan={4} className="px-4 py-6 text-center text-sm text-slate-500">
                              No users found for the selected filters.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                  <Pagination
                    page={userPage}
                    totalPages={userPages}
                    onPrev={() => setUserPage((p) => Math.max(1, p - 1))}
                    onNext={() => setUserPage((p) => Math.min(userPages, p + 1))}
                  />
                </>
              )}
            </TableCard>
          )}

          {activeSection === 'predictions' && (
            <TableCard title="User Predictions">
              {loading ? (
                <p className="text-sm text-slate-600">Loading predictions...</p>
              ) : (
                <>
                  <div className="overflow-x-auto">
                    <table className="min-w-full overflow-hidden rounded-xl">
                      <thead className="bg-sky-200/80 text-sm text-accent">
                        <tr>
                          <th className="px-4 py-3 text-left">User</th>
                          <th className="px-4 py-3 text-left">Branch</th>
                          <th className="px-4 py-3 text-left">Predicted Career</th>
                          <th className="px-4 py-3 text-left">Confidence</th>
                          <th className="px-4 py-3 text-left">Date</th>
                        </tr>
                      </thead>
                      <tbody>
                        {paginatedPredictions.map((p, idx) => (
                          <tr
                            key={p.resultId}
                            className={`${idx % 2 === 0 ? 'bg-white' : 'bg-slate-50'} border-b border-borderline transition hover:bg-sky-50`}
                          >
                            <td className="px-4 py-3 text-sm text-slate-700">{p.userName}</td>
                            <td className="px-4 py-3 text-sm text-slate-700">{p.branch || '-'}</td>
                            <td className="px-4 py-3 text-sm font-medium text-primary">{p.predictedCareer}</td>
                            <td className="px-4 py-3 text-sm text-slate-700">
                              {typeof p.confidence === 'number' ? `${p.confidence.toFixed(1)}%` : '-'}
                            </td>
                            <td className="px-4 py-3 text-sm text-slate-700">{formatDate(p.timestamp)}</td>
                          </tr>
                        ))}
                        {!paginatedPredictions.length && (
                          <tr>
                            <td colSpan={5} className="px-4 py-6 text-center text-sm text-slate-500">
                              No prediction records found for the selected filters.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                  <Pagination
                    page={predictionPage}
                    totalPages={predictionPages}
                    onPrev={() => setPredictionPage((p) => Math.max(1, p - 1))}
                    onNext={() => setPredictionPage((p) => Math.min(predictionPages, p + 1))}
                  />
                </>
              )}
            </TableCard>
          )}
        </main>
      </div>
    </div>
  )
}
