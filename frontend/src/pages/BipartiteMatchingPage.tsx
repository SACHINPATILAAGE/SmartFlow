import React, { useState, useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'
import {
  Play, Plus, Trash2,
  Loader2, Sparkles, Shuffle, Save, Download, Image as ImageIcon,
  Check, MousePointerClick, Grid
} from 'lucide-react'
import { runMaxFlowMatching, runKuhn, getErrorMessage } from '../services/api'
import type { MatchingResult, TraceStep } from '../types'
import { MATCHING_PRESETS, generateRandomBipartite } from '../utils/presets'
import {
  saveGraphToLibrary, recordRecentRun, downloadJson, downloadSvgElement,
  type MatchingSavedData
} from '../utils/storage'
import { useTracePlayback } from '../hooks/useTracePlayback'
import { TracePlaybackBar, ExecutionTraceList } from '../components/controls/TracePlaybackBar'
import PseudocodePanel from '../components/common/PseudocodePanel'

type Algo = 'max-flow' | 'kuhn'

export default function BipartiteMatchingPage() {
  const location = useLocation()
  const initial = MATCHING_PRESETS[0].data

  const [leftNodes, setLeftNodes] = useState<string[]>(initial.left_nodes)
  const [rightNodes, setRightNodes] = useState<string[]>(initial.right_nodes)
  const [edges, setEdges] = useState<[string, string][]>(initial.edges)
  const [algorithm, setAlgorithm] = useState<Algo>('max-flow')
  const [result, setResult] = useState<MatchingResult | null>(null)
  const [status, setStatus] = useState<'idle' | 'running' | 'done' | 'error'>('idle')
  const [error, setError] = useState<string | null>(null)

  const [newLeft, setNewLeft] = useState('')
  const [newRight, setNewRight] = useState('')
  const [edgeFrom, setEdgeFrom] = useState('')
  const [edgeTo, setEdgeTo] = useState('')

  const [selectedNode, setSelectedNode] = useState<{ side: 'L' | 'R'; id: string } | null>(null)
  const [showMatrixDrawer, setShowMatrixDrawer] = useState(false)
  const [showSaveBar, setShowSaveBar] = useState(false)
  const [saveName, setSaveName] = useState('')
  const [toast, setToast] = useState<string | null>(null)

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
  } = useTracePlayback(totalSteps, 950)
  const curStep: TraceStep | null = trace[currentStep] || null

  const showToast = (msg: string) => {
    setToast(msg)
    setTimeout(() => setToast(null), 2600)
  }

  useEffect(() => {
    const state = location.state as { loadedGraph?: MatchingSavedData; presetId?: string } | null
    if (state?.loadedGraph?.left_nodes?.length) {
      applyMatchingData(state.loadedGraph)
      showToast('Loaded saved bipartite graph')
    } else if (state?.presetId) {
      const p = MATCHING_PRESETS.find((x) => x.id === state.presetId)
      if (p) applyMatchingData(p.data)
    }
  }, [location.state])

  const applyMatchingData = (data: MatchingSavedData) => {
    setLeftNodes(data.left_nodes)
    setRightNodes(data.right_nodes)
    setEdges(data.edges)
    setSelectedNode(null)
    setResult(null)
    setStatus('idle')
    setError(null)
    resetPlayback()
  }

  const clearRunState = () => {
    setResult(null)
    setStatus('idle')
    setError(null)
    resetPlayback()
  }

  const handleRun = async () => {
    if (leftNodes.length === 0 || rightNodes.length === 0) {
      setError('Both Left and Right partitions must have at least one node.')
      setStatus('error')
      return
    }
    setStatus('running')
    setError(null)
    setResult(null)
    resetPlayback()
    try {
      const fn = algorithm === 'max-flow' ? runMaxFlowMatching : runKuhn
      const res = await fn({ left_nodes: leftNodes, right_nodes: rightNodes, edges })
      setResult(res)
      setStatus('done')
      recordRecentRun({
        algo: res.algorithm,
        category: 'matching',
        time: new Date().toLocaleTimeString(),
        result: `Matching = ${res.matching_size}`,
      })
    } catch (e) {
      setError(getErrorMessage(e))
      setStatus('error')
    }
  }

  const addLeftNode = () => {
    const name = newLeft.trim()
    if (!name) return
    if (leftNodes.includes(name) || rightNodes.includes(name)) {
      setError(`Node "${name}" already exists in one of the partitions.`)
      return
    }
    setError(null)
    setLeftNodes((l) => [...l, name])
    setNewLeft('')
    clearRunState()
  }

  const addRightNode = () => {
    const name = newRight.trim()
    if (!name) return
    if (leftNodes.includes(name) || rightNodes.includes(name)) {
      setError(`Node "${name}" already exists in one of the partitions.`)
      return
    }
    setError(null)
    setRightNodes((r) => [...r, name])
    setNewRight('')
    clearRunState()
  }

  const toggleEdge = (u: string, v: string) => {
    setEdges((prev) => {
      const exists = prev.some(([a, b]) => a === u && b === v)
      return exists ? prev.filter(([a, b]) => !(a === u && b === v)) : [...prev, [u, v]]
    })
    clearRunState()
  }

  const addEdge = () => {
    if (!edgeFrom || !edgeTo) return
    if (!edges.some(([a, b]) => a === edgeFrom && b === edgeTo)) {
      setEdges((e) => [...e, [edgeFrom, edgeTo]])
      clearRunState()
    }
    setEdgeFrom('')
    setEdgeTo('')
  }

  const handleNodeClick = (side: 'L' | 'R', id: string) => {
    if (!selectedNode) {
      setSelectedNode({ side, id })
      return
    }
    if (selectedNode.side === side && selectedNode.id === id) {
      setSelectedNode(null)
      return
    }
    if (selectedNode.side === side) {
      setSelectedNode({ side, id })
      return
    }
    const u = side === 'R' ? selectedNode.id : id
    const v = side === 'R' ? id : selectedNode.id
    toggleEdge(u, v)
    setSelectedNode(null)
  }

  const handleSave = () => {
    const name = saveName.trim() || `Bipartite (${leftNodes.length}×${rightNodes.length})`
    saveGraphToLibrary(name, 'matching', {
      left_nodes: leftNodes,
      right_nodes: rightNodes,
      edges,
    })
    setSaveName('')
    setShowSaveBar(false)
    showToast(`Saved "${name}" to Library`)
  }

  // SVG Layout & Active Path Computation
  const W = 560
  const H = Math.max((leftNodes.length + 1) * 56, (rightNodes.length + 1) * 56, 260)
  const lx = 110
  const rx = W - 110
  const lpos: Record<string, { x: number; y: number }> = {}
  const rpos: Record<string, { x: number; y: number }> = {}
  leftNodes.forEach((n, i) => {
    lpos[n] = { x: lx, y: (H / (leftNodes.length + 1)) * (i + 1) }
  })
  rightNodes.forEach((n, i) => {
    rpos[n] = { x: rx, y: (H / (rightNodes.length + 1)) * (i + 1) }
  })

  const edgeStates = new Map((curStep?.edge_states || []).map((e) => [`${e.from}→${e.to}`, e.state]))
  const nodeStates = curStep?.node_states || {}
  const activePath = curStep?.active_path || []
  const activePathSet = new Set(activePath)

  // Highlight ONLY consecutive edges along active_path (fixes spurious cross-edge bug)
  const activePathEdges = new Set<string>()
  for (let i = 0; i < activePath.length - 1; i++) {
    activePathEdges.add(`${activePath[i]}→${activePath[i + 1]}`)
    activePathEdges.add(`${activePath[i + 1]}→${activePath[i]}`)
  }

  const nodeColor = (n: string) => {
    if (activePathSet.has(n)) return '#f59e0b'
    const s = nodeStates[n]
    if (s === 'matched') return '#16a34a'
    if (s === 'active') return '#2563eb'
    return '#334155'
  }

  const bfsLayers = (curStep?.bfs_layers && !Array.isArray(curStep.bfs_layers)
    ? (curStep.bfs_layers as Record<string, number | null>)
    : null)

  return (
    <div className="flex flex-col lg:flex-row gap-5 max-w-7xl mx-auto">
      {/* LEFT */}
      <div className="w-full lg:w-80 shrink-0 space-y-4">
        <div className="card p-4">
          <h3 className="text-sm font-semibold text-dark-200 mb-3">Algorithm (Unit-V)</h3>
          {[
            {
              id: 'max-flow',
              name: 'Max-Flow Reduction',
              c: 'O(V × E)',
              d: 'Reduces U→V to S→U→V→T unit network & runs Ford–Fulkerson.',
            },
            {
              id: 'kuhn',
              name: 'DFS Augmenting Paths',
              c: 'O(V × E)',
              d: 'Direct DFS alternating/augmenting paths from each left vertex.',
            },
          ].map((a) => (
            <label
              key={a.id}
              className={`flex items-start gap-2.5 p-2.5 rounded-lg cursor-pointer border mb-2 last:mb-0 transition-colors ${
                algorithm === a.id
                  ? 'border-primary-500 bg-primary-950/70'
                  : 'border-dark-700 hover:border-dark-600'
              }`}
            >
              <input
                type="radio"
                name="algo"
                checked={algorithm === a.id}
                onChange={() => {
                  setAlgorithm(a.id as Algo)
                  clearRunState()
                }}
                className="mt-1 accent-primary-500"
              />
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-dark-100">{a.name}</span>
                  <code className="text-[11px] text-primary-400 font-mono">{a.c}</code>
                </div>
                <div className="text-xs text-dark-400">{a.d}</div>
              </div>
            </label>
          ))}
        </div>

        {/* Presets */}
        <div className="card p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-dark-200 flex items-center gap-1.5">
              <Sparkles size={14} className="text-purple-400" /> Presets & Generator
            </h3>
            <button
              onClick={() => applyMatchingData(generateRandomBipartite(5, 5, 0.45))}
              className="text-xs text-purple-400 hover:text-purple-300 flex items-center gap-1"
            >
              <Shuffle size={12} /> Random 5×5
            </button>
          </div>
          <select
            className="input-field text-xs"
            value=""
            onChange={(e) => {
              const found = MATCHING_PRESETS.find((p) => p.id === e.target.value)
              if (found) applyMatchingData(found.data)
            }}
          >
            <option value="" disabled>Load preset graph…</option>
            {MATCHING_PRESETS.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        </div>

        {/* Left Partition */}
        <div className="card p-4">
          <h3 className="text-sm font-semibold text-dark-200 mb-2">
            Left Partition ({leftNodes.length})
          </h3>
          <div className="flex flex-wrap gap-1.5 mb-2 max-h-24 overflow-y-auto">
            {leftNodes.map((n) => (
              <span
                key={n}
                className="inline-flex items-center gap-1 text-xs bg-dark-800 border border-dark-700 px-2 py-0.5 rounded-full text-dark-200"
              >
                {n}
                <button
                  onClick={() => {
                    setLeftNodes((l) => l.filter((x) => x !== n))
                    setEdges((e) => e.filter(([a]) => a !== n))
                    clearRunState()
                  }}
                  className="text-red-400 hover:text-red-300"
                >
                  ×
                </button>
              </span>
            ))}
          </div>
          <div className="flex gap-1.5">
            <input
              className="input-field text-xs py-1.5"
              placeholder="Add left node"
              value={newLeft}
              onChange={(e) => setNewLeft(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && addLeftNode()}
            />
            <button onClick={addLeftNode} className="btn-secondary px-2.5 py-1.5">
              <Plus size={14} />
            </button>
          </div>
        </div>

        {/* Right Partition */}
        <div className="card p-4">
          <h3 className="text-sm font-semibold text-dark-200 mb-2">
            Right Partition ({rightNodes.length})
          </h3>
          <div className="flex flex-wrap gap-1.5 mb-2 max-h-24 overflow-y-auto">
            {rightNodes.map((n) => (
              <span
                key={n}
                className="inline-flex items-center gap-1 text-xs bg-dark-800 border border-dark-700 px-2 py-0.5 rounded-full text-dark-200"
              >
                {n}
                <button
                  onClick={() => {
                    setRightNodes((r) => r.filter((x) => x !== n))
                    setEdges((e) => e.filter(([, b]) => b !== n))
                    clearRunState()
                  }}
                  className="text-red-400 hover:text-red-300"
                >
                  ×
                </button>
              </span>
            ))}
          </div>
          <div className="flex gap-1.5">
            <input
              className="input-field text-xs py-1.5"
              placeholder="Add right node"
              value={newRight}
              onChange={(e) => setNewRight(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && addRightNode()}
            />
            <button onClick={addRightNode} className="btn-secondary px-2.5 py-1.5">
              <Plus size={14} />
            </button>
          </div>
        </div>

        {/* Edges */}
        <div className="card p-4">
          <h3 className="text-sm font-semibold text-dark-200 mb-2">Edges ({edges.length})</h3>
          <div className="space-y-1 max-h-28 overflow-y-auto mb-2 pr-1">
            {edges.map(([a, b]) => (
              <div
                key={`${a}-${b}`}
                className="flex items-center justify-between text-xs bg-dark-800 px-2 py-1 rounded border border-dark-700/60"
              >
                <span className="font-mono text-dark-200">{a} ↔ {b}</span>
                <button
                  onClick={() => toggleEdge(a, b)}
                  className="text-red-400 hover:text-red-300"
                >
                  <Trash2 size={11} />
                </button>
              </div>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-1.5 mb-2">
            <select
              className="input-field text-xs py-1.5"
              value={edgeFrom}
              onChange={(e) => setEdgeFrom(e.target.value)}
            >
              <option value="">Left node</option>
              {leftNodes.map((n) => (
                <option key={n} value={n}>{n}</option>
              ))}
            </select>
            <select
              className="input-field text-xs py-1.5"
              value={edgeTo}
              onChange={(e) => setEdgeTo(e.target.value)}
            >
              <option value="">Right node</option>
              {rightNodes.map((n) => (
                <option key={n} value={n}>{n}</option>
              ))}
            </select>
          </div>
          <button
            onClick={addEdge}
            className="btn-secondary w-full text-xs py-1.5 flex items-center justify-center gap-1"
          >
            <Plus size={12} /> Add Edge
          </button>
        </div>

        <button
          onClick={handleRun}
          disabled={status === 'running'}
          className="btn-primary w-full flex items-center justify-center gap-2 py-2.5"
        >
          {status === 'running' ? (
            <>
              <Loader2 size={16} className="animate-spin" /> Running…
            </>
          ) : (
            <>Run {algorithm === 'max-flow' ? 'Max-Flow Reduction' : 'DFS Augmenting Paths'}</>
          )}
        </button>

        {status === 'done' && result && (
          <div className="card p-4 border border-green-800/80 bg-green-950/20 animate-slide-in">
            <div className="text-green-400 font-bold text-2xl mb-1">
              Matching: {result.matching_size}
            </div>
            <div className="text-xs space-y-1 text-dark-400">
              <div>Unmatched left: {result.unmatched_left.join(', ') || 'None'}</div>
              <div>Unmatched right: {result.unmatched_right.join(', ') || 'None'}</div>
            </div>
            {result.matching_pairs.length > 0 && (
              <div className="mt-2 pt-2 border-t border-dark-700 space-y-1">
                {result.matching_pairs.map(([a, b]) => (
                  <div key={`${a}-${b}`} className="text-xs font-mono text-green-300">
                    {a} ↔ {b}
                  </div>
                ))}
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
        {/* Toolbar */}
        <div className="card px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs text-dark-300">
            <MousePointerClick size={14} className="text-purple-400" />
            <span>
              {selectedNode
                ? `Selected "${selectedNode.id}" — click a ${selectedNode.side === 'L' ? 'Right' : 'Left'} node to toggle edge`
                : 'Click a Left node + Right node on canvas to toggle edges'}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowMatrixDrawer((s) => !s)}
              className={`text-xs px-2.5 py-1.5 rounded-lg border flex items-center gap-1 transition-colors ${
                showMatrixDrawer
                  ? 'bg-purple-950 border-purple-600 text-purple-200'
                  : 'bg-dark-800 border-dark-700 text-dark-300 hover:text-white'
              }`}
            >
              <Grid size={12} /> Adjacency Matrix
            </button>
            <button
              onClick={() => setShowSaveBar((s) => !s)}
              className="btn-ghost text-xs py-1.5 px-2.5 flex items-center gap-1"
            >
              <Save size={12} /> Save
            </button>
            <button
              onClick={() =>
                downloadJson('smartflow-bipartite.json', {
                  left_nodes: leftNodes,
                  right_nodes: rightNodes,
                  edges,
                })
              }
              className="btn-ghost text-xs py-1.5 px-2.5 flex items-center gap-1"
            >
              <Download size={12} /> JSON
            </button>
            <button
              onClick={() => downloadSvgElement(svgRef.current, 'smartflow-bipartite.svg')}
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
              placeholder="Graph name (e.g. Student Allocation)"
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

        {/* Quick Adjacency Toggle Matrix */}
        {showMatrixDrawer && (
          <div className="card p-4 animate-slide-in overflow-x-auto">
            <h4 className="text-xs font-semibold text-dark-300 uppercase mb-2">
              Click cells to toggle edges
            </h4>
            <table className="border-collapse text-xs">
              <thead>
                <tr>
                  <th className="p-1.5 text-dark-500" />
                  {rightNodes.map((v) => (
                    <th key={v} className="p-1.5 text-center font-mono text-dark-300 min-w-[48px]">
                      {v}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {leftNodes.map((u) => (
                  <tr key={u}>
                    <td className="p-1.5 font-mono text-dark-300 text-right pr-3">{u}</td>
                    {rightNodes.map((v) => {
                      const has = edges.some(([a, b]) => a === u && b === v)
                      return (
                        <td key={v} className="p-1 text-center">
                          <button
                            onClick={() => toggleEdge(u, v)}
                            className={`w-10 h-7 rounded font-mono transition-colors ${
                              has
                                ? 'bg-purple-600 text-white font-semibold'
                                : 'bg-dark-800 border border-dark-700 text-dark-500 hover:border-dark-500'
                            }`}
                          >
                            {has ? '✓' : '·'}
                          </button>
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Bipartite SVG */}
        <div className="card p-2">
          <svg
            ref={svgRef}
            width="100%"
            viewBox={`0 0 ${W} ${H + 24}`}
            className="bg-dark-950 rounded-xl border border-dark-800 select-none"
          >
            <text x={lx} y={20} textAnchor="middle" fill="#94a3b8" fontSize="11" fontWeight="600">
              Left Partition (U)
            </text>
            <text x={rx} y={20} textAnchor="middle" fill="#94a3b8" fontSize="11" fontWeight="600">
              Right Partition (V)
            </text>

            {/* Edges */}
            {edges.map(([u, v]) => {
              const lp = lpos[u]
              const rp = rpos[v]
              if (!lp || !rp) return null
              const key = `${u}→${v}`
              const state = edgeStates.get(key) || 'unmatched'
              const isActive = activePathEdges.has(key)
              const col = isActive ? '#f59e0b' : state === 'matched' ? '#22c55e' : '#334155'
              const sw = isActive ? 3.5 : state === 'matched' ? 2.8 : 1.5
              return (
                <line
                  key={key}
                  x1={lp.x + 22}
                  y1={lp.y}
                  x2={rp.x - 22}
                  y2={rp.y}
                  stroke={col}
                  strokeWidth={sw}
                  strokeDasharray={state === 'matched' || isActive ? 'none' : '5,4'}
                />
              )
            })}

            {/* Left Nodes */}
            {leftNodes.map((n) => {
              const p = lpos[n]
              if (!p) return null
              const isSelected = selectedNode?.side === 'L' && selectedNode.id === n
              const dist = bfsLayers?.[n]
              return (
                <g key={n} style={{ cursor: 'pointer' }} onClick={() => handleNodeClick('L', n)}>
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r={22}
                    fill={nodeColor(n)}
                    stroke={isSelected ? '#c084fc' : '#0f172a'}
                    strokeWidth={isSelected ? 3.5 : 2.5}
                  />
                  <text x={p.x} y={p.y + 4} textAnchor="middle" fill="white" fontSize="11" fontWeight="600">
                    {n.length > 6 ? n.slice(0, 6) : n}
                  </text>
                  {dist !== undefined && dist !== null && (
                    <text x={p.x - 32} y={p.y + 4} textAnchor="end" fill="#60a5fa" fontSize="10" fontFamily="monospace">
                      d={dist}
                    </text>
                  )}
                </g>
              )
            })}

            {/* Right Nodes */}
            {rightNodes.map((n) => {
              const p = rpos[n]
              if (!p) return null
              const isSelected = selectedNode?.side === 'R' && selectedNode.id === n
              return (
                <g key={n} style={{ cursor: 'pointer' }} onClick={() => handleNodeClick('R', n)}>
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r={22}
                    fill={nodeColor(n)}
                    stroke={isSelected ? '#c084fc' : '#0f172a'}
                    strokeWidth={isSelected ? 3.5 : 2.5}
                  />
                  <text x={p.x} y={p.y + 4} textAnchor="middle" fill="white" fontSize="11" fontWeight="600">
                    {n.length > 6 ? n.slice(0, 6) : n}
                  </text>
                </g>
              )
            })}

            {/* Legend */}
            <g transform={`translate(14, ${H + 8})`}>
              <circle cx={6} cy={0} r={5} fill="#16a34a" />
              <text x={15} y={3.5} fill="#94a3b8" fontSize="10">Matched</text>
              <circle cx={75} cy={0} r={5} fill="#334155" />
              <text x={84} y={3.5} fill="#94a3b8" fontSize="10">Unmatched</text>
              <line x1={155} y1={0} x2={177} y2={0} stroke="#22c55e" strokeWidth={2.5} />
              <text x={181} y={3.5} fill="#94a3b8" fontSize="10">Matched Edge</text>
              <line x1={264} y1={0} x2={286} y2={0} stroke="#f59e0b" strokeWidth={2.5} />
              <text x={290} y={3.5} fill="#94a3b8" fontSize="10">Augmenting Path</text>
            </g>
          </svg>
        </div>

        {/* Playback Controls */}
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
            progressClassName="from-purple-500 to-primary-500"
            renderBadges={() =>
              curStep ? (
                <div className="flex items-center gap-2">
                  <span className="badge badge-purple uppercase text-[11px]">{curStep.operation}</span>
                  {curStep.matching_size !== undefined && (
                    <span className="badge badge-green">Matching: {curStep.matching_size}</span>
                  )}
                </div>
              ) : null
            }
          />
        )}

        {/* Trace & Live Pseudocode */}
        {result && (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            <ExecutionTraceList
              trace={trace}
              currentStep={currentStep}
              onSelectStep={jumpToStep}
              opWidthClass="w-28"
            />
            <PseudocodePanel algorithmId={algorithm} activeOperation={curStep?.operation} />
          </div>
        )}
      </div>
    </div>
  )
}
