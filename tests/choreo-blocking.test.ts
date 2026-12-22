import assert from 'node:assert/strict'
import { test } from 'node:test'
import { formats } from '../src/core/model'
import type { Format } from '../src/core/model'
import { castMarks } from '../src/rig/choreo/blocking'
import { characters, neutral, resolve } from '../src/rig'

const all = Object.keys(formats) as Format[]
const close = (x: number, y: number) => assert.ok(Math.abs(x - y) < 1e-6, `${x} ≠ ${y}`)

test('solo, duo and trio keep their original centers, baseline and size', () => {
  for (const format of all) {
    const [w, h] = formats[format]
    const positions = [[], [0.5], [0.29, 0.71], [0.18, 0.5, 0.82]]
    for (const [count, expected] of positions.entries()) {
      const marks = castMarks(format, count, h * 0.91, 420)
      assert.equal(marks.length, count)
      for (const [i, m] of marks.entries()) {
        close(m.x, expected[i] * w)
        close(m.foot, h * 0.91)
        assert.equal(m.height, 420)
        assert.equal(m.depth, i)
      }
    }
  }
})

test('groups keep the whole head, outstretched arms and foreground feet in frame', () => {
  for (const format of all) {
    const [w, h] = formats[format]
    for (const count of [4, 5, 6, 7, 8, 9]) {
      for (const baseline of [0.68, 0.86, 0.925]) {
        for (const target of [0.49, 0.7, 0.74]) {
          const size = Math.min(target * h, w * 0.57)
          const marks = castMarks(format, count, h * baseline, size)
          assert.equal(marks.length, count)
          assert.deepEqual(
            marks.map((m) => m.depth).sort((a, b) => a - b),
            Array.from({ length: count }, (_, i) => i),
          )
          const planes = [...new Set(marks.map((m) => m.foot))]
          if (w / h >= 1.6) assert.equal(planes.length, 1)
          if (w <= h) assert.ok(planes.length >= 2)
          if (format === '9:16' && count >= 6) {
            assert.equal(planes.length, 3)
            assert.ok(Math.max(...planes) - Math.min(...planes) > 1.1 * marks[0].height)
          }
          for (const [i, p] of marks.entries()) {
            assert.ok(p.x > 0 && p.x < w && p.foot > 0 && p.foot <= h * baseline)
            assert.ok(p.height > 0 && p.height <= size)
            assert.equal(p.height, marks[0].height)
            assert.ok(p.foot - 1.07 * p.height >= h * 0.04)
            assert.ok(p.x - 0.5 * p.height > 0 && p.x + 0.41 * p.height < w)
            if (i) assert.ok(marks[i - 1].x < p.x)
            for (const q of marks) {
              if (p === q) continue
              if (p.foot === q.foot) assert.ok(Math.abs(p.x - q.x) > 0.44 * p.height)
              else if (p.foot < q.foot) {
                assert.ok(p.depth < q.depth)
                assert.ok(q.foot - p.foot >= 0.56 * p.height)
              }
            }
          }
        }
      }
    }
  }
})

test('all native rigs keep visible faces and feet with the stage camera', () => {
  for (const format of all) {
    const [w, h] = formats[format]
    const marks = castMarks(format, characters.length, h * 0.86, Math.min(h * 0.7, w * 0.57))
    for (const [i, mark] of marks.entries()) {
      const id = characters[i].id
      const view = mark.x < w / 2 ? 7 : mark.x > w / 2 ? 1 : 0
      const r = resolve(id, neutral(id, view))
      const feet = Object.values(r.feet)
      const floor = Math.max(...feet.map((f) => f.low)),
        scale = mark.height / 935
      const [x, y] = r.solution.body.head
      const midX = mark.x + (x - 427) * scale,
        midY = mark.foot + (y - floor) * scale
      assert.ok(midX > 0.1 * mark.height && midX < w - 0.1 * mark.height)
      assert.ok(midY > 0.05 * h && midY < mark.foot)
      for (const foot of feet) {
        for (const [fx, fy] of foot.contacts) {
          const X = mark.x + (fx - 427) * scale,
            Y = mark.foot + (fy - floor) * scale
          assert.ok(X > 0 && X < w && Y > 0 && Y < h)
        }
      }
    }
  }
})
