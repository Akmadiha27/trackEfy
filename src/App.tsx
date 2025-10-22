import React, { useState } from 'react'
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import { AuthForm } from './components/AuthForm'
import { Dashboard } from './components/Dashboard'
import { IdeaUpload } from './components/IdeaUpload'
import { IdeaDetail } from './components/IdeaDetail'
import { PublicFeed } from './components/PublicFeed'
import { AdminDashboard } from './components/AdminDashboard'
import { LoadingSpinner } from './components/ui'

function AppRoutes() {
  const { user, userProfile, loading } = useAuth()
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin')

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    )
  }

  if (!user) {
    return <AuthForm mode={authMode} onModeChange={setAuthMode} />
  }

  return (
    <Router>
      <div className="min-h-screen bg-gray-50">
        <Routes>
          <Route path="/" element={<Navigate to="/feed" replace />} />
          <Route path="/feed" element={<PublicFeed />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/upload" element={<IdeaUpload />} />
          <Route path="/idea/:id" element={<IdeaDetail />} />
          {userProfile?.is_campus_lead && (
            <Route path="/admin" element={<AdminDashboard />} />
          )}
          <Route path="*" element={<Navigate to="/feed" replace />} />
        </Routes>
      </div>
    </Router>
  )
}

function App() {
  return (
    <AuthProvider>
      <AppRoutes />
    </AuthProvider>
  )
}

export default App
