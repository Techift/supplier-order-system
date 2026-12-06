import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import AuthLayout from '../components/common/AuthLayout.jsx'
import ProtectedRoute from '../components/common/ProtectedRoute.jsx'
import PublicOnlyRoute from '../components/common/PublicOnlyRoute.jsx'
import DashboardApp from '../App.jsx'
import ForgotPassword from '../pages/auth/ForgotPassword.jsx'
import Login from '../pages/auth/Login.jsx'
import Signup from '../pages/auth/Signup.jsx'
import LandingPage from '../pages/landing/LandingPage.jsx'
import NotFound from '../pages/NotFound.jsx'

function ProtectedDashboard() {
  return <ProtectedRoute><DashboardApp /></ProtectedRoute>
}

export default function AppRoutes() {
  return <BrowserRouter><Routes>
    <Route path="/" element={<LandingPage />} />
    <Route path="/login" element={<PublicOnlyRoute><AuthLayout title="Welcome back" detail="Sign in to your supplier operations workspace."><Login /></AuthLayout></PublicOnlyRoute>} />
    <Route path="/signup" element={<PublicOnlyRoute><AuthLayout title="Create your account" detail="Start managing suppliers and purchase orders in one place."><Signup /></AuthLayout></PublicOnlyRoute>} />
    <Route path="/forgot-password" element={<PublicOnlyRoute><AuthLayout title="Reset your password" detail="We’ll email you a secure link to choose a new password."><ForgotPassword /></AuthLayout></PublicOnlyRoute>} />
    <Route path="/dashboard" element={<ProtectedDashboard />} />
    <Route path="/suppliers" element={<ProtectedDashboard />} />
    <Route path="/orders" element={<ProtectedDashboard />} />
    <Route path="/deliveries" element={<ProtectedDashboard />} />
    <Route path="/payments" element={<ProtectedDashboard />} />
    <Route path="/reports" element={<ProtectedDashboard />} />
    <Route path="/settings" element={<ProtectedDashboard />} />
    <Route path="/404" element={<NotFound />} />
    <Route path="*" element={<Navigate to="/404" replace />} />
  </Routes></BrowserRouter>
}