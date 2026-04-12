import { motion } from 'framer-motion'
import { useAuth } from '../context/AuthContext'
import Card from '../components/Card'
import PageTransition from '../components/PageTransition'

export default function Profile() {
  const { name, email } = useAuth()

  return (
    <PageTransition>
      <div className="mx-auto max-w-lg">
        <h1 className="font-display text-3xl font-bold tracking-tight text-accent">Profile</h1>
        <p className="mt-2 text-slate-600">Account details</p>

        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
          <Card className="mt-8 shadow-lg">
            <div className="flex items-start gap-5">
              <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-400 to-sky-500 text-2xl font-bold text-white shadow-lg">
                {name?.charAt(0)?.toUpperCase() || '?'}
              </div>
              <div>
                <p className="font-display text-xl font-semibold text-accent">{name}</p>
                <p className="mt-1 text-sm text-slate-500">{email || 'No email on file'}</p>
              </div>
            </div>
            <p className="mt-6 text-sm leading-relaxed text-slate-600">
              Email is optional at signup. Sign in with your registered name or email when provided.
            </p>
          </Card>
        </motion.div>
      </div>
    </PageTransition>
  )
}
