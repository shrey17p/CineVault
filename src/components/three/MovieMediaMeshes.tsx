import { useMemo } from 'react'
import type { MovieItem } from '../../types/movie'
import { getMoviePosterTexture } from '../../utils/movieTextureGenerator'

interface MovieMediaMeshProps {
  movie: MovieItem
}

function getShellStyle(format: MovieItem['mediaFormat']) {
  switch (format) {
    case 'uhd-4k':
      return { color: '#111115', roughness: 0.24, metalness: 0.12, transparent: false, opacity: 1 }
    case 'bluray':
      return { color: '#0048a8', roughness: 0.18, metalness: 0.08, transparent: true, opacity: 0.84 }
    case 'criterion':
      return { color: '#e4e4e7', roughness: 0.16, metalness: 0.06, transparent: true, opacity: 0.72 }
    case 'steelbook':
      return { color: '#27272a', roughness: 0.22, metalness: 0.82, transparent: false, opacity: 1 }
    case 'vhs':
      return { color: '#18181b', roughness: 0.65, metalness: 0.02, transparent: false, opacity: 1 }
    case 'dvd':
    default:
      return { color: '#141418', roughness: 0.3, metalness: 0.08, transparent: false, opacity: 1 }
  }
}

export function MovieMediaMesh({ movie }: MovieMediaMeshProps) {
  const posterTex = useMemo(() => getMoviePosterTexture(movie), [movie])
  const shell = getShellStyle(movie.mediaFormat)

  if (movie.mediaFormat === 'vhs') {
    // Tall retro VHS cardboard slipcase with inner black cassette visible at the bottom edge
    const w = 1.38
    const h = 2.08
    const d = 0.26
    return (
      <group>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[w, h, d]} />
          <meshStandardMaterial color="#18181b" roughness={0.62} />
        </mesh>
        {/* Front printed cardboard sleeve */}
        <mesh position={[0, 0, d / 2 + 0.003]}>
          <planeGeometry args={[w - 0.04, h - 0.04]} />
          <meshStandardMaterial map={posterTex} roughness={0.48} />
        </mesh>
        {/* Molded black VHS tape edge peeking slightly at the bottom opening */}
        <mesh position={[0, -h / 2 - 0.015, 0]}>
          <boxGeometry args={[w - 0.12, 0.04, d - 0.06]} />
          <meshStandardMaterial color="#09090b" roughness={0.4} />
        </mesh>
      </group>
    )
  }

  // 4K UHD / Blu-ray / Criterion / DVD / Steelbook keep-case (clean case, NO protruding disc)
  const isDvd = movie.mediaFormat === 'dvd'
  const caseW = 1.4
  const caseH = isDvd ? 1.98 : 1.88
  const caseD = movie.mediaFormat === 'criterion' ? 0.21 : 0.17

  return (
    <group>
      {/* Molded Plastic / Steelbook Shell */}
      <mesh castShadow receiveShadow>
        <boxGeometry args={[caseW, caseH, caseD]} />
        <meshPhysicalMaterial
          color={shell.color}
          roughness={shell.roughness}
          metalness={shell.metalness}
          transparent={shell.transparent}
          opacity={shell.opacity}
          clearcoat={movie.mediaFormat === 'steelbook' ? 0.75 : 0.85}
        />
      </mesh>

      {/* Rounded Spine */}
      <mesh position={[-caseW / 2, 0, 0]}>
        <cylinderGeometry args={[caseD / 2, caseD / 2, caseH, 16]} />
        <meshPhysicalMaterial
          color={movie.mediaFormat === 'steelbook' ? movie.accentColor : shell.color}
          roughness={shell.roughness}
          metalness={shell.metalness}
          clearcoat={0.75}
        />
      </mesh>

      {/* Glossy Poster Sleeve */}
      <mesh position={[0.02, 0, caseD / 2 + 0.003]}>
        <planeGeometry args={[caseW - 0.1, caseH - 0.1]} />
        <meshPhysicalMaterial
          map={posterTex}
          roughness={0.18}
          clearcoat={0.9}
          metalness={movie.mediaFormat === 'steelbook' ? 0.22 : 0.04}
        />
      </mesh>
    </group>
  )
}
