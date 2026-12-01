import React, { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Save, Trash2, FolderOpen, Plus, Database, Download, Upload, Check
} from 'lucide-react'
import type { SavedGraph } from '../types'
import { loadSavedGraphs, persistSavedGraphs, downloadJson } from '../utils/storage'
import { FLOW_PRESETS, MATCHING_PRESETS, GRAPH_PRESETS } from '../utils/presets'

const TYPE_LABELS: Record<string, string> = {
  flow: 'Network Flow (Unit-V)',
  matching: 'Bipartite Matching (Unit-V)',
  graph: 'Graph Lab (Unit-I & IV)',
}
const TYPE_BADGES: Record<string, string> = {
  flow: 'badge-blue',
  matching: 'badge-purple',
  graph: 'badge-green',
}
const TYPE_PATHS: Record<string, string> = {
  flow: '/app/flow',
  matching: '/app/matching',
  graph: '/app/graph',
}

const EXAMPLE_GRAPHS: Omit<SavedGraph, 'id' | 'createdAt' | 'updatedAt'>[] = [
  { name: FLOW_PRESETS[0].name, type: 'flow', data: FLOW_PRESETS[0].data },
  { name: FLOW_PRESETS[1].name, type: 'flow', data: FLOW_PRESETS[1].data },
  { name: MATCHING_PRESETS[2].name, type: 'matching', data: MATCHING_PRESETS[2].data },
  { name: GRAPH_PRESETS[0].name, type: 'graph', data: GRAPH_PRESETS[0].data },
]

export default function SavedGraphsPage() {
  const navigate = useNavigate()
  const [graphs, setGraphs] = useState<SavedGraph[]>(loadSavedGraphs)
  const [showForm, setShowForm] = useState(false)
  const [formName, setFormName] = useState('')
  const [formType, setFormType] = useState<'flow' | 'matching' | 'graph'>('flow')
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const [importError, setImportError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    persistSavedGraphs(graphs)
  }, [graphs])

  const showToast = (msg: string) => {
    setToast(msg)
    setTimeout(() => setToast(null), 2600)
  }

  const addGraph = () => {
    if (!formName.trim()) return
    const now = new Date().toISOString()
    const defaultData =
      formType === 'flow'
        ? FLOW_PRESETS[0].data
        : formType === 'matching'
        ? MATCHING_PRESETS[0].data
        : GRAPH_PRESETS[0].data

    const newGraph: SavedGraph = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: formName.trim(),
      type: formType,
      data: defaultData,
      createdAt: now,
      updatedAt: now,
    }
    setGraphs((g) => [newGraph, ...g])
    setFormName('')
    setShowForm(false)
    showToast(`Created "${newGraph.name}"`)
  }

  const deleteGraph = (id: string) => {
    setGraphs((g) => g.filter((x) => x.id !== id))
    setDeleteConfirm(null)
  }

  const loadExample = (ex: (typeof EXAMPLE_GRAPHS)[0]) => {
    const now = new Date().toISOString()
    if (graphs.some((x) => x.name === ex.name)) {
      showToast(`"${ex.name}" is already in your library`)
      return
    }
    const ng: SavedGraph = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: ex.name,
      type: ex.type,
      data: ex.data,
      createdAt: now,
      updatedAt: now,
    }
    setGraphs((g) => [ng, ...g])
    showToast(`Added "${ex.name}" to library`)
  }

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setImportError(null)
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result))
        let type: 'flow' | 'matching' | 'graph'
        if (parsed.graph && parsed.source && parsed.sink) type = 'flow'
        else if (parsed.left_nodes && parsed.right_nodes && parsed.edges) type = 'matching'
        else if (parsed.graph) type = 'graph'
        else throw new Error('Unrecognized SmartFlow JSON format.')

        const now = new Date().toISOString()
        const ng: SavedGraph = {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          name: file.name.replace(/\.json$/i, ''),
          type,
          data: parsed,
          createdAt: now,
          updatedAt: now,
        }
        setGraphs((g) => [ng, ...g])
        showToast(`Imported "${ng.name}" (${TYPE_LABELS[type]})`)
      } catch (err) {
        setImportError(err instanceof Error ? err.message : 'Invalid JSON file.')
      }
    }
    reader.readAsText(file)
    e.target.value = ''
  }

  const openInVisualizer = (g: SavedGraph) => {
    navigate(TYPE_PATHS[g.type], { state: { loadedGraph: g.data } })
  }

  const formatDate = (s: string) => {
    try {
      return new Date(s).toLocaleDateString()
    } catch {
      return s
    }
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-white">Saved Graphs Library</h1>
          <p className="text-dark-400 text-sm mt-1">
            Save, import/export JSON, and launch syllabus graphs directly into any visualizer.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={handleImportJson}
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            className="btn-secondary flex items-center gap-2 text-sm"
          >
            <Upload size={15} /> Import JSON
          </button>
          <button
            onClick={() => setShowForm((s) => !s)}
            className="btn-primary flex items-center gap-2 text-sm"
          >
            <Plus size={16} /> New Graph
          </button>
        </div>
      </div>

      {toast && (
        <div className="card px-4 py-2.5 border border-green-700 bg-green-950/50 text-green-300 text-xs flex items-center gap-2 animate-slide-in">
          <Check size={14} /> {toast}
        </div>
      )}

      {importError && (
        <div className="card px-4 py-2.5 border border-red-700 bg-red-950/40 text-red-300 text-xs">
          {importError}
        </div>
      )}

      {showForm && (
        <div className="card p-5 border border-primary-800 animate-slide-in">
          <h3 className="text-sm font-semibold text-white mb-4">New Graph Template</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <div>
              <label className="label">Graph Name</label>
              <input
                className="input-field"
                placeholder="e.g. My Flow Network"
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && addGraph()}
              />
            </div>
            <div>
              <label className="label">Module Type</label>
              <select
                className="input-field"
                value={formType}
                onChange={(e) => setFormType(e.target.value as typeof formType)}
              >
                <option value="flow">Network Flow (Unit-V)</option>
                <option value="matching">Bipartite Matching (Unit-V)</option>
                <option value="graph">Graph Lab (Unit-I &amp; IV)</option>
              </select>
            </div>
          </div>
          <div className="flex gap-3">
            <button onClick={addGraph} className="btn-primary flex items-center gap-2 text-sm">
              <Save size={15} /> Create Template
            </button>
            <button onClick={() => setShowForm(false)} className="btn-secondary text-sm">
              Cancel
            </button>
          </div>
        </div>
      )}

      <div className="card p-5">
        <h3 className="text-sm font-semibold text-dark-200 mb-3">Quick-Add Syllabus Examples</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {EXAMPLE_GRAPHS.map((ex) => (
            <div key={ex.name} className="bg-dark-800 rounded-lg p-3.5 border border-dark-700 flex flex-col justify-between">
              <div>
                <span className={`badge ${TYPE_BADGES[ex.type]} mb-2`}>{TYPE_LABELS[ex.type]}</span>
                <div className="text-xs font-medium text-dark-100 mb-3">{ex.name}</div>
              </div>
              <button onClick={() => loadExample(ex)} className="btn-secondary text-xs py-1.5 w-full">
                Add to Library
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="card p-5">
        <h3 className="text-sm font-semibold text-dark-200 mb-4 flex items-center gap-2">
          <Database size={16} className="text-dark-400" /> Saved Library ({graphs.length})
        </h3>
        {graphs.length === 0 ? (
          <div className="text-center py-12 text-dark-500">
            <Database size={40} className="mx-auto mb-3 opacity-30" />
            <p className="text-sm">No saved graphs yet.</p>
            <p className="text-xs mt-1">
              Click "Save" inside any visualizer, import a JSON file, or add a syllabus example above.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {graphs.map((g) => (
              <div
                key={g.id}
                className="flex flex-wrap items-center justify-between gap-3 p-4 bg-dark-800/90 rounded-xl border border-dark-700 hover:border-dark-600 transition-colors"
              >
                <div className="flex items-center gap-4">
                  <div
                    className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                      g.type === 'flow'
                        ? 'bg-blue-900/70'
                        : g.type === 'matching'
                        ? 'bg-purple-900/70'
                        : 'bg-green-900/70'
                    }`}
                  >
                    <Database
                      size={18}
                      className={
                        g.type === 'flow'
                          ? 'text-blue-400'
                          : g.type === 'matching'
                          ? 'text-purple-400'
                          : 'text-green-400'
                      }
                    />
                  </div>
                  <div>
                    <div className="text-sm font-medium text-dark-100">{g.name}</div>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className={`badge ${TYPE_BADGES[g.type]}`}>{TYPE_LABELS[g.type]}</span>
                      <span className="text-xs text-dark-500">Saved {formatDate(g.createdAt)}</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => openInVisualizer(g)}
                    className="btn-primary text-xs px-3 py-1.5 flex items-center gap-1.5"
                  >
                    <FolderOpen size={13} /> Load in Visualizer
                  </button>
                  <button
                    onClick={() => downloadJson(`${g.name.replace(/\s+/g, '-').toLowerCase()}.json`, g.data)}
                    className="btn-ghost p-2 text-dark-400 hover:text-dark-100"
                    title="Export JSON"
                  >
                    <Download size={14} />
                  </button>
                  {deleteConfirm === g.id ? (
                    <div className="flex items-center gap-1.5">
                      <button onClick={() => deleteGraph(g.id)} className="btn-danger text-xs px-2 py-1">
                        Delete
                      </button>
                      <button onClick={() => setDeleteConfirm(null)} className="btn-secondary text-xs px-2 py-1">
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => setDeleteConfirm(g.id)}
                      className="btn-ghost p-2 text-red-500 hover:text-red-400"
                    >
                      <Trash2 size={15} />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
