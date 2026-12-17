export const DEFAULT_CONFIG = {
  gridCols: 16,
  itemSize: 2.5,
  gap: 0.45,

  // Physics
  dragSpeed: 2.2,
  dampFactor: 0.2,
  tiltFactor: 0.08,
  clickThreshold: 5,
  dragResistance: 0.25,

  // Camera / Zoom (closer zoomOut fills the entire screen with the curved sphere)
  zoomIn: 8.5,
  zoomOut: 14.5,
  zoomDamp: 0.25,

  // Visuals
  focusScale: 1.42,
  dimScale: 0.45,
  dimOpacity: 0.15,

  // 3D Curvature Effect
  curvatureStrength: 0.014,
  rotationStrength: 0.14,

  // Culling
  cullDistance: 36,

  // Fog
  fogNear: 22,
  fogFar: 95,

  // Animation
  filterOpacityDamp: 0.08,
  filterScaleTarget: 0.45,

  // Tech Background
  bgColor: '#d0d0d0',
  bgOpacity: 0.55,
  bgSpeed: 0.05,
  bgScale: 3.0,
  bgLineThickness: 0.03,
}

export const CONFIG = { ...DEFAULT_CONFIG }
