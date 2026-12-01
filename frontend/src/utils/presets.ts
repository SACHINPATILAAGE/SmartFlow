import type { FlowSavedData, MatchingSavedData, GraphSavedData } from './storage'

export interface FlowPreset {
  id: string
  name: string
  description: string
  expectedFlow: number
  data: FlowSavedData
}

export const FLOW_PRESETS: FlowPreset[] = [
  {
    id: 'classic-diamond',
    name: 'Classic Diamond (4 nodes)',
    description: 'Standard textbook network showing augmenting rerouting.',
    expectedFlow: 16,
    data: {
      graph: { S: { A: 10, B: 8 }, A: { B: 4, T: 6 }, B: { T: 10 }, T: {} },
      source: 'S',
      sink: 'T',
    },
  },
  {
    id: 'clrs-network',
    name: 'CLRS Textbook Network (6 nodes)',
    description: 'Includes antiparallel edges (v1↔v2) and reverse residual flow.',
    expectedFlow: 23,
    data: {
      graph: {
        S: { v1: 16, v2: 13 },
        v1: { v2: 10, v3: 12 },
        v2: { v1: 4, v4: 14 },
        v3: { v2: 9, T: 20 },
        v4: { v3: 7, T: 4 },
        T: {},
      },
      source: 'S',
      sink: 'T',
    },
  },
  {
    id: 'logistics-8',
    name: 'Logistics Pipeline (8 nodes)',
    description: 'Multi-stage distribution network with bottlenecks.',
    expectedFlow: 27,
    data: {
      graph: {
        S: { A: 15, B: 10, C: 12 },
        A: { D: 8, E: 6 },
        B: { D: 10, F: 5 },
        C: { E: 7, F: 9 },
        D: { T: 12 },
        E: { T: 10 },
        F: { T: 8 },
        T: {},
      },
      source: 'S',
      sink: 'T',
    },
  },
  {
    id: 'reroute-trap',
    name: 'Reverse-Edge Rerouting Demo',
    description: 'Forces Ford-Fulkerson to push flow backward on residual edge A→B.',
    expectedFlow: 2,
    data: {
      graph: {
        S: { A: 1, B: 1 },
        A: { B: 1, T: 1 },
        B: { T: 1 },
        T: {},
      },
      source: 'S',
      sink: 'T',
    },
  },
]

export function generateRandomFlowGraph(
  nodeCount = 7,
  density = 0.55,
  maxCap = 20
): FlowSavedData {
  const count = Math.max(4, Math.min(18, nodeCount))
  const labels = ['S']
  for (let i = 1; i < count - 1; i++) {
    labels.push(`N${i}`)
  }
  labels.push('T')

  const graph: Record<string, Record<string, number>> = {}
  labels.forEach((n) => {
    graph[n] = {}
  })

  for (let i = 0; i < count - 1; i++) {
    graph[labels[i]][labels[i + 1]] = Math.floor(Math.random() * maxCap) + 3
  }

  for (let i = 0; i < count - 1; i++) {
    for (let j = i + 1; j < count; j++) {
      if (i === 0 && j === count - 1) continue
      if (graph[labels[i]][labels[j]] !== undefined) continue
      if (Math.random() < density) {
        graph[labels[i]][labels[j]] = Math.floor(Math.random() * maxCap) + 2
      }
    }
  }

  return { graph, source: 'S', sink: 'T' }
}

export interface MatchingPreset {
  id: string
  name: string
  description: string
  data: MatchingSavedData
}

export const MATCHING_PRESETS: MatchingPreset[] = [
  {
    id: 'classic-3x3',
    name: 'Classic 3×3 Bipartite',
    description: 'Perfect matching of size 3.',
    data: {
      left_nodes: ['U1', 'U2', 'U3'],
      right_nodes: ['V1', 'V2', 'V3'],
      edges: [
        ['U1', 'V1'],
        ['U1', 'V2'],
        ['U2', 'V1'],
        ['U3', 'V2'],
        ['U3', 'V3'],
      ],
    },
  },
  {
    id: 'augment-chain',
    name: 'Augmenting Chain (4×4)',
    description: 'Forces augmenting-path reassignment across 4 matched pairs.',
    data: {
      left_nodes: ['U1', 'U2', 'U3', 'U4'],
      right_nodes: ['V1', 'V2', 'V3', 'V4'],
      edges: [
        ['U1', 'V1'],
        ['U1', 'V4'],
        ['U2', 'V1'],
        ['U2', 'V2'],
        ['U3', 'V2'],
        ['U3', 'V3'],
        ['U4', 'V3'],
      ],
    },
  },
  {
    id: 'student-projects',
    name: 'Student–Project Match (5×5)',
    description: 'College project allocation matching problem.',
    data: {
      left_nodes: ['Aarav', 'Diya', 'Kabir', 'Meera', 'Rohan'],
      right_nodes: ['AI-Bot', 'Cloud', 'Crypto', 'Vision', 'Web3'],
      edges: [
        ['Aarav', 'AI-Bot'],
        ['Aarav', 'Cloud'],
        ['Diya', 'AI-Bot'],
        ['Diya', 'Vision'],
        ['Kabir', 'Cloud'],
        ['Kabir', 'Crypto'],
        ['Meera', 'Vision'],
        ['Meera', 'Web3'],
        ['Rohan', 'Crypto'],
        ['Rohan', 'Web3'],
      ],
    },
  },
]

export function generateRandomBipartite(
  leftCount = 5,
  rightCount = 5,
  edgeProb = 0.45
): MatchingSavedData {
  const lCount = Math.max(2, Math.min(10, leftCount))
  const rCount = Math.max(2, Math.min(10, rightCount))
  const left_nodes = Array.from({ length: lCount }, (_, i) => `U${i + 1}`)
  const right_nodes = Array.from({ length: rCount }, (_, i) => `V${i + 1}`)
  const edges: [string, string][] = []

  for (const u of left_nodes) {
    let added = false
    for (const v of right_nodes) {
      if (Math.random() < edgeProb) {
        edges.push([u, v])
        added = true
      }
    }
    if (!added) {
      const rv = right_nodes[Math.floor(Math.random() * right_nodes.length)]
      edges.push([u, rv])
    }
  }
  return { left_nodes, right_nodes, edges }
}

export interface GraphPreset {
  id: string
  name: string
  description: string
  data: GraphSavedData
}

export const GRAPH_PRESETS: GraphPreset[] = [
  {
    id: 'weighted-dag',
    name: 'Weighted DAG (5 nodes)',
    description: 'Supports BFS, DFS, Topological Sort, Dijkstra, and Kruskal MST.',
    data: {
      graph: {
        A: { B: 4, C: 2 },
        B: { D: 5, E: 10 },
        C: { B: 1, D: 8 },
        D: { E: 3 },
        E: {},
      },
      start: 'A',
    },
  },
  {
    id: 'course-prereqs',
    name: 'Course Prerequisites DAG (6 nodes)',
    description: 'Ideal for Unit-I Topological Sorting and DFS/BFS traversals.',
    data: {
      graph: {
        DS: { Algo: 1, DB: 1 },
        Math: { Algo: 1, ML: 1 },
        Algo: { OS: 1, ML: 1 },
        DB: { Cloud: 1 },
        OS: { Cloud: 1 },
        ML: {},
        Cloud: {},
      },
      start: 'DS',
    },
  },
  {
    id: 'city-roads',
    name: 'City Road Network (6 nodes)',
    description: "Weighted graph ideal for Unit-IV Dijkstra's Shortest Path & Kruskal's MST.",
    data: {
      graph: {
        A: { B: 4, C: 3 },
        B: { C: 1, D: 2 },
        C: { D: 4, E: 5 },
        D: { E: 1, F: 6 },
        E: { F: 2 },
        F: {},
      },
      start: 'A',
    },
  },
]

export function generateRandomWeightedDAG(nodeCount = 6, maxWeight = 12): GraphSavedData {
  const n = Math.max(4, Math.min(10, nodeCount))
  const labels = Array.from({ length: n }, (_, i) => String.fromCharCode(65 + i))
  const graph: Record<string, Record<string, number>> = {}
  labels.forEach((l) => {
    graph[l] = {}
  })
  for (let i = 0; i < n - 1; i++) {
    graph[labels[i]][labels[i + 1]] = Math.floor(Math.random() * maxWeight) + 1
    for (let j = i + 2; j < n; j++) {
      if (Math.random() < 0.4) {
        graph[labels[i]][labels[j]] = Math.floor(Math.random() * maxWeight) + 1
      }
    }
  }
  return { graph, start: labels[0] }
}
