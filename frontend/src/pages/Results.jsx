import { useMemo, useEffect, useState } from 'react'
import { useLocation, Link, useNavigate } from 'react-router-dom'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Cell,
} from 'recharts'
import { motion } from 'framer-motion'
import { api } from '../services/api'
import { useAuth } from '../context/AuthContext'
import { getCareerDescription } from '../data/careerDescriptions'
import Card from '../components/Card'
import Loader from '../components/Loader'
import PageTransition from '../components/PageTransition'
import { ROADMAP_CAREER_KEY } from '../constants/storageKeys'

const CHART_COLORS = ['#38BDF8', '#38BDF8', '#0EA5E9', '#7DD3FC', '#BAE6FD']

/** Align API history payload with prediction response shape */
function normalizeFromHistory(data) {
  const scores = data.careerScores || {}
  const rankedCareers = Object.entries(scores)
    .sort((a, b) => b[1] - a[1])
    .map(([career, scorePercent], i) => ({
      career,
      scorePercent: Number(scorePercent),
      rank: i + 1,
    }))
  return {
    topCareer: data.topCareer,
    careerScores: scores,
    explanation: data.explanation,
    rankedCareers,
    confidencePercent: data.confidencePercent ?? null,
    skillMatchBreakdown: data.skillMatchBreakdown || null,
    interestMatchBreakdown: data.interestMatchBreakdown || null,
    branchCode: data.branchCode ?? null,
    branchLabel: data.branchLabel ?? null,
    whyBranchFit: data.whyBranchFit ?? null,
    crossBranchSuggestions: data.crossBranchSuggestions ?? [],
  }
}

export default function Results() {
  const { state } = useLocation()
  const navigate = useNavigate()
  const { userId } = useAuth()
  const [prediction, setPrediction] = useState(null)
  const [loading, setLoading] = useState(true)
  const [fetchError, setFetchError] = useState('')

  useEffect(() => {
    let cancelled = false

    async function load() {
      setFetchError('')
      if (state?.topCareer) {
        setPrediction(state)
        setLoading(false)
        return
      }
      try {
        const raw = localStorage.getItem('smartcareer_last_prediction')
        if (raw) {
          setPrediction(JSON.parse(raw))
          setLoading(false)
          return
        }
      } catch {
        /* ignore */
      }

      try {
        const { data } = await api.get(`/api/results/${userId}`)
        if (!cancelled) setPrediction(normalizeFromHistory(data))
      } catch (e) {
        if (!cancelled) {
          setPrediction(null)
          if (e.response?.status !== 404) {
            setFetchError('Could not load results. Check your connection and try again.')
          }
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    load()
    return () => {
      cancelled = true
    }
  }, [state, userId])

  const chartData = useMemo(() => {
    if (!prediction?.careerScores) return []
    return Object.entries(prediction.careerScores).map(([name, score]) => ({
      name: name.length > 18 ? `${name.slice(0, 16)}…` : name,
      fullName: name,
      score: Number(score),
    }))
  }, [prediction])

  if (loading) {
    return (
      <PageTransition>
        <Loader fullPage label="Loading your career insights…" />
      </PageTransition>
    )
  }

  if (!prediction) {
    return (
      <PageTransition>
        <Card className="mx-auto max-w-lg border-dashed border-primary/30 bg-page/80 text-center shadow-md">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-sky-100 text-sky-500">
            <svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </div>
          <h2 className="mt-6 font-display text-xl font-semibold text-accent">No results yet</h2>
          <p className="mt-2 text-sm text-slate-600">
            Complete the career assessment to see your personalized CFPA scores and recommendations.
          </p>
          {fetchError && <p className="mt-3 text-sm text-red-600">{fetchError}</p>}
          <Link
            to="/career-form"
            className="mt-8 inline-flex items-center justify-center rounded-xl bg-primary px-6 py-3 text-sm font-semibold text-white shadow-md transition-all duration-300 ease-in-out hover:scale-105 hover:bg-sky-500 hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
          >
            Start assessment
          </Link>
        </Card>
      </PageTransition>
    )
  }

  return (
    <PageTransition>
      <div className="space-y-8">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-accent sm:text-4xl">Your career fit</h1>
          <p className="mt-2 text-slate-600">
            CFPA blend: skills 35%, interests 25%, branch 20%, academics 10%, projects 10% — ranked scores sum to 100%.
          </p>
        </div>

        {fetchError && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">{fetchError}</div>
        )}

        <div className="grid gap-6 lg:grid-cols-5">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="lg:col-span-2"
          >
            <Card className="h-full border-primary/20 bg-gradient-to-br from-surface via-page/50 to-surface shadow-lg">
              {prediction.branchLabel && (
                <div className="mb-4 flex items-center gap-2 rounded-xl border border-primary/20 bg-sky-50/80 px-3 py-2 text-sm text-slate-700">
                  <span className="text-lg" aria-hidden>
                    📚
                  </span>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-primary">Your branch</p>
                    <p className="font-medium text-accent">{prediction.branchLabel}</p>
                  </div>
                </div>
              )}
              <p className="text-xs font-semibold uppercase tracking-wider text-primary">Top recommendation</p>
              <h2 className="mt-3 font-display text-2xl font-bold text-accent sm:text-3xl">{prediction.topCareer}</h2>
              <div className="mt-4 flex items-baseline gap-2">
                <span className="text-4xl font-bold text-primary sm:text-5xl">
                  {prediction.careerScores?.[prediction.topCareer]?.toFixed?.(1) ?? '—'}%
                </span>
                <span className="text-sm font-medium text-slate-500">match</span>
              </div>

              {prediction.confidencePercent != null && (
                <div className="mt-5 rounded-xl border border-primary/25 bg-sky-50/80 px-4 py-3">
                  <p className="text-xs font-semibold uppercase tracking-wider text-primary">Confidence level</p>
                  <p className="mt-1 font-display text-2xl font-bold text-accent">
                    {Number(prediction.confidencePercent).toFixed(0)}%
                    <span className="ml-2 text-sm font-medium text-slate-600">input coverage</span>
                  </p>
                  <p className="mt-1 text-xs text-slate-600">
                    Share of your selected skills and interests that map to our CFPA knowledge base.
                  </p>
                </div>
              )}

              {prediction.whyBranchFit && (
                <div className="mt-6 rounded-xl border border-primary/25 bg-white/80 px-4 py-3 text-sm leading-relaxed text-slate-700 shadow-sm">
                  <p className="text-xs font-semibold uppercase tracking-wider text-primary">Why this fits your branch</p>
                  <p className="mt-2">{prediction.whyBranchFit}</p>
                </div>
              )}

              <div className="mt-8 border-t border-borderline pt-6">
                <h3 className="font-display text-sm font-semibold text-accent">Full explanation</h3>
                <p className="mt-3 text-sm leading-relaxed text-slate-600">{prediction.explanation}</p>
              </div>

              <div className="mt-6 rounded-xl border border-borderline bg-page/60 p-4 text-sm leading-relaxed text-slate-700">
                <span className="font-medium text-accent">About this path: </span>
                {getCareerDescription(prediction.topCareer)}
              </div>
            </Card>
          </motion.div>

          <div className="lg:col-span-3">
            <Card className="shadow-lg">
              <h3 className="font-display text-lg font-semibold text-accent">Score breakdown</h3>
              <div className="mt-4 h-72 w-full min-w-0">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} layout="vertical" margin={{ left: 4, right: 12 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis type="number" domain={[0, 100]} tick={{ fill: '#64748b', fontSize: 12 }} />
                    <YAxis type="category" dataKey="name" width={132} tick={{ fill: '#64748b', fontSize: 10 }} />
                    <Tooltip
                      formatter={(value) => [`${Number(value).toFixed(1)}%`, 'Score']}
                      labelFormatter={(_, payload) => payload?.[0]?.payload?.fullName || ''}
                      contentStyle={{ borderRadius: '12px', border: '1px solid #e2e8f0', boxShadow: '0 10px 28px -8px rgba(15,23,42,0.12)' }}
                    />
                    <Bar dataKey="score" radius={[0, 8, 8, 0]} maxBarSize={32}>
                      {chartData.map((_, i) => (
                        <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>
        </div>

        {prediction.crossBranchSuggestions && prediction.crossBranchSuggestions.length > 0 && (
          <Card className="border-dashed border-primary/35 bg-sky-50/40 shadow-md">
            <h3 className="font-display text-lg font-semibold text-accent">Cross-branch opportunities</h3>
            <p className="mt-1 text-sm text-slate-600">
              Strong signals in your skills suggest these adjacent roles are also worth exploring — common in industry when profiles blend domains.
            </p>
            <ul className="mt-4 flex flex-wrap gap-2">
              {prediction.crossBranchSuggestions.map((c) => (
                <li
                  key={c}
                  className="rounded-full border border-primary/30 bg-white px-4 py-1.5 text-sm font-medium text-accent shadow-sm"
                >
                  {c}
                </li>
              ))}
            </ul>
          </Card>
        )}

        {(prediction.skillMatchBreakdown || prediction.interestMatchBreakdown) && (
          <div className="grid gap-6 lg:grid-cols-2">
            {prediction.skillMatchBreakdown && (
              <Card className="shadow-lg">
                <h3 className="font-display text-lg font-semibold text-accent">Skill match breakdown</h3>
                <p className="mt-1 text-sm text-slate-600">How your selected skills distribute across career titles (sums to 100%).</p>
                <div className="mt-5 space-y-3">
                  {Object.entries(prediction.skillMatchBreakdown)
                    .sort((a, b) => b[1] - a[1])
                    .map(([career, pct]) => (
                      <div key={career}>
                        <div className="flex justify-between text-xs text-slate-600">
                          <span className="font-medium text-accent">{career}</span>
                          <span>{Number(pct).toFixed(1)}%</span>
                        </div>
                        <div className="mt-1 h-2 overflow-hidden rounded-full bg-page ring-1 ring-borderline">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${Math.min(100, Number(pct))}%` }}
                            transition={{ duration: 0.5 }}
                            className="h-full rounded-full bg-primary/90"
                          />
                        </div>
                      </div>
                    ))}
                </div>
              </Card>
            )}
            {prediction.interestMatchBreakdown && (
              <Card className="shadow-lg">
                <h3 className="font-display text-lg font-semibold text-accent">Interest match breakdown</h3>
                <p className="mt-1 text-sm text-slate-600">How your interests align across career titles (sums to 100%).</p>
                <div className="mt-5 space-y-3">
                  {Object.entries(prediction.interestMatchBreakdown)
                    .sort((a, b) => b[1] - a[1])
                    .map(([career, pct]) => (
                      <div key={career}>
                        <div className="flex justify-between text-xs text-slate-600">
                          <span className="font-medium text-accent">{career}</span>
                          <span>{Number(pct).toFixed(1)}%</span>
                        </div>
                        <div className="mt-1 h-2 overflow-hidden rounded-full bg-page ring-1 ring-borderline">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${Math.min(100, Number(pct))}%` }}
                            transition={{ duration: 0.5 }}
                            className="h-full rounded-full bg-sky-300"
                          />
                        </div>
                      </div>
                    ))}
                </div>
              </Card>
            )}
          </div>
        )}

        <Card>
          <h3 className="font-display text-lg font-semibold text-accent">All domains</h3>
          <p className="mt-1 text-sm text-slate-600">Each row includes a short description of the career area.</p>
          <div className="mt-6 space-y-6">
            {prediction.rankedCareers?.map((row) => (
              <div
                key={row.career}
                className="rounded-xl border border-borderline bg-surface p-4 transition-all duration-300 hover:border-primary/40 hover:shadow-md sm:p-5"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex items-start gap-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-borderline bg-page text-sm font-bold text-primary">
                      {row.rank}
                    </span>
                    <div>
                      <p className="font-semibold text-accent">{row.career}</p>
                      <p className="mt-1 text-sm leading-relaxed text-slate-600">{getCareerDescription(row.career)}</p>
                    </div>
                  </div>
                  <span className="shrink-0 text-lg font-bold text-primary sm:text-right">{row.scorePercent.toFixed(1)}%</span>
                </div>
                <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-page ring-1 ring-borderline">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.min(100, row.scorePercent)}%` }}
                    transition={{ duration: 0.7, ease: 'easeOut' }}
                    className="h-full rounded-full bg-primary shadow-sm"
                  />
                </div>
              </div>
            ))}
          </div>
        </Card>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => {
              try {
                if (prediction?.topCareer) {
                  localStorage.setItem(ROADMAP_CAREER_KEY, prediction.topCareer)
                }
              } catch {
                /* ignore */
              }
              navigate('/roadmap')
            }}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white shadow-md transition-all duration-300 ease-in-out hover:scale-105 hover:bg-sky-500 hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden>
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
            </svg>
            Generate roadmap
          </button>
          <Link
            to="/career-form"
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-borderline bg-surface px-5 py-2.5 text-sm font-semibold text-accent shadow-sm transition-all duration-300 ease-in-out hover:scale-105 hover:border-primary/50 hover:bg-page hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
          >
            Retake assessment
          </Link>
          <Link
            to="/dashboard"
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-borderline bg-surface px-5 py-2.5 text-sm font-semibold text-accent shadow-sm transition-all duration-300 ease-in-out hover:scale-105 hover:border-primary/50 hover:bg-page hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
          >
            Back to dashboard
          </Link>
        </div>
      </div>
    </PageTransition>
  )
}
