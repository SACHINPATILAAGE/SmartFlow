import React from 'react'
import { useLocation } from 'react-router-dom'
import { Menu, Server, AlertCircle, CheckCircle2, RefreshCw } from 'lucide-react'
import clsx from 'clsx'

interface HeaderProps {
  sidebarOpen: boolean
  onToggleSidebar: () => void
  backendStatus: 'unknown' | 'ok' | 'error'
  onRetryHealth?: () => void
}

const PAGE_TITLES: Record<string, string> = {
  '/app/dashboard': 'Dashboard — VIT DAA Syllabus Platform',
  '/app/flow': 'Network Flow Visualizer (Unit-V)',
  '/app/matching': 'Bipartite Matching Visualizer (Unit-V)',
  '/app/graph': 'Graph Algorithms Lab (Unit-I & Unit-IV)',
  '/app/comparison': 'Algorithm Comparison & Benchmarks',
  '/app/learning': 'DAA Learning Center (Syllabus Units I, IV & V)',
  '/app/saved': 'Saved Graphs Library',
}

export default function Header({ onToggleSidebar, backendStatus, onRetryHealth }: HeaderProps) {
  const location = useLocation()
  const title = PAGE_TITLES[location.pathname] || 'SmartFlow'

  return (
    <header className="h-14 bg-dark-900/90 backdrop-blur-md border-b border-dark-700/80 flex items-center justify-between px-6 shrink-0">
      <div className="flex items-center gap-4">
        <button onClick={onToggleSidebar} className="btn-ghost p-1.5 rounded-md" title="Toggle sidebar">
          <Menu size={18} />
        </button>
        <h1 className="text-base font-semibold text-dark-100">{title}</h1>
      </div>

      <div className="flex items-center gap-3">
        <div
          className={clsx(
            'flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium border',
            backendStatus === 'ok'
              ? 'bg-green-950/80 border-green-800 text-green-400'
              : backendStatus === 'error'
              ? 'bg-red-950/80 border-red-800 text-red-400'
              : 'bg-dark-800 border-dark-600 text-dark-400'
          )}
        >
          <Server size={12} />
          {backendStatus === 'ok' && (
            <>
              <CheckCircle2 size={12} /> Backend Online
            </>
          )}
          {backendStatus === 'error' && (
            <>
              <AlertCircle size={12} /> Backend Offline
              {onRetryHealth && (
                <button
                  onClick={onRetryHealth}
                  className="ml-1 hover:text-white transition-colors"
                  title="Retry connection"
                >
                  <RefreshCw size={11} />
                </button>
              )}
            </>
          )}
          {backendStatus === 'unknown' && 'Checking...'}
        </div>
      </div>
    </header>
  )
}
