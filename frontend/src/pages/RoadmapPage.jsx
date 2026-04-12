import { useCallback, useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { postRoadmap } from '../services/aiApi'
import { ROADMAP_CAREER_KEY } from '../constants/storageKeys'
import RoadmapCard from '../components/RoadmapCard'
import Loader from '../components/Loader'
import PageTransition from '../components/PageTransition'
import Card from '../components/Card'
import { ENGINEERING_BRANCHES } from '../data/assessmentOptions'

const DEFAULT_CAREER = 'Software Engineer'

function readStoredCareer() {
  try {
    const v = localStorage.getItem(ROADMAP_CAREER_KEY)
    return v && v.trim() ? v.trim() : null
  } catch {
    return null
  }
}

function readStoredBranch() {
  try {
    return localStorage.getItem('smartcareer_branch') || ''
  } catch {
    return ''
  }
}

export default function RoadmapPage() {
  const [searchParams] = useSearchParams()
  const paramCareer = searchParams.get('career')
  const paramBranch = searchParams.get('branch')

  const initialCareer = useMemo(() => {
    const fromUrl = paramCareer?.trim()
    if (fromUrl) return fromUrl
    return readStoredCareer() || DEFAULT_CAREER
  }, [paramCareer])

  const initialBranch = useMemo(() => {
    if (paramBranch?.trim()) return paramBranch.trim()
    return readStoredBranch() || 'CSE'
  }, [paramBranch])

  const [career, setCareer] = useState(initialCareer)
  const [branchCode, setBranchCode] = useState(initialBranch)
  const [inputCareer, setInputCareer] = useState(initialCareer)
  const [inputBranch, setInputBranch] = useState(initialBranch)
  const [roadmap, setRoadmap] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const branchLabel = useMemo(
    () => ENGINEERING_BRANCHES.find((b) => b.id === branchCode)?.label || branchCode,
    [branchCode],
  )

  const fetchRoadmap = useCallback(async (careerName, branch) => {
    setLoading(true)
    setError('')
    try {
      const data = await postRoadmap({ career: careerName, branch: branch || 'OTHER' })
      const steps = Array.isArray(data?.roadmap) ? data.roadmap : []
      setRoadmap(steps)
      setCareer(careerName)
      setBranchCode(branch || 'OTHER')
      try {
        localStorage.setItem(ROADMAP_CAREER_KEY, careerName)
      } catch {
        /* ignore */
      }
    } catch (e) {
      const msg = e.response?.data?.error || e.message || 'Failed to load roadmap.'
      setError(typeof msg === 'string' ? msg : 'Request failed.')
      setRoadmap([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchRoadmap(initialCareer, initialBranch)
  }, [initialCareer, initialBranch, fetchRoadmap])

  const progress = !loading && roadmap.length > 0 ? 100 : loading ? 12 : 0

  const onRegenerate = (e) => {
    e.preventDefault()
    const name = inputCareer.trim() || DEFAULT_CAREER
    const br = inputBranch.trim() || 'OTHER'
    fetchRoadmap(name, br)
  }

  return (
    <PageTransition>
      <div className="space-y-8">
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
          <h1 className="font-display text-3xl font-bold tracking-tight text-accent sm:text-4xl">Your Career Roadmap</h1>
          <p className="mt-2 text-slate-600">
            Branch-specific learning path with skills, tools, projects, and resources — from foundations to advanced.
          </p>
        </motion.div>

        <Card className="border-primary/20 shadow-lg">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="min-w-0">
              <label htmlFor="roadmap-career" className="text-xs font-semibold uppercase tracking-wider text-primary">
                Career
              </label>
              <p id="roadmap-career-label" className="mt-1 font-display text-xl font-bold text-accent">
                {career}
              </p>
            </div>
            <div className="min-w-0">
              <span className="text-xs font-semibold uppercase tracking-wider text-primary">Branch</span>
              <p className="mt-1 font-display text-xl font-bold text-accent">{branchLabel}</p>
            </div>
          </div>

          <form onSubmit={onRegenerate} className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
            <div className="min-w-0 flex-1 sm:max-w-md">
              <label htmlFor="roadmap-career-input" className="text-xs font-medium text-slate-600">
                Career title
              </label>
              <input
                id="roadmap-career-input"
                type="text"
                value={inputCareer}
                onChange={(e) => setInputCareer(e.target.value)}
                placeholder="e.g. Mechanical Design Engineer"
                className="mt-1 w-full rounded-xl border border-borderline bg-page px-3 py-2 text-sm text-accent placeholder:text-slate-400 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
              />
            </div>
            <div className="min-w-0 sm:w-56">
              <label htmlFor="roadmap-branch" className="text-xs font-medium text-slate-600">
                Engineering branch
              </label>
              <select
                id="roadmap-branch"
                value={inputBranch}
                onChange={(e) => setInputBranch(e.target.value)}
                className="mt-1 w-full rounded-xl border border-borderline bg-page px-3 py-2 text-sm text-accent focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
              >
                {ENGINEERING_BRANCHES.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.label}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="submit"
              disabled={loading}
              className="rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white shadow-md transition hover:bg-sky-500 disabled:opacity-60"
            >
              {loading ? 'Generating…' : 'Generate roadmap'}
            </button>
          </form>

          <div className="mt-6">
            <div className="mb-1 flex justify-between text-xs text-slate-500">
              <span>Progress snapshot</span>
              <span>
                {roadmap.length} step{roadmap.length === 1 ? '' : 's'}
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-page ring-1 ring-borderline">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${loading ? 8 : progress}%` }}
                transition={{ duration: 0.5 }}
                className="h-full rounded-full bg-primary"
              />
            </div>
            <p className="mt-1 text-xs text-slate-500">Roadmaps adapt to your branch; regenerate to refresh.</p>
          </div>
        </Card>

        {loading && (
          <div className="flex min-h-[200px] items-center justify-center rounded-2xl border border-dashed border-primary/30 bg-page/80">
            <Loader label="Building your roadmap…" />
          </div>
        )}

        {!loading && error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</div>
        )}

        {!loading && !error && roadmap.length > 0 && (
          <div className="relative space-y-8">
            {roadmap.map((item, index) => (
              <RoadmapCard
                key={`${item.step}-${index}`}
                step={item.step}
                details={item.details}
                tools={item.tools}
                projects={item.projects}
                resources={item.resources}
                index={index}
                total={roadmap.length}
              />
            ))}
          </div>
        )}

        {!loading && !error && roadmap.length === 0 && (
          <Card className="border-dashed border-primary/30 text-center text-slate-600">
            No roadmap steps returned. Try another career and branch.
          </Card>
        )}
      </div>
    </PageTransition>
  )
}
