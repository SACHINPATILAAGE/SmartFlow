import React, { useState } from 'react'
import {
  Loader2, CheckCircle2, XCircle, BarChart3, Info, Trophy,
  Shuffle, TrendingUp, Layers
} from 'lucide-react'
import {
  BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer
} from 'recharts'
import { benchmarkFlow, benchmarkMatching, getErrorMessage } from '../services/api'
import type { BenchmarkResponse } from '../types'
import {
  FLOW_PRESETS, MATCHING_PRESETS,
  generateRandomFlowGraph, generateRandomBipartite
} from '../utils/presets'
import { loadSavedGraphs, recordRecentRun, type FlowSavedData, type MatchingSavedData } from '../utils/storage'

type Mode = 'flow' | 'matching'
type SourceKind = 'preset' | 'random' | 'saved'

export default function ComparisonPage() {
  const [mode, setMode] = useState<Mode>('flow')
  const [sourceKind, setSourceKind] = useState<SourceKind>('preset')
  const [presetId, setPresetId] = useState(FLOW_PRESETS[0].id)
  const [randomSize, setRandomSize] = useState(10)
  const [repeat, setRepeat] = useState(5)

  const [result, setResult] = useState<BenchmarkResponse | null>(null)
  const [status, setStatus] = useState<'idle' | 'running' | 'done' | 'error'>('idle')
  const [error, setError] = useState<string | null>(null)

  const [scalingData, setScalingData] = useState<Record<string, number | string>[]>([])
  const [scalingRunning, setScalingRunning] = useState(false)

  const savedGraphs = loadSavedGraphs().filter((g) => g.type === mode)
  const [savedId, setSavedId] = useState<string>('')

  const handleModeSwitch = (m: Mode) => {
    setMode(m)
    setPresetId(m === 'flow' ? FLOW_PRESETS[0].id : MATCHING_PRESETS[0].id)
    setResult(null)
    setScalingData([])
    setStatus('idle')
    setError(null)
    setSavedId('')
  }

  const run = async () => {
    setStatus('running')
    setError(null)
    setResult(null)
    try {
      let res: BenchmarkResponse
      if (mode === 'flow') {
        let data: FlowSavedData
        if (sourceKind === 'random') {
          data = generateRandomFlowGraph(randomSize, 0.55, 25)
        } else if (sourceKind === 'saved') {
          const found = savedGraphs.find((g) => g.id === (savedId || savedGraphs[0]?.id))
          if (!found) throw new Error('No saved flow network found in Library.')
          data = found.data as FlowSavedData
        } else {
          data = (FLOW_PRESETS.find((p) => p.id === presetId) || FLOW_PRESETS[0]).data
        }
        res = await benchmarkFlow(data.graph, data.source, data.sink, repeat)
      } else {
        let data: MatchingSavedData
        if (sourceKind === 'random') {
          data = generateRandomBipartite(randomSize, randomSize, 0.45)
        } else if (sourceKind === 'saved') {
          const found = savedGraphs.find((g) => g.id === (savedId || savedGraphs[0]?.id))
          if (!found) throw new Error('No saved bipartite graph found in Library.')
          data = found.data as MatchingSavedData
        } else {
          data = (MATCHING_PRESETS.find((p) => p.id === presetId) || MATCHING_PRESETS[0]).data
        }
        res = await benchmarkMatching(data.left_nodes, data.right_nodes, data.edges, repeat)
      }
      setResult(res)
      setStatus('done')
      recordRecentRun({
        algo: `${mode === 'flow' ? 'Flow' : 'Matching'} Benchmark (${res.graph_nodes}V, ${res.graph_edges}E)`,
        category: 'benchmark',
        time: new Date().toLocaleTimeString(),
        result: `${res.results.length} algorithms`,
      })
    } catch (e) {
      setError(getErrorMessage(e))
      setStatus('error')
    }
  }

  const runScalabilitySweep = async () => {
    setScalingRunning(true)
    setError(null)
    try {
      const points: Record<string, number | string>[] = []
      if (mode === 'flow') {
        for (const n of [6, 9, 12, 15, 18]) {
          const g = generateRandomFlowGraph(n, 0.55, 25)
          const r = await benchmarkFlow(g.graph, g.source, g.sink, 3)
          const row: Record<string, number | string> = { size: `${n}V` }
          r.results.forEach((item) => {
            row[item.algorithm] = +item.mean_time_ms.toFixed(4)
          })
          points.push(row)
        }
      } else {
        for (const n of [4, 6, 8, 10]) {
          const g = generateRandomBipartite(n, n, 0.5)
          const r = await benchmarkMatching(g.left_nodes, g.right_nodes, g.edges, 3)
          const row: Record<string, number | string> = { size: `${n}×${n}` }
          r.results.forEach((item) => {
            row[item.algorithm] = +item.mean_time_ms.toFixed(4)
          })
          points.push(row)
        }
      }
      setScalingData(points)
    } catch (e) {
      setError(getErrorMessage(e))
    } finally {
      setScalingRunning(false)
    }
  }

  const chartData =
    result?.results.map((r) => ({
      name: r.algorithm.replace(/\s*\(.*?\)/g, ''),
      'Avg ms': +r.mean_time_ms.toFixed(4),
      'Min ms': +r.min_time_ms.toFixed(4),
    })) || []

  const fastest =
    result?.results
      .filter((r) => r.correct && r.mean_time_ms >= 0)
      .sort((a, b) => a.mean_time_ms - b.mean_time_ms)[0] || null

  const scalingKeys =
    scalingData.length > 0 ? Object.keys(scalingData[0]).filter((k) => k !== 'size') : []
  const LINE_COLORS = ['#3b82f6', '#22c55e', '#a855f7']

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Mode Switch */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2 p-1 bg-dark-800 rounded-xl w-fit border border-dark-700">
          {(['flow', 'matching'] as Mode[]).map((m) => (
            <button
              key={m}
              onClick={() => handleModeSwitch(m)}
              className={`px-5 py-2 rounded-lg text-sm font-medium transition-colors ${
                mode === m ? 'bg-primary-600 text-white shadow' : 'text-dark-400 hover:text-dark-200'
              }`}
            >
              {m === 'flow' ? 'Max Flow Algorithms' : 'Bipartite Matching Algorithms'}
            </button>
          ))}
        </div>

        <button
          onClick={runScalabilitySweep}
          disabled={scalingRunning}
          className="btn-secondary text-xs py-2 px-4 flex items-center gap-2 border-purple-700/60"
        >
          {scalingRunning ? (
            <><Loader2 size={14} className="animate-spin" /> Running Sweep…</>
          ) : (
            <><TrendingUp size={14} className="text-purple-400" /> Run Scalability Sweep</>
          )}
        </button>
      </div>

      {/* Config */}
      <div className="card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-semibold text-white">Benchmark Configuration</h3>
          <div className="flex gap-1.5 bg-dark-800 p-1 rounded-lg text-xs">
            {([
              ['preset', 'Preset'],
              ['random', 'Random Graph'],
              ['saved', `Library (${savedGraphs.length})`],
            ] as [SourceKind, string][]).map(([k, label]) => (
              <button
                key={k}
                onClick={() => setSourceKind(k)}
                className={`px-3 py-1 rounded-md transition-colors ${
                  sourceKind === k ? 'bg-dark-600 text-white' : 'text-dark-400 hover:text-dark-200'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="label">
              {sourceKind === 'preset'
                ? 'Select Preset'
                : sourceKind === 'random'
                ? mode === 'flow'
                  ? `Random Nodes (${randomSize})`
                  : `Partition Size (${randomSize}×${randomSize})`
                : 'Select Saved Graph'}
            </label>

            {sourceKind === 'preset' && (
              <select
                className="input-field"
                value={presetId}
                onChange={(e) => setPresetId(e.target.value)}
              >
                {(mode === 'flow' ? FLOW_PRESETS : MATCHING_PRESETS).map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            )}

            {sourceKind === 'random' && (
              <div className="flex items-center gap-3 bg-dark-800 border border-dark-600 rounded-lg px-3 py-2">
                <Shuffle size={14} className="text-primary-400 shrink-0" />
                <input
                  type="range"
                  min={mode === 'flow' ? 5 : 3}
                  max={mode === 'flow' ? 18 : 10}
                  value={randomSize}
                  onChange={(e) => setRandomSize(+e.target.value)}
                  className="flex-1 accent-primary-500"
                />
                <span className="text-xs font-mono text-dark-200">{randomSize}</span>
              </div>
            )}

            {sourceKind === 'saved' && (
              <select
                className="input-field"
                value={savedId || savedGraphs[0]?.id || ''}
                onChange={(e) => setSavedId(e.target.value)}
              >
                {savedGraphs.length === 0 ? (
                  <option value="">No saved {mode} graphs</option>
                ) : (
                  savedGraphs.map((g) => (
                    <option key={g.id} value={g.id}>{g.name}</option>
                  ))
                )}
              </select>
            )}
          </div>

          <div>
            <label className="label">Repeat Runs (1–20)</label>
            <input
              type="number"
              min={1}
              max={20}
              className="input-field"
              value={repeat}
              onChange={(e) => setRepeat(Math.max(1, Math.min(20, +e.target.value || 1)))}
            />
          </div>

          <div className="flex items-end">
            <button
              onClick={run}
              disabled={status === 'running'}
              className="btn-primary w-full flex items-center justify-center gap-2 py-2.5"
            >
              {status === 'running' ? (
                <><Loader2 size={16} className="animate-spin" /> Running…</>
              ) : (
                <><BarChart3 size={16} /> Run Benchmark</>
              )}
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="card p-4 border border-red-800 bg-red-950/30 text-red-300 text-sm">
          {error}
        </div>
      )}

      {/* Results */}
      {status === 'done' && result && (
        <>
          {fastest && (
            <div className="card p-4 border border-emerald-700/70 bg-emerald-950/20 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-600/20 border border-emerald-600/40 flex items-center justify-center">
                  <Trophy size={18} className="text-emerald-400" />
                </div>
                <div>
                  <div className="text-xs text-emerald-400 font-semibold uppercase tracking-wider">
                    Fastest on This Input ({result.graph_nodes} nodes, {result.graph_edges} edges)
                  </div>
                  <div className="text-base font-bold text-white">
                    {fastest.algorithm} — {fastest.mean_time_ms.toFixed(4)} ms avg
                  </div>
                </div>
              </div>
              <span className="badge badge-green">Result = {fastest.max_flow_or_matching} (Verified)</span>
            </div>
          )}

          <div className="card p-5">
            <h3 className="section-title">Detailed Results & Operation Counts</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-dark-700">
                    {['Algorithm', 'Complexity', 'Result', 'Avg Time', 'Min Time', 'Max Time', 'Operations', 'Valid'].map(
                      (h) => (
                        <th key={h} className="text-left py-2 px-2 text-xs text-dark-400 font-medium whitespace-nowrap">
                          {h}
                        </th>
                      )
                    )}
                  </tr>
                </thead>
                <tbody>
                  {result.results.map((r, i) => (
                    <tr key={i} className="border-b border-dark-800 hover:bg-dark-800/60">
                      <td className="py-3 px-2 font-medium text-dark-100 text-xs">{r.algorithm}</td>
                      <td className="py-3 px-2 font-mono text-primary-400 text-xs">{r.complexity}</td>
                      <td className="py-3 px-2 text-green-400 font-mono text-xs">{r.max_flow_or_matching}</td>
                      <td className="py-3 px-2 font-mono text-dark-200 text-xs">{r.mean_time_ms.toFixed(4)} ms</td>
                      <td className="py-3 px-2 font-mono text-dark-400 text-xs">{r.min_time_ms.toFixed(4)} ms</td>
                      <td className="py-3 px-2 font-mono text-dark-400 text-xs">{r.max_time_ms.toFixed(4)} ms</td>
                      <td className="py-3 px-2 text-[11px] text-dark-300 font-mono">
                        {Object.entries(r.operation_counts)
                          .map(([k, v]) => `${k.replace(/_/g, ' ')}: ${v}`)
                          .join(' · ')}
                      </td>
                      <td className="py-3 px-2">
                        {r.correct ? (
                          <CheckCircle2 size={15} className="text-green-400" />
                        ) : (
                          <XCircle size={15} className="text-red-400" />
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="card p-5">
            <h3 className="section-title">Execution Time Chart (ms)</h3>
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={chartData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={{ stroke: '#334155' }} />
                <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={{ stroke: '#334155' }} />
                <Tooltip
                  contentStyle={{
                    background: '#0f172a',
                    border: '1px solid #334155',
                    borderRadius: '8px',
                    color: '#e2e8f0',
                  }}
                  formatter={(v: unknown) => [`${v} ms`]}
                />
                <Legend wrapperStyle={{ color: '#94a3b8', fontSize: 12 }} />
                <Bar dataKey="Avg ms" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Min ms" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
            <div className="mt-3 bg-dark-800 rounded-lg p-3 text-xs text-dark-400 flex gap-2">
              <Info size={12} className="text-yellow-500 mt-0.5 shrink-0" />
              <span>{result.note}</span>
            </div>
          </div>
        </>
      )}

      {/* Scalability Sweep Chart */}
      {scalingData.length > 0 && (
        <div className="card p-5 border border-purple-800/60 animate-slide-in">
          <div className="flex items-center gap-2 mb-4">
            <Layers size={16} className="text-purple-400" />
            <h3 className="text-base font-semibold text-white">
              Scalability Sweep — Runtime vs Input Size
            </h3>
          </div>
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={scalingData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="size" tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={{ stroke: '#334155' }} />
              <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={{ stroke: '#334155' }} />
              <Tooltip
                contentStyle={{
                  background: '#0f172a',
                  border: '1px solid #334155',
                  borderRadius: '8px',
                  color: '#e2e8f0',
                }}
                formatter={(v: unknown) => [`${v} ms`]}
              />
              <Legend wrapperStyle={{ color: '#94a3b8', fontSize: 12 }} />
              {scalingKeys.map((key, idx) => (
                <Line
                  key={key}
                  type="monotone"
                  dataKey={key}
                  stroke={LINE_COLORS[idx % LINE_COLORS.length]}
                  strokeWidth={2.5}
                  dot={{ r: 4 }}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  )
}
