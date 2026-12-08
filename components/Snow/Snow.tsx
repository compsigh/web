'use client'

import { type RefObject, useEffect, useRef } from 'react'

import styles from './Snow.module.css'

// CSS pixels per snow pixel. The canvas is drawn at 1/PIXEL resolution and
// scaled back up with nearest-neighbor, so every flake lands on the grid.
// This only sets flake size; density, speed, and sway are in CSS pixels.
const PIXEL = 2
// One flake per this many square CSS pixels of page.
const AREA_PER_FLAKE = 10800
const MAX_DT = 0.1
// Extra canvas above and below the viewport, as a fraction of its height.
// The canvas scrolls with the page and is only repositioned on the main
// thread, so this hides its edges during fast compositor-driven scrolls.
const OVERSCAN = 0.5

// Flake sprites, drawn centered on the flake's position.
function sprite(rows: string[]) {
  const r = (rows.length - 1) / 2
  const cells: [number, number][] = []
  rows.forEach((row, y) =>
    [...row].forEach((c, x) => {
      if (c === '#') cells.push([x - r, y - r])
    })
  )
  return { cells, r }
}

type Sprite = ReturnType<typeof sprite>

// prettier-ignore
const PLUS = sprite([
  '.#.',
  '###',
  '.#.'
])
// prettier-ignore
const CROSS = sprite([
  '#.#',
  '.#.',
  '#.#'
])
// prettier-ignore
const STAR = sprite([
  '..#..',
  '#.#.#',
  '.###.',
  '#.#.#',
  '..#..'
])

type Flake = {
  x: number
  y: number
  near: boolean
  sprite: Sprite
  speed: number
  alpha: number
  swayPhase: number
  swaySpeed: number
  swayAmount: number
}

const REDUCED_MOTION = '(prefers-reduced-motion: reduce)'
// How much farther near flakes shift than far ones under parallax.
const NEAR_PARALLAX = 1.25

function rand(min: number, max: number) {
  return min + Math.random() * (max - min)
}

function pick<T>(items: T[]) {
  return items[Math.floor(Math.random() * items.length)]
}

function createFlake(cols: number, y: number): Flake {
  // Two layers: small, slow, faint flakes in the back; bigger, faster ones up front.
  const near = Math.random() < 0.3
  return {
    x: rand(0, cols),
    y,
    near,
    sprite: near ? pick([PLUS, CROSS, STAR, STAR]) : pick([PLUS, CROSS]),
    // In grid cells per second, converted from CSS pixels.
    speed: (near ? rand(36, 54) : rand(15, 27)) / PIXEL,
    alpha: near ? rand(0.6, 0.9) : rand(0.2, 0.4),
    swayPhase: rand(0, Math.PI * 2),
    swaySpeed: rand(0.4, 1.2),
    swayAmount: (near ? rand(3, 9) : rand(1.5, 4.5)) / PIXEL
  }
}

type SnowProps = {
  // Fill the parent element instead of covering the whole scrolling page.
  // The site-wide snow hides itself while a contained one is mounted.
  contained?: boolean
  // How far far-layer flakes are shifted right, in vw, read every frame.
  // Near flakes shift NEAR_PARALLAX times as far.
  parallax?: RefObject<number>
}

export function Snow({ contained = false, parallax }: SnowProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const container = containerRef.current
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!container || !canvas || !ctx) return

    // Flakes live in page coordinates (grid cells from the top of the page),
    // so they scroll with the content. The canvas only covers the viewport
    // plus overscan, and is moved down the page to wherever it's looking.
    // When contained, the "page" is the parent element and nothing scrolls.
    let cols = 0
    let pageRows = 0
    let canvasRows = 0
    let overscanRows = 0
    let canvasTop = NaN
    const flakes: Flake[] = []
    let color = ''
    let frame = 0
    let last = 0

    function readColor() {
      color = getComputedStyle(canvas!).color
    }

    function removeAt(i: number) {
      flakes[i] = flakes[flakes.length - 1]
      flakes.pop()
    }

    function resize() {
      const width = container!.clientWidth
      let height: number
      if (contained) height = container!.clientHeight
      else {
        // The container is absolutely positioned, so it doesn't count toward
        // the body's height.
        height = Math.max(document.body.offsetHeight, window.innerHeight)
        container!.style.height = `${height}px`
      }

      const nextCols = Math.ceil(width / PIXEL)
      const nextPageRows = Math.ceil(height / PIXEL)
      let nextCanvasRows: number
      if (contained) {
        overscanRows = 0
        nextCanvasRows = nextPageRows
      } else {
        const viewRows = Math.ceil(window.innerHeight / PIXEL)
        overscanRows = Math.ceil(viewRows * OVERSCAN)
        nextCanvasRows = viewRows + overscanRows * 2
      }
      if (nextCols !== cols || nextCanvasRows !== canvasRows) {
        canvas!.width = nextCols
        canvas!.height = nextCanvasRows
        canvas!.style.width = `${nextCols * PIXEL}px`
        canvas!.style.height = `${nextCanvasRows * PIXEL}px`
      }
      canvasRows = nextCanvasRows
      canvasTop = NaN

      // Keep existing flakes where they are on the page (stretching
      // horizontally), drop any that are now past the bottom, and top up or
      // trim to match the new area.
      if (cols) for (const f of flakes) f.x *= nextCols / cols
      for (let i = flakes.length - 1; i >= 0; i--)
        if (flakes[i].y - flakes[i].sprite.r >= nextPageRows) removeAt(i)

      const target = Math.round((width * height) / AREA_PER_FLAKE)
      // When the page grows (navigation, content loading in), fill the new
      // stretch at the bottom instead of sprinkling flakes over what's
      // already on screen.
      if (pageRows && nextPageRows > pageRows) {
        const added = Math.round(
          (width * (nextPageRows - pageRows) * PIXEL) / AREA_PER_FLAKE
        )
        for (let n = 0; n < added && flakes.length < target; n++)
          flakes.push(createFlake(nextCols, rand(pageRows, nextPageRows)))
      }
      while (flakes.length < target)
        flakes.push(createFlake(nextCols, rand(0, nextPageRows)))
      while (flakes.length > target)
        removeAt(Math.floor(Math.random() * flakes.length))

      cols = nextCols
      pageRows = nextPageRows
    }

    function tick(now: number) {
      const dt = last ? Math.min((now - last) / 1000, MAX_DT) : 0
      last = now

      // Snap to the grid so flakes stay put relative to the page.
      const top = contained
        ? 0
        : Math.max(0, Math.floor(window.scrollY / PIXEL) - overscanRows)
      if (top !== canvasTop) {
        canvasTop = top
        canvas!.style.transform = `translateY(${top * PIXEL}px)`
      }
      const bottom = top + canvasRows

      // Shifting while drawing, rather than moving the canvas, lets flakes
      // wrap around the edges instead of leaving a gap.
      const shift = parallax
        ? (parallax.current * window.innerWidth) / 100 / PIXEL
        : 0

      ctx!.clearRect(0, 0, cols, canvasRows)
      ctx!.fillStyle = color

      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i]
        f.y += f.speed * dt
        f.swayPhase += f.swaySpeed * dt
        if (f.y - f.sprite.r >= pageRows) {
          const next = createFlake(cols, 0)
          next.y = -next.sprite.r - 1
          flakes[i] = next
          continue
        }
        if (f.y + f.sprite.r < top || f.y - f.sprite.r >= bottom) continue
        const x = Math.round(
          f.x +
            Math.sin(f.swayPhase) * f.swayAmount +
            shift * (f.near ? NEAR_PARALLAX : 1)
        )
        const y = Math.round(f.y) - top
        ctx!.globalAlpha = f.alpha
        for (const [dx, dy] of f.sprite.cells)
          ctx!.fillRect((((x + dx) % cols) + cols) % cols, y + dy, 1, 1)
      }

      frame = requestAnimationFrame(tick)
    }

    function start() {
      if (frame) return
      last = 0
      frame = requestAnimationFrame(tick)
    }

    function stop() {
      cancelAnimationFrame(frame)
      frame = 0
      ctx!.clearRect(0, 0, cols, canvasRows)
    }

    const motion = window.matchMedia(REDUCED_MOTION)
    function onMotionChange() {
      if (motion.matches) stop()
      else start()
    }

    // The page's height changes on navigation and as content loads.
    const sizeObserver = new ResizeObserver(resize)
    sizeObserver.observe(contained ? container : document.body)

    readColor()
    resize()
    onMotionChange()
    window.addEventListener('resize', resize)
    motion.addEventListener('change', onMotionChange)

    return () => {
      stop()
      sizeObserver.disconnect()
      window.removeEventListener('resize', resize)
      motion.removeEventListener('change', onMotionChange)
    }
  }, [contained, parallax])

  return (
    <div
      ref={containerRef}
      className={contained ? `${styles.snow} ${styles.contained}` : styles.snow}
      aria-hidden
    >
      <canvas ref={canvasRef} className={styles.canvas} />
    </div>
  )
}
