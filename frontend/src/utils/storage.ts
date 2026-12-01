import type { SavedGraph } from '../types'

export const SAVED_GRAPHS_KEY = 'smartflow_saved_graphs'
export const RECENT_RUNS_KEY = 'smartflow_recent_runs'

export interface RecentRun {
  algo: string
  category?: 'flow' | 'matching' | 'graph' | 'benchmark'
  time: string
  result: string
}

export interface FlowSavedData {
  graph: Record<string, Record<string, number>>
  source: string
  sink: string
}

export interface MatchingSavedData {
  left_nodes: string[]
  right_nodes: string[]
  edges: [string, string][]
}

export interface GraphSavedData {
  graph: Record<string, Record<string, number>>
  start: string
}

export function loadSavedGraphs(): SavedGraph[] {
  try {
    const raw = localStorage.getItem(SAVED_GRAPHS_KEY)
    const parsed: SavedGraph[] = raw ? JSON.parse(raw) : []
    // Filter out any legacy out-of-syllabus entries
    return parsed.filter(
      (g) => g.type === 'flow' || g.type === 'matching' || g.type === 'graph'
    )
  } catch {
    return []
  }
}

export function persistSavedGraphs(graphs: SavedGraph[]): void {
  localStorage.setItem(SAVED_GRAPHS_KEY, JSON.stringify(graphs))
}

export function saveGraphToLibrary(
  name: string,
  type: 'flow' | 'matching' | 'graph',
  data: FlowSavedData | MatchingSavedData | GraphSavedData
): SavedGraph {
  const existing = loadSavedGraphs()
  const now = new Date().toISOString()
  const entry: SavedGraph = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: name.trim(),
    type,
    data,
    createdAt: now,
    updatedAt: now,
  }
  persistSavedGraphs([entry, ...existing])
  return entry
}

export function loadRecentRuns(): RecentRun[] {
  try {
    const raw = localStorage.getItem(RECENT_RUNS_KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

export function recordRecentRun(run: RecentRun): void {
  try {
    const runs = loadRecentRuns()
    runs.unshift(run)
    localStorage.setItem(RECENT_RUNS_KEY, JSON.stringify(runs.slice(0, 15)))
  } catch {
    // ignore storage quota errors
  }
}

export function clearRecentRuns(): void {
  localStorage.removeItem(RECENT_RUNS_KEY)
}

export function downloadJson(filename: string, payload: unknown): void {
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

export function downloadSvgElement(svgEl: SVGSVGElement | null, filename: string): void {
  if (!svgEl) return
  const serializer = new XMLSerializer()
  const source = serializer.serializeToString(svgEl)
  const blob = new Blob([source], { type: 'image/svg+xml;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}
