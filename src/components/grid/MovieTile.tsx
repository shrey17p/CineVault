import { useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { easing } from 'maath'
import type { MovieItem } from '../../types/movie'
import { CONFIG } from './gridConfig'
import { rigState } from './gridState'
import { MovieMediaMesh } from '../three/MovieMediaMeshes'

function wrapCoord(val: number, span: number): number {
  const half = span / 2
  return ((((val + half) % span) + span) % span) - half
}

interface MovieTileProps {
  movie: MovieItem
  basePos: { x: number; y: number }
  wrapWidth: number
  wrapHeight: number
  matchesFilter: boolean
  onSelectChange: (id: string | null) => void
}

export function MovieTile({
  movie,
  basePos,
  wrapWidth,
  wrapHeight,
  matchesFilter,
  onSelectChange,
}: MovieTileProps) {
  const ref = useRef<THREE.Group>(null)
  const mediaGroupRef = useRef<THREE.Group>(null)
  const [hovered, setHovered] = useState(false)
  const pointerTilt = useRef({ x: 0, y: 0 })

  const focusZ = useRef(0)
  const rotationX = useRef(0)
  const rotationY = useRef(0)
  const curveZ = useRef(0)
  const animatedPos = useRef({ x: basePos.x, y: basePos.y })
  const filterScale = useRef(matchesFilter ? 1 : CONFIG.filterScaleTarget)
  const interactionScaleRef = useRef(1)

  const canWrap = matchesFilter && wrapWidth > 22 && wrapHeight > 14

  useFrame((state, delta) => {
    const g = ref.current
    if (!g) return

    easing.damp(animatedPos.current, 'x', basePos.x, 0.18, delta)
    easing.damp(animatedPos.current, 'y', basePos.y, 0.18, delta)

    const targetFilterScale = matchesFilter ? 1 : 0.001
    easing.damp(filterScale, 'current', targetFilterScale, CONFIG.filterOpacityDamp, delta)

    if (!matchesFilter && filterScale.current < 0.03) {
      g.visible = false
      return
    }

    const rawX = animatedPos.current.x + rigState.current.x
    const rawY = animatedPos.current.y + rigState.current.y
    const x = canWrap ? wrapCoord(rawX, wrapWidth) : rawX
    const y = canWrap ? wrapCoord(rawY, wrapHeight) : rawY

    const currentCull = CONFIG.cullDistance * (rigState.zoom / 10)
    const isPositionVisible = Math.abs(x) < currentCull && Math.abs(y) < currentCull
    if (!isPositionVisible && rigState.activeId !== movie.id) {
      g.visible = false
      return
    }
    g.visible = true

    const isZoomedIn = rigState.zoom <= CONFIG.zoomIn + 0.5
    const maxZoom = CONFIG.zoomOut || 16.5
    const zoomRatio = isZoomedIn
      ? 0
      : THREE.MathUtils.clamp((rigState.zoom - CONFIG.zoomIn) / (maxZoom - CONFIG.zoomIn), 0, 1)
    const smoothRatio = easing.cubic.inOut(zoomRatio)

    const distSq = x * x + y * y
    const dist = Math.sqrt(distSq)
    const targetCurveZ = -distSq * CONFIG.curvatureStrength * smoothRatio

    const rotationIntensity = Math.min(dist * 0.4, 2.0) * smoothRatio
    const rotX = y * CONFIG.curvatureStrength * CONFIG.rotationStrength * rotationIntensity
    const rotY = -x * CONFIG.curvatureStrength * CONFIG.rotationStrength * rotationIntensity

    const isFocusMode = rigState.activeId !== null
    const isActive = rigState.activeId === movie.id
    const isHovered = hovered && matchesFilter

    let targetScale = 1.0
    let targetFocusZ = 0

    if (isFocusMode) {
      if (isActive) {
        targetScale = CONFIG.focusScale
        targetFocusZ = 2.4
      } else {
        targetScale = CONFIG.dimScale
        targetFocusZ = -2.4
      }
    } else {
      targetScale = isHovered && !rigState.isDragging ? 1.08 : 1.0
      targetFocusZ = isHovered && !rigState.isDragging ? 0.6 : 0
    }

    easing.damp(interactionScaleRef, 'current', targetScale, 0.16, delta)
    const combinedScale = interactionScaleRef.current * filterScale.current
    g.scale.setScalar(combinedScale)

    easing.damp(focusZ, 'current', targetFocusZ, 0.2, delta)
    easing.damp(curveZ, 'current', targetCurveZ, 0.2, delta)
    g.position.set(x, y, curveZ.current + focusZ.current)

    easing.damp(rotationX, 'current', rotX, 0.2, delta)
    easing.damp(rotationY, 'current', rotY, 0.2, delta)
    g.rotation.set(rotationX.current, rotationY.current, 0)

    if (mediaGroupRef.current) {
      if (isActive) {
        const swayY = Math.sin(state.clock.elapsedTime * 0.9) * 0.24
        const targetY = isHovered ? pointerTilt.current.y : swayY
        const targetX = isHovered ? pointerTilt.current.x : Math.cos(state.clock.elapsedTime * 0.7) * 0.05
        easing.damp(mediaGroupRef.current.rotation, 'y', targetY, 0.18, delta)
        easing.damp(mediaGroupRef.current.rotation, 'x', targetX, 0.18, delta)
      } else if (isHovered && !isFocusMode) {
        easing.damp(mediaGroupRef.current.rotation, 'y', pointerTilt.current.y, 0.15, delta)
        easing.damp(mediaGroupRef.current.rotation, 'x', pointerTilt.current.x, 0.15, delta)
      } else {
        easing.damp(mediaGroupRef.current.rotation, 'y', 0, 0.2, delta)
        easing.damp(mediaGroupRef.current.rotation, 'x', 0, 0.2, delta)
      }
    }
  })

  const handleClick = (e: { stopPropagation: () => void }) => {
    if (!matchesFilter) return
    e.stopPropagation()
    if (rigState.isDragging) return

    if (rigState.activeId === movie.id) {
      rigState.activeId = null
      onSelectChange(null)
    } else {
      const isDesktop = window.innerWidth >= 768
      const leftOffset = isDesktop ? 2.0 : 0
      // +Y is up in the scene: keep the focused cover in the upper area on phones
      // so it isn't hidden behind the details sheet.
      const topOffset = isDesktop ? 0 : 1.8
      const rawX = animatedPos.current.x + rigState.current.x
      const rawY = animatedPos.current.y + rigState.current.y
      const currentX = canWrap ? wrapCoord(rawX, wrapWidth) : rawX
      const currentY = canWrap ? wrapCoord(rawY, wrapHeight) : rawY

      rigState.target.set(
        rigState.current.x - currentX - leftOffset,
        rigState.current.y - currentY + topOffset,
        0
      )
      rigState.activeId = movie.id
      rigState.zoom = CONFIG.zoomIn
      onSelectChange(movie.id)
    }
  }

  return (
    <group ref={ref}>
      <mesh
        onPointerOver={(e) => {
          e.stopPropagation()
          setHovered(true)
        }}
        onPointerMove={(e) => {
          if (!hovered) return
          const g = ref.current
          if (!g) return
          const dx = e.point.x - g.position.x
          const dy = e.point.y - g.position.y
          pointerTilt.current = {
            x: THREE.MathUtils.clamp(-dy * 0.28, -0.35, 0.35),
            y: THREE.MathUtils.clamp(dx * 0.35, -0.45, 0.45),
          }
        }}
        onPointerOut={() => {
          setHovered(false)
          pointerTilt.current = { x: 0, y: 0 }
        }}
        onClick={handleClick}
      >
        <planeGeometry args={[2.1, 2.3]} />
        <meshBasicMaterial visible={false} />
      </mesh>

      <group ref={mediaGroupRef}>
        <MovieMediaMesh movie={movie} />
      </group>
    </group>
  )
}
