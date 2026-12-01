import React, { useState, useEffect, useRef, useMemo } from 'react'
import { useLocation } from 'react-router-dom'
import {
  Play, Plus, Trash2, Loader2,
  Sparkles, Save, Download, Image as ImageIcon, Shuffle, Check, RefreshCw
} from 'lucide-react'
import {
  runBfs, runDfs, runTopologicalSort, runDijkstra, runKruskal, getErrorMessage
} from '../services/api'
import type { GraphAlgoResult, GraphAlgoTraceStep } from '../types'
import { GRAPH_PRESETS, generateRandomWeightedDAG } from '../utils/presets'
import {
  saveGraphToLibrary, recordRecentRun, downloadJson, downloadSvgElement,
  type GraphSavedData
} from '../utils/storage'
import { useTracePlayback } from '../hooks/useTracePlayback'
import { TracePlaybackBar, ExecutionTraceList } from '../components/controls/TracePlaybackBar'
import PseudocodePanel from '../components/common/PseudocodePanel'

type GraphAlgoId = 'bfs' | 'dfs' | 'topological-sort' | 'dijkstra' | 'kruskal'

const ALGO_META: Record<GraphAlgoId, {
  name: string
  unit: string
  complexity: string
  desc: string
  needsStart: boolean
  directed: boolean
}> = {
  bfs: {
    name: 'Breadth-First Search (BFS)',
    unit: 'Unit-I',
    complexity: 'O(V + E)',
    desc: 'Level-order traversal using a queue.',
    needsStart: true,
    directed: true,
  },
  dfs: {
    name: 'Depth-First Search (DFS)',
    unit: 'Unit-I',
    complexity: 'O(V + E)',
    desc: 'Recursive depth-first exploration.',
    needsStart: true,
    directed: true,
  },
  'topological-sort': {
    name: 'Topological Sorting',
    unit: 'Unit-I',
    complexity: 'O(V + E)',
    desc: 'Linear DAG ordering by in-degree.',
    needsStart: false,
    directed: true,
  },
  dijkstra: {
    name: "Dijkstra's Shortest Path",
    unit: 'Unit-IV',
    complexity: 'O((V+E) log V)',
    desc: 'Greedy single-source shortest path.',
    needsStart: true,
    directed: true,
  },
  kruskal: {
    name: "Kruskal's MST",
    unit: 'Unit-IV',
    complexity: 'O(E log E)',
    desc: 'Greedy Minimum Spanning Tree (Union-Find).',
    needsStart: false,
    directed: false,
  },
}

const SVG_W = 640
const SVG_H = 390

function getAllNodes(g: Record<string, Record<string, number>>): string[] {
  const s = new Set<string>(Object.keys(g))
  Object.values(g).forEach((nb) => Object.keys(nb).forEach((v) => s.add(v)))
  return Array.from(s)
}

function computeCircleLayout(nodes: string[]): Record<string, { x: number; y: number }> {
  const pos: Record<string, { x: number; y: number }> = {}
  const cx = SVG_W / 2
  const cy = SVG_H / 2 - 8
  const rx = 220
  const ry = 135
  nodes.forEach((n, i) => {
    const angle = (2 * Math.PI * i) / Math.max(1, nodes.length) - Math.PI / 2
    pos[n] = { x: cx + Math.cos(angle) * rx, y: cy + Math.sin(angle) * ry }
  })
  return pos
}

export default function GraphAlgorithmsPage() {
  const location = useLocation()
  const initial = GRAPH_PRESETS[0].data

  const [graph, setGraph] = useState<Record<string, Record<string, number>>>(initial.graph)
  const [start, setStart] = useState(initial.start)
  const [algo, setAlgo] = useState<GraphAlgoId>('dijkstra')
  const [result, setResult] = useState<GraphAlgoResult | null>(null)
  const [status, setStatus] = useState<'idle' | 'running' | 'done' | 'error'>('idle')
  const [error, setError] = useState<string | null>(null)

  const [newEdge, setNewEdge] = useState({ from: '', to: '', weight: '1' })
  const [newNode, setNewNode] = useState('')
  const [saveName, setSaveName] = useState('')
  const [showSaveBar, setShowSaveBar] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  const [customPos, setCustomPos] = useState<Record<string, { x: number; y: number }>>({})
  const [draggingNode, setDraggingNode] = useState<string | null>(null)
  const svgRef = useRef<SVGSVGElement | null>(null)

  const trace = result?.execution_trace || []
  const totalSteps = trace.length
  const {
    currentStep,
    isPlaying,
    playSpeed,
    setPlaySpeed,
    resetPlayback,
    jumpToStep,
    stepBack,
    stepForward,
    togglePlay,
  } = useTracePlayback(totalSteps, 1000)
  const curStep: GraphAlgoTraceStep | null = trace[currentStep] || null

  const showToast = (msg: string) => {
    setToast(msg)
    setTimeout(() => setToast(null), 2600)
  }

  useEffect(() => {
    const state = location.state as {
      loadedGraph?: GraphSavedData
      presetId?: string
      algo?: GraphAlgoId
    } | null
    if (state?.algo) setAlgo(state.algo)
    if (state?.loadedGraph?.graph && Object.keys(state.loadedGraph.graph).length > 0) {
      applyData(state.loadedGraph)
      showToast('Loaded saved graph')
    } else if (state?.presetId) {
      const p = GRAPH_PRESETS.find((x) => x.id === state.presetId)
      if (p) applyData(p.data)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.state])

  const nodes = useMemo(() => getAllNodes(graph), [graph])

  useEffect(() => {
    if (nodes.length > 0 && !nodes.includes(start)) {
      setStart(nodes[0])
    }
  }, [nodes, start])

  const autoPos = useMemo(() => computeCircleLayout(nodes), [nodes])
  const nodePos = useMemo(() => {
    const out: Record<string, { x: number; y: number }> = {}
    nodes.forEach((n) => {
      out[n] = customPos[n] || autoPos[n] || { x: SVG_W / 2, y: SVG_H / 2 }
    })
    return out
  }, [nodes, customPos, autoPos])

  const applyData = (data: GraphSavedData) => {
    setGraph(data.graph)
    setStart(data.start)
    setCustomPos({})
    clearRunState()
  }

  const clearRunState = () => {
    setResult(null)
    setStatus('idle')
    setError(null)
    resetPlayback()
  }

  const handleRun = async () => {
    if (nodes.length === 0) {
      setError('Add at least one node.')
      setStatus('error')
      return
    }
    setStatus('running')
    setError(null)
    setResult(null)
    resetPlayback()
    try {
      const runners: Record<GraphAlgoId, () => Promise<GraphAlgoResult>> = {
        bfs: () => runBfs({ graph, start }),
        dfs: () => runDfs({ graph, start }),
        'topological-sort': () => runTopologicalSort({ graph }),
        dijkstra: () => runDijkstra({ graph, start }),
        kruskal: () => runKruskal({ graph }),
      }
      const res = await runners[algo]()
      setResult(res)
      setStatus('done')
      recordRecentRun({
        algo: `${res.algorithm} (${res.unit})`,
        category: 'graph',
        time: new Date().toLocaleTimeString(),
        result: res.total_cost !== null ? `MST Cost = ${res.total_cost}` : `${res.order.length} nodes`,
      })
    } catch (e) {
      setError(getErrorMessage(e))
      setStatus('error')
    }
  }

  const addEdge = () => {
    const from = newEdge.from.trim()
    const to = newEdge.to.trim()
    const w = parseFloat(newEdge.weight)
    if (!from || !to) return
    if (from === to) {
      setError('Self-loops are not allowed.')
      return
    }
    if (isNaN(w)) return
    setError(null)
    setGraph((g) => ({
      ...g,
      [from]: { ...(g[from] || {}), [to]: w },
      [to]: g[to] || {},
    }))
    setNewEdge({ from: '', to: '', weight: '1' })
    clearRunState()
  }

  const addNode = () => {
    const name = newNode.trim()
    if (!name) return
    if (nodes.includes(name)) return
    setGraph((g) => ({ ...g, [name]: g[name] || {} }))
    setNewNode('')
    clearRunState()
  }

  const deleteNode = (target: string) => {
    if (nodes.length <= 2) return
    setGraph((g) => {
      const next: Record<string, Record<string, number>> = {}
      for (const [u, nbrs] of Object.entries(g)) {
        if (u === target) continue
        const f: Record<string, number> = {}
        for (const [v, w] of Object.entries(nbrs)) {
          if (v !== target) f[v] = w
        }
        next[u] = f
      }
      return next
    })
    clearRunState()
  }

  const handleSave = () => {
    const name = saveName.trim() || `Graph (${nodes.length} nodes)`
    saveGraphToLibrary(name, 'graph', { graph, start })
    setSaveName('')
    setShowSaveBar(false)
    showToast(`Saved "${name}" to Library`)
  }

  const handleSvgMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!draggingNode || !svgRef.current) return
    const rect = svgRef.current.getBoundingClientRect()
    const x = Math.max(28, Math.min(SVG_W - 28, ((e.clientX - rect.left) * SVG_W) / rect.width))
    const y = Math.max(28, Math.min(SVG_H - 36, ((e.clientY - rect.top) * SVG_H) / rect.height))
    setCustomPos((p) => ({ ...p, [draggingNode]: { x, y } }))
  }

  const meta = ALGO_META[algo]
  const hlSet = new Set<string>()
    ; (curStep?.highlighted_edges || []).forEach((e) => {
      hlSet.add(`${e.from}→${e.to}`)
      if (!meta.directed) hlSet.add(`${e.to}→${e.from}`)
    })

  const ns = curStep?.node_states || {}
  const nodeFill = (n: string) => {
    if (ns[n] === 'active') return '#f59e0b'
    if (ns[n] === 'visited') return '#16a34a'
    if (ns[n] === 'frontier') return '#2563eb'
    if (meta.needsStart && n === start) return '#0d9488'
    return '#334155'
  }

  return (
    <div className="flex flex-col lg:flex-row gap-5 max-w-7xl mx-auto">
      {/* LEFT */}
      <div className="w-full lg:w-80 shrink-0 space-y-4">
        <div className="card p-4">
          <h3 className="text-sm font-semibold text-dark-200 mb-3">
            Syllabus Graph Algorithm
          </h3>
          <div className="space-y-1.5">
            {(Object.keys(ALGO_META) as GraphAlgoId[]).map((id) => {
              const m = ALGO_META[id]
              return (
                <label
                  key={id}
                  className={`flex items-start gap-2.5 p-2.5 rounded-lg cursor-pointer border transition-colors ${algo === id
                      ? 'border-primary-500 bg-primary-950/70'
                      : 'border-dark-700 hover:border-dark-600'
                    }`}
                >
                  <input
                    type="radio"
                    name="graph-algo"
                    checked={algo === id}
                    onChange={() => {
                      setAlgo(id)
                      clearRunState()
                    }}
                    className="mt-1 accent-primary-500"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-semibold text-dark-100">{m.name}</span>
                      <span className="badge badge-blue text-[10px]">{m.unit}</span>
                    </div>
                    <div className="text-[11px] text-dark-400 mt-0.5">{m.desc}</div>
                    <code className="text-[11px] text-primary-400 font-mono">{m.complexity}</code>
                  </div>
                </label>
              )
            })}
          </div>
        </div>

        {/* Presets */}
        <div className="card p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-dark-200 flex items-center gap-1.5">
              <Sparkles size={14} className="text-teal-400" /> Presets & Generator
            </h3>
            <button
              onClick={() => applyData(generateRandomWeightedDAG(6, 12))}
              className="text-xs text-teal-400 hover:text-teal-300 flex items-center gap-1"
            >
              <Shuffle size={12} /> Random DAG
            </button>
          </div>
          <select
            className="input-field text-xs"
            value=""
            onChange={(e) => {
              const found = GRAPH_PRESETS.find((p) => p.id === e.target.value)
              if (found) applyData(found.data)
            }}
          >
            <option value="" disabled>Load preset graph…</option>
            {GRAPH_PRESETS.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        </div>

        {/* Start Node */}
        {meta.needsStart && (
          <div className="card p-4">
            <label className="label">Start Vertex</label>
            <select
              className="input-field text-xs"
              value={start}
              onChange={(e) => {
                setStart(e.target.value)
                clearRunState()
              }}
            >
              {nodes.map((n) => (
                <option key={n} value={n}>{n}</option>
              ))}
            </select>
          </div>
        )}

        {/* Edges */}
        <div className="card p-4">
          <h3 className="text-sm font-semibold text-dark-200 mb-2">
            Edges ({Object.values(graph).reduce((a, b) => a + Object.keys(b).length, 0)})
          </h3>
          <div className="space-y-1 max-h-36 overflow-y-auto mb-2 pr-1">
            {Object.entries(graph).flatMap(([u, nbs]) =>
              Object.entries(nbs).map(([v, w]) => (
                <div
                  key={`${u}-${v}`}
                  className="flex items-center justify-between text-xs bg-dark-800 px-2 py-1 rounded"
                >
                  <span className="font-mono text-dark-200">
                    {u} {meta.directed ? '→' : '—'} {v}: <span className="text-primary-400">{w}</span>
                  </span>
                  <button
                    onClick={() => {
                      setGraph((g) => {
                        const ng = { ...g, [u]: { ...g[u] } }
                        delete ng[u][v]
                        return ng
                      })
                      clearRunState()
                    }}
                    className="text-red-400 hover:text-red-300"
                  >
                    <Trash2 size={11} />
                  </button>
                </div>
              ))
            )}
          </div>
          <div className="grid grid-cols-3 gap-1.5 mb-2">
            <input
              className="input-field text-xs px-2 py-1.5"
              placeholder="From"
              value={newEdge.from}
              onChange={(e) => setNewEdge((p) => ({ ...p, from: e.target.value }))}
            />
            <input
              className="input-field text-xs px-2 py-1.5"
              placeholder="To"
              value={newEdge.to}
              onChange={(e) => setNewEdge((p) => ({ ...p, to: e.target.value }))}
            />
            <input
              className="input-field text-xs px-2 py-1.5"
              placeholder="Wt"
              type="number"
              value={newEdge.weight}
              onChange={(e) => setNewEdge((p) => ({ ...p, weight: e.target.value }))}
              onKeyDown={(e) => e.key === 'Enter' && addEdge()}
            />
          </div>
          <button
            onClick={addEdge}
            className="btn-secondary w-full text-xs py-1.5 flex items-center justify-center gap-1"
          >
            <Plus size={12} /> Add Edge
          </button>

          <div className="mt-3 pt-3 border-t border-dark-700 space-y-2">
            <div className="flex flex-wrap gap-1">
              {nodes.map((n) => (
                <span
                  key={n}
                  className="inline-flex items-center gap-1 text-[11px] bg-dark-800 border border-dark-700 px-2 py-0.5 rounded-full text-dark-200"
                >
                  {n}
                  {nodes.length > 2 && (
                    <button onClick={() => deleteNode(n)} className="text-dark-500 hover:text-red-400">
                      ×
                    </button>
                  )}
                </span>
              ))}
            </div>
            <div className="flex gap-1.5">
              <input
                className="input-field text-xs px-2.5 py-1.5"
                placeholder="New node"
                value={newNode}
                onChange={(e) => setNewNode(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && addNode()}
              />
              <button onClick={addNode} className="btn-secondary px-2.5 py-1.5">
                <Plus size={14} />
              </button>
            </div>
          </div>
        </div>

        <button
          onClick={handleRun}
          disabled={status === 'running'}
          className="btn-primary w-full flex items-center justify-center gap-2 py-2.5"
        >
          {status === 'running' ? (
            <><Loader2 size={16} className="animate-spin" /> Running…</>
          ) : (
            <>Run {meta.name.split(' ')[0]}</>
          )}
        </button>

        {status === 'done' && result && (
          <div className="card p-4 border border-green-800/80 bg-green-950/20 animate-slide-in space-y-2">
            <div className="flex items-center justify-between">
              <span className="badge badge-green">{result.unit}</span>
              <code className="text-xs text-primary-300 font-mono">{result.complexity}</code>
            </div>
            {result.total_cost !== null ? (
              <div className="text-green-400 font-bold text-xl">
                MST Total Weight = {result.total_cost}
              </div>
            ) : (
              <div className="text-xs text-dark-200 font-mono">
                Order: {result.order.join(' → ')}
              </div>
            )}
            {Object.keys(result.distances).length > 0 && (
              <div className="pt-2 border-t border-dark-700/80 text-xs space-y-1">
                <div className="text-dark-400 font-medium">Distances from {start}:</div>
                <div className="grid grid-cols-3 gap-1">
                  {Object.entries(result.distances).map(([node, d]) => (
                    <div key={node} className="bg-dark-900/70 px-2 py-1 rounded font-mono text-dark-200 flex justify-between">
                      <span>{node}</span>
                      <span className="text-primary-400">{d === null ? '∞' : d}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {error && (
          <div className="card p-3 border border-red-800 bg-red-950/30 text-red-300 text-xs">
            {error}
          </div>
        )}
      </div>

      {/* RIGHT */}
      <div className="flex-1 space-y-4 min-w-0">
        <div className="card px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="badge badge-blue">{meta.unit}</span>
            <span className="text-xs text-dark-300 font-medium">{meta.name}</span>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => setCustomPos({})} className="btn-ghost text-xs py-1.5 px-2.5 flex items-center gap-1">
              <RefreshCw size={12} /> Auto Layout
            </button>
            <button onClick={() => setShowSaveBar((s) => !s)} className="btn-ghost text-xs py-1.5 px-2.5 flex items-center gap-1">
              <Save size={12} /> Save
            </button>
            <button
              onClick={() => downloadJson('smartflow-graph.json', { graph, start })}
              className="btn-ghost text-xs py-1.5 px-2.5 flex items-center gap-1"
            >
              <Download size={12} /> JSON
            </button>
            <button
              onClick={() => downloadSvgElement(svgRef.current, 'smartflow-graph.svg')}
              className="btn-ghost text-xs py-1.5 px-2.5 flex items-center gap-1"
            >
              <ImageIcon size={12} /> SVG
            </button>
          </div>
        </div>

        {showSaveBar && (
          <div className="card p-3 border border-primary-800 flex items-center gap-2 animate-slide-in">
            <input
              className="input-field text-xs"
              placeholder="Graph name (e.g. Dijkstra Lab Graph)"
              value={saveName}
              onChange={(e) => setSaveName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSave()}
            />
            <button onClick={handleSave} className="btn-primary text-xs px-3 py-2 shrink-0">
              Save to Library
            </button>
          </div>
        )}

        {toast && (
          <div className="card px-4 py-2 border border-green-700 bg-green-950/60 text-green-300 text-xs flex items-center gap-2 animate-slide-in">
            <Check size={14} /> {toast}
          </div>
        )}

        {/* SVG Canvas */}
        <div className="card p-2">
          <svg
            ref={svgRef}
            width="100%"
            viewBox={`0 0 ${SVG_W} ${SVG_H}`}
            className="bg-dark-950 rounded-xl border border-dark-800 select-none"
            onMouseMove={handleSvgMouseMove}
            onMouseUp={() => setDraggingNode(null)}
            onMouseLeave={() => setDraggingNode(null)}
          >
            <defs>
              <pattern id="g-grid" width="24" height="24" patternUnits="userSpaceOnUse">
                <circle cx="1" cy="1" r="0.8" fill="#1e293b" />
              </pattern>
              <marker id="g-arrow" markerWidth="8" markerHeight="8" refX="7" refY="3" orient="auto">
                <path d="M0,0 L0,6 L8,3 z" fill="#64748b" />
              </marker>
              <marker id="g-arrow-hl" markerWidth="8" markerHeight="8" refX="7" refY="3" orient="auto">
                <path d="M0,0 L0,6 L8,3 z" fill="#22c55e" />
              </marker>
            </defs>
            <rect width={SVG_W} height={SVG_H} fill="url(#g-grid)" />

            {Object.entries(graph).flatMap(([u, nbs]) =>
              Object.entries(nbs).map(([v, w]) => {
                if (u === v || !nodePos[u] || !nodePos[v]) return null
                const { x: x1, y: y1 } = nodePos[u]
                const { x: x2, y: y2 } = nodePos[v]
                const dx = x2 - x1
                const dy = y2 - y1
                const len = Math.sqrt(dx * dx + dy * dy) || 1
                const nx = dx / len
                const ny = dy / len
                const r = 22
                const sx = x1 + nx * r
                const sy = y1 + ny * r
                const ex = x2 - nx * r
                const ey = y2 - ny * r
                const ox = -ny * 12
                const oy = nx * 12
                const mx = (sx + ex) / 2 + ox
                const my = (sy + ey) / 2 + oy
                const isHl = hlSet.has(`${u}→${v}`)

                return (
                  <g key={`${u}-${v}`}>
                    <path
                      d={`M${sx},${sy} Q${mx},${my} ${ex},${ey}`}
                      fill="none"
                      stroke={isHl ? '#22c55e' : '#475569'}
                      strokeWidth={isHl ? 3 : 1.75}
                      markerEnd={meta.directed ? (isHl ? 'url(#g-arrow-hl)' : 'url(#g-arrow)') : undefined}
                    />
                    <rect x={mx - 14} y={my - 12} width={28} height={14} rx={4} fill="#020617" fillOpacity={0.85} />
                    <text
                      x={mx}
                      y={my - 2}
                      textAnchor="middle"
                      fill={isHl ? '#4ade80' : '#cbd5e1'}
                      fontSize="10"
                      fontFamily="monospace"
                    >
                      {w}
                    </text>
                  </g>
                )
              })
            )}

            {nodes.map((n) => {
              const p = nodePos[n]
              if (!p) return null
              const distLabel = curStep?.distances?.[n]
              return (
                <g key={n} style={{ cursor: 'grab' }} onMouseDown={() => setDraggingNode(n)}>
                  <circle cx={p.x} cy={p.y} r={22} fill={nodeFill(n)} stroke="#0f172a" strokeWidth={2.5} />
                  <text x={p.x} y={p.y + 4} textAnchor="middle" fill="white" fontSize="12" fontWeight="700">
                    {n.length > 5 ? n.slice(0, 5) : n}
                  </text>
                  {distLabel !== undefined && (
                    <text
                      x={p.x}
                      y={p.y - 27}
                      textAnchor="middle"
                      fill="#93c5fd"
                      fontSize="10"
                      fontFamily="monospace"
                    >
                      {algo === 'topological-sort'
                        ? `in:${distLabel}`
                        : distLabel === null
                          ? '∞'
                          : `d=${distLabel}`}
                    </text>
                  )}
                </g>
              )
            })}

            <g transform={`translate(12, ${SVG_H - 14})`}>
              <circle cx={6} cy={0} r={5} fill="#f59e0b" />
              <text x={15} y={3.5} fill="#94a3b8" fontSize="10">Active</text>
              <circle cx={66} cy={0} r={5} fill="#16a34a" />
              <text x={75} y={3.5} fill="#94a3b8" fontSize="10">Visited / Settled</text>
              <circle cx={175} cy={0} r={5} fill="#2563eb" />
              <text x={184} y={3.5} fill="#94a3b8" fontSize="10">Frontier</text>
              <text x={SVG_W - 24} y={3.5} textAnchor="end" fill="#64748b" fontSize="10">
                Drag nodes to rearrange
              </text>
            </g>
          </svg>
        </div>

        {/* Playback, Trace & Live Pseudocode */}
        {result && (
          <TracePlaybackBar
            currentStep={currentStep}
            totalSteps={totalSteps}
            isPlaying={isPlaying}
            playSpeed={playSpeed}
            onPlaySpeedChange={setPlaySpeed}
            onReset={resetPlayback}
            onStepBack={stepBack}
            onTogglePlay={togglePlay}
            onStepForward={stepForward}
            curStep={curStep}
            progressClassName="from-teal-500 to-primary-500"
          />
        )}

        {result && (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            <ExecutionTraceList
              trace={trace}
              currentStep={currentStep}
              onSelectStep={jumpToStep}
            />
            <PseudocodePanel algorithmId={algo} activeOperation={curStep?.operation} />
          </div>
        )}
      </div>
    </div>
  )
}
