import assert from 'node:assert/strict'
import test from 'node:test'
import { motionError, preferRevision, soloMotionPrompt } from '../server/movement.mjs'
import { duet } from '../src/rig/choreo/duet'
import { characters, neutral } from '../src/rig'
import { motionIntent } from '../src/rig/choreo/motionIntent.mjs'
import { reviewSamples } from '../src/rig/choreo/motionReview'
import { lane, motionIds } from '../src/rig/choreo/motions.mjs'
import { shotPlan, timing } from '../src/rig/choreo/script.mjs'
import type { PoseKey } from '../src/rig/choreo/script.mjs'
import type { MotionTrack } from '../src/rig/choreo/motions.mjs'
import type { Performance, Sample, StoryPlan } from '../src/rig/storyboard'
import { inspect, roleView } from '../tools/rig/rehearse'

const prompt = 'Эмиль с Ильёй стоят лицом друг к другу и делают распальцовки'
const reference = duet('16:9')
const both = {
  prompt,
  cast: reference.cast,
  mode: 'scene' as const,
  format: '16:9' as const,
  summer: [],
  fps: 12,
}
const one = { ...both, cast: ['emil' as const], prompt: 'Эмиль делает распальцовки' }
const localKey = (at: number, index: number): PoseKey => ({
  at,
  hands: { right: { gesture: 'Ладонь', view: 5, fingers: { index } } },
})
const solo = (keys: PoseKey[] | undefined, tracks?: MotionTrack[]): StoryPlan => ({
  cast: one.cast,
  title: 'Проверка',
  location: 'park-walk',
  provider: 'deepseek',
  beats: [
    {
      actor: 'emil',
      action: 'pose',
      seconds: 2,
      ...(keys ? { keys } : {}),
      ...(tracks ? { tracks } : {}),
    },
  ],
})
function weakRole(actor: 'emil' | 'ilya', right: boolean): Performance {
  return {
    actor,
    action: 'pose',
    view: 0,
    keys: [0, 1].map((at) => ({
      at,
      body: { [right ? 'ra' : 'la']: { upper: 90, lower: 90 } },
      hands: { [right ? 'right' : 'left']: { gesture: 'Ладонь', view: 5, fingers: { index: 20 + at } } },
      face: { turn: 0, gazeX: 0 },
    })),
  }
}
const weak: StoryPlan = {
  ...reference,
  title: 'Дежурный жест',
  beats: [{ ...weakRole('emil', true), seconds: 4, parallel: [weakRole('ilya', false)] }],
}

test('rejects a one-point finger edit with stationary arms and keeps the original duet', () => {
  assert.match(motionError(both, weak), /emil.*формы пальцев/)
  assert.equal(motionError(both, reference), '')
  const good = inspect(both, reference),
    bad = inspect(both, weak)
  assert.equal(good.score, 0)
  assert.deepEqual(good.motion.missing, [])
  assert.ok(bad.score > good.score)
  assert.deepEqual(
    new Set(bad.motion.missing),
    new Set(['facing', 'emil.wrist', 'ilya.wrist', 'emil.fingers', 'ilya.fingers']),
  )
  assert.equal(preferRevision(good, bad), false)
  assert.equal(preferRevision(bad, good), true)
  assert.equal(preferRevision(good, { ...bad, score: good.score }), false)
  // Removing a gesture must not appear to fix an implausible angle.
  assert.equal(preferRevision({ ...good, score: bad.score + 1 }, bad), false)
  assert.equal(preferRevision({ score: 0 }, { score: 0 }), false)
  assert.equal(preferRevision({ score: 1e6 }, good), true)
})

test('motion is measured relative to the hand, independent of the camera or elbow for all actors', () => {
  const p = solo([
    { ...localKey(0, 20), body: { ra: { upper: 90, lower: 90 } } },
    { ...localKey(1, 20), body: { ra: { upper: 10, lower: -30 } } },
  ])
  p.beats[0].camera = [
    { at: 0, zoom: 1 },
    { at: 1, zoom: 1.13 },
  ]
  for (const { id } of characters) {
    p.cast = [id]
    p.beats[0].actor = id
    const b = { ...one, cast: p.cast }
    const old = inspect(b, p)
    assert.ok(old.motion.missing.includes(id + '.fingers'), id)
    assert.ok(!old.motion.missing.includes(id + '.wrist'), id)
    const edited = structuredClone(p)
    edited.beats[0].keys![1].hands = localKey(1, 90).hands
    const next = inspect(b, edited)
    assert.deepEqual(next.motion.missing, [], id)
  }
})

test('allows subtle and isolated animation, still drawings and quoted dialogue', () => {
  const isolated = { ...one, prompt: 'Эмиль делает распальцовки только пальцами, рука неподвижна.' }
  const alone = solo([localKey(0, 5), localKey(1, 92)])
  assert.equal(motionError(isolated, alone), '')
  assert.deepEqual(inspect(isolated, alone).motion.missing, [])
  const subtle = { ...isolated, prompt: 'Эмиль слегка меняет распальцовки только пальцами' }
  const tiny = solo([localKey(0, 20), localKey(1, 21)])
  assert.equal(motionError(subtle, tiny), '')
  assert.deepEqual(inspect(subtle, tiny).motion.missing, [])
  const pose = { ...one, mode: 'pose' as const }
  assert.equal(motionError(pose, solo([localKey(1, 6)])), '')
  assert.equal(
    motionError({ ...one, prompt: 'Статичная поза. Одна распальцовка.' }, solo([localKey(0, 65)])),
    '',
  )
  const spoken = { ...one, prompt: 'Эмиль говорит «Встаньте лицом друг к другу и делайте распальцовки»' }
  const subtleEyes = solo([
    { at: 0, face: { gazeX: 3 } },
    { at: 1, face: { gazeX: 4 } },
  ])
  assert.equal(motionError(spoken, subtleEyes), '')
  assert.equal(inspect(spoken, subtleEyes).score, 0)
  const alonePrompt = 'Оба делают распальцовки только пальцами, руки неподвижны'
  assert.ok(
    motionIntent({ ...one, prompt: soloMotionPrompt({ ...both, prompt: alonePrompt }, 'ilya') })
      .onlyDigits,
  )
  assert.equal(
    soloMotionPrompt({ ...both, prompt: 'Эмиль показывает распальцовки, Илья смотрит.' }, 'ilya'),
    '',
  )
  assert.equal(motionIntent({ ...both, prompt: 'Поставь их лицом друг к другу' }).facing, 'face')
  assert.equal(motionIntent({ ...one, prompt: 'Сделай распальцовки, руку не двигай' }).onlyDigits, true)
})

test('face direction uses actual screen positions, including mirrored layers and the partner crossing sides', () => {
  const b = { ...both, mode: 'continue' as const, prompt: 'Стоят лицом друг к другу' }
  const scene: StoryPlan = {
    ...reference,
    beats: [
      { actor: 'emil', action: 'idle', seconds: 1, parallel: [{ actor: 'ilya', action: 'idle' }] },
    ],
  }
  const snapshot = reference.cast.map((id, i) => ({
    id,
    pose: neutral(id, i ? 1 : 7),
    x: i ? 0.65 : 0.35,
    y: 0.52,
    scale: 0.7,
    angle: 0,
    flip: false,
  }))
  const missing = () => inspect({ ...b, snapshot }, scene).motion.missing
  assert.deepEqual(missing(), [])
  snapshot[0].flip = true
  assert.deepEqual(missing(), ['facing'])
  snapshot[1].flip = true
  snapshot[0].x = 0.65
  snapshot[1].x = 0.35
  assert.deepEqual(missing(), [])
  for (const a of snapshot) a.pose = neutral(a.id, 0)
  snapshot[0].pose.q.gazeX = 38
  snapshot[1].pose.q.gazeX = -38
  assert.deepEqual(missing(), ['facing'])
  assert.deepEqual(
    inspect({ ...b, prompt: 'Смотрят друг на друга', snapshot }, scene).motion.missing,
    [],
  )
  assert.deepEqual(
    inspect({ ...b, prompt: 'Пока не смотрят друг на друга', snapshot }, scene).motion.missing,
    [],
  )
})

test('active clips satisfy physical cues, muted clips and duplicate takes do not', () => {
  const plan = solo(undefined, [{ motion: 'raise' }, { motion: 'fingerPlay' }])
  assert.equal(motionError(one, plan), '')
  assert.match(motionError({ ...one, free: true }, plan), /пресет/)
  const fixed = solo(undefined, [{ motion: 'fingerPlay' }, { motion: 'wave', muted: true }])
  assert.match(motionError(one, fixed), /руки/)
  const muted = solo(undefined, [{ motion: 'raise' }, { motion: 'fingerPlay', muted: true }])
  assert.match(motionError(one, muted), /пальцами/)
  const repeated = solo(undefined, [
    { motion: 'wave' },
    { motion: 'fist', end: 0.5 },
    { motion: 'fist', start: 0.5 },
  ])
  assert.match(motionError(one, repeated), /формы пальцев/)
  const variety = solo(undefined, [
    { motion: 'wave' },
    { motion: 'peace', end: 0.5 },
    { motion: 'fist', start: 0.5 },
  ])
  assert.equal(motionError(one, variety), '')
  const reversed = solo(undefined, [
    { motion: 'fingerPlay', side: 'right' },
    { motion: 'raise' },
    { motion: 'blink', muted: true },
  ])
  assert.match(motionError({ ...one, variant: true, draft: plan }, reversed), /повторяют/)
  const opposite = solo(undefined, [
    { motion: 'fingerPlay', side: 'left' },
    { motion: 'raise', side: 'left' },
  ])
  assert.equal(motionError({ ...one, variant: true, draft: plan }, opposite), '')
  const request = { ...one, prompt: 'Эмиль поднимает руку и сгибает колени' }
  assert.match(motionError(request, plan), /ног/)
  assert.equal(motionError(request, solo(undefined, [{ motion: 'squat' }, { motion: 'raise' }])), '')
})

test('samples short clips and adjacent keyframes at their actual drawing times', () => {
  const frames = Array.from({ length: 25 }, (_, frame) => ({ frame, t: frame / 24 })) as Sample[]
  const p = solo(
    [localKey(0.7, 12), localKey(0.701, 80)],
    [{ motion: 'blink', start: 0.1, end: 0.25, repeat: 2 }],
  )
  const picked = reviewSamples(frames, p.beats)
  assert.ok(picked.some((f) => f.frame === 17))
  assert.ok(picked.some((f) => f.frame === 18))
  assert.ok(picked.some((f) => f.t > 0.1 && f.t < 0.25))
  assert.equal(new Set(picked).size, picked.length)
})

test('a short gesture is visible in the solved partner cues even if the opening and final hands are identical', () => {
  const stage = solo(undefined, [{ motion: 'raise' }, { motion: 'fingerPlay', start: 0.12, end: 0.7 }])
  const b = { ...both, prompt: 'Эмиль делает распальцовки, Илья смотрит.' }
  stage.cast = b.cast
  stage.beats[0].parallel = [{ actor: 'ilya', action: 'idle' }]
  const { title, location, beats } = stage
  assert.ok(shotPlan.safeParse({ title, location, beats }).success)
  const measured = inspect(b, stage)
  assert.deepEqual(measured.motion.missing, [])
  assert.ok(measured.motion.clear.includes('1.emil.hand.right'))
  assert.ok(measured.motion.clear.includes('1.emil.arm.right'))
  const cues = roleView(b, stage, 'ilya', ['emil']).events[0].cues
  const hands = cues.map((c: any) => c.seeing[0].right.curl)
  assert.deepEqual(hands[0], hands.at(-1))
  assert.ok(new Set(hands.map((digits: number[]) => digits.join(','))).size >= 4)
})

test('a named solo performer keeps the signs even when the spectator moves fingers first', () => {
  const b = { ...both, prompt: 'Илья смотрит, а Эмиль показывает распальцовки.' }
  const stage = solo(undefined, [{ motion: 'fist' }])
  stage.cast = b.cast
  stage.beats[0].actor = 'ilya'
  stage.beats[0].parallel = [
    { actor: 'emil', action: 'pose', tracks: [{ motion: 'raise' }, { motion: 'fingerPlay' }] },
  ]
  assert.equal(motionError(b, stage), '')
  assert.deepEqual(inspect(b, stage).motion.missing, [])
  assert.equal(soloMotionPrompt(b, 'ilya'), '')
  assert.match(soloMotionPrompt(b, 'emil'), /распальцовки/)
  const swapped = { ...b, prompt: 'Илья показывает распальцовки, Эмиль смотрит.' }
  assert.match(motionError(swapped, stage), /ilya/)
  stage.beats[0].tracks = [{ motion: 'blink' }]
  assert.match(motionError(swapped, stage), /ilya/)
  assert.ok(inspect(swapped, stage).motion.missing.includes('ilya.fingers'))
  const names = { cast: ['andrey', 'alpha-andrey'], prompt: 'Альфа-Андрей делает распальцовки' }
  assert.equal(motionIntent(names).performer, 'alpha-andrey')
})

test('a dense opening gesture cannot crowd the final scene out of the report', () => {
  const track = solo(undefined, [
    { motion: 'fingerPlay', repeat: 4 },
    { motion: 'raise', repeat: 3 },
  ])
  const plan = { ...track, beats: Array.from({ length: 10 }, () => track.beats[0]) }
  const result = inspect(one, plan)
  assert.ok(result.poses > 92)
  assert.ok(result.checks.length <= 92)
  assert.equal(new Set(result.checks.map((c) => c.beat)).size, plan.beats.length)
  assert.equal(result.checks.at(-1)?.at, 1)
})

test('a rear view cannot improve a review by making a previously readable expression disappear', () => {
  const stage = solo(undefined, [
    { motion: 'blink' },
    { motion: 'smile' },
    { motion: 'browLift' },
    { motion: 'glance' },
  ])
  const brief = { ...one, prompt: 'Эмиль улыбается и моргает.' }
  const front = inspect(brief, stage)
  assert.equal(front.motion.clear.length, 4)
  stage.beats[0].view = 4
  const back = inspect(brief, stage)
  assert.deepEqual(back.motion.visible, [])
  assert.equal(preferRevision({ ...front, score: back.score + 1 }, back), false)
})

test('review sees each catalogue movement on its own lane on every character', () => {
  // Keep the clips in separate beats to catch an inert gesture even when the
  // same hand moves in another beat. Inspect includes the solved in-betweens.
  for (const { id } of characters) {
    const b = { ...one, cast: [id], prompt: 'Проба движений', fps: 10 }
    for (let start = 0; start < motionIds.length; start += timing.maxSteps) {
      const batch = motionIds.slice(start, start + timing.maxSteps)
      const plan: StoryPlan = {
        title: 'Проба движений',
        location: 'park-walk',
        provider: 'local',
        cast: b.cast,
        beats: batch.map((motion) => ({ actor: id, action: 'pose', seconds: 1, tracks: [{ motion }] })),
      }
      const report = inspect(b, plan)
      assert.equal(report.score, 0, id + ' ' + report.notes.join(', '))
      for (const [i, motion] of batch.entries()) {
        const key = [i + 1, id, lane({ motion })].join('.')
        assert.ok(report.motion.visible.includes(key), id + ' ' + motion + ' ' + key)
      }
    }
  }
})
