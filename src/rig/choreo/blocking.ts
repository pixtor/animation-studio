import { formats } from '../../core/model'
import type { Format } from '../../core/model'

export interface CastMark {
  x: number
  foot: number
  height: number
  depth: number
}

type Spot = [column: number, row: number]

// Offset aligned columns slightly to keep the cast in x order.
// Three staggered rows leave space for the faces between foreground shoulders.
const tallNine: Spot[] = [
  [-2.5, 1],
  [-1.58, 2],
  [-1.42, 0],
  [-0.5, 1],
  [0.42, 0],
  [0.58, 2],
  [1.5, 1],
  [2.34, 0],
  [2.5, 2],
]
const tallEight: Spot[] = [
  [-2.08, 2],
  [-1.92, 0],
  [-1, 1],
  [-0.08, 2],
  [0.08, 0],
  [1, 1],
  [1.92, 0],
  [2.08, 2],
]
const tallSeven: Spot[] = [
  [-2, 1],
  [-1.08, 2],
  [-0.92, 0],
  [0, 1],
  [0.92, 0],
  [1.08, 2],
  [2, 1],
]
const tallSix: Spot[] = [
  [-2, 2],
  [-1, 1],
  [-0.06, 0],
  [0.06, 2],
  [1, 1],
  [2, 2],
]

/**
 * Positions follow the cast from left to right. Draw in ascending depth order.
 * A mark's height uses the same 935-unit standing figure as the storyboard.
 */
export function castMarks(format: Format, count: number, baseY: number, size: number): CastMark[] {
  const [width, height] = formats[format]
  if (!Number.isInteger(count) || count < 0 || count > tallNine.length)
    throw new RangeError('Можно расставить до девяти персонажей')
  if (count < 4) {
    const centers = [[], [0.5], [0.29, 0.71], [0.18, 0.5, 0.82]][count]
    return centers.map((x, depth) => ({ x: x * width, foot: baseY, height: size, depth }))
  }

  const aspect = width / height
  const wide = aspect >= 1.6 || (aspect >= 1.3 && count <= 5)
  const tall = aspect < 0.7 && count >= 6
  const spots: Spot[] = tall
    ? [tallSix, tallSeven, tallEight, tallNine][count - 6]
    : Array.from({ length: count }, (_, i) => [i - (count - 1) / 2, wide ? 0 : i % 2])
  const front = tall ? 2 : wide ? 0 : 1
  const span = spots[count - 1][0] - spots[0][0]
  // In two rows, every other actor stands halfway across the gap behind them.
  // Three rows need clearance between the back shoes and foreground heads.
  const rowGap = 0.575
  const minStep = wide ? 0.49 : tall ? 0.325 : 0.275
  const floor = Math.min(baseY, height * 0.85)
  // The widest standing figure extends 0.21 heights on either side. An arm
  // pointing outwards can reach 0.50 heights from the same center.
  const edge = 0.52
  const figure = Math.min(
    size,
    (floor - height * 0.045) / (1.08 + front * rowGap),
    width / (2 * edge + span * minStep),
  )
  const step = Math.min((width - 2 * edge * figure) / span, figure * (wide ? 0.9 : 0.44))
  return spots.map(([column, row], i) => ({
    x: width / 2 + column * step,
    foot: floor - (front - row) * rowGap * figure,
    height: figure,
    depth: spots.filter(([, r], j) => r < row || (r === row && j < i)).length,
  }))
}
