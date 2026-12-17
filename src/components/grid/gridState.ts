import * as THREE from 'three'
import { CONFIG } from './gridConfig'

export const rigState = {
  target: new THREE.Vector3(0, 0, 0),
  current: new THREE.Vector3(0, 0, 0),
  velocity: new THREE.Vector3(0, 0, 0),
  zoom: CONFIG.zoomOut,
  isDragging: false,
  activeId: null as string | null,
}

export const calculateGridDimensions = (count: number) => {
  const cols = Math.min(CONFIG.gridCols, Math.max(1, count))
  const rows = Math.max(1, Math.ceil(count / CONFIG.gridCols))
  const spacing = CONFIG.itemSize + CONFIG.gap
  return {
    width: cols * spacing,
    height: rows * spacing,
  }
}
