import React, { useState, useEffect, useCallback, lazy, Suspense } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import Sidebar from './components/layout/Sidebar'
import Header from './components/layout/Header'
import LandingPage from './pages/LandingPage'
import { checkHealth } from './services/api'

const DashboardPage = lazy(() => import('./pages/DashboardPage'))
const NetworkFlowPage = lazy(() => import('./pages/NetworkFlowPage'))
const BipartiteMatchingPage = lazy(() => import('./pages/BipartiteMatchingPage'))
const GraphAlgorithmsPage = lazy(() => import('./pages/GraphAlgorithmsPage'))
const ComparisonPage = lazy(() => import('./pages/ComparisonPage'))
const LearningCenterPage = lazy(() => import('./pages/LearningCenterPage'))
const SavedGraphsPage = lazy(() => import('./pages/SavedGraphsPage'))

function PageFallback() {
  return (
    <div className="flex items-center justify-center h-64 text-dark-400 gap-2 text-sm">
      <Loader2 size={18} className="animate-spin text-primary-400" />
      Loading module…
    </div>
  )
}

export default function App() {
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [backendStatus, setBackendStatus] = useState<'unknown' | 'ok' | 'error'>('unknown')

  const refreshHealth = useCallback((showChecking = true) => {
    if (showChecking) setBackendStatus('unknown')
    checkHealth()
      .then(() => setBackendStatus('ok'))
      .catch(() => setBackendStatus('error'))
  }, [])

  useEffect(() => {
    refreshHealth(true)
  }, [refreshHealth])

  // Auto-reconnect when backend starts up after the frontend
  useEffect(() => {
    if (backendStatus !== 'error') return
    const timer = setInterval(() => {
      refreshHealth(false)
    }, 5000)
    const onFocus = () => refreshHealth(false)
    window.addEventListener('focus', onFocus)
    return () => {
      clearInterval(timer)
      window.removeEventListener('focus', onFocus)
    }
  }, [backendStatus, refreshHealth])

  return (
    <BrowserRouter>
      <Routes>
        {/* Landing page – full screen, no sidebar */}
        <Route path="/" element={<LandingPage backendStatus={backendStatus} />} />

        {/* App pages – with sidebar layout */}
        <Route
          path="/app/*"
          element={
            <div className="flex h-screen overflow-hidden bg-dark-950">
              <Sidebar isOpen={sidebarOpen} onToggle={() => setSidebarOpen(!sidebarOpen)} />
              <div className="flex flex-col flex-1 overflow-hidden">
                <Header
                  sidebarOpen={sidebarOpen}
                  onToggleSidebar={() => setSidebarOpen(!sidebarOpen)}
                  backendStatus={backendStatus}
                  onRetryHealth={() => refreshHealth(true)}
                />
                <main className="flex-1 overflow-y-auto p-6">
                  <Suspense fallback={<PageFallback />}>
                    <Routes>
                      <Route index element={<Navigate to="dashboard" replace />} />
                      <Route path="dashboard" element={<DashboardPage />} />
                      <Route path="flow" element={<NetworkFlowPage />} />
                      <Route path="matching" element={<BipartiteMatchingPage />} />
                      <Route path="graph" element={<GraphAlgorithmsPage />} />
                      <Route path="comparison" element={<ComparisonPage />} />
                      <Route path="learning" element={<LearningCenterPage />} />
                      <Route path="saved" element={<SavedGraphsPage />} />
                      <Route path="*" element={<Navigate to="dashboard" replace />} />
                    </Routes>
                  </Suspense>
                </main>
              </div>
            </div>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
