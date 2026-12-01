import React from 'react'
import { Code2 } from 'lucide-react'
import { PSEUDOCODE_MAP } from '../../utils/pseudocode'

interface PseudocodePanelProps {
  algorithmId: string
  activeOperation?: string
}

export default function PseudocodePanel({ algorithmId, activeOperation }: PseudocodePanelProps) {
  const spec = PSEUDOCODE_MAP[algorithmId]
  if (!spec) return null

  const activeLines = activeOperation ? spec.opLines[activeOperation] || [] : []

  return (
    <div className="card p-4">
      <div className="flex items-center justify-between gap-2 mb-3">
        <h3 className="text-sm font-semibold text-dark-200 flex items-center gap-2">
          <Code2 size={15} className="text-primary-400" />
          Live Pseudocode
        </h3>
        <div className="flex items-center gap-2">
          {activeOperation && (
            <span className="badge badge-blue uppercase text-[10px]">{activeOperation}</span>
          )}
          <span className="text-[11px] text-dark-400 font-mono">{spec.unit}</span>
        </div>
      </div>

      <div className="bg-dark-950 border border-dark-800 rounded-xl p-2.5 font-mono text-xs overflow-x-auto space-y-0.5">
        {spec.lines.map((line, idx) => {
          const isActive = activeLines.includes(idx)
          return (
            <div
              key={idx}
              className={`flex items-center gap-3 px-2.5 py-1 rounded transition-colors ${
                isActive
                  ? 'bg-primary-900/70 border-l-2 border-primary-400 text-primary-100 font-semibold'
                  : 'text-dark-400 border-l-2 border-transparent'
              }`}
            >
              <span className="text-[10px] text-dark-600 w-4 text-right select-none shrink-0">
                {idx + 1}
              </span>
              <span className="whitespace-pre">{line}</span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

