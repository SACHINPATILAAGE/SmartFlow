import { useState, useEffect, useRef, useCallback } from 'react'

export function useTracePlayback(totalSteps: number, initialSpeed = 1000) {
  const [currentStep, setCurrentStep] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)
  const [playSpeed, setPlaySpeed] = useState(initialSpeed)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => {
    if (isPlaying && totalSteps > 0) {
      intervalRef.current = setInterval(() => {
        setCurrentStep((s) => {
          if (s >= totalSteps - 1) {
            setIsPlaying(false)
            return s
          }
          return s + 1
        })
      }, playSpeed)
    }
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
        intervalRef.current = null
      }
    }
  }, [isPlaying, totalSteps, playSpeed])

  const resetPlayback = useCallback(() => {
    setCurrentStep(0)
    setIsPlaying(false)
  }, [])

  const jumpToStep = useCallback((step: number) => {
    setCurrentStep(step)
    setIsPlaying(false)
  }, [])

  const stepBack = useCallback(() => {
    setCurrentStep((s) => Math.max(0, s - 1))
  }, [])

  const stepForward = useCallback(() => {
    setCurrentStep((s) => Math.min(Math.max(0, totalSteps - 1), s + 1))
  }, [totalSteps])

  const togglePlay = useCallback(() => {
    setIsPlaying((p) => !p)
  }, [])

  return {
    currentStep,
    isPlaying,
    playSpeed,
    setPlaySpeed,
    resetPlayback,
    jumpToStep,
    stepBack,
    stepForward,
    togglePlay,
  }
}

