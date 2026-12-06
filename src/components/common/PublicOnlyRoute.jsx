import { Navigate } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth.js'
import LoadingSpinner from './LoadingSpinner.jsx'

export default function PublicOnlyRoute({ children }) {
  const { user, loading } = useAuth()
  if (loading) return <LoadingSpinner label="Restoring your session" />
  return user ? <Navigate to="/dashboard" replace /> : children
}
