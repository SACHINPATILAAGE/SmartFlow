import axios from 'axios'
import type {
  FlowResult,
  MatchingResult,
  GraphAlgoResult,
  BenchmarkResponse,
  AlgorithmInfo,
} from '../types'

const API_BASE = import.meta.env.VITE_API_URL || '/api'

const api = axios.create({
  baseURL: API_BASE,
  timeout: 30000,
  headers: { 'Content-Type': 'application/json' },
})

// ── General ──────────────────────────────────────────────────────────────────

export async function checkHealth(): Promise<{ status: string; version: string; message: string }> {
  const res = await api.get('/health')
  return res.data
}

export async function getAlgorithms(): Promise<AlgorithmInfo[]> {
  const res = await api.get('/algorithms')
  return res.data.algorithms
}

// ── Network Flow (Unit-V) ────────────────────────────────────────────────────

export interface FlowRequest {
  graph: { [from: string]: { [to: string]: number } }
  source: string
  sink: string
}

export async function runFordFulkerson(req: FlowRequest): Promise<FlowResult> {
  const res = await api.post('/flow/ford-fulkerson', req)
  return res.data
}

export async function runEdmondsKarp(req: FlowRequest): Promise<FlowResult> {
  const res = await api.post('/flow/edmonds-karp', req)
  return res.data
}

// ── Bipartite Matching (Unit-V & Project Topic #8) ───────────────────────────

export interface MatchingRequest {
  left_nodes: string[]
  right_nodes: string[]
  edges: [string, string][]
}

export async function runMaxFlowMatching(req: MatchingRequest): Promise<MatchingResult> {
  const res = await api.post('/matching/max-flow', req)
  return res.data
}

export async function runKuhn(req: MatchingRequest): Promise<MatchingResult> {
  const res = await api.post('/matching/kuhn', req)
  return res.data
}

// ── Unit-I & Unit-IV Graph Algorithms ────────────────────────────────────────

export interface GraphAlgoRequest {
  graph: { [from: string]: { [to: string]: number } }
  start?: string
}

export async function runBfs(req: GraphAlgoRequest): Promise<GraphAlgoResult> {
  const res = await api.post('/graph/bfs', req)
  return res.data
}

export async function runDfs(req: GraphAlgoRequest): Promise<GraphAlgoResult> {
  const res = await api.post('/graph/dfs', req)
  return res.data
}

export async function runTopologicalSort(req: GraphAlgoRequest): Promise<GraphAlgoResult> {
  const res = await api.post('/graph/topological-sort', req)
  return res.data
}

export async function runDijkstra(req: GraphAlgoRequest): Promise<GraphAlgoResult> {
  const res = await api.post('/graph/dijkstra', req)
  return res.data
}

export async function runKruskal(req: GraphAlgoRequest): Promise<GraphAlgoResult> {
  const res = await api.post('/graph/kruskal', req)
  return res.data
}

// ── Benchmarks ───────────────────────────────────────────────────────────────

export async function benchmarkFlow(
  graph: { [from: string]: { [to: string]: number } },
  source: string,
  sink: string,
  repeat = 5
): Promise<BenchmarkResponse> {
  const res = await api.post('/benchmark/flow', { graph, source, sink, repeat })
  return res.data
}

export async function benchmarkMatching(
  left_nodes: string[],
  right_nodes: string[],
  edges: [string, string][],
  repeat = 5
): Promise<BenchmarkResponse> {
  const res = await api.post('/benchmark/matching', { left_nodes, right_nodes, edges, repeat })
  return res.data
}

// ── Error helper ─────────────────────────────────────────────────────────────

export function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    if (error.response?.data?.detail) {
      const detail = error.response.data.detail
      if (typeof detail === 'string') return detail
      if (Array.isArray(detail)) {
        return detail.map((d: { msg?: string }) => d.msg || JSON.stringify(d)).join('; ')
      }
    }
    if (error.code === 'ECONNREFUSED' || error.code === 'ERR_NETWORK') {
      return 'Cannot connect to backend. Please start the FastAPI server on port 8000.'
    }
    return error.message
  }
  if (error instanceof Error) return error.message
  return 'Unknown error occurred.'
}
