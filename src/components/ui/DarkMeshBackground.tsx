import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'

const NOISE_SVG = `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='1'/%3E%3C/svg%3E")`

export function DarkMeshBackground() {
  const [pointer, setPointer] = useState({ x: 50, y: 45 })

  useEffect(() => {
    let rafId = 0
    const onMove = (e: PointerEvent) => {
      if (rafId) return
      rafId = requestAnimationFrame(() => {
        setPointer({
          x: (e.clientX / Math.max(1, window.innerWidth)) * 100,
          y: (e.clientY / Math.max(1, window.innerHeight)) * 100,
        })
        rafId = 0
      })
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => {
      window.removeEventListener('pointermove', onMove)
      if (rafId) cancelAnimationFrame(rafId)
    }
  }, [])

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#050509]"
    >
      {/* Base deep cinema aurora sweep */}
      <div
        className="absolute inset-0 opacity-90"
        style={{
          background:
            'radial-gradient(ellipse 80% 60% at 15% 15%, rgba(67, 56, 202, 0.34), transparent 65%), radial-gradient(ellipse 75% 65% at 85% 20%, rgba(157, 23, 77, 0.28), transparent 60%), radial-gradient(ellipse 70% 60% at 75% 85%, rgba(14, 116, 144, 0.3), transparent 62%), radial-gradient(ellipse 65% 55% at 20% 85%, rgba(109, 40, 217, 0.26), transparent 60%)',
        }}
      />

      {/* Luminous overlapping mesh blobs with screen blending */}
      <motion.div
        animate={{
          x: ['-8%', '10%', '-4%'],
          y: ['-6%', '8%', '-8%'],
          scale: [1, 1.18, 0.96],
          rotate: [0, 18, -10],
        }}
        transition={{ duration: 16, repeat: Infinity, repeatType: 'mirror', ease: 'easeInOut' }}
        className="absolute -left-[12%] -top-[18%] h-[62vw] w-[62vw] max-h-[780px] max-w-[780px] rounded-full opacity-75 blur-[110px] mix-blend-screen"
        style={{
          background:
            'conic-gradient(from 120deg at 50% 50%, rgba(79, 70, 229, 0.72), rgba(147, 51, 234, 0.55), rgba(14, 165, 233, 0.35), rgba(79, 70, 229, 0.72))',
        }}
      />

      <motion.div
        animate={{
          x: ['8%', '-12%', '5%'],
          y: ['8%', '-10%', '6%'],
          scale: [1.04, 0.9, 1.16],
          rotate: [0, -22, 12],
        }}
        transition={{ duration: 20, repeat: Infinity, repeatType: 'mirror', ease: 'easeInOut' }}
        className="absolute -bottom-[18%] -right-[10%] h-[58vw] w-[58vw] max-h-[740px] max-w-[740px] rounded-full opacity-70 blur-[115px] mix-blend-screen"
        style={{
          background:
            'conic-gradient(from 240deg at 50% 50%, rgba(219, 39, 119, 0.55), rgba(217, 119, 6, 0.32), rgba(124, 58, 237, 0.6), rgba(219, 39, 119, 0.55))',
        }}
      />

      <motion.div
        animate={{
          x: ['-6%', '12%', '-5%'],
          y: ['10%', '-8%', '8%'],
          scale: [0.94, 1.15, 1],
        }}
        transition={{ duration: 18, repeat: Infinity, repeatType: 'mirror', ease: 'easeInOut' }}
        className="absolute bottom-[6%] left-[20%] h-[46vw] w-[46vw] max-h-[600px] max-w-[600px] rounded-full opacity-65 blur-[105px] mix-blend-screen"
        style={{
          background:
            'radial-gradient(circle, rgba(6, 182, 212, 0.45) 0%, rgba(37, 99, 235, 0.28) 55%, transparent 100%)',
        }}
      />

      {/* Subtle interactive pointer glow */}
      <div
        className="absolute inset-0 transition-opacity duration-500"
        style={{
          background: `radial-gradient(520px circle at ${pointer.x}% ${pointer.y}%, rgba(167, 139, 250, 0.14), rgba(56, 189, 248, 0.06) 40%, transparent 72%)`,
        }}
      />

      {/* Anti-banding cinema film grain */}
      <div
        className="absolute inset-0 opacity-[0.045] mix-blend-overlay"
        style={{
          backgroundImage: NOISE_SVG,
          backgroundRepeat: 'repeat',
          backgroundSize: '180px 180px',
        }}
      />

      {/* Soft edge vignette */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 50%, transparent 32%, rgba(3, 3, 7, 0.62) 100%)',
        }}
      />
    </div>
  )
}
