export interface PseudocodeSpec {
  title: string
  unit: string
  lines: string[]
  /** Maps backend execution_trace `operation` names to 0-based line indices. */
  opLines: Record<string, number[]>
}

export const PSEUDOCODE_MAP: Record<string, PseudocodeSpec> = {
  'ford-fulkerson': {
    title: 'Ford–Fulkerson (DFS)',
    unit: 'Unit-V',
    lines: [
      'function FordFulkerson(G, s, t):',
      '  max_flow ← 0; build residual network R',
      '  while DFS finds augmenting path P (s → t) in R:',
      '    bottleneck ← min residual capacity on P',
      '    for each edge (u, v) in P:',
      '      R[u][v] -= bottleneck; R[v][u] += bottleneck',
      '    max_flow += bottleneck',
      '  return max_flow, MinCut(R, s)',
    ],
    opLines: {
      initialize: [1],
      path_found: [2, 3],
      update_residual: [4, 5, 6],
      complete: [7],
    },
  },
  'edmonds-karp': {
    title: 'Edmonds–Karp (BFS)',
    unit: 'Unit-V + I',
    lines: [
      'function EdmondsKarp(G, s, t):',
      '  max_flow ← 0; build residual network R',
      '  while BFS finds shortest path P (s → t) in R:',
      '    bottleneck ← min residual capacity on P',
      '    for each edge (u, v) in P:',
      '      R[u][v] -= bottleneck; R[v][u] += bottleneck',
      '    max_flow += bottleneck',
      '  return max_flow, MinCut(R, s)',
    ],
    opLines: {
      initialize: [1],
      path_found: [2, 3],
      update_residual: [4, 5, 6],
      complete: [7],
    },
  },
  'max-flow': {
    title: 'Max-Flow Bipartite Matching',
    unit: 'Unit-V (Topic #8)',
    lines: [
      'function MaxFlowMatching(U, V, E):',
      '  add S → u (cap 1), u → v (cap 1), v → T (cap 1)',
      '  while BFS finds augmenting path P (S → T) in R:',
      '    push 1 unit of flow along P',
      '    update matched pairs from saturated U → V edges',
      '  return matching M (|M| = max_flow)',
    ],
    opLines: {
      build_flow_network: [1],
      flow_path_found: [2],
      augment_matching: [3, 4],
      complete: [5],
    },
  },
  kuhn: {
    title: "DFS Augmenting Matching (Kuhn)",
    unit: 'Unit-V + I',
    lines: [
      'function KuhnMatching(U, V, E):',
      '  match[v] ← null for all v ∈ V',
      '  for each u ∈ U:',
      '    visited ← ∅',
      '    if DFS_Augment(u, visited) finds path:',
      '      flip alternating path; matching_size += 1',
      '    else skip u (no augmenting path)',
      '  return match',
    ],
    opLines: {
      initialize: [1],
      try_match: [2, 3],
      augmented: [4, 5],
      no_augment: [4, 6],
      complete: [7],
    },
  },
  bfs: {
    title: 'Breadth-First Search (BFS)',
    unit: 'Unit-I',
    lines: [
      'function BFS(G, start):',
      '  visited ← {start}; dist[start] ← 0; enqueue(start)',
      '  while queue is not empty:',
      '    u ← dequeue()',
      '    for each unvisited neighbor v of u:',
      '      visited.add(v); dist[v] ← dist[u] + 1; enqueue(v)',
      '  return traversal order & levels',
    ],
    opLines: {
      initialize: [1],
      visit_node: [3, 4, 5],
      complete: [6],
    },
  },
  dfs: {
    title: 'Depth-First Search (DFS)',
    unit: 'Unit-I',
    lines: [
      'function DFS(u):',
      '  visited ← ∅; call DFS(start)',
      '  mark u visited; append u to order',
      '  for each neighbor v of u:',
      '    if v not in visited: DFS(v)',
      '  return traversal order & spanning tree',
    ],
    opLines: {
      initialize: [1],
      visit_node: [2, 3, 4],
      complete: [5],
    },
  },
  'topological-sort': {
    title: 'Topological Sort (DAG)',
    unit: 'Unit-I',
    lines: [
      'function TopologicalSort(G):',
      '  compute in_degree[v]; enqueue all v with in_degree = 0',
      '  while queue is not empty:',
      '    u ← dequeue(); append u to order',
      '    for each edge (u, v):',
      '      in_degree[v] -= 1; if 0 → enqueue(v)',
      '  if |order| < |V| error("Cycle"); return order',
    ],
    opLines: {
      initialize: [1],
      emit_vertex: [3, 4, 5],
      complete: [6],
    },
  },
  dijkstra: {
    title: "Dijkstra's Shortest Path",
    unit: 'Unit-IV',
    lines: [
      'function Dijkstra(G, start):',
      '  dist[start] ← 0; dist[v] ← ∞; push (0, start) to PQ',
      '  while PQ is not empty:',
      '    u ← extract_min(PQ); mark u settled',
      '    for each edge (u, v) with weight w:',
      '      if dist[u] + w < dist[v]: dist[v] ← dist[u] + w',
      '  return shortest distances & SPT',
    ],
    opLines: {
      initialize: [1],
      settle_and_relax: [3, 4, 5],
      complete: [6],
    },
  },
  kruskal: {
    title: "Kruskal's MST (Union-Find)",
    unit: 'Unit-IV',
    lines: [
      'function KruskalMST(G):',
      '  sort all edges E by weight; init Union-Find sets',
      '  for each edge (u, v, w) in sorted order:',
      '    if Find(u) ≠ Find(v):',
      '      Union(u, v); add (u, v) to MST; cost += w',
      '    else skip (would form a cycle)',
      '  return MST edges & total_cost',
    ],
    opLines: {
      initialize: [1],
      accept_edge: [3, 4],
      reject_edge: [3, 5],
      complete: [6],
    },
  },
}

