import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { BookOpen, ChevronRight, Copy, Check, Eye, EyeOff, ArrowRight } from 'lucide-react'

interface AlgoData {
  name: string
  category: string
  unit: string
  path: string
  complexity: string
  space: string
  problem: string
  applications: string[]
  pseudocode: string
  advantages: string[]
  limitations: string[]
  vivaQA: { q: string; a: string }[]
}

const ALGO_DATA: Record<string, AlgoData> = {
  'ford-fulkerson': {
    name: 'Ford–Fulkerson Algorithm (DFS)',
    category: 'Network Flow',
    unit: 'Unit-V',
    path: '/app/flow',
    complexity: 'O(E × F)',
    space: 'O(V + E)',
    problem: 'Find the maximum flow from source s to sink t in a directed capacity network using augmenting paths and residual graphs.',
    applications: [
      'Pipeline & utility capacity planning',
      'Network traffic routing & bandwidth allocation',
      'Bipartite matching reduction (Unit-V)',
      'Max-Flow Min-Cut network reliability analysis',
    ],
    pseudocode: `function FordFulkerson(graph, source, sink):
  max_flow = 0
  Build residual graph R from graph

  while DFS finds augmenting path P from source to sink in R:
    bottleneck = min(residual capacity on P)
    For each edge (u, v) in P:
      R[u][v] -= bottleneck   # reduce forward capacity
      R[v][u] += bottleneck   # add reverse residual capacity
    max_flow += bottleneck

  return max_flow`,
    advantages: [
      'Directly covered in Unit-V syllabus',
      'Demonstrates residual graphs and back-edges clearly',
      'Always finds exact integer max flow for integer capacities',
    ],
    limitations: [
      'O(E × F) depends on the maximum flow value F',
      'Bad DFS path choices can take many steps on large capacities',
    ],
    vivaQA: [
      {
        q: 'What is an augmenting path?',
        a: 'A simple s-to-t path in the residual graph where every edge has positive residual capacity.',
      },
      {
        q: 'Why do we maintain reverse edges in the residual graph?',
        a: 'Reverse edges let the algorithm cancel or reroute previously pushed flow when a better path is discovered.',
      },
      {
        q: 'State the Max-Flow Min-Cut Theorem (Unit-V).',
        a: 'The maximum value of an s-t flow equals the minimum capacity over all s-t cuts in the network.',
      },
    ],
  },
  'edmonds-karp': {
    name: 'Edmonds–Karp (Ford–Fulkerson BFS)',
    category: 'Network Flow',
    unit: 'Unit-V & Unit-I',
    path: '/app/flow',
    complexity: 'O(V × E²)',
    space: 'O(V + E)',
    problem: 'Ford–Fulkerson method specialized with Unit-I Breadth-First Search (BFS) to always pick the shortest augmenting path.',
    applications: [
      'Guaranteed polynomial-time max-flow solver',
      'Unit-capacity max-flow for Bipartite Matching',
      'Telecom & logistics bottleneck detection',
    ],
    pseudocode: `function EdmondsKarp(graph, source, sink):
  max_flow = 0
  Build residual graph R

  while BFS finds shortest path P from source to sink in R:
    bottleneck = min(residual capacity on P)
    For each edge (u, v) in P:
      R[u][v] -= bottleneck
      R[v][u] += bottleneck
    max_flow += bottleneck

  return max_flow`,
    advantages: [
      'Strongly polynomial O(V × E²) independent of capacity magnitudes',
      'Combines Unit-I BFS with Unit-V Ford–Fulkerson',
    ],
    limitations: [
      'Performs a full O(E) BFS for every single augmentation step',
    ],
    vivaQA: [
      {
        q: 'How does Edmonds–Karp improve Ford–Fulkerson?',
        a: 'It uses BFS instead of DFS so each augmenting path has the fewest edges, bounding total augmentations to O(V × E).',
      },
      {
        q: 'How do you find the Min-Cut after Ford–Fulkerson terminates?',
        a: 'Run BFS/DFS from source s in the final residual graph; reachable nodes form S-side, unreachable form T-side, and original edges crossing S→T form the min-cut.',
      },
    ],
  },
  'max-flow-matching': {
    name: 'Bipartite Matching via Max-Flow Reduction',
    category: 'Bipartite Matching',
    unit: 'Unit-V (Topic #8)',
    path: '/app/matching',
    complexity: 'O(V × E)',
    space: 'O(V + E)',
    problem: 'Find a maximum-cardinality matching in bipartite graph G = (U, V, E) by reducing it to a unit-capacity Ford–Fulkerson network.',
    applications: [
      'Course & project allocation',
      'Task-to-worker scheduling',
      'Classic Unit-V reduction proof in DAA exams',
    ],
    pseudocode: `function MaxFlowMatching(U, V, E):
  Create source S and sink T
  Add edge S -> u (capacity 1) for every u in U
  Add edge u -> v (capacity 1) for every (u, v) in E
  Add edge v -> T (capacity 1) for every v in V

  Run FordFulkerson / BFS on (S, T)
  Return all edges (u, v) in E with flow(u, v) == 1`,
    advantages: [
      'Exact Unit-V textbook reduction connecting Matching and Max-Flow',
      'Integer flow integrality theorem guarantees valid 0/1 matching',
    ],
    limitations: [
      'Constructs two extra vertices (S, T) and V extra source/sink edges',
    ],
    vivaQA: [
      {
        q: 'Why does unit-capacity max flow equal maximum bipartite matching?',
        a: 'Each u in U has incoming capacity 1 (at most 1 match) and each v in V has outgoing capacity 1, and integer capacities ensure integer 0/1 flows.',
      },
      {
        q: 'What is the time complexity for unit-capacity bipartite flow?',
        a: 'At most min(|U|, |V|) ≤ V augmentations, each taking O(E) time via BFS/DFS, giving O(V × E).',
      },
    ],
  },
  kuhn: {
    name: 'DFS Augmenting-Path Matching (Kuhn)',
    category: 'Bipartite Matching',
    unit: 'Unit-V & Unit-I',
    path: '/app/matching',
    complexity: 'O(V × E)',
    space: 'O(V + E)',
    problem: 'Find maximum bipartite matching directly using Unit-I DFS to locate alternating augmenting paths without constructing S and T.',
    applications: [
      'Lightweight maximum matching on sparse bipartite graphs',
      'Job-applicant matching',
    ],
    pseudocode: `function DFSMatching(U, V, E):
  matchR = {v: None for v in V}
  def dfs(u, visited):
    for v in adj[u]:
      if v not in visited:
        visited.add(v)
        if matchR[v] is None or dfs(matchR[v], visited):
          matchR[v] = u
          return True
    return False

  count = 0
  for u in U:
    if dfs(u, set()): count += 1
  return count`,
    advantages: [
      'Very concise recursive DFS implementation',
      'No auxiliary super-source or super-sink required',
    ],
    limitations: [
      'O(V × E) worst-case when graphs grow very large',
    ],
    vivaQA: [
      {
        q: 'What is an augmenting path in bipartite matching?',
        a: 'An alternating path of unmatched and matched edges starting at a free vertex in U and ending at a free vertex in V.',
      },
      {
        q: 'How does flipping edges along an augmenting path increase matching size?',
        a: 'The path has one more unmatched edge than matched edges, so swapping matched/unmatched status increases total matched pairs by 1.',
      },
    ],
  },
  bfs: {
    name: 'Breadth-First Search (BFS)',
    category: 'Graph Traversal',
    unit: 'Unit-I',
    path: '/app/graph',
    complexity: 'O(V + E)',
    space: 'O(V)',
    problem: 'Traverse a graph level by level from a start vertex using a FIFO queue, finding shortest unweighted hop paths.',
    applications: [
      'Shortest path in unweighted graphs',
      'Augmenting path search in Edmonds–Karp (Unit-V)',
      'Connected components & level-order discovery',
    ],
    pseudocode: `function BFS(graph, start):
  visited = {start}
  queue = [start]
  while queue not empty:
    u = queue.pop_front()
    for v in adj[u]:
      if v not in visited:
        visited.add(v)
        dist[v] = dist[u] + 1
        queue.push_back(v)`,
    advantages: ['Finds minimum-hop paths in O(V + E)', 'Simple queue-based traversal'],
    limitations: ['Uses O(V) memory for the queue frontier'],
    vivaQA: [
      {
        q: 'What data structure does BFS use and why?',
        a: 'A FIFO Queue, ensuring all vertices at distance d are explored before any vertex at distance d + 1.',
      },
    ],
  },
  dfs: {
    name: 'Depth-First Search (DFS)',
    category: 'Graph Traversal',
    unit: 'Unit-I',
    path: '/app/graph',
    complexity: 'O(V + E)',
    space: 'O(V)',
    problem: 'Explore as deep as possible along each branch before backtracking.',
    applications: [
      'Cycle detection & topological sorting (Unit-I)',
      'Finding augmenting paths in Ford–Fulkerson (Unit-V)',
      'Backtracking & maze solving (Unit-IV)',
    ],
    pseudocode: `function DFS(u, visited):
  visited.add(u)
  for v in adj[u]:
    if v not in visited:
      DFS(v, visited)`,
    advantages: ['Basis for cycle detection, SCCs, and backtracking', 'Low memory on deep sparse paths'],
    limitations: ['Does not guarantee shortest path'],
    vivaQA: [
      {
        q: 'What edge types arise in a DFS tree of a directed graph?',
        a: 'Tree edges, Back edges (indicate cycles), Forward edges, and Cross edges.',
      },
    ],
  },
  'topological-sort': {
    name: 'Topological Sorting (DAG)',
    category: 'Graph Traversal',
    unit: 'Unit-I',
    path: '/app/graph',
    complexity: 'O(V + E)',
    space: 'O(V + E)',
    problem: 'Produce a linear ordering of vertices in a Directed Acyclic Graph (DAG) such that every edge u → v places u before v.',
    applications: [
      'Course prerequisite scheduling',
      'Build system dependency resolution',
      'DAG shortest paths (Unit-III)',
    ],
    pseudocode: `function TopologicalSort(graph):
  Compute in_degree[v] for all vertices
  queue = [v for v if in_degree[v] == 0]
  order = []
  while queue not empty:
    u = queue.pop_front()
    order.append(u)
    for v in adj[u]:
      in_degree[v] -= 1
      if in_degree[v] == 0:
        queue.push_back(v)
  return order`,
    advantages: ['Detects cycles automatically if |order| < |V|', 'Linear O(V + E) time'],
    limitations: ['Only defined for Directed Acyclic Graphs (DAGs)'],
    vivaQA: [
      {
        q: 'When does a graph fail to have a topological ordering?',
        a: 'Whenever the directed graph contains at least one cycle.',
      },
    ],
  },
  dijkstra: {
    name: "Dijkstra's Shortest Path",
    category: 'Greedy Graph',
    unit: 'Unit-IV (Topic #4)',
    path: '/app/graph',
    complexity: 'O((V + E) log V)',
    space: 'O(V + E)',
    problem: 'Greedy algorithm finding shortest paths from a single source to all reachable vertices in a graph with non-negative edge weights.',
    applications: [
      'GPS navigation & routing protocols (OSPF)',
      'Maze shortest-path comparison (Project Topic #4)',
      'Network latency minimization',
    ],
    pseudocode: `function Dijkstra(graph, source):
  dist[v] = infinity for all v; dist[source] = 0
  pq = MinHeap([(0, source)])
  while pq not empty:
    d, u = pq.pop_min()
    if d > dist[u]: continue
    for (v, w) in adj[u]:
      if dist[u] + w < dist[v]:
        dist[v] = dist[u] + w
        pq.push((dist[v], v))`,
    advantages: ['Optimal greedy solution for non-negative weights', 'Fast O((V+E) log V) with min-heap'],
    limitations: ['Fails with negative edge weights'],
    vivaQA: [
      {
        q: "Why does Dijkstra's algorithm fail with negative edge weights?",
        a: 'It greedily assumes once a vertex is settled its distance is final; a negative edge discovered later could reduce an already-settled distance.',
      },
    ],
  },
  kruskal: {
    name: "Kruskal's Minimum Spanning Tree",
    category: 'Greedy Graph',
    unit: 'Unit-IV',
    path: '/app/graph',
    complexity: 'O(E log E)',
    space: 'O(V + E)',
    problem: 'Greedy algorithm that builds a Minimum Spanning Tree by sorting edges by weight and adding edges that do not create a cycle.',
    applications: [
      'Designing fiber-optic / power distribution networks',
      'Clustering & road network planning',
    ],
    pseudocode: `function KruskalMST(V, edges):
  Sort edges by non-decreasing weight
  Initialize Union-Find for V vertices
  mst = []
  for (w, u, v) in sorted_edges:
    if find(u) != find(v):
      union(u, v)
      mst.append((u, v, w))
  return mst`,
    advantages: ['Simple greedy cut-property proof (Unit-IV)', 'Works great on sparse graphs'],
    limitations: ['Requires sorting all edges upfront in O(E log E)'],
    vivaQA: [
      {
        q: 'Why does Kruskal use Disjoint Set (Union-Find)?',
        a: 'To test whether adding edge (u, v) forms a cycle in near-O(1) amortized time using path compression and union by rank.',
      },
    ],
  },
}

export default function LearningCenterPage() {
  const navigate = useNavigate()
  const [selected, setSelected] = useState('ford-fulkerson')
  const [copied, setCopied] = useState(false)
  const [quizMode, setQuizMode] = useState(false)
  const [revealed, setRevealed] = useState<Record<number, boolean>>({})

  const algo = ALGO_DATA[selected]
  const catColor: Record<string, string> = {
    'Network Flow': 'badge-blue',
    'Bipartite Matching': 'badge-purple',
    'Graph Traversal': 'badge-green',
    'Greedy Graph': 'badge-yellow',
  }

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(algo.pseudocode)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      // ignore
    }
  }

  return (
    <div className="flex flex-col md:flex-row gap-5 max-w-7xl mx-auto">
      <div className="w-full md:w-64 shrink-0">
        <div className="card p-3">
          <div className="flex items-center gap-2 mb-3 px-2">
            <BookOpen size={16} className="text-primary-400" />
            <span className="text-sm font-semibold text-dark-200">Syllabus Algorithms</span>
          </div>
          <div className="space-y-1">
            {Object.entries(ALGO_DATA).map(([id, a]) => (
              <button
                key={id}
                onClick={() => {
                  setSelected(id)
                  setRevealed({})
                }}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs transition-colors ${
                  selected === id
                    ? 'bg-primary-900/80 text-primary-100 border border-primary-700'
                    : 'text-dark-400 hover:bg-dark-800 hover:text-dark-200'
                }`}
              >
                <span className="truncate text-left">{a.name}</span>
                {selected === id && <ChevronRight size={13} className="shrink-0" />}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="flex-1 space-y-5 pb-8">
        <div className="card p-6">
          <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
            <div>
              <h1 className="text-2xl font-bold text-white mb-2">{algo.name}</h1>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="badge badge-blue">{algo.unit}</span>
                <span className={`badge ${catColor[algo.category] || 'badge-blue'}`}>{algo.category}</span>
                <code className="badge badge-blue">Time: {algo.complexity}</code>
                <code className="badge badge-yellow">Space: {algo.space}</code>
              </div>
            </div>
            <button
              onClick={() => navigate(algo.path)}
              className="btn-primary text-xs px-3.5 py-2 flex items-center gap-1.5"
            >
              Try in Visualizer <ArrowRight size={13} />
            </button>
          </div>
          <div className="bg-dark-800/90 rounded-lg p-4 border border-dark-700">
            <p className="text-dark-200 leading-relaxed text-sm">
              <strong className="text-white">Problem: </strong>
              {algo.problem}
            </p>
          </div>
        </div>

        <div className="card p-5">
          <h2 className="section-title">Real-World &amp; Syllabus Applications</h2>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {algo.applications.map((a) => (
              <li key={a} className="flex items-start gap-2 text-dark-300 text-sm bg-dark-800/60 p-2.5 rounded-lg">
                <span className="text-primary-400 mt-0.5">▶</span>
                {a}
              </li>
            ))}
          </ul>
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-semibold text-dark-50">Pseudocode</h2>
            <button onClick={copyCode} className="btn-secondary text-xs py-1.5 px-3 flex items-center gap-1.5">
              {copied ? <><Check size={13} className="text-green-400" /> Copied</> : <><Copy size={13} /> Copy</>}
            </button>
          </div>
          <pre className="bg-dark-950 rounded-xl p-5 text-green-300 text-sm font-mono leading-relaxed overflow-x-auto border border-dark-700">
            {algo.pseudocode}
          </pre>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="card p-5">
            <h2 className="section-title text-green-400">Advantages</h2>
            <ul className="space-y-2">
              {algo.advantages.map((a) => (
                <li key={a} className="flex items-start gap-2 text-dark-300 text-sm">
                  <span className="text-green-400 mt-0.5">✓</span>
                  {a}
                </li>
              ))}
            </ul>
          </div>
          <div className="card p-5">
            <h2 className="section-title text-red-400">Limitations</h2>
            <ul className="space-y-2">
              {algo.limitations.map((l) => (
                <li key={l} className="flex items-start gap-2 text-dark-300 text-sm">
                  <span className="text-red-400 mt-0.5">✗</span>
                  {l}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-dark-50">Viva Questions &amp; Answers</h2>
            <button
              onClick={() => {
                setQuizMode((q) => !q)
                setRevealed({})
              }}
              className={`text-xs px-3 py-1.5 rounded-lg border flex items-center gap-1.5 transition-colors ${
                quizMode
                  ? 'bg-purple-950 border-purple-600 text-purple-200'
                  : 'bg-dark-800 border-dark-700 text-dark-300 hover:text-white'
              }`}
            >
              {quizMode ? <><Eye size={13} /> Quiz Mode On</> : <><EyeOff size={13} /> Practice Viva Mode</>}
            </button>
          </div>
          <div className="space-y-3">
            {algo.vivaQA.map((qa, i) => {
              const showAns = !quizMode || Boolean(revealed[i])
              return (
                <div key={i} className="border border-dark-700 rounded-xl overflow-hidden">
                  <div className="bg-dark-800 px-4 py-3 flex items-center justify-between gap-3">
                    <div>
                      <span className="text-primary-400 font-medium text-sm">Q{i + 1}: </span>
                      <span className="text-dark-100 text-sm font-medium">{qa.q}</span>
                    </div>
                    {quizMode && (
                      <button
                        onClick={() => setRevealed((r) => ({ ...r, [i]: !r[i] }))}
                        className="btn-secondary text-xs py-1 px-2.5 shrink-0"
                      >
                        {showAns ? 'Hide' : 'Reveal Answer'}
                      </button>
                    )}
                  </div>
                  {showAns && (
                    <div className="px-4 py-3 bg-dark-900/60 animate-slide-in">
                      <span className="text-green-400 font-medium text-sm">A: </span>
                      <span className="text-dark-300 text-sm">{qa.a}</span>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}
