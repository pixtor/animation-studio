import assert from 'node:assert/strict'
import test from 'node:test'
import { localPlan } from '../src/rig/local-plan.mjs'
import { motions, tracks } from '../src/rig/choreo/motions.mjs'
import { checkScene } from '../src/rig/choreo/script.mjs'

const request = (text: string) => localPlan({ cast: ['emil'], prompt: 'Эмиль ' + text })
test('all 200 motion names and identifiers work in an offline cue, including overlapping names', () => {
  for (const { id, name } of motions) {
    for (const label of [name.toLowerCase().replaceAll('ё', 'е'), id]) {
      const draft = request(label)
      assert.equal(draft.beats.length, 1, label)
      const list = draft.beats[0].tracks
      assert.ok(tracks.safeParse(list).success, label)
      assert.ok(
        list!.some((t) => t.motion === id),
        label,
      )
      assert.ok(!checkScene(draft, ['emil']), label)
    }
  }
  assert.deepEqual(
    request('улыбнуться во весь рот').beats[0].tracks?.map((t) => t.motion),
    ['grin'],
  )
})
test('offline gestures combine a speaking hand with a free hand, eyebrows, gaze and props', () => {
  const names = (text: string) => request(text).beats[0].tracks?.map((t) => t.motion + '.' + t.side)
  assert.deepEqual(names('правой рукой подносит микрофон к губам, а левой показывает кавычки'), [
    'micSpeak.right',
    'airQuotes.left',
  ])
  assert.deepEqual(names('набирает сообщение, левой рукой машет и подмигивает'), [
    'phoneType.right',
    'wink.right',
    'wave.left',
    'palm.left',
  ])
  assert.deepEqual(names('стучит пальцами по столу, поднимает одну бровь и усмехается'), [
    'fingerDrum.right',
    'oneBrow.right',
    'smirk.right',
    'deskRest.right',
  ])
  assert.deepEqual(names('показывает кавычки обеими руками'), ['airQuotes.right', 'airQuotes.left'])
  assert.deepEqual(names('проверяет телефон и закатывает глаза'), ['phoneCheck.right', 'eyeRoll.right'])
  const f = request('говорит «Показать экран» и подмигивает').beats[0]
  assert.equal(f.text, 'Показать экран')
  assert.deepEqual(
    f.tracks?.map((t) => t.motion),
    ['wink'],
  )
  assert.equal(request('говорит «Попросить слово»').beats[0].tracks, undefined)
  assert.equal(request('взял бутылку, затем сел на скамейку').beats[0].action, 'drink')
})
