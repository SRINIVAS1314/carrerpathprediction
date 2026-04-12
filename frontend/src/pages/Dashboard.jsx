import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { api } from '../services/api'
import { useAuth } from '../context/AuthContext'
import Card from '../components/Card'
import Loader from '../components/Loader'
import PageTransition from '../components/PageTransition'
import { ROADMAP_CAREER_KEY } from '../constants/storageKeys'
import { ENGINEERING_BRANCHES } from '../data/assessmentOptions'

const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.08 },
  },
}

const item = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: { duration: 0.35, ease: [0.25, 0.46, 0.45, 0.94] } },
}

const ABOUT_TEXT =
  'SmartCareer is an intelligent career path prediction system that helps students choose the most suitable career based on their academic performance, technical skills, interests, and project experience. It uses a structured evaluation algorithm to provide personalized, data-driven career recommendations aligned with industry trends.'

const ROADMAP_CARD_DESC =
  'Get a step-by-step learning path for your focus area: core skills, tools and technologies, hands-on project ideas, and a beginner-to-advanced timeline. We tailor the roadmap to your predicted or chosen career so you know what to study next.'

/** Prefer server result, else last prediction cached in the browser. */
function resolveCareerForRoadmap(latest) {
  if (latest?.topCareer) return latest.topCareer
  try {
    const raw = localStorage.getItem('smartcareer_last_prediction')
    if (raw) {
      const p = JSON.parse(raw)
      if (p?.topCareer) return p.topCareer
    }
  } catch {
    /* ignore */
  }
  return null
}

export default function Dashboard() {
  const { userId, name, branch } = useAuth()
  const [latest, setLatest] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      setError('')
      try {
        const { data } = await api.get(`/api/results/${userId}`)
        if (!cancelled) setLatest(data)
      } catch (e) {
        if (!cancelled) {
          setLatest(null)
          if (e.response?.status !== 404) {
            setError('Could not load latest results. Try again later.')
          }
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [userId])

  const roadmapCareer = resolveCareerForRoadmap(latest)

  const branchMeta = ENGINEERING_BRANCHES.find((b) => b.id === (latest?.branchCode || branch || '').toUpperCase())

  return (
    <PageTransition>
      {/* Scrollable column: spacing between sections */}
      <div className="space-y-10 pb-10">
        {/* Header */}
        <header className="space-y-2">
          <h1 className="font-display text-3xl font-bold tracking-tight text-accent sm:text-4xl">Welcome to SmartCareer</h1>
          <p className="max-w-2xl text-lg text-slate-600">Your intelligent career guidance system powered by data</p>
          <div className="flex flex-wrap items-center gap-3 text-sm font-medium text-slate-500">
            <span>
              Signed in as <span className="font-semibold text-primary">{name}</span>
            </span>
            {(branchMeta || latest?.branchLabel || branch) && (
              <span className="inline-flex items-center gap-2 rounded-full border border-primary/25 bg-sky-50 px-3 py-1 text-accent shadow-sm">
                <span className="text-base" aria-hidden>
                  {branchMeta?.icon ?? '📚'}
                </span>
                <span className="font-medium text-slate-700">
                  {latest?.branchLabel || branchMeta?.label || (branch ? String(branch).toUpperCase() : '')}
                </span>
                <Link
                  to="/career-form"
                  className="ml-1 text-xs font-semibold text-primary underline underline-offset-2 hover:text-sky-600"
                >
                  Change branch
                </Link>
              </span>
            )}
          </div>
        </header>

        {error && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 shadow-sm">{error}</div>
        )}

        {/* About SmartCareer */}
        <Card className="overflow-hidden shadow-lg">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-page shadow-inner ring-1 ring-borderline">
              <svg className="h-8 w-8 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden>
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
                />
              </svg>
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="font-display text-xl font-semibold text-accent">About SmartCareer</h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">{ABOUT_TEXT}</p>
            </div>
          </div>
        </Card>

        <div>
          <h2 className="mb-6 font-display text-lg font-semibold text-accent">Get started</h2>
          <motion.div variants={container} initial="hidden" animate="show" className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            <motion.div variants={item}>
              <Link to="/career-form" className="group block h-full">
                <Card hover className="h-full border-primary/20 bg-gradient-to-br from-surface to-page">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-page shadow-sm ring-1 ring-borderline">
                    <svg className="h-7 w-7 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={1.5}
                        d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4"
                      />
                    </svg>
                  </div>
                  <h3 className="mt-5 font-display text-xl font-semibold text-accent">Start Career Prediction</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    Run the multi-step assessment — we analyze academics, skills, interests, and project experience.
                  </p>
                  <span className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-primary transition-colors duration-300 group-hover:text-sky-600">
                    Begin assessment
                    <svg className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </span>
                </Card>
              </Link>
            </motion.div>

            <motion.div variants={item}>
              <Link to="/results" className="group block h-full">
                <Card hover className="h-full">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-page shadow-sm ring-1 ring-borderline">
                    <svg className="h-7 w-7 text-accent" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={1.5}
                        d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
                      />
                    </svg>
                  </div>
                  <h3 className="mt-5 font-display text-xl font-semibold text-accent">View Results</h3>
                  {loading ? (
                    <div className="mt-4">
                      <Loader label="Loading insight…" />
                    </div>
                  ) : latest ? (
                    <div className="mt-4">
                      <p className="text-2xl font-bold text-primary">{latest.topCareer}</p>
                      <p className="mt-1 text-xs text-slate-500">{new Date(latest.createdAt).toLocaleString()}</p>
                      <span className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-primary">
                        Open full breakdown
                        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                        </svg>
                      </span>
                    </div>
                  ) : (
                    <p className="mt-4 text-sm leading-relaxed text-slate-600">
                      No prediction yet. Complete an assessment to see your ranked career matches.
                    </p>
                  )}
                </Card>
              </Link>
            </motion.div>

            <motion.div variants={item}>
              <Link
                to="/roadmap"
                className="group block h-full"
                onClick={() => {
                  try {
                    if (roadmapCareer) localStorage.setItem(ROADMAP_CAREER_KEY, roadmapCareer)
                  } catch {
                    /* ignore */
                  }
                }}
              >
                <Card hover className="h-full border-primary/15 bg-gradient-to-br from-page via-surface to-page">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-sky-100/80 shadow-sm ring-1 ring-primary/25">
                    <svg className="h-7 w-7 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden>
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={1.5}
                        d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7"
                      />
                    </svg>
                  </div>
                  <h3 className="mt-5 font-display text-xl font-semibold text-accent">Generate roadmap</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{ROADMAP_CARD_DESC}</p>
                  {!loading && roadmapCareer && (
                    <p className="mt-3 rounded-lg bg-page/90 px-3 py-2 text-xs text-slate-600 ring-1 ring-borderline">
                      <span className="font-medium text-accent">Suggested focus: </span>
                      {roadmapCareer}
                    </p>
                  )}
                  <span className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-primary transition-colors duration-300 group-hover:text-sky-600">
                    Open career roadmap
                    <svg className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </span>
                </Card>
              </Link>
            </motion.div>
          </motion.div>
        </div>
      </div>
    </PageTransition>
  )
}
