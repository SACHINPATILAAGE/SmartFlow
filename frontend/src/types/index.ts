// API Types for SmartFlow (VIT DAA Syllabus-Aligned)

export interface GraphData {
  [node: string]: { [neighbor: string]: number }
}

export interface TraceStep {
  step: number
  operation: string
  description: string
  current_flow?: number
  augmenting_path?: string[]
  bottleneck?: number
  residual_snapshot?: ResidualEdge[]
  highlighted_edges?: { from: string; to: string }[]
  node_states?: { [node: string]: string }
  level_graph?: { [node: string]: number }
  bfs_layers?: string[] | { [node: string]: number | null }
  phase?: number
  // Matching specific
  current_matching?: { [key: string]: string }
  matching_size?: number
  active_path?: string[]
  active_node?: string | null
  edge_states?: EdgeState[]
}

export interface ResidualEdge {
  from: string
  to: string
  residual_capacity: number
  is_original_edge: boolean
  original_capacity: number
}

export interface EdgeState {
  from: string
  to: string
  state: 'matched' | 'unmatched'
}

export interface MinCutInfo {
  source_side: string[]
  sink_side: string[]
  cut_edges: { from: string; to: string; capacity: number }[]
  cut_capacity: number
}

export interface FlowResult {
  max_flow: number
  edge_flows: { [from: string]: { [to: string]: number } }
  residual_graph: { [from: string]: { [to: string]: number } }
  min_cut: MinCutInfo
  execution_trace: TraceStep[]
  operation_counts: { [key: string]: number }
  algorithm: string
  complexity: string
}

export interface MatchingResult {
  matching: { [left: string]: string }
  matching_pairs: [string, string][]
  matching_size: number
  unmatched_left: string[]
  unmatched_right: string[]
  execution_trace: TraceStep[]
  operation_counts: { [key: string]: number }
  algorithm: string
  complexity: string
}

export interface GraphAlgoTraceStep {
  step: number
  operation: string
  description: string
  visited_order: string[]
  frontier: string[]
  active_node: string | null
  highlighted_edges: { from: string; to: string }[]
  node_states: { [node: string]: string }
  distances: { [node: string]: number | null }
}

export interface GraphAlgoResult {
  algorithm: string
  unit: string
  complexity: string
  order: string[]
  total_cost: number | null
  distances: { [node: string]: number | null }
  result_edges: { from: string; to: string; weight?: number }[]
  execution_trace: GraphAlgoTraceStep[]
  operation_counts: { [key: string]: number }
}

export interface BenchmarkResult {
  algorithm: string
  complexity: string
  max_flow_or_matching: number
  mean_time_ms: number
  min_time_ms: number
  max_time_ms: number
  operation_counts: { [key: string]: number }
  correct: boolean
}

export interface BenchmarkResponse {
  results: BenchmarkResult[]
  note: string
  graph_nodes: number
  graph_edges: number
}

export interface AlgorithmInfo {
  id: string
  name: string
  category: string
  syllabus_unit: string
  description: string
  complexity: string
  space_complexity: string
}

export interface SavedGraph {
  id: string
  name: string
  type: 'flow' | 'matching' | 'graph'
  data: unknown
  createdAt: string
  updatedAt: string
}

export type AlgorithmStatus = 'idle' | 'running' | 'done' | 'error'
