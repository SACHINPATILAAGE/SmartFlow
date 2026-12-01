import React from 'react'
import { Play, Pause, SkipBack, SkipForward, RotateCcw, Info } from 'lucide-react'

interface TraceStepLike {
  operation: string
  description: string
}

interface TracePlaybackBarProps {
  currentStep: number
  totalSteps: number
  isPlaying: boolean
  playSpeed: number
  onPlaySpeedChange: (speed: number) => void
  onReset: () => void
  onStepBack: () => void
  onTogglePlay: () => void
  onStepForward: () => void
  curStep: TraceStepLike | null
  progressClassName?: string
  showSpeedLabel?: boolean
  renderBadges?: () => React.ReactNode
}

export function TracePlaybackBar({
  currentStep,
  totalSteps,
  isPlaying,
  playSpeed,
  onPlaySpeedChange,
  onReset,
  onStepBack,
  onTogglePlay,
  onStepForward,
  curStep,
  progressClassName = 'from-primary-500 to-cyan-400',
  showSpeedLabel = false,
  renderBadges,
}: TracePlaybackBarProps) {
  return (
    <div className="card p-4">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <div className="flex items-center gap-2">
          <button onClick={onReset} className="btn-ghost p-2" title="Restart">
            <RotateCcw size={15} />
          </button>
          <button
            onClick={onStepBack}
            disabled={currentStep === 0}
            className="btn-ghost p-2 disabled:opacity-40"
            title="Previous step"
          >
            <SkipBack size={15} />
          </button>
          <button onClick={onTogglePlay} className="btn-primary px-4 py-2 flex items-center gap-2">
            {isPlaying ? (
              <>
                <Pause size={15} /> Pause
              </>
            ) : (
              <>
                <Play size={15} /> Play
              </>
            )}
          </button>
          <button
            onClick={onStepForward}
            disabled={currentStep >= totalSteps - 1}
            className="btn-ghost p-2 disabled:opacity-40"
            title="Next step"
          >
            <SkipForward size={15} />
          </button>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-xs text-dark-400 font-mono">
            Step {currentStep + 1}/{totalSteps}
          </span>
          {showSpeedLabel && <span className="text-xs text-dark-500">Speed</span>}
          <input
            type="range"
            min={200}
            max={2500}
            step={100}
            value={playSpeed}
            onChange={(e) => onPlaySpeedChange(+e.target.value)}
            className="w-24 accent-primary-500"
          />
        </div>
      </div>

      <div className="h-1.5 bg-dark-700 rounded-full mb-3 overflow-hidden">
        <div
          className={`h-full bg-gradient-to-r ${progressClassName} rounded-full transition-all duration-200`}
          style={{ width: `${(currentStep / Math.max(1, totalSteps - 1)) * 100}%` }}
        />
      </div>

      {curStep && (
        <div className="bg-dark-800/90 rounded-lg p-3 text-sm border border-dark-700">
          <div className="flex items-start gap-2.5">
            <Info size={15} className="text-primary-400 mt-0.5 shrink-0" />
            <div className="flex-1 min-w-0">
              {renderBadges ? (
                renderBadges()
              ) : (
                <span className="badge badge-blue uppercase text-[11px]">{curStep.operation}</span>
              )}
              <p className="text-dark-200 mt-1.5 text-sm">{curStep.description}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

interface ExecutionTraceListProps {
  trace: TraceStepLike[]
  currentStep: number
  onSelectStep: (step: number) => void
  opWidthClass?: string
}

export function ExecutionTraceList({
  trace,
  currentStep,
  onSelectStep,
  opWidthClass = 'w-32',
}: ExecutionTraceListProps) {
  return (
    <div className="card p-4">
      <h3 className="text-sm font-semibold text-dark-200 mb-3">
        Execution Trace ({trace.length} steps)
      </h3>
      <div className="space-y-1 max-h-64 overflow-y-auto pr-1">
        {trace.map((s, i) => (
          <div
            key={i}
            onClick={() => onSelectStep(i)}
            className={`flex items-start gap-2.5 px-3 py-2 rounded-lg cursor-pointer text-xs transition-colors ${
              i === currentStep
                ? 'bg-primary-900/70 border border-primary-600 text-primary-100'
                : i < currentStep
                ? 'bg-dark-800/80 text-dark-300'
                : 'hover:bg-dark-800 text-dark-400'
            }`}
          >
            <span className="text-dark-500 w-5 shrink-0 font-mono">{i + 1}</span>
            <span
              className={`font-medium uppercase ${opWidthClass} shrink-0 ${
                i === currentStep ? 'text-primary-300' : 'text-dark-400'
              }`}
            >
              {s.operation}
            </span>
            <span className="truncate">{s.description}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

