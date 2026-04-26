import { lazy, Suspense, useEffect } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { ProtectedRoute } from './components/layout/ProtectedRoute'
import { useAuth } from './context/AuthContext'
import { useToast } from './components/ui/Toast'
import { useDueReminderPoller } from './hooks/useReminders'

import { LoginPage } from './pages/LoginPage'
import { RegisterPage } from './pages/RegisterPage'
const AppLayout = lazy(() => import('./pages/AppLayout').then((m) => ({ default: m.AppLayout })))

async function requestNotificationPermission(): Promise<boolean> {
  if (!('Notification' in window)) return false
  const permission = await Notification.requestPermission()
  return permission === 'granted'
}

function App() {
  const { isAuthenticated, user } = useAuth()
  const { toast } = useToast()
  useDueReminderPoller(Boolean(isAuthenticated && user))

  useEffect(() => {
    if (!isAuthenticated || !user) return

    void requestNotificationPermission()

    toast('info', 'Prihlásenie úspešné.')
  }, [isAuthenticated, toast, user])

  return (
    <Routes>
      <Route
        path="/"
        element={<Navigate to={isAuthenticated ? '/entries' : '/login'} replace />}
      />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      <Route
        path="/entries/*"
        element={
          <ProtectedRoute>
            <Suspense fallback={<div style={{ padding: 16 }}>Načítavam...</div>}>
              <AppLayout />
            </Suspense>
          </ProtectedRoute>
        }
      />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default App
