import React from 'react'
import { useNavigate } from 'react-router-dom'
import {
  GitBranch, Network, Users, Share2, ArrowRight,
  Zap, BookOpen, BarChart3, CheckCircle2, AlertCircle,
  Activity, Shield, Code2
} from 'lucide-react'

interface LandingPageProps {
  backendStatus: 'unknown' | 'ok' | 'error'
}

const ALGORITHMS = [
  { id: 'ford-fulkerson', name: 'Ford–Fulkerson (DFS)', category: 'Unit-V · Flow', complexity: 'O(E × F)', color: 'blue', path: '/app/flow' },
  { id: 'edmonds-karp', name: 'Edmonds–Karp (BFS)', category: 'Unit-V · Flow', complexity: 'O(V × E²)', color: 'blue', path: '/app/flow' },
  { id: 'max-flow-matching', name: 'Max-Flow Matching', category: 'Unit-V · Topic #8', complexity: 'O(V × E)', color: 'purple', path: '/app/matching' },
  { id: 'kuhn', name: 'DFS Augmenting Matching', category: 'Unit-V · Matching', complexity: 'O(V × E)', color: 'purple', path: '/app/matching' },
  { id: 'bfs-dfs', name: 'BFS & DFS Traversals', category: 'Unit-I · Graphs', complexity: 'O(V + E)', color: 'green', path: '/app/graph' },
  { id: 'topo', name: 'Topological Sort (DAG)', category: 'Unit-I · Graphs', complexity: 'O(V + E)', color: 'green', path: '/app/graph' },
  { id: 'dijkstra', name: "Dijkstra's Shortest Path", category: 'Unit-IV · Greedy', complexity: 'O((V+E) log V)', color: 'yellow', path: '/app/graph' },
  { id: 'kruskal', name: "Kruskal's MST", category: 'Unit-IV · Greedy', complexity: 'O(E log E)', color: 'yellow', path: '/app/graph' },
]

const MODULES = [
  {
    icon: Network,
    title: 'Network Flow (Unit-V)',
    desc: 'Drag-and-drop flow editor, residual graph view, and Max-Flow Min-Cut theorem overlay for Ford–Fulkerson & Edmonds–Karp.',
    path: '/app/flow',
    color: 'blue',
    algos: ['Ford–Fulkerson (DFS)', 'Edmonds–Karp (BFS)', 'Min-Cut'],
  },
  {
    icon: Users,
    title: 'Bipartite Matching (Unit-V)',
    desc: 'Solve maximum matching via Unit-V Max-Flow Reduction or DFS augmenting paths with click-to-connect canvas.',
    path: '/app/matching',
    color: 'purple',
    algos: ['Max-Flow Reduction', 'DFS Augmenting Paths'],
  },
  {
    icon: Share2,
    title: 'Graph Lab (Unit-I & IV)',
    desc: "Step through BFS, DFS, Topological Sort, Dijkstra's Shortest Path, and Kruskal's Minimum Spanning Tree.",
    path: '/app/graph',
    color: 'green',
    algos: ['BFS / DFS', 'Topological Sort', 'Dijkstra', 'Kruskal MST'],
  },
]

export default function LandingPage({ backendStatus }: LandingPageProps) {
  const navigate = useNavigate()

  return (
    <div className="min-h-screen bg-dark-950 text-dark-100">
      <nav className="border-b border-dark-800/80 backdrop-blur-md bg-dark-950/70 sticky top-0 z-20 px-6 md:px-10 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-gradient-to-br from-primary-500 to-purple-600 rounded-xl flex items-center justify-center shadow-lg shadow-primary-900/40">
            <GitBranch size={18} className="text-white" />
          </div>
          <span className="font-bold text-white text-lg tracking-tight">SmartFlow</span>
          <span className="hidden sm:inline text-dark-500 text-sm">VIT DAA Syllabus Edition</span>
        </div>
        <div className="flex items-center gap-3">
          <div
            className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full border font-medium ${
              backendStatus === 'ok'
                ? 'bg-green-950/80 border-green-800 text-green-400'
                : backendStatus === 'error'
                ? 'bg-red-950/80 border-red-800 text-red-400'
                : 'bg-dark-800 border-dark-700 text-dark-400'
            }`}
          >
            {backendStatus === 'ok' ? <CheckCircle2 size={11} /> : <AlertCircle size={11} />}
            <span className="ml-1">
              {backendStatus === 'ok' ? 'API Online' : backendStatus === 'error' ? 'API Offline' : 'Checking…'}
            </span>
          </div>
          <button onClick={() => navigate('/app/learning')} className="btn-ghost text-sm">
            Learning
          </button>
          <button onClick={() => navigate('/app/dashboard')} className="btn-primary text-sm">
            Dashboard
          </button>
        </div>
      </nav>

      {/* Hero */}
      <section className="max-w-5xl mx-auto px-6 md:px-8 pt-16 pb-14 text-center">
        <div className="inline-flex items-center gap-2 bg-primary-950/80 border border-primary-800 text-primary-300 text-xs px-4 py-2 rounded-full mb-6">
          <Zap size={12} /> 100% VIT DAA Syllabus Aligned — Units I, IV &amp; V (Topic #8)
        </div>
        <h1 className="text-4xl md:text-6xl font-extrabold text-white mb-5 leading-tight tracking-tight">
          Interactive Graph &amp; Network Flow
          <br />
          <span className="bg-gradient-to-r from-primary-400 via-cyan-300 to-purple-400 bg-clip-text text-transparent">
            Algorithm Lab
          </span>
        </h1>
        <p className="text-dark-400 text-base md:text-lg max-w-2xl mx-auto mb-8 leading-relaxed">
          Every algorithm comes straight from your DAA syllabus — step through residual graphs,
          Max-Flow Min-Cut, bipartite matching reductions, traversals, shortest paths, and MSTs.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-4">
          <button
            onClick={() => navigate('/app/dashboard')}
            className="btn-primary px-8 py-3 text-base flex items-center gap-2"
          >
            Open Dashboard <ArrowRight size={18} />
          </button>
          <button
            onClick={() => navigate('/app/comparison')}
            className="btn-secondary px-8 py-3 text-base flex items-center gap-2"
          >
            <BarChart3 size={18} /> Benchmark Suite
          </button>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-14 max-w-2xl mx-auto">
          {[
            ['9', 'Syllabus Algorithms'],
            ['Units I, IV, V', '100% In Syllabus'],
            ['Live', 'Residual & Min-Cut'],
            ['57', 'Verified Tests'],
          ].map(([v, l]) => (
            <div key={l} className="card p-4 text-center">
              <div className="text-2xl font-bold text-primary-400 mb-1">{v}</div>
              <div className="text-dark-400 text-xs">{l}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Modules */}
      <section className="max-w-5xl mx-auto px-6 md:px-8 py-10">
        <h2 className="text-2xl font-bold text-white mb-6 text-center">Syllabus Modules</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {MODULES.map((m) => {
            const Icon = m.icon
            const cls: Record<string, string> = {
              blue: 'bg-blue-600 border-blue-800/80 hover:border-blue-500/70',
              purple: 'bg-purple-600 border-purple-800/80 hover:border-purple-500/70',
              green: 'bg-green-600 border-green-800/80 hover:border-green-500/70',
            }
            const [bgCls, borderCls] = cls[m.color].split(' ')
            return (
              <div
                key={m.title}
                className={`card p-6 border cursor-pointer hover:bg-dark-800/80 transition-all ${borderCls}`}
                onClick={() => navigate(m.path)}
              >
                <div className={`w-11 h-11 ${bgCls} rounded-xl flex items-center justify-center mb-4 shadow-lg`}>
                  <Icon size={20} className="text-white" />
                </div>
                <h3 className="text-base font-semibold text-white mb-2">{m.title}</h3>
                <p className="text-dark-400 text-sm mb-3">{m.desc}</p>
                <div className="flex flex-wrap gap-1.5">
                  {m.algos.map((a) => (
                    <span key={a} className="text-xs bg-dark-800 border border-dark-700 text-dark-300 px-2 py-0.5 rounded">
                      {a}
                    </span>
                  ))}
                </div>
                <div className="flex items-center gap-1 mt-4 text-primary-400 text-sm font-medium">
                  Launch <ArrowRight size={13} />
                </div>
              </div>
            )
          })}
        </div>
      </section>

      {/* Algorithms */}
      <section className="max-w-5xl mx-auto px-6 md:px-8 py-10">
        <h2 className="text-2xl font-bold text-white mb-6 text-center">Syllabus Algorithm Coverage</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
          {ALGORITHMS.map((a) => {
            const dot: Record<string, string> = {
              blue: 'bg-blue-400',
              purple: 'bg-purple-400',
              green: 'bg-green-400',
              yellow: 'bg-yellow-400',
            }
            const badge: Record<string, string> = {
              blue: 'badge-blue',
              purple: 'badge-purple',
              green: 'badge-green',
              yellow: 'badge-yellow',
            }
            return (
              <div
                key={a.id}
                onClick={() => navigate(a.path)}
                className="card p-4 border border-dark-700 hover:border-primary-600/60 cursor-pointer transition-colors"
              >
                <div className="flex items-center justify-between mb-2">
                  <div className={`w-2 h-2 rounded-full ${dot[a.color]}`} />
                  <span className={`badge ${badge[a.color]} text-[10px]`}>{a.category}</span>
                </div>
                <h3 className="font-semibold text-white text-sm">{a.name}</h3>
                <code className="text-primary-400 text-xs font-mono">{a.complexity}</code>
              </div>
            )
          })}
        </div>
      </section>

      {/* Features */}
      <section className="max-w-5xl mx-auto px-6 md:px-8 py-10">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
          {[
            [Activity, 'Step-by-Step Traces', 'Inspect per-step flows, residual edges, augmenting paths, and relaxation steps.'],
            [BarChart3, 'Scalability Benchmarking', 'Compare Ford–Fulkerson vs Edmonds–Karp and Max-Flow Matching vs DFS Matching.'],
            [Shield, '100% Syllabus Strict', 'Zero out-of-syllabus algorithms; built from scratch without NetworkX.'],
            [Code2, 'Pseudocode & Viva Mode', 'Copy-ready pseudocode, complexity breakdowns, and self-test Viva flashcards.'],
            [BookOpen, 'Import & Export Tools', 'Save graphs to library, import/export JSON, and download SVG diagrams.'],
            [Zap, 'Interactive Canvas', 'Drag nodes, click-to-connect bipartite edges, and generate random test graphs.'],
          ].map(([Icon, title, desc]) => {
            const I = Icon as React.ElementType
            return (
              <div key={String(title)} className="flex gap-3">
                <div className="w-9 h-9 bg-primary-900/70 border border-primary-800 rounded-lg flex items-center justify-center shrink-0 mt-0.5">
                  <I size={16} className="text-primary-400" />
                </div>
                <div>
                  <h3 className="font-semibold text-white text-sm mb-1">{String(title)}</h3>
                  <p className="text-dark-400 text-sm">{String(desc)}</p>
                </div>
              </div>
            )
          })}
        </div>
      </section>

      <footer className="border-t border-dark-800 mt-8 py-6 px-8">
        <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-2 text-dark-500 text-sm">
          <span>SmartFlow — VIT DAA Course Project (Topic #8 &amp; Units I, IV, V)</span>
          <span>Python · FastAPI · React · TypeScript · Tailwind CSS</span>
        </div>
      </footer>
    </div>
  )
}
