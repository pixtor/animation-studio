import assert from 'node:assert/strict'
import { test } from 'node:test'
import { changeView, characters, mixPose, neutral, presets, setFace } from '../src/rig'

// Номера восьми направлений корпуса в матрице из двенадцати поворотов головы.
const head = [0, 2, 4, 5, 6, 7, 8, 10]

test('Head and shoulders turn together on a half-turn, including a manual head offset', () => {
  for (const { id } of characters) {
    for (let view = 0; view < 8; view++) {
      for (const offset of [-1, 0, 1]) {
        const pose = (v: number) => setFace(neutral(id, v), 'turn', head[(v + offset + 8) % 8])
        const from = pose(view)
        const to = pose((view + 4) % 8)
        for (const t of [0.25, 0.5, 0.75]) {
          const mid = mixPose(id, from, to, t)
          assert.equal(mid.q.turn, head[(mid.view + offset + 8) % 8], [id, view, offset, t].join('/'))
        }
      }
    }
  }
})

test('Independent head turns and shorter body arcs keep their chosen directions', () => {
  const facingLeft = (view: number) => setFace(neutral('askar', view), 'turn', head[2])
  const fixed = mixPose('askar', facingLeft(0), facingLeft(4), 0.5)
  assert.equal(fixed.q.turn, head[2])
  assert.equal(fixed.view, 6)

  const start = setFace(neutral('askar', 0), 'turn', head[7])
  const end = setFace(neutral('askar', 2), 'turn', head[3])
  const mid = mixPose('askar', start, end, 0.5)
  assert.equal(mid.view, 1)
  assert.equal(mid.q.turn, head[1])
})

test('Askar keeps both wrists and layer order at the current pocket openings while turning', () => {
  const pocket = presets('askar').find((p) => p.id === 'pockets')!.pose
  const views = head.map((_, v) => changeView('askar', pocket, v))
  for (const from of views) {
    for (const to of views) {
      for (const t of [0.25, 0.5, 0.75]) {
        const mid = mixPose('askar', from, to, t)
        const expected = views[mid.view]
        assert.equal(mid.opt.pockets, true)
        assert.deepEqual(mid.opt.layers, expected.opt.layers)
        for (const side of ['ra', 'la'] as const) {
          for (const key of ['swing', 'fold', 'roll'] as const) {
            assert.ok(Math.abs(mid.u[side][key] - expected.u[side][key]) < 0.001)
          }
        }
      }
    }
  }
})

test('Changing the projection preserves an arm moved out of the pocket by hand', () => {
  const pocket = presets('askar').find((p) => p.id === 'pockets')!.pose
  for (const side of ['ra', 'la'] as const) {
    const other = side === 'ra' ? 'la' : 'ra'
    const edited = structuredClone(pocket)
    edited.u[side].swing += 12
    const ordinary = structuredClone(edited)
    delete ordinary.opt.pockets
    for (let view = 1; view < 8; view++) {
      const result = changeView('askar', edited, view)
      assert.deepEqual(result.u[side], changeView('askar', ordinary, view).u[side])
      assert.deepEqual(result.u[other], changeView('askar', pocket, view).u[other])
    }
  }
})
