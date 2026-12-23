import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { ShieldAlert } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import EmptyState from '../components/ui/EmptyState'

export function PrivateRoute() {
  const { isAuthenticated } = useAuth()
  const location = useLocation()

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  return <Outlet />
}

export function GuestRoute() {
  const { isAuthenticated } = useAuth()
  if (isAuthenticated) {
    return <Navigate to="/" replace />
  }
  return <Outlet />
}

export function RoleRoute({ allowedRoles }) {
  const { isAuthenticated, roles } = useAuth()
  const location = useLocation()

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  const hasAccess = allowedRoles.some((r) => roles.includes(r))
  if (!hasAccess) {
    return (
      <EmptyState
        icon={ShieldAlert}
        title="Access Restricted"
        description="You do not have the required permissions to view this page."
      />
    )
  }

  return <Outlet />
}
