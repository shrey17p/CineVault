import { useEffect, useRef } from 'react'
import { ostEngine } from '../../utils/ostEngine'

interface OstVisualizerProps {
  isPlaying: boolean
  accentColor?: string
  bars?: number
  height?: number
}

export function OstVisualizer({
  isPlaying,
  accentColor = '#f59e0b',
  bars = 14,
  height = 22,
}: OstVisualizerProps) {
  const barRefs = useRef<(HTMLDivElement | null)[]>([])

  useEffect(() => {
    const buffer = new Uint8Array(new ArrayBuffer(32))
    let rafId = 0

    const tick = (time: number) => {
      const hasSynthData = ostEngine.getFrequencyData(buffer)
      for (let i = 0; i < bars; i++) {
        const el = barRefs.current[i]
        if (!el) continue
        if (!isPlaying) {
          el.style.height = '3px'
        } else if (hasSynthData) {
          const val = buffer[i % 16] ?? 0
          const h = Math.max(3, Math.round((val / 255) * height))
          el.style.height = `${h}px`
        } else {
          // Smooth animated EQ wave while streaming YouTube OST audio
          const wave =
            0.45 +
            0.4 * Math.sin(time * 0.008 + i * 0.85) +
            0.15 * Math.cos(time * 0.015 - i * 1.3)
          const h = Math.max(3, Math.round(Math.max(0.15, Math.min(1, wave)) * height))
          el.style.height = `${h}px`
        }
      }
      if (isPlaying) {
        rafId = requestAnimationFrame(tick)
      }
    }

    rafId = requestAnimationFrame(tick)
    return () => {
      if (rafId) cancelAnimationFrame(rafId)
    }
  }, [isPlaying, bars, height])

  return (
    <div
      className="flex items-end gap-[2.5px]"
      style={{ height: `${height}px` }}
      aria-hidden="true"
    >
      {Array.from({ length: bars }).map((_, idx) => (
        <div
          key={idx}
          ref={(el) => {
            barRefs.current[idx] = el
          }}
          className="w-[3px] rounded-full transition-[height] duration-75"
          style={{
            height: '3px',
            backgroundColor: accentColor,
            opacity: isPlaying ? 0.92 : 0.35,
          }}
        />
      ))}
    </div>
  )
}
