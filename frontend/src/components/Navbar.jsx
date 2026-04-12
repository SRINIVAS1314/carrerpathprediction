import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import Button from './Button'
import Logo from './Logo'

export default function Navbar() {
  const { isAuthenticated, name, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <header className="sticky top-0 z-50 border-b border-borderline bg-surface/95 shadow-md backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
        <Logo to={isAuthenticated ? '/dashboard' : '/login'} size="md" className="transition-transform duration-300 ease-out hover:scale-[1.02]" />

        {isAuthenticated && (
          <div className="flex items-center gap-2 sm:gap-3">
            <nav className="hidden items-center gap-1 md:flex">
              {[
                ['Dashboard', '/dashboard'],
                ['Assessment', '/career-form'],
                ['Results', '/results'],
                ['Profile', '/profile'],
              ].map(([label, path]) => (
                <Link
                  key={path}
                  to={path}
                  className="rounded-xl px-3 py-2 text-sm font-medium text-slate-600 transition-all duration-300 ease-in-out hover:bg-page hover:text-primary"
                >
                  {label}
                </Link>
              ))}
            </nav>
            <span className="hidden max-w-[140px] truncate text-sm text-slate-500 lg:inline" title={name}>
              {name}
            </span>
            <Button variant="secondary" className="!py-2 !text-sm" onClick={handleLogout}>
              Logout
            </Button>
          </div>
        )}
      </div>
    </header>
  )
}
