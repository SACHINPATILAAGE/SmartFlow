import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Activity, Network, Users, Share2, BarChart3, BookOpen,
  ArrowRight, Clock, Trash2, CheckCircle2
} from 'lucide-react'
import {
  loadRecentRuns, clearRecentRuns, loadSavedGraphs, type RecentRun
} from '../utils/storage'

const TECH = ['Python 3.12', 'FastAPI', 'React 18', 'TypeScript', 'Tailwind CSS', 'Recharts']

export default function DashboardPage() {
  const navigate = useNavigate()
  const [recentRuns, setRecentRuns] = useState<RecentRun[]>([])
  const [savedCount, setSavedCount] = useState(0)

  useEffect(() => {
    setRecentRuns(loadRecentRuns().slice(0, 8))
    setSavedCount(loadSavedGraphs().length)
  }, [])

  const modules = [
    {
      icon: Network,
      title: 'Network Flow (Unit-V)',
      desc: 'Ford–Fulkerson (DFS), Edmonds–Karp (BFS), Residual Network & Min-Cut',
      path: '/app/flow',
      color: 'bg-blue-600',
      border: 'border-blue-800/80 hover:border-blue-500/70',
    },
    {
      icon: Users,
      title: 'Bipartite Matching (Unit-V)',
      desc: 'Max-Flow Reduction (Ford–Fulkerson) & DFS Augmenting Paths',
      path: '/app/matching',
      color: 'bg-purple-600',
      border: 'border-purple-800/80 hover:border-purple-500/70',
    },
    {
      icon: Share2,
      title: 'Graph Lab (Unit-I & IV)',
      desc: "BFS, DFS, Topological Sort (DAG), Dijkstra's Shortest Path & Kruskal's MST",
      path: '/app/graph',
      color: 'bg-green-600',
      border: 'border-green-800/80 hover:border-green-500/70',
    },
    {
      icon: BarChart3,
      title: 'Algorithm Comparison',
      desc: 'Benchmark Unit-V algorithms & scalability curves on identical inputs',
      path: '/app/comparison',
      color: 'bg-orange-600',
      border: 'border-orange-800/80 hover:border-orange-500/70',
    },
    {
      icon: BookOpen,
      title: 'Learning Center',
      desc: 'Syllabus-aligned pseudocode, complexity, and Viva self-test mode',
      path: '/app/learning',
      color: 'bg-teal-600',
      border: 'border-teal-800/80 hover:border-teal-500/70',
    },
  ]

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Syllabus Algorithms', value: '9', sub: 'Units I, IV & V', icon: Activity, accent: 'text-blue-400' },
          { label: 'Saved Graphs', value: String(savedCount), sub: 'in local library', icon: Network, accent: 'text-purple-400' },
          { label: 'Recent Runs', value: String(recentRuns.length), sub: 'recorded locally', icon: Clock, accent: 'text-amber-400' },
          { label: 'Automated Tests', value: '57', sub: 'backend pytest checks', icon: CheckCircle2, accent: 'text-emerald-400' },
        ].map((s) => {
          const Icon = s.icon
          return (
            <div key={s.label} className="card p-5">
              <div className="flex items-center justify-between mb-3">
                <span className="text-dark-400 text-sm">{s.label}</span>
                <Icon size={16} className={s.accent} />
              </div>
              <div className="text-3xl font-bold text-white mb-1">{s.value}</div>
              <div className="text-dark-500 text-xs">{s.sub}</div>
            </div>
          )
        })}
      </div>

      <div>
        <h2 className="text-lg font-semibold text-white mb-4">VIT DAA Syllabus Modules</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {modules.map((m) => {
            const Icon = m.icon
            return (
              <div
                key={m.title}
                className={`card p-5 border ${m.border} cursor-pointer hover:bg-dark-800/80 transition-all group`}
                onClick={() => navigate(m.path)}
              >
                <div className={`w-10 h-10 ${m.color} rounded-lg flex items-center justify-center mb-3 shadow-md`}>
                  <Icon size={18} className="text-white" />
                </div>
                <h3 className="font-semibold text-white mb-1">{m.title}</h3>
                <p className="text-dark-400 text-sm mb-3">{m.desc}</p>
                <div className="flex items-center gap-1 text-primary-400 text-sm font-medium group-hover:translate-x-0.5 transition-transform">
                  Open <ArrowRight size={13} />
                </div>
              </div>
            )
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-white flex items-center gap-2">
              <Clock size={16} className="text-dark-400" /> Recent Algorithm Runs
            </h2>
            {recentRuns.length > 0 && (
              <button
                onClick={() => {
                  clearRecentRuns()
                  setRecentRuns([])
                }}
                className="text-xs text-dark-400 hover:text-red-400 flex items-center gap-1"
              >
                <Trash2 size={12} /> Clear
              </button>
            )}
          </div>
          {recentRuns.length === 0 ? (
            <div className="text-center py-8 text-dark-500">
              <Clock size={32} className="mx-auto mb-2 opacity-40" />
              <p className="text-sm">No recent runs yet.</p>
              <p className="text-xs mt-1">Run any syllabus algorithm to see history here.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {recentRuns.map((r, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between py-2 border-b border-dark-700/80 last:border-0"
                >
                  <div>
                    <span className="text-sm text-dark-200 font-medium">{r.algo}</span>
                    <span className="text-xs text-dark-500 ml-2">{r.time}</span>
                  </div>
                  <span className="text-xs text-green-400 font-mono">{r.result}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card p-5">
          <h2 className="text-base font-semibold text-white mb-4">Launch Syllabus Examples</h2>
          <div className="space-y-3">
            <button
              onClick={() => navigate('/app/flow', { state: { presetId: 'clrs-network' } })}
              className="w-full text-left p-3 bg-dark-800/90 hover:bg-dark-800 rounded-lg border border-dark-700 hover:border-blue-600/60 transition-colors"
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-sm font-medium text-white">CLRS Max Flow &amp; Min-Cut</span>
                <span className="badge badge-blue">Unit-V</span>
              </div>
              <p className="text-xs text-dark-400">6-node Ford–Fulkerson network · Expected Max Flow = 23</p>
            </button>

            <button
              onClick={() => navigate('/app/matching', { state: { presetId: 'augment-chain' } })}
              className="w-full text-left p-3 bg-dark-800/90 hover:bg-dark-800 rounded-lg border border-dark-700 hover:border-purple-600/60 transition-colors"
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-sm font-medium text-white">Bipartite Matching (Max-Flow Reduction)</span>
                <span className="badge badge-purple">Unit-V</span>
              </div>
              <p className="text-xs text-dark-400">4×4 graph demonstrating augmenting path reassignment</p>
            </button>

            <button
              onClick={() => navigate('/app/graph', { state: { presetId: 'city-roads', algo: 'dijkstra' } })}
              className="w-full text-left p-3 bg-dark-800/90 hover:bg-dark-800 rounded-lg border border-dark-700 hover:border-green-600/60 transition-colors"
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-sm font-medium text-white">Dijkstra &amp; Kruskal Road Network</span>
                <span className="badge badge-green">Unit-IV</span>
              </div>
              <p className="text-xs text-dark-400">Weighted 6-node graph for Shortest Path &amp; MST</p>
            </button>
          </div>
        </div>
      </div>

      <div className="card p-5">
        <h2 className="text-base font-semibold text-white mb-3">Technology Stack</h2>
        <div className="flex flex-wrap gap-2">
          {TECH.map((t) => (
            <span key={t} className="badge badge-blue">{t}</span>
          ))}
        </div>
      </div>
    </div>
  )
}
