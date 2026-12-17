import { useMemo } from 'react'
import type { MovieItem } from '../../types/movie'
import { CONFIG } from './gridConfig'
import { calculateGridDimensions } from './gridState'
import { MovieTile } from './MovieTile'

interface GridCanvasProps {
  allMovies: MovieItem[]
  matchedIds: Set<string>
  onSelectChange: (id: string | null) => void
}

export function GridCanvas({ allMovies, matchedIds, onSelectChange }: GridCanvasProps) {
  const { mappedItems, wrapWidth, wrapHeight } = useMemo(() => {
    const spacing = CONFIG.itemSize + CONFIG.gap
    const matchedCount = matchedIds.size
    const filteredDims = calculateGridDimensions(matchedCount)
    const originalDims = calculateGridDimensions(allMovies.length)
    const cols = Math.min(CONFIG.gridCols, Math.max(1, matchedCount))

    let filteredIdx = 0
    const items = allMovies.map((movie, i) => {
      const matches = matchedIds.has(movie.id)
      let basePos: { x: number; y: number }

      if (matches) {
        const col = filteredIdx % cols
        const row = Math.floor(filteredIdx / cols)
        basePos = {
          x: col * spacing - filteredDims.width / 2 + spacing / 2,
          y: -(row * spacing) + filteredDims.height / 2 - spacing / 2,
        }
        filteredIdx++
      } else {
        const col = i % CONFIG.gridCols
        const row = Math.floor(i / CONFIG.gridCols)
        basePos = {
          x: col * spacing - originalDims.width / 2 + spacing / 2,
          y: -(row * spacing) + originalDims.height / 2 - spacing / 2,
        }
      }

      return { movie, basePos, matches }
    })

    return {
      mappedItems: items,
      wrapWidth: filteredDims.width,
      wrapHeight: filteredDims.height,
    }
  }, [allMovies, matchedIds])

  return (
    <>
      {mappedItems.map(({ movie, basePos, matches }) => (
        <MovieTile
          key={movie.id}
          movie={movie}
          basePos={basePos}
          wrapWidth={wrapWidth}
          wrapHeight={wrapHeight}
          matchesFilter={matches}
          onSelectChange={onSelectChange}
        />
      ))}
    </>
  )
}
