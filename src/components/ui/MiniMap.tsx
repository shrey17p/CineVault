import { useRef, useEffect, useState } from 'react'
import { CONFIG } from '../grid/gridConfig'
import { rigState } from '../grid/gridState'

interface MiniMapProps {
  gridDims: { width: number; height: number }
  totalItems: number
  activeIndex: number
  isZoomedIn: boolean
}

export function MiniMap({
  gridDims,
  totalItems,
  activeIndex,
  isZoomedIn,
}: MiniMapProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const zoomRef = useRef(1)
  const centerRef = useRef({ x: 0.5, y: 0.5 })
  const opacityRef = useRef(0)

  const [mapWidthPercent, setMapWidthPercent] = useState(8)
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 })

  const aspectRatio = Math.max(0.5, gridDims.width / Math.max(0.1, gridDims.height))
  const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1

  useEffect(() => {
    const updateDimensions = () => {
      let widthPercent = 8
      if (window.innerWidth < 480) widthPercent = 20
      else if (window.innerWidth < 768) widthPercent = 15
      setMapWidthPercent(widthPercent)

      const width = (window.innerWidth * widthPercent) / 100
      const height = width / aspectRatio
      setDimensions({ width, height })
    }
    updateDimensions()
    window.addEventListener('resize', updateDimensions)
    return () => window.removeEventListener('resize', updateDimensions)
  }, [aspectRatio])

  const cols = Math.min(CONFIG.gridCols, Math.max(1, totalItems))
  const rows = Math.max(1, Math.ceil(totalItems / cols))

  useEffect(() => {
    let rafId = 0

    const draw = () => {
      if (!containerRef.current || !canvasRef.current) {
        rafId = requestAnimationFrame(draw)
        return
      }

      const isMobile = window.innerWidth < 768
      const isActive = rigState.isDragging || rigState.activeId !== null
      const shouldShow = isMobile ? isActive && isZoomedIn : isActive
      const targetOp = shouldShow ? 1 : 0
      opacityRef.current += (targetOp - opacityRef.current) * 0.1
      containerRef.current.style.opacity = String(opacityRef.current)

      if (opacityRef.current < 0.02) {
        rafId = requestAnimationFrame(draw)
        return
      }

      const isFocused = activeIndex >= 0
      const targetZoom = isFocused ? 2.5 : 1
      let targetCenterX = 0.5
      let targetCenterY = 0.5

      if (isFocused) {
        const col = activeIndex % cols
        const row = Math.floor(activeIndex / cols)
        targetCenterX = (col + 0.5) / cols
        targetCenterY = (row + 0.5) / rows
      }

      zoomRef.current += (targetZoom - zoomRef.current) * 0.08
      centerRef.current.x += (targetCenterX - centerRef.current.x) * 0.08
      centerRef.current.y += (targetCenterY - centerRef.current.y) * 0.08

      const canvas = canvasRef.current
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      const w = canvas.width
      const h = canvas.height
      ctx.clearRect(0, 0, w, h)

      ctx.save()
      const z = zoomRef.current
      const cx = centerRef.current.x * w
      const cy = centerRef.current.y * h
      ctx.translate(w / 2, h / 2)
      ctx.scale(z, z)
      ctx.translate(-cx, -cy)

      const baseDotSize = Math.max(w, h) * 0.015
      for (let i = 0; i < totalItems; i++) {
        const c = i % cols
        const r = Math.floor(i / cols)
        const nX = (c + 0.5) / cols
        const nY = (r + 0.5) / rows
        const isSelected = activeIndex === i
        const dotSize = isSelected ? baseDotSize * 2 : baseDotSize

        ctx.beginPath()
        ctx.arc(nX * w, nY * h, dotSize, 0, Math.PI * 2)
        ctx.fillStyle = isSelected ? '#FFB000' : 'rgba(255, 255, 255, 0.45)'
        ctx.fill()
      }

      if (!isFocused) {
        const offPctX = -rigState.current.x / Math.max(1, gridDims.width)
        const offPctY = rigState.current.y / Math.max(1, gridDims.height)
        const vFov = (45 * Math.PI) / 180
        const viewHeight = 2 * Math.tan(vFov / 2) * 10
        const viewWidth = viewHeight * (window.innerWidth / window.innerHeight)

        const rectW = Math.min(viewWidth / Math.max(1, gridDims.width), 1) * w
        const rectH = Math.min(viewHeight / Math.max(1, gridDims.height), 1) * h
        const rectX = (0.5 + offPctX) * w - rectW / 2
        const rectY = (0.5 + offPctY) * h - rectH / 2

        ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)'
        ctx.lineWidth = 1.5 / z
        ctx.strokeRect(rectX, rectY, rectW, rectH)
      }

      ctx.restore()
      rafId = requestAnimationFrame(draw)
    }

    rafId = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(rafId)
  }, [gridDims, cols, rows, totalItems, activeIndex, isZoomedIn])

  return (
    <div
      ref={containerRef}
      className="fixed bottom-[calc(5.5rem+env(safe-area-inset-bottom))] right-[2vw] md:bottom-[2vh]"
      style={{
        position: 'fixed',
        width: `${mapWidthPercent}vw`,
        aspectRatio: String(aspectRatio),
        background: 'rgba(0,0,0,0.45)',
        backdropFilter: 'blur(10px)',
        opacity: 0,
        border: '1px solid rgba(255,255,255,0.2)',
        overflow: 'hidden',
        pointerEvents: 'none',
        zIndex: 100,
      }}
    >
      <canvas
        ref={canvasRef}
        width={Math.max(1, Math.round(dimensions.width * dpr))}
        height={Math.max(1, Math.round(dimensions.height * dpr))}
        style={{ width: '100%', height: '100%' }}
      />
    </div>
  )
}
