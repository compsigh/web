'use client'

import { useRef, useEffect } from 'react'

import { Moon } from '@/components/Moon'
import { Snow } from '@/components/Snow'

import styles from './NeonSunsetVideo.module.css'

// How far each layer shifts, in vw, with the mouse at either edge. The snow
// shifts more than the moon so the moon reads as farther away.
const MOON_SHIFT = 10
const SNOW_SHIFT = 11

export function NeonSunsetVideo() {
  const videoRef = useRef<HTMLVideoElement>(null)
  const moonRef = useRef<HTMLDivElement>(null)
  const snowShiftRef = useRef(0)

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia(`(prefers-reduced-motion: reduce)`).matches
    if (prefersReducedMotion && videoRef.current)
      videoRef.current.playbackRate = 0

    function handleMouseMove(event: MouseEvent) {
      if (prefersReducedMotion) return
      const { clientX } = event
      const { innerWidth } = window
      const offsetX = ((clientX / innerWidth) - 0.5) * -2
      const offsetY = 0

      if (videoRef.current)
        videoRef.current.style.transform = `translate(${-50 + offsetX * 5}%, ${-50 + offsetY * 5}%)`
      if (moonRef.current)
        moonRef.current.style.transform = `translate(${offsetX * MOON_SHIFT}vw, ${offsetY * 50}px)`
      snowShiftRef.current = offsetX * SNOW_SHIFT
    }

    window.addEventListener('mousemove', handleMouseMove)
    return () => window.removeEventListener('mousemove', handleMouseMove)
  }, [])

  return (
    <>
      <div id={styles.container}>
        <div id={styles.layer}>
          <video
            ref={videoRef}
            id={styles.video}
            src="/assets/neon-sunset.mp4"
            autoPlay
            loop
            muted
            playsInline
          />
          <div id={styles["video-mask"]} />
          <div
            ref={moonRef}
            id={styles["moon-wrapper"]}
          >
            <Moon />
          </div>
          <div id={styles["snow-wrapper"]}>
            <Snow contained parallax={snowShiftRef} />
          </div>
        </div>
      </div>
    </>
  )
}
