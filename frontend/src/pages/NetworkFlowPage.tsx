import React, { useState, useEffect, useRef, useMemo } from 'react'
import { useLocation } from 'react-router-dom'
import {
  Plus, Trash2, Loader2,
  Sparkles, Save, Download, Image as ImageIcon, Layers, Shuffle,
  Check, RefreshCw, Scissors, Play
} from 'lucide-react'
import { runFordFulkerson, runEdmondsKarp, getErrorMessage } from '../services/api'
import type { FlowResult, TraceStep } from '../types'
import { FLOW_PRESETS, generateRandomFlowGraph } from '../utils/presets'
import {
  saveGraphToLibrary, recordRecentRun, downloadJson, downloadSvgElement,
  type FlowSavedData
} from '../utils/storage'
import { useTracePlayback } from '../hooks/useTracePlayback'
import { TracePlaybackBar, ExecutionTraceList } from '../components/controls/TracePlaybackBar'
import PseudocodePanel from '../components/common/PseudocodePanel'

type Algorithm = 'ford-fulkerson' | 'edmonds-karp'
type ViewMode = 'flow' | 'residual'

const ALGO_INFO: Record<Algorithm, { name: string; complexity: string; desc: string; unit: string }> = {
  'ford-fulkerson': {
    name: 'Ford–Fulkerson (DFS)',
    complexity: 'O(E × F)',
    desc: 'DFS augmenting paths on residual graph.',
    unit: 'Unit-V',
  },
  'edmonds-karp': {
    name: 'Edmonds–Karp (BFS)',
    complexity: 'O(V × E²)',
    desc: 'Ford–Fulkerson using BFS shortest augmenting paths.',
    unit: 'Unit-V + I',
  },
}

const SVG_W = 640
const SVG_H = 390

function getAllNodes(g: Record<string, Record<string, number>>): string[] {
  const s = new Set<string>(Object.keys(g))
  Object.values(g).forEach((nb) => Object.keys(nb).forEach((v) => s.add(v)))
  return Array.from(s)
}

function computeLayeredLayout(
  graph: Record<string, Record<string, number>>,
  nodes: string[],
  source: string,
  sink: string
): Record<string, { x: number; y: number }> {
  const pos: Record<string, { x: number; y: number }> = {}
  if (nodes.length === 0) return pos

  // BFS from source to assign layers
  const layer: Record<string, number> = {}
  if (nodes.includes(source)) {
    layer[source] = 0
    const q = [source]
    while (q.length > 0) {
      const u = q.shift()!
      const nbrs = Object.keys(graph[u] || {})
      for (const v of nbrs) {
        if (layer[v] === undefined) {
          layer[v] = layer[u] + 1
          q.push(v)
        }
      }
    }
  }

  const maxReached = Math.max(0, ...Object.values(layer))
  const sinkLayer = Math.max(maxReached, 2)
  if (nodes.includes(sink)) {
    layer[sink] = Math.max(layer[sink] ?? sinkLayer, sinkLayer)
  }

  nodes.forEach((n) => {
    if (layer[n] === undefined) {
      layer[n] = Math.max(1, Math.floor(sinkLayer / 2))
    }
  })

  // Group nodes by layer
  const groups: Record<number, string[]> = {}
  nodes.forEach((n) => {
    const l = layer[n]
    if (!groups[l]) groups[l] = []
    groups[l].push(n)
  })

  const sortedLayers = Object.keys(groups).map(Number).sort((a, b) => a - b)
  const numLayers = Math.max(sortedLayers.length, 2)
  const padX = 65
  const usableW = SVG_W - padX * 2
  const usableH = SVG_H - 70

  sortedLayers.forEach((l, li) => {
    const colNodes = groups[l]
    const x = numLayers === 1 ? SVG_W / 2 : padX + (li / (sortedLayers.length - 1 || 1)) * usableW
    colNodes.forEach((n, ni) => {
      const y = 35 + ((ni + 1) / (colNodes.length + 1)) * usableH
      pos[n] = { x, y }
    })
  })

  return pos
}

function fmtNum(v: number): string {
  return Number.isInteger(v) ? String(v) : v.toFixed(1)
}

export default function NetworkFlowPage() {
  const location = useLocation()
  const initialPreset = FLOW_PRESETS[0].data

  const [graph, setGraph] = useState<Record<string, Record<string, number>>>(initialPreset.graph)
  const [source, setSource] = useState(initialPreset.source)
  const [sink, setSink] = useState(initialPreset.sink)
  const [algorithm, setAlgorithm] = useState<Algorithm>('edmonds-karp')
  const [viewMode, setViewMode] = useState<ViewMode>('flow')
  const [showMinCut, setShowMinCut] = useState(true)

  const [result, setResult] = useState<FlowResult | null>(null)
  const [status, setStatus] = useState<'idle' | 'running' | 'done' | 'error'>('idle')
  const [error, setError] = useState<string | null>(null)

  const [newEdge, setNewEdge] = useState({ from: '', to: '', capacity: '' })
  const [newNode, setNewNode] = useState('')
  const [saveName, setSaveName] = useState('')
  const [showSaveBar, setShowSaveBar] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  const [genNodes, setGenNodes] = useState(7)
  const [showGen, setShowGen] = useState(false)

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
  } = useTracePlayback(totalSteps, 1100)
  const curStep: TraceStep | null = trace[currentStep] || null

  const showToast = (msg: string) => {
    setToast(msg)
    setTimeout(() => setToast(null), 2600)
  }

  // Load graph passed from SavedGraphsPage or DashboardPage
  useEffect(() => {
    const state = location.state as { loadedGraph?: FlowSavedData; presetId?: string } | null
    if (state?.loadedGraph?.graph && Object.keys(state.loadedGraph.graph).length > 0) {
      applyGraphData(state.loadedGraph)
      showToast('Loaded saved flow network')
    } else if (state?.presetId) {
      const p = FLOW_PRESETS.find((x) => x.id === state.presetId)
      if (p) applyGraphData(p.data)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.state])

  const nodes = useMemo(() => getAllNodes(graph), [graph])

  // Keep source and sink valid when nodes change
  useEffect(() => {
    if (nodes.length >= 2) {
      if (!nodes.includes(source)) setSource(nodes[0])
      if (!nodes.includes(sink) || sink === source) {
        const alt = nodes.find((n) => n !== source)
        if (alt) setSink(alt)
      }
    }
  }, [nodes, source, sink])

  const autoPos = useMemo(
    () => computeLayeredLayout(graph, nodes, source, sink),
    [graph, nodes, source, sink]
  )

  const nodePos = useMemo(() => {
    const merged: Record<string, { x: number; y: number }> = {}
    nodes.forEach((n) => {
      merged[n] = customPos[n] || autoPos[n] || { x: SVG_W / 2, y: SVG_H / 2 }
    })
    return merged
  }, [nodes, customPos, autoPos])

  const applyGraphData = (data: FlowSavedData) => {
    setGraph(data.graph)
    setSource(data.source)
    setSink(data.sink)
    setCustomPos({})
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

  // Compute step-accurate flow & residual maps from curStep.residual_snapshot
  const { stepEdgeFlows, reverseResiduals, forwardResiduals } = useMemo(() => {
    const flows: Record<string, Record<string, number>> = {}
    const rev: { from: string; to: string; cap: number }[] = []
    const fwd: Record<string, Record<string, number>> = {}

    if (curStep?.residual_snapshot) {
      for (const e of curStep.residual_snapshot) {
        if (e.is_original_edge) {
          if (!flows[e.from]) flows[e.from] = {}
          if (!fwd[e.from]) fwd[e.from] = {}
          const f = Math.max(0, e.original_capacity - e.residual_capacity)
          flows[e.from][e.to] = f
          fwd[e.from][e.to] = e.residual_capacity
        } else if (e.residual_capacity > 1e-9) {
          rev.push({ from: e.from, to: e.to, cap: e.residual_capacity })
        }
      }
    }
    return { stepEdgeFlows: flows, reverseResiduals: rev, forwardResiduals: fwd }
  }, [curStep])

  const handleRun = async () => {
    if (nodes.length < 2) {
      setError('Add at least two nodes (Source and Sink).')
      setStatus('error')
      return
    }
    if (source === sink) {
      setError('Source and Sink must be different nodes.')
      setStatus('error')
      return
    }
    setStatus('running')
    setError(null)
    setResult(null)
    resetPlayback()
    try {
      const fns = {
        'ford-fulkerson': runFordFulkerson,
        'edmonds-karp': runEdmondsKarp,
      }
      const res = await fns[algorithm]({ graph, source, sink })
      setResult(res)
      setStatus('done')
      recordRecentRun({
        algo: res.algorithm,
        category: 'flow',
        time: new Date().toLocaleTimeString(),
        result: `Max Flow = ${res.max_flow}`,
      })
    } catch (e) {
      setError(getErrorMessage(e))
      setStatus('error')
    }
  }

  const addEdge = () => {
    const from = newEdge.from.trim()
    const to = newEdge.to.trim()
    const cap = parseFloat(newEdge.capacity)
    if (!from || !to) {
      setError('Please enter both From and To node names.')
      return
    }
    if (from === to) {
      setError('Self-loops are not allowed in flow networks.')
      return
    }
    if (isNaN(cap) || cap < 0) {
      setError('Capacity must be a non-negative number.')
      return
    }
    setError(null)
    setGraph((g) => ({
      ...g,
      [from]: { ...(g[from] || {}), [to]: cap },
      [to]: g[to] || {},
    }))
    setNewEdge({ from: '', to: '', capacity: '' })
    clearRunState()
  }

  const updateEdgeCapacity = (u: string, v: string, val: string) => {
    const cap = parseFloat(val)
    if (isNaN(cap) || cap < 0) return
    setGraph((g) => ({ ...g, [u]: { ...(g[u] || {}), [v]: cap } }))
    clearRunState()
  }

  const addNode = () => {
    const label = newNode.trim()
    if (!label) return
    if (nodes.includes(label)) {
      setError(`Node "${label}" already exists.`)
      return
    }
    setError(null)
    setGraph((g) => ({ ...g, [label]: g[label] || {} }))
    setNewNode('')
    clearRunState()
  }

  const deleteNode = (target: string) => {
    if (nodes.length <= 2) {
      setError('Keep at least 2 nodes in the graph.')
      return
    }
    setGraph((g) => {
      const next: Record<string, Record<string, number>> = {}
      for (const [u, nbrs] of Object.entries(g)) {
        if (u === target) continue
        const filtered: Record<string, number> = {}
        for (const [v, cap] of Object.entries(nbrs)) {
          if (v !== target) filtered[v] = cap
        }
        next[u] = filtered
      }
      return next
    })
    setCustomPos((p) => {
      const cp = { ...p }
      delete cp[target]
      return cp
    })
    clearRunState()
  }

  const handleSaveToLibrary = () => {
    const name = saveName.trim() || `Flow (${nodes.length} nodes)`
    saveGraphToLibrary(name, 'flow', { graph, source, sink })
    setSaveName('')
    setShowSaveBar(false)
    showToast(`Saved "${name}" to Library`)
  }

  // SVG Mouse Dragging
  const handleSvgMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!draggingNode || !svgRef.current) return
    const rect = svgRef.current.getBoundingClientRect()
    const scaleX = SVG_W / rect.width
    const scaleY = SVG_H / rect.height
    const x = Math.max(28, Math.min(SVG_W - 28, (e.clientX - rect.left) * scaleX))
    const y = Math.max(28, Math.min(SVG_H - 36, (e.clientY - rect.top) * scaleY))
    setCustomPos((p) => ({ ...p, [draggingNode]: { x, y } }))
  }

  const isComplete = curStep?.operation === 'complete'
  const minCutSet = new Set(
    isComplete && showMinCut && result?.min_cut?.cut_edges
      ? result.min_cut.cut_edges.map((e) => `${e.from}→${e.to}`)
      : []
  )
  const sourceSideSet = new Set(
    isComplete && showMinCut && result?.min_cut?.source_side ? result.min_cut.source_side : []
  )
  const hlEdges = new Set((curStep?.highlighted_edges || []).map((e) => `${e.from}→${e.to}`))
  const ns = curStep?.node_states || {}

  const nodeFill = (n: string) => {
    if (n === source) return '#16a34a'
    if (n === sink) return '#dc2626'
    if (ns[n] === 'path') return '#2563eb'
    if (ns[n] === 'active') return '#d97706'
    if (isComplete && showMinCut && sourceSideSet.size > 0) {
      return sourceSideSet.has(n) ? '#0d9488' : '#7c3aed'
    }
    return '#334155'
  }

  return (
    <div className="flex flex-col lg:flex-row gap-5 max-w-7xl mx-auto">
      {/* LEFT PANEL */}
      <div className="w-full lg:w-80 shrink-0 space-y-4">
        {/* Algorithm */}
        <div className="card p-4">
          <h3 className="text-sm font-semibold text-dark-200 mb-3">Algorithm</h3>
          <div className="space-y-2">
            {(Object.keys(ALGO_INFO) as Algorithm[]).map((a) => (
              <label
                key={a}
                className={`flex items-start gap-2.5 p-2.5 rounded-lg cursor-pointer border transition-colors ${
                  algorithm === a
                    ? 'border-primary-500 bg-primary-950/70'
                    : 'border-dark-700 hover:border-dark-600'
                }`}
              >
                <input
                  type="radio"
                  name="algo"
                  checked={algorithm === a}
                  onChange={() => {
                    setAlgorithm(a)
                    clearRunState()
                  }}
                  className="mt-1 accent-primary-500"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium text-dark-100">{ALGO_INFO[a].name}</span>
                    <code className="text-[11px] text-primary-400 font-mono">{ALGO_INFO[a].complexity}</code>
                  </div>
                  <div className="text-xs text-dark-400">{ALGO_INFO[a].desc}</div>
                </div>
              </label>
            ))}
          </div>
        </div>

        {/* Presets & Generator */}
        <div className="card p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-dark-200 flex items-center gap-1.5">
              <Sparkles size={14} className="text-primary-400" /> Presets & Tools
            </h3>
            <button
              onClick={() => setShowGen((s) => !s)}
              className="text-xs text-primary-400 hover:text-primary-300 flex items-center gap-1"
            >
              <Shuffle size={12} /> Random
            </button>
          </div>

          <select
            className="input-field text-xs"
            value=""
            onChange={(e) => {
              const found = FLOW_PRESETS.find((p) => p.id === e.target.value)
              if (found) applyGraphData(found.data)
            }}
          >
            <option value="" disabled>Load textbook preset…</option>
            {FLOW_PRESETS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} (Max = {p.expectedFlow})
              </option>
            ))}
          </select>

          {showGen && (
            <div className="bg-dark-800/90 border border-dark-700 rounded-lg p-3 space-y-2 animate-slide-in">
              <div className="flex items-center justify-between text-xs text-dark-300">
                <span>Nodes: {genNodes}</span>
                <input
                  type="range"
                  min={4}
                  max={12}
                  value={genNodes}
                  onChange={(e) => setGenNodes(+e.target.value)}
                  className="w-28 accent-primary-500"
                />
              </div>
              <button
                onClick={() => applyGraphData(generateRandomFlowGraph(genNodes, 0.5, 20))}
                className="btn-secondary w-full text-xs py-1.5 flex items-center justify-center gap-1.5"
              >
                <Shuffle size={12} /> Generate Layered Network
              </button>
            </div>
          )}
        </div>

        {/* Source & Sink */}
        <div className="card p-4">
          <h3 className="text-sm font-semibold text-dark-200 mb-2">Source & Sink</h3>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="label">Source</label>
              <select
                className="input-field text-xs"
                value={source}
                onChange={(e) => {
                  setSource(e.target.value)
                  clearRunState()
                }}
              >
                {nodes.map((n) => (
                  <option key={n} value={n}>{n}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Sink</label>
              <select
                className="input-field text-xs"
                value={sink}
                onChange={(e) => {
                  setSink(e.target.value)
                  clearRunState()
                }}
              >
                {nodes.map((n) => (
                  <option key={n} value={n}>{n}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Nodes & Edges Editor */}
        <div className="card p-4">
          <h3 className="text-sm font-semibold text-dark-200 mb-2">
            Edges ({Object.values(graph).reduce((acc, nb) => acc + Object.keys(nb).length, 0)})
          </h3>
          <div className="space-y-1 max-h-40 overflow-y-auto mb-3 pr-1">
            {Object.entries(graph).flatMap(([u, nbs]) =>
              Object.entries(nbs).map(([v, cap]) => (
                <div
                  key={`${u}-${v}`}
                  className="flex items-center justify-between text-xs bg-dark-800 px-2 py-1 rounded border border-dark-700/60"
                >
                  <span className="font-mono text-dark-200 truncate">
                    {u} → {v}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      min="0"
                      step="any"
                      value={cap}
                      onChange={(e) => updateEdgeCapacity(u, v, e.target.value)}
                      className="w-14 bg-dark-900 border border-dark-600 rounded px-1.5 py-0.5 text-right font-mono text-primary-300 focus:outline-none focus:border-primary-500"
                    />
                    <button
                      onClick={() => {
                        setGraph((g) => {
                          const ng = { ...g, [u]: { ...g[u] } }
                          delete ng[u][v]
                          return ng
                        })
                        clearRunState()
                      }}
                      className="text-red-400 hover:text-red-300 p-0.5"
                      title="Delete edge"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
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
              placeholder="Cap"
              type="number"
              min="0"
              step="any"
              value={newEdge.capacity}
              onChange={(e) => setNewEdge((p) => ({ ...p, capacity: e.target.value }))}
              onKeyDown={(e) => e.key === 'Enter' && addEdge()}
            />
          </div>
          <button
            onClick={addEdge}
            className="btn-secondary w-full text-xs py-1.5 flex items-center justify-center gap-1"
          >
            <Plus size={12} /> Add / Update Edge
          </button>

          {/* Nodes management */}
          <div className="mt-3 pt-3 border-t border-dark-700 space-y-2">
            <div className="flex flex-wrap gap-1">
              {nodes.map((n) => (
                <span
                  key={n}
                  className="inline-flex items-center gap-1 text-[11px] bg-dark-800 border border-dark-700 px-2 py-0.5 rounded-full text-dark-200"
                >
                  {n}
                  {nodes.length > 2 && (
                    <button
                      onClick={() => deleteNode(n)}
                      className="text-dark-500 hover:text-red-400"
                      title={`Remove ${n}`}
                    >
                      ×
                    </button>
                  )}
                </span>
              ))}
            </div>
            <div className="flex gap-1.5">
              <input
                className="input-field text-xs px-2.5 py-1.5"
                placeholder="New node name"
                value={newNode}
                onChange={(e) => setNewNode(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && addNode()}
              />
              <button onClick={addNode} className="btn-secondary px-2.5 py-1.5" title="Add Node">
                <Plus size={14} />
              </button>
            </div>
          </div>
        </div>

        {/* Run */}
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
            <>Run {ALGO_INFO[algorithm].name}</>
          )}
        </button>

        {/* Results summary */}
        {status === 'done' && result && (
          <div className="card p-4 border border-green-800/80 bg-green-950/20 animate-slide-in">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs uppercase tracking-wider text-green-400 font-semibold">
                Optimal Result
              </span>
              <span className="badge badge-green">{result.complexity}</span>
            </div>
            <div className="text-green-400 font-bold text-2xl mb-2">Max Flow = {result.max_flow}</div>
            <div className="text-xs text-dark-400 space-y-1">
              {Object.entries(result.operation_counts).map(([k, v]) => (
                <div key={k} className="flex justify-between">
                  <span className="capitalize">{k.replace(/_/g, ' ')}</span>
                  <span className="text-dark-200 font-mono">{v}</span>
                </div>
              ))}
            </div>
            {result.min_cut && (
              <div className="mt-3 pt-2 border-t border-dark-700/80 text-xs space-y-1">
                <div className="flex items-center justify-between text-yellow-400 font-medium">
                  <span className="flex items-center gap-1"><Scissors size={12} /> Min-Cut Capacity</span>
                  <span className="font-mono">{result.min_cut.cut_capacity}</span>
                </div>
                <div className="text-dark-400">
                  S-side: <span className="text-teal-300 font-mono">{result.min_cut.source_side.join(', ')}</span>
                </div>
                <div className="text-dark-400">
                  Cut edges:{' '}
                  <span className="text-red-300 font-mono">
                    {result.min_cut.cut_edges.map((e) => `${e.from}→${e.to}(${e.capacity})`).join(', ') || 'None'}
                  </span>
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

      {/* RIGHT PANEL */}
      <div className="flex-1 space-y-4 min-w-0">
        {/* Canvas Toolbar */}
        <div className="card px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 bg-dark-800 p-1 rounded-lg">
            <button
              onClick={() => setViewMode('flow')}
              className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                viewMode === 'flow' ? 'bg-primary-600 text-white' : 'text-dark-400 hover:text-dark-200'
              }`}
            >
              Flow View
            </button>
            <button
              onClick={() => setViewMode('residual')}
              className={`px-3 py-1 rounded-md text-xs font-medium transition-colors flex items-center gap-1 ${
                viewMode === 'residual' ? 'bg-purple-600 text-white' : 'text-dark-400 hover:text-dark-200'
              }`}
            >
              <Layers size={12} /> Residual Graph
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isComplete && (
              <button
                onClick={() => setShowMinCut((m) => !m)}
                className={`text-xs px-2.5 py-1.5 rounded-lg border flex items-center gap-1 transition-colors ${
                  showMinCut
                    ? 'bg-red-950/70 border-red-700 text-red-300'
                    : 'bg-dark-800 border-dark-700 text-dark-400'
                }`}
              >
                <Scissors size={12} /> Min-Cut
              </button>
            )}
            <button
              onClick={() => setCustomPos({})}
              className="btn-ghost text-xs py-1.5 px-2.5 flex items-center gap-1"
              title="Reset node positions"
            >
              <RefreshCw size={12} /> Auto Layout
            </button>
            <button
              onClick={() => setShowSaveBar((s) => !s)}
              className="btn-ghost text-xs py-1.5 px-2.5 flex items-center gap-1"
            >
              <Save size={12} /> Save
            </button>
            <button
              onClick={() => downloadJson('smartflow-network.json', { graph, source, sink })}
              className="btn-ghost text-xs py-1.5 px-2.5 flex items-center gap-1"
              title="Export JSON"
            >
              <Download size={12} /> JSON
            </button>
            <button
              onClick={() => downloadSvgElement(svgRef.current, 'smartflow-network.svg')}
              className="btn-ghost text-xs py-1.5 px-2.5 flex items-center gap-1"
              title="Export SVG"
            >
              <ImageIcon size={12} /> SVG
            </button>
          </div>
        </div>

        {/* Save Bar */}
        {showSaveBar && (
          <div className="card p-3 border border-primary-800 flex items-center gap-2 animate-slide-in">
            <input
              className="input-field text-xs"
              placeholder="Graph name (e.g. Lab Demo Network)"
              value={saveName}
              onChange={(e) => setSaveName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSaveToLibrary()}
            />
            <button onClick={handleSaveToLibrary} className="btn-primary text-xs px-3 py-2 shrink-0">
              Save to Library
            </button>
          </div>
        )}

        {toast && (
          <div className="card px-4 py-2 border border-green-700 bg-green-950/60 text-green-300 text-xs flex items-center gap-2 animate-slide-in">
            <Check size={14} /> {toast}
          </div>
        )}

        {/* SVG Graph */}
        <div className="card p-2 relative">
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
              <pattern id="flow-grid" width="24" height="24" patternUnits="userSpaceOnUse">
                <circle cx="1" cy="1" r="0.8" fill="#1e293b" />
              </pattern>
              {[
                ['arrow', '#64748b'],
                ['arrow-hl', '#f59e0b'],
                ['arrow-fl', '#22c55e'],
                ['arrow-rev', '#a855f7'],
                ['arrow-cut', '#ef4444'],
              ].map(([id, color]) => (
                <marker key={id} id={id} markerWidth="8" markerHeight="8" refX="7" refY="3" orient="auto">
                  <path d="M0,0 L0,6 L8,3 z" fill={color} />
                </marker>
              ))}
            </defs>

            <rect width={SVG_W} height={SVG_H} fill="url(#flow-grid)" />

            {/* Original edges */}
            {Object.entries(graph).flatMap(([u, nbs]) =>
              Object.entries(nbs).map(([v, cap]) => {
                if (u === v || !nodePos[u] || !nodePos[v]) return null
                const key = `${u}→${v}`
                const hl = hlEdges.has(key)
                const isCut = minCutSet.has(key)
                const fl = curStep ? stepEdgeFlows[u]?.[v] ?? 0 : 0
                const rem = curStep ? forwardResiduals[u]?.[v] ?? cap : cap
                const hasReverse = Boolean(graph[v]?.[u] !== undefined)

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
                const curve = hasReverse ? 22 : 12
                const ox = -ny * curve
                const oy = nx * curve
                const mx = (sx + ex) / 2 + ox
                const my = (sy + ey) / 2 + oy

                let col = '#475569'
                let mid = 'url(#arrow)'
                let sw = 1.75
                if (isCut) {
                  col = '#ef4444'
                  mid = 'url(#arrow-cut)'
                  sw = 3
                } else if (hl) {
                  col = '#f59e0b'
                  mid = 'url(#arrow-hl)'
                  sw = 3.2
                } else if (viewMode === 'flow' && fl > 0) {
                  col = '#22c55e'
                  mid = 'url(#arrow-fl)'
                  sw = 2.5
                }

                const labelText =
                  viewMode === 'residual'
                    ? `${fmtNum(rem)}`
                    : curStep
                    ? `${fmtNum(fl)}/${fmtNum(cap)}`
                    : `${fmtNum(cap)}`

                return (
                  <g key={key}>
                    <path
                      d={`M${sx},${sy} Q${mx},${my} ${ex},${ey}`}
                      fill="none"
                      stroke={col}
                      strokeWidth={sw}
                      strokeDasharray={isCut ? '6,4' : undefined}
                      markerEnd={mid}
                    />
                    <rect
                      x={mx - 20}
                      y={my - 14}
                      width={40}
                      height={16}
                      rx={4}
                      fill="#020617"
                      fillOpacity={0.85}
                    />
                    <text
                      x={mx}
                      y={my - 3}
                      textAnchor="middle"
                      fill={isCut ? '#fca5a5' : hl ? '#fbbf24' : fl > 0 ? '#4ade80' : '#cbd5e1'}
                      fontSize="10"
                      fontFamily="monospace"
                      fontWeight="600"
                    >
                      {labelText}
                    </text>
                  </g>
                )
              })
            )}

            {/* Reverse residual edges in Residual View */}
            {viewMode === 'residual' &&
              reverseResiduals.map(({ from: u, to: v, cap }) => {
                if (!nodePos[u] || !nodePos[v]) return null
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
                const ox = -ny * 26
                const oy = nx * 26
                const mx = (sx + ex) / 2 + ox
                const my = (sy + ey) / 2 + oy

                return (
                  <g key={`rev-${u}→${v}`}>
                    <path
                      d={`M${sx},${sy} Q${mx},${my} ${ex},${ey}`}
                      fill="none"
                      stroke="#a855f7"
                      strokeWidth={1.8}
                      strokeDasharray="5,3"
                      markerEnd="url(#arrow-rev)"
                    />
                    <text
                      x={mx}
                      y={my - 4}
                      textAnchor="middle"
                      fill="#d8b4fe"
                      fontSize="10"
                      fontFamily="monospace"
                    >
                      +{fmtNum(cap)}
                    </text>
                  </g>
                )
              })}

            {/* Nodes */}
            {nodes.map((n) => {
              const p = nodePos[n]
              if (!p) return null
              const levelVal = curStep?.level_graph?.[n]
              return (
                <g
                  key={n}
                  style={{ cursor: 'grab' }}
                  onMouseDown={() => setDraggingNode(n)}
                >
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r={22}
                    fill={nodeFill(n)}
                    stroke={draggingNode === n ? '#60a5fa' : '#0f172a'}
                    strokeWidth={draggingNode === n ? 3 : 2.5}
                  />
                  <text
                    x={p.x}
                    y={p.y + 4}
                    textAnchor="middle"
                    fill="white"
                    fontSize="12"
                    fontWeight="700"
                    fontFamily="sans-serif"
                  >
                    {n.length > 5 ? n.slice(0, 5) : n}
                  </text>
                  {levelVal !== undefined && (
                    <g transform={`translate(${p.x + 15}, ${p.y - 18})`}>
                      <rect x={-11} y={-8} width={22} height={14} rx={4} fill="#1e3a8a" stroke="#3b82f6" strokeWidth={1} />
                      <text x={0} y={2} textAnchor="middle" fill="#93c5fd" fontSize="9" fontFamily="monospace">
                        L{levelVal}
                      </text>
                    </g>
                  )}
                </g>
              )
            })}

            {/* Legend */}
            <g transform={`translate(12, ${SVG_H - 14})`}>
              <circle cx={6} cy={0} r={5} fill="#16a34a" />
              <text x={15} y={3.5} fill="#94a3b8" fontSize="10">Source</text>
              <circle cx={66} cy={0} r={5} fill="#dc2626" />
              <text x={75} y={3.5} fill="#94a3b8" fontSize="10">Sink</text>
              <circle cx={114} cy={0} r={5} fill="#2563eb" />
              <text x={123} y={3.5} fill="#94a3b8" fontSize="10">Path</text>
              <line x1={160} y1={0} x2={182} y2={0} stroke="#f59e0b" strokeWidth={2.5} />
              <text x={186} y={3.5} fill="#94a3b8" fontSize="10">Augmenting</text>
              <line x1={258} y1={0} x2={280} y2={0} stroke="#22c55e" strokeWidth={2.5} />
              <text x={284} y={3.5} fill="#94a3b8" fontSize="10">Flow &gt; 0</text>
              {viewMode === 'residual' && (
                <>
                  <line x1={340} y1={0} x2={362} y2={0} stroke="#a855f7" strokeWidth={2} strokeDasharray="4,2" />
                  <text x={366} y={3.5} fill="#d8b4fe" fontSize="10">Reverse Residual</text>
                </>
              )}
              <text x={SVG_W - 24} y={3.5} textAnchor="end" fill="#64748b" fontSize="10">
                Drag nodes to rearrange
              </text>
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
            showSpeedLabel
            renderBadges={() =>
              curStep ? (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="badge badge-blue uppercase text-[11px]">{curStep.operation}</span>
                  {(curStep.bottleneck ?? 0) > 0 && (
                    <span className="badge badge-yellow">Bottleneck: {curStep.bottleneck}</span>
                  )}
                  {curStep.current_flow !== undefined && (
                    <span className="badge badge-green">Flow: {curStep.current_flow}</span>
                  )}
                </div>
              ) : null
            }
          />
        )}

        {/* Execution Trace & Live Pseudocode */}
        {result && (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            <ExecutionTraceList
              trace={trace}
              currentStep={currentStep}
              onSelectStep={jumpToStep}
            />
            <PseudocodePanel algorithmId={algorithm} activeOperation={curStep?.operation} />
          </div>
        )}
      </div>
    </div>
  )
}
