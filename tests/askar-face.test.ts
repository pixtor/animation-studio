import test from 'node:test'
import assert from 'node:assert/strict'
import { Path2D } from '@napi-rs/canvas'
import { moods, mouths, neutral, resolve, setFace, turns } from '../src/rig'
import type { RigPose, RigRender } from '../src/rig'

function pose(turn: number) {
  return setFace(neutral('askar', 0), 'turn', turn)
}

function face(p: RigPose, key: string, value: number) {
  return resolve('askar', setFace(p, key, value))
}

function paths(drawing: RigRender, key: string) {
  return drawing.layers.find((l) => l.key === key)?.paths ?? []
}

function pupilX(drawing: RigRender, key: string) {
  const pupil = paths(drawing, key).find((p) => p.name === 'Зрачок')
  assert.ok(pupil, key)
  const [left, , right] = new Path2D(pupil.d).computeTightBounds()
  return (left + right) / 2
}

test('Askar keeps his cap and glasses fixed across expressions, with the face hidden from behind', () => {
  for (const [turn, label] of turns.entries()) {
    const p = pose(turn)
    const back = turn >= 5 && turn <= 7
    const base = resolve('askar', p)
    assert.ok(paths(base, 'hairCap').length, label)
    assert.equal(Boolean(paths(base, 'glasses').length), turn !== 6, label)
    const expressions = new Set<string>()
    for (const mood of moods.keys()) {
      const drawing = face(p, 'emo', mood)
      assert.deepEqual(paths(drawing, 'hairCap'), paths(base, 'hairCap'), label)
      assert.deepEqual(paths(drawing, 'glasses'), paths(base, 'glasses'), label)
      assert.equal(Boolean(paths(drawing, 'mouth').length), !back, label)
      const features = ['mouth', 'eyeL', 'eyeR', 'browL', 'browR']
      const curves = features.flatMap((id) => paths(drawing, id).map((part) => part.d)).join('|')
      assert.equal(Boolean(curves), !back, label)
      assert.doesNotMatch(curves, /NaN|Infinity/, label)
      expressions.add(curves)
    }
    assert.equal(expressions.size, back ? 1 : moods.length, label)
  }
})

test('Askar looks left and right on screen and blinks independently behind his lenses', () => {
  for (const turn of [0, 1, 2, 3, 4, 8, 9, 10, 11]) {
    const p = pose(turn)
    const left = face(p, 'gazeX', -100)
    const right = face(p, 'gazeX', 100)
    for (const side of ['L', 'R']) {
      const key = 'eye' + side
      if ((turn === 4 && side === 'R') || (turn === 8 && side === 'L')) {
        assert.equal(paths(left, key).length, 0)
        continue
      }
      assert.ok(pupilX(left, key) < pupilX(right, key), turns[turn] + ' / ' + key)
      const closed = face(p, 'blink' + side, 100)
      assert.deepEqual(paths(closed, key).map((part) => part.name), ['Сомкнутые веки'])
      const other = side === 'L' ? 'eyeR' : 'eyeL'
      if (turn !== 4 && turn !== 8) assert.ok(Number.isFinite(pupilX(closed, other)))
    }
  }
})

test('Manual lip shapes remain distinct in frontal, three-quarter and profile views of Askar', () => {
  for (const turn of [0, 2, 4, 8, 10]) {
    const p = pose(turn)
    const seen = new Map<string, string>()
    for (const [index, label] of mouths.entries()) {
      const speaking = setFace(p, 'mouth', index)
      const drawing = resolve('askar', speaking)
      assert.equal(speaking.q.mouth, index)
      assert.equal('mouthIndex' in speaking.q, false)
      const curves = paths(drawing, 'mouth').map((part) => part.d).join('|')
      assert.ok(curves && !seen.has(curves), turns[turn] + ' / ' + label + ' / ' + seen.get(curves))
      seen.set(curves, label)
    }
  }
})
