import { useRef, useEffect } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { easing } from 'maath'
import { CONFIG } from './gridConfig'
import { rigState } from './gridState'

interface RigProps {
  gridW: number
  gridH: number
  onSelectChange?: (activeId: string | null) => void
}

export function Rig({ gridW, gridH, onSelectChange }: RigProps) {
  const { camera, gl } = useThree()
  const prevPos = useRef(new THREE.Vector3())
  const hasSetInitialZoom = useRef(false)

  useEffect(() => {
    if (!hasSetInitialZoom.current && rigState.zoom) {
      camera.position.z = rigState.zoom
      hasSetInitialZoom.current = true
    }
  }, [camera])

  useEffect(() => {
    const perspCam = camera as THREE.PerspectiveCamera
    const canvas = gl.domElement
    let isDown = false
    let startX = 0
    let startY = 0
    let initialRigX = 0
    let initialRigY = 0
    let maxDragDistance = 0

    const onDown = (e: PointerEvent) => {
      isDown = true
      startX = e.clientX
      startY = e.clientY
      initialRigX = rigState.target.x
      initialRigY = rigState.target.y
      maxDragDistance = 0
      rigState.isDragging = false
      canvas.style.cursor = 'grabbing'
    }

    const onMove = (e: PointerEvent) => {
      if (!isDown) return
      const dx = e.clientX - startX
      const dy = e.clientY - startY
      const distance = Math.sqrt(dx * dx + dy * dy)
      maxDragDistance = Math.max(maxDragDistance, distance)

      const threshold = 'ontouchstart' in window ? 15 : CONFIG.clickThreshold
      if (maxDragDistance > threshold) {
        rigState.isDragging = true
        if (rigState.activeId !== null) {
          rigState.activeId = null
          onSelectChange?.(null)
        }
      }

      const dist = perspCam.position.z
      const vFov = (perspCam.fov * Math.PI) / 180
      const visibleHeight = 2 * Math.tan(vFov / 2) * dist
      const sensitivity = (visibleHeight / window.innerHeight) * CONFIG.dragSpeed

      const rawTargetX = initialRigX + dx * sensitivity
      const rawTargetY = initialRigY - dy * sensitivity
      rigState.target.set(rawTargetX, rawTargetY, 0)
    }

    const onUp = () => {
      if (!isDown) return
      isDown = false
      setTimeout(() => {
        rigState.isDragging = false
      }, 30)
      canvas.style.cursor = 'grab'
    }

    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      rigState.zoom = THREE.MathUtils.clamp(rigState.zoom + e.deltaY * 0.015, 7, 26)
    }

    canvas.style.cursor = 'grab'
    canvas.addEventListener('pointerdown', onDown)
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
    canvas.addEventListener('wheel', onWheel, { passive: false })

    return () => {
      canvas.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
      canvas.removeEventListener('wheel', onWheel)
    }
  }, [gl, camera, gridW, gridH, onSelectChange])

  useFrame((_, delta) => {
    easing.damp3(rigState.current, rigState.target, CONFIG.dampFactor, delta)
    easing.damp(camera.position, 'z', rigState.zoom, CONFIG.zoomDamp, delta)

    rigState.velocity.copy(rigState.current).sub(prevPos.current)
    prevPos.current.copy(rigState.current)

    const zoomFactor = Math.min(1, CONFIG.zoomIn / rigState.zoom)
    const tiltX = rigState.velocity.y * CONFIG.tiltFactor * zoomFactor
    const tiltY = -rigState.velocity.x * CONFIG.tiltFactor * zoomFactor
    easing.damp(camera.rotation, 'x', tiltX, 0.2, delta)
    easing.damp(camera.rotation, 'y', tiltY, 0.2, delta)
  })

  return null
}
