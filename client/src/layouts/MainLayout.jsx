import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { BarChart3, Bell, Compass, Home, LogIn, LogOut, PlusSquare, Shield, User } from 'lucide-react'
import BrandLogo from '../components/ui/BrandLogo'
import Avatar from '../components/ui/Avatar'
import { useAuth } from '../context/AuthContext'
import { notificationsApi } from '../api/usersApi'

export default function MainLayout() {
  const { user, isAuthenticated, isStaff, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [unreadCount, setUnreadCount] = useState(0)

  useEffect(() => {
    if (!isAuthenticated) {
      setUnreadCount(0)
      return
    }
    let active = true
    notificationsApi
      .getUnreadCount()
      .then((count) => active && setUnreadCount(count))
      .catch(() => {})
    return () => {
      active = false
    }
  }, [isAuthenticated, location.pathname])

  const navItems = [
    { to: '/', label: 'Home', icon: Home, end: true },
    { to: '/explore', label: 'Explore', icon: Compass },
    { to: '/create', label: 'Create', icon: PlusSquare },
    { to: '/notifications', label: 'Notifications', icon: Bell, badge: unreadCount },
    { to: '/profile', label: 'Profile', icon: User },
    { to: '/dashboard', label: 'Dashboard', icon: BarChart3 },
    ...(isStaff ? [{ to: '/admin', label: 'Admin', icon: Shield }] : []),
  ]

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  return (
    <div className="min-h-screen text-slate-900">
      {/* Desktop Left Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-68 flex-col border-r border-slate-200/70 bg-white/80 px-4 py-6 backdrop-blur-xl shadow-[1px_0_24px_-16px_rgba(15,23,42,0.12)] lg:flex">
        <NavLink to="/" className="mb-7 px-2">
          <BrandLogo />
        </NavLink>

        <nav className="flex flex-1 flex-col gap-1.5">
          {navItems.map(({ to, label, icon: Icon, end, badge }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `group flex items-center justify-between rounded-2xl px-3.5 py-2.5 text-sm transition-all duration-200 ${
                  isActive
                    ? 'bg-gradient-to-r from-pink-50 via-fuchsia-50 to-purple-50 font-semibold text-pink-700 ring-1 ring-pink-200/60 shadow-sm shadow-pink-500/5'
                    : 'font-medium text-slate-600 hover:bg-slate-100/80 hover:text-slate-900'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span className="flex items-center gap-3.5">
                    <Icon
                      className={`h-5 w-5 transition-transform duration-200 group-hover:scale-110 ${
                        isActive ? 'text-pink-600' : 'text-slate-500 group-hover:text-slate-800'
                      }`}
                    />
                    <span>{label}</span>
                  </span>
                  {badge > 0 && (
                    <span className="rounded-full bg-gradient-to-r from-pink-600 to-rose-500 px-2 py-0.5 text-[10px] font-bold text-white shadow-sm shadow-pink-500/30">
                      {badge > 99 ? '99+' : badge}
                    </span>
                  )}
                </>
              )}
            </NavLink>
          ))}

          {isAuthenticated && (
            <Link
              to="/create"
              className="mt-4 flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-pink-600 via-fuchsia-600 to-purple-600 px-4 py-3 text-sm font-semibold text-white shadow-md shadow-pink-500/25 transition duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-pink-500/30"
            >
              <PlusSquare className="h-4 w-4" />
              <span>New Post</span>
            </Link>
          )}
        </nav>

        <div className="mt-auto space-y-2 border-t border-slate-200/70 pt-4">
          {isAuthenticated ? (
            <>
              <Link
                to="/profile"
                className="flex items-center gap-3 rounded-2xl border border-slate-200/70 bg-slate-50/70 px-3 py-2.5 transition hover:border-pink-200 hover:bg-white hover:shadow-sm"
              >
                <Avatar src={user?.profileImageUrl} name={user?.displayName || user?.userName} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-slate-900">{user.displayName}</p>
                  <p className="truncate text-xs text-slate-500">@{user.userName}</p>
                </div>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center gap-3 rounded-2xl px-3.5 py-2 text-sm font-medium text-slate-600 transition hover:bg-rose-50 hover:text-rose-600"
              >
                <LogOut className="h-4 w-4" />
                <span>Log out</span>
              </button>
            </>
          ) : (
            <div className="flex flex-col gap-2">
              <Link
                to="/login"
                className="flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-pink-600 via-fuchsia-600 to-purple-600 px-3.5 py-2.5 text-sm font-semibold text-white shadow-md shadow-pink-500/20 transition hover:shadow-lg"
              >
                <LogIn className="h-4 w-4" />
                Sign In
              </Link>
              <Link
                to="/register"
                className="flex items-center justify-center rounded-2xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
              >
                Create Account
              </Link>
            </div>
          )}
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200/70 bg-white/85 px-4 backdrop-blur-xl lg:hidden">
        <NavLink to="/">
          <BrandLogo />
        </NavLink>
        {isAuthenticated ? (
          <div className="flex items-center gap-2">
            <Link
              to="/dashboard"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-pink-50 text-pink-600 transition hover:bg-pink-100"
              aria-label="Dashboard"
            >
              <BarChart3 className="h-4 w-4" />
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-rose-50 text-rose-600 transition hover:bg-rose-100"
              aria-label="Logout"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <Link
            to="/login"
            className="rounded-xl bg-gradient-to-r from-pink-600 to-purple-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm"
          >
            Sign In
          </Link>
        )}
      </header>

      {/* Main Content */}
      <main className="pb-24 lg:pb-12 lg:pl-68">
        <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6 lg:py-8">
          <Outlet />
        </div>
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="fixed inset-x-0 bottom-0 z-30 flex h-16 items-center justify-around border-t border-slate-200/80 bg-white/90 px-2 backdrop-blur-xl lg:hidden">
        {navItems.slice(0, 5).map(({ to, label, icon: Icon, end, badge }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            aria-label={label}
            className={({ isActive }) =>
              `relative flex flex-col items-center justify-center gap-0.5 rounded-2xl px-3.5 py-2 text-xs transition-all ${
                isActive
                  ? 'bg-pink-50 text-pink-600 font-semibold'
                  : 'text-slate-500 hover:text-slate-900'
              }`
            }
          >
            <Icon className="h-5 w-5" />
            {badge > 0 && (
              <span className="absolute right-2 top-1.5 h-2 w-2 rounded-full bg-pink-600 ring-2 ring-white" />
            )}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
