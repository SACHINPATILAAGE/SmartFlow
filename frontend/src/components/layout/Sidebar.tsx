import React from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard, GitBranch, Users, Share2,
  BarChart3, BookOpen, Save, Network, ChevronLeft, ChevronRight
} from 'lucide-react'
import clsx from 'clsx'

interface SidebarProps {
  isOpen: boolean
  onToggle: () => void
}

const navItems = [
  { to: '/app/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/app/flow', icon: Network, label: 'Network Flow (V)' },
  { to: '/app/matching', icon: Users, label: 'Bipartite Match (V)' },
  { to: '/app/graph', icon: Share2, label: 'Graph Lab (I & IV)' },
  { to: '/app/comparison', icon: BarChart3, label: 'Algorithm Comparison' },
  { to: '/app/learning', icon: BookOpen, label: 'Learning Center' },
  { to: '/app/saved', icon: Save, label: 'Saved Graphs' },
]

export default function Sidebar({ isOpen, onToggle }: SidebarProps) {
  const navigate = useNavigate()

  return (
    <aside
      className={clsx(
        'flex flex-col bg-dark-900 border-r border-dark-700 transition-all duration-300 relative shrink-0',
        isOpen ? 'w-56' : 'w-16'
      )}
    >
      {/* Logo */}
      <div
        className="flex items-center gap-3 px-4 py-5 cursor-pointer"
        onClick={() => navigate('/')}
      >
        <div className="w-8 h-8 bg-primary-600 rounded-lg flex items-center justify-center shrink-0">
          <GitBranch size={16} className="text-white" />
        </div>
        {isOpen && (
          <div>
            <span className="font-bold text-white text-sm">SmartFlow</span>
            <p className="text-dark-400 text-xs">DAA Platform</p>
          </div>
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 px-2 py-2 space-y-1">
        {navItems.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              clsx(
                'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150',
                isActive
                  ? 'text-primary-400 bg-dark-800'
                  : 'text-dark-400 hover:text-dark-100 hover:bg-dark-800'
              )
            }
            title={!isOpen ? label : undefined}
          >
            <Icon size={18} className="shrink-0" />
            {isOpen && <span>{label}</span>}
          </NavLink>
        ))}
      </nav>

      {/* Toggle button */}
      <button
        onClick={onToggle}
        className="absolute -right-3 top-1/2 -translate-y-1/2 w-6 h-6 bg-dark-700 border border-dark-600 rounded-full flex items-center justify-center hover:bg-dark-600 transition-colors z-10"
      >
        {isOpen ? <ChevronLeft size={12} /> : <ChevronRight size={12} />}
      </button>

      {/* Footer */}
      {isOpen && (
        <div className="px-4 py-3 border-t border-dark-700">
          <p className="text-dark-500 text-xs">DAA Project v1.0</p>
        </div>
      )}
    </aside>
  )
}
