import assert from 'node:assert/strict'
import test from 'node:test'
import { makePerformance, parseDirection, proModel } from '../server/direction.mjs'
import { project } from '../src/core/model'
import { validate } from '../src/core/validation'
import { neutral } from '../src/rig'
import { bare, knownPlan, recastPlan } from '../src/rig/choreo/client'
import { duet } from '../src/rig/choreo/duet'
import { motionIds, trackLimit } from '../src/rig/choreo/motions.mjs'
import { pairedGreeting } from '../src/rig/choreo/localMotion.mjs'
import type { MotionTrack } from '../src/rig/choreo/motions.mjs'
import { checkScene, shotPlan } from '../src/rig/choreo/script.mjs'
import { buildScene } from '../src/rig/storyboard'
import type { StoryPlan } from '../src/rig/storyboard'
import * as rig from '../tools/rig/rehearse'

const brief = {
  provider: 'deepseek',
  cast: ['emil', 'ilya'],
  mode: 'scene',
  format: '16:9',
  fps: 12,
  prompt: 'Эмиль с Ильёй стоят лицом друг к другу и делают распальцовки.',
}
const outline = shotPlan.parse({
  title: 'Встреча',
  location: 'park-walk',
  beats: [
    {
      actor: 'emil',
      view: 7,
      action: 'pose',
      seconds: 2.5,
      parallel: [{ actor: 'ilya', view: 1, action: 'pose' }],
    },
  ],
})
const lead: MotionTrack[] = [
  { motion: 'raise' },
  { motion: 'fingerPlay', start: 0.12, end: 0.91 },
  { motion: 'blink', start: 0.2, end: 0.6 },
]
const answer: MotionTrack[] = [
  { motion: 'reach', side: 'left' },
  { motion: 'peace', side: 'left', start: 0.2, end: 0.55 },
  { motion: 'horns', side: 'left', start: 0.6, hold: true },
]
function board(first = lead, second = answer) {
  const scene = structuredClone(outline)
  scene.beats[0].tracks = structuredClone(first)
  scene.beats[0].parallel![0].tracks = structuredClone(second)
  return scene
}

// Inject the source renderer and a finite queue of local JSON answers. No
// provider credentials, compiled server bundle or network calls are needed.
function fixture(...answers: unknown[]) {
  const calls: { model: string; system: string; task: any }[] = []
  const events: any[] = []
  const service = {
    apiKey: 'offline-fixture',
    rig,
    notify: (e: unknown) => events.push(e),
    transport: async (_url: string, opts: RequestInit) => {
      const { model, messages } = JSON.parse(String(opts.body))
      calls.push({ model, system: messages[0].content, task: JSON.parse(messages[1].content) })
      if (!answers.length) throw Error('Unexpected provider request')
      return Response.json({
        choices: [{ finish_reason: 'stop', message: { content: JSON.stringify(answers.shift()) } }],
        usage: { prompt_tokens: 120, completion_tokens: 80 },
      })
    },
  }
  return { calls, events, run: (input: object = {}) => makePerformance({ ...brief, ...input }, service) }
}

test('Flash accepts editable motion tracks on both actors in a single pass', async () => {
  const draft = board()
  const stub = fixture(draft)
  const result = await stub.run({ quality: 'flash' })
  assert.equal(stub.calls.length, 1)
  assert.notEqual(stub.calls[0].model, proModel)
  for (const name of motionIds) assert.ok(stub.calls[0].system.includes(name), name)
  assert.deepEqual(
    stub.events.map((e) => e.stage),
    ['animate', 'simulate'],
  )
  assert.equal(result.stats.score, 0)
  assert.ok(result.stats.checked > 2)
  assert.deepEqual(bare(result.plan), draft)
  assert.deepEqual(knownPlan(result.plan), result.plan)
})

test('Flash schedules matching greeting contacts and prop clips in the same scene', async () => {
  const draft = pairedGreeting(['emil','ilya'],'handshake')
  draft.beats.push({actor:'emil',action:'pose',seconds:2,tracks:[{motion:'micSpeak'},{motion:'yourTurn',side:'left'}]})
  const stub = fixture(draft)
  const result = await stub.run({quality:'flash',prompt:'Эмиль и Илья пожимают руки. Эмиль берёт микрофон и приглашает Илью к ответу.'})
  assert.equal(stub.calls.length,1)
  assert.equal(result.stats.score,0)
  assert.deepEqual(bare(result.plan),draft)
})

test('Pro rehearses the shot before accepting a corrected mutual head turn', async () => {
  const wrong = board()
  wrong.beats[0].view = 0
  wrong.beats[0].parallel![0].view = 0
  const stub = fixture(outline, wrong, board())
  const result = await stub.run()
  assert.equal(stub.calls.length, 3)
  assert.ok(stub.calls.every((call) => call.model === proModel))
  assert.deepEqual(stub.calls[2].task.script, wrong)
  assert.deepEqual(stub.calls[2].task.rehearsal.motion.missing, ['facing'])
  assert.deepEqual(bare(stub.events.find((e) => e.type === 'draft').plan), wrong)
  assert.ok(result.stats.scoreBefore > result.stats.score)
  assert.deepEqual(bare(result.plan), board())
})

test('review does not overwrite a good take at equal cost or drop a gesture to fix facing', async () => {
  const retimed = board()
  retimed.beats[0].tracks![1].strength = 0.85
  const tie = fixture(outline, board(), retimed)
  const kept = await tie.run()
  assert.equal(kept.stats.scoreBefore, 0)
  assert.deepEqual(bare(kept.plan), board())
  const wrong = board()
  wrong.beats[0].view = 0
  const reduced = board(lead.slice(0, 2))
  const fewer = fixture(outline, wrong, reduced)
  const unchanged = await fewer.run()
  assert.ok(unchanged.stats.score > 0)
  assert.deepEqual(bare(unchanged.plan), wrong)
})

test('first-person passes translate motions to the assigned role and expose solved partner cues', async () => {
  const first = { actor: 'emil', tracks: [{ beat: 1, motions: lead }] }
  const keys = [{ at: 0.48, face: { browL: 30 } }]
  const second = { actor: 'ilya', tracks: [{ beat: 1, keys, motions: answer }] }
  const combined = board()
  combined.beats[0].parallel![0].keys = keys
  const stub = fixture(outline, first, second, combined)
  const result = await stub.run({ acting: true })
  assert.equal(stub.calls.length, 4)
  assert.deepEqual(
    stub.events.filter((e) => e.stage === 'act').map((e) => e.actor),
    brief.cast,
  )
  assert.match(stub.calls[1].system, /motions/)
  const { script, role } = stub.calls[2].task
  assert.deepEqual(script.beats[0].tracks, lead)
  assert.equal(script.beats[0].parallel[0].tracks, undefined)
  const curls = role.events[0].cues.map((c: any) => c.seeing[0].right.curl.join(','))
  assert.ok(new Set(curls).size >= 4)
  assert.deepEqual(bare(result.plan), combined)
})

test('Pro repairs a lane conflict once, including a conflict on the second performer', async () => {
  const collision = board([...lead, { motion: 'wave' }])
  await assert.rejects(fixture(collision).run({ quality: 'flash' }), {
    status: 502,
    message: /Правая рука.*пересекаются/,
  })
  const direct = fixture(outline, collision, board(), board())
  const fixed = await direct.run()
  assert.deepEqual(bare(fixed.plan), board())
  assert.match(direct.calls[2].task.correction, /пересекаются/)
  const first = { actor: 'emil', tracks: [{ beat: 1, motions: lead }] }
  const bad = {
    actor: 'ilya',
    tracks: [{ beat: 1, motions: [...answer, { motion: 'palm', side: 'left' }] }],
  }
  const second = { actor: 'ilya', tracks: [{ beat: 1, motions: answer }] }
  const actors = fixture(outline, first, bad, second, board())
  const reply = await actors.run({ acting: true })
  assert.deepEqual(bare(reply.plan), board())
  assert.match(actors.calls[3].task.correction, /пересекаются/)
  assert.equal(reply.stats.requests, 5)
  const repeated = fixture(outline, first, bad, bad)
  await assert.rejects(repeated.run({ acting: true }), { status: 502 })
  assert.equal(repeated.calls.length, 4)
})

test('a take with reordered parallel clips is still a duplicate', async () => {
  const previous = board()
  const shuffled = board([...lead].reverse())
  const fresh = board([{ motion: 'guard' }, ...lead.slice(1)])
  const stub = fixture(outline, shuffled, fresh, fresh)
  const result = await stub.run({ draft: previous, variant: true })
  assert.equal(stub.calls.length, 4)
  assert.match(stub.calls[2].task.correction, /повторяют/)
  assert.deepEqual(bare(result.plan), fresh)
  assert.deepEqual(previous, board())
})

test('Flash refuses unavailable, malformed and overlapping motions, manual mode and single poses reject tracks', async () => {
  for (const cue of [
    { motion: 'unavailable' },
    { motion: 'nod', end: 0.2, start: 0.2 },
    { motion: 'blink', start: -1 },
    { motion: 'wave', side: 'back' },
    { motion: 'smile', repeat: 9 },
    { motion: 'glance', strength: 0 },
    { motion: 'tilt', custom: true },
    { motion: 'wave' },
  ]) {
    const invalid = board()
    invalid.beats[0].tracks!.push(cue as MotionTrack)
    const stub = fixture(invalid)
    await assert.rejects(stub.run({ quality: 'flash' }), { status: 502 })
    assert.equal(stub.calls.length, 1)
    assert.throws(() => parseDirection({ ...brief, draft: invalid }), { status: 400 })
  }
  await assert.rejects(fixture(board()).run({ quality: 'flash', free: true }), { status: 502 })
  const alone = board()
  delete alone.beats[0].parallel
  const snapshot = [
    { id: 'emil', pose: neutral('emil', 0), x: 0.5, y: 0.5, scale: 0.7, angle: 0, flip: false },
  ]
  await assert.rejects(
    fixture(alone).run({
      quality: 'flash',
      prompt: 'Эмиль стоит',
      mode: 'pose',
      cast: ['emil'],
      snapshot,
    }),
    { status: 502 },
  )
})

test('different hands, blink and gaze, touching clip boundaries and muted alternatives are independent', () => {
  const lanes: MotionTrack[] = [
    { motion: 'point', side: 'left' },
    { motion: 'peace', end: 0.5 },
    { motion: 'horns', start: 0.5 },
    { motion: 'fist', muted: true },
    { motion: 'glance' },
    { motion: 'blink' },
  ]
  assert.equal(checkScene(board(lanes), brief.cast), '')
  assert.ok(shotPlan.safeParse(board(lanes)).success)
  const collision = board([...lanes, { motion: 'thumbsUp', start: 0.49 }])
  assert.match(checkScene(collision, brief.cast), /пересекаются/)
  assert.equal(shotPlan.safeParse(collision).success, false)
  const oversized = board(
    Array.from({ length: trackLimit + 1 }, () => ({ motion: 'glance', muted: true })),
  )
  assert.ok(checkScene(oversized, brief.cast))
  assert.equal(shotPlan.safeParse(oversized).success, false)
})

test('new tracks and legacy key-only boards survive file validation, recasting and re-staging', async () => {
  const source = board([...lead, { motion: 'wave', muted: true, repeat: 3, strength: 0.8 }])
  const result = await fixture(source).run({ quality: 'flash' })
  const plan: StoryPlan = result.plan
  const old = duet('16:9')
  const render = (story: StoryPlan) => buildScene(story, { format: '16:9', fps: 12 })
  const doc = { ...project(), scenes: [render(plan), render(old)] }
  plan.beats[0].tracks!.length = 0
  const saved = validate(JSON.parse(JSON.stringify(doc)))
  const [current, legacy] = saved.scenes
  assert.deepEqual(bare(current.story!.plan), source)
  assert.deepEqual(legacy.story!.plan, old)
  const recast = recastPlan(current.story!.plan, 'emil', 'timur')
  assert.equal(recast.beats[0].actor, 'timur')
  assert.deepEqual(recast.beats[0].tracks, source.beats[0].tracks)
  assert.equal(render(recast).frames.length, current.frames.length)
  const upgraded = structuredClone(legacy.story!.plan)
  upgraded.beats[0].tracks = [{ motion: 'nod', start: 0.1, end: 0.6 }]
  const staged = render(upgraded)
  assert.deepEqual(staged.story!.plan.beats[0].keys, old.beats[0].keys)
  assert.deepEqual(staged.story!.plan.beats[0].tracks, upgraded.beats[0].tracks)
  assert.equal(legacy.story!.plan.beats[0].tracks, undefined)
  current.story!.plan.beats[0].tracks!.push({ motion: 'wave' })
  assert.throws(() => validate(saved))
})
