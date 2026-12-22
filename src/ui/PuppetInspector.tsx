import { useState } from 'react'
import type { PointerEvent } from 'react'
import { ChevronDown, DiamondPlus, MessageCircleMore, PersonStanding, RotateCcw } from 'lucide-react'
import { artwork } from '../art/puppet'
import { clamp } from '../core/model'
import type { Actor } from '../core/model'
import { assignPose, changePhase, poseOf, turnBody } from '../core/puppets'
import { addPoseKey, editActor, modal, toast, toggleJoints, useEditor } from '../core/store'
import {
  directions,
  gestures,
  hand,
  moods,
  mouths,
  neutral,
  setFace,
  setGesture,
  setPin,
  turns,
} from '../rig'
import type { CharacterId, Limb, RigBone, RigFace, RigPose } from '../rig'
import { Details } from '../rig/Details'
import type { DialProps } from './Atoms'
import { Dial, Icon, NumberField, Pop, Row, Section, Segment, Select, Toggle } from './Atoms'
import { PuppetArt } from './PuppetArt'
import { GearPicker } from './GearPicker'

type Props = { actor: Actor; pose: RigPose }
type PoseUpdate = (pose: RigPose, id: CharacterId) => RigPose

const looks = [
  'Прямо',
  'Прикрыты',
  'Закрыты',
  'Влево',
  'Вверх',
  'Вправо',
  'Вниз',
  'Речь',
  'На старте',
  'Искоса',
  'Зажмурены',
  'Недоверие',
  'Распахнуты',
  'Понуро',
  'К верхнему веку',
  'Смех',
  'Вниз влево',
  'Вниз вправо',
]
const brows = ['Спокойные', 'Сведены', 'С ухмылкой', 'Ровные', 'Одна вверх', 'Вверх', 'Домиком', 'Дугой']

function editPose(update: PoseUpdate, group = '', keepMotion = false) {
  try {
    editActor((a) => {
      const before = poseOf(a)
      if (!before) return
      a.rig = update(before, a.character)
      if (!keepMotion) delete a.motion
    }, group)
  } catch (error) {
    toast(error instanceof Error ? error.message : 'Не удалось изменить позу')
  }
}

function face(key: keyof RigFace, value: number | boolean) {
  editPose((p) => setFace(p, key, value), 'face-' + key, true)
}

function Reset({ title, reset }: { title: string; reset: () => void }) {
  return <Icon icon={RotateCcw} label={title} size={14} onClick={reset} />
}
function FacePicker({ actor, pose, property }: { property: 'turn' | 'emo' } & Props) {
  const values = property === 'turn' ? turns : moods
  const label = property === 'turn' ? 'Поворот головы' : 'Эмоция'
  const value = pose.q[property]
  return (
    <Row label={property === 'turn' ? 'Поворот' : 'Эмоция'}>
      <Pop
        width={302}
        align="right"
        className="visual-choice"
        button={(toggle, opened) => (
          <button
            className="choice-trigger"
            aria-label={label}
            title={values[value]}
            onClick={toggle}
            aria-expanded={opened}
          >
            <span className="micro-art">
              <PuppetArt id={actor.character} pose={pose} mode="portrait" pad={0} />
            </span>
            <span>{values[value]}</span>
            <ChevronDown size={14} />
          </button>
        )}
      >
        {(close) => (
          <>
            <h4>{label}</h4>
            <div className="picker-grid face-grid">
              {values.map((name, i) => {
                const preview =
                  property === 'emo'
                    ? setFace(setFace(pose, 'turn', 0), property, i)
                    : setFace(pose, property, i)
                return (
                  <button
                    key={i}
                    title={name}
                    aria-pressed={i === value}
                    className={i === value ? 'picked' : ''}
                    onClick={() => {
                      face(property, i)
                      close()
                    }}
                  >
                    <span>
                      <PuppetArt id={actor.character} pose={preview} mode="portrait" pad={0.02} />
                    </span>
                    <small>{name}</small>
                  </button>
                )
              })}
            </div>
          </>
        )}
      </Pop>
    </Row>
  )
}

function FaceDial({
  pose,
  k,
  title,
  ...rest
}: { pose: RigPose; k: keyof RigFace } & Omit<DialProps, 'value' | 'change'>) {
  return <Dial title={title} value={Number(pose.q[k])} change={(n) => face(k, n)} {...rest} />
}

function GazeControl({ actor, pose }: Props) {
  function aim(e: PointerEvent<HTMLButtonElement>) {
    const box = e.currentTarget.getBoundingClientRect()
    const x = clamp(Math.round((200 * (e.clientX - box.left)) / box.width - 100), -100, 100)
    const y = clamp(Math.round((200 * (e.clientY - box.top)) / box.height - 100), -100, 100)
    editPose((p) => setFace(setFace(p, 'gazeX', x), 'gazeY', y), 'aim', true)
  }
  function focus(x: number, y: number) {
    editPose(
      (p) => setFace(setFace(p, 'gazeX', clamp(x, -100, 100)), 'gazeY', clamp(y, -100, 100)),
      'aim',
      true,
    )
  }
  const { gazeX, gazeY } = pose.q
  return (
    <div className="gaze-control">
      <div className="gaze-preview">
        <PuppetArt id={actor.character} pose={pose} mode="portrait" pad={0} />
      </div>
      <div>
        <button
          className="gaze-pad"
          aria-label="Направление взгляда"
          title="Потяните точку или нажмите стрелку"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId)
            aim(e)
          }}
          onPointerMove={(e) => {
            if (e.currentTarget.hasPointerCapture(e.pointerId)) aim(e)
          }}
          onKeyDown={(e) => {
            if (e.key.startsWith('Arrow')) {
              e.preventDefault()
              focus(
                gazeX + (e.key === 'ArrowRight' ? 5 : e.key === 'ArrowLeft' ? -5 : 0),
                gazeY + (e.key === 'ArrowUp' ? -5 : e.key === 'ArrowDown' ? 5 : 0),
              )
            }
          }}
          onClick={(e) => {
            if (!e.detail) focus(0, 0)
          }}
        >
          <i style={{ left: (gazeX + 100) / 2 + '%', top: (gazeY + 100) / 2 + '%' }} />
        </button>
        <button className="ink-link" onClick={() => focus(0, 0)}>
          Взгляд в центр
        </button>
      </div>
    </div>
  )
}

function Expression({ actor, pose }: Props) {
  const q = pose.q
  return (
    <>
      <Section
        title="Голова"
        extra={
          <Reset
            title="Сбросить мимику"
            reset={() =>
              editPose(
                (p, id) => ({ ...p, q: { ...neutral(id, p.view).q, turn: p.q.turn, roll: p.q.roll } }),
                '',
                true,
              )
            }
          />
        }
      >
        <FacePicker actor={actor} pose={pose} property="turn" />
        <FacePicker actor={actor} pose={pose} property="emo" />
        <FaceDial
          title="Наклон"
          label="Наклон головы"
          pose={pose}
          k="roll"
          min={-38}
          max={38}
          unit="°"
        />
        <FaceDial title="Кивок" pose={pose} k="pitch" />
      </Section>
      <Section title="Глаза и брови" initial={false}>
        <GazeControl actor={actor} pose={pose} />
        <Row label="Взгляд">
          <Select
            label="Взгляд"
            value={looks[q.look]}
            options={looks}
            onChange={(value) => face('look', looks.indexOf(value))}
          />
        </Row>
        <FaceDial title="Правое веко" pose={pose} k="blinkR" />
        <FaceDial title="Левое веко" pose={pose} k="blinkL" />
        <FaceDial title="Зрачки" pose={pose} k="pupil" min={-65} max={80} />
        <FaceDial title="Сведение" pose={pose} k="converge" min={-80} max={80} />
        <Row label="Брови">
          <Select
            label="Брови"
            value={brows[q.brow]}
            options={brows}
            onChange={(value) => face('brow', brows.indexOf(value))}
          />
        </Row>
        <FaceDial title="Правая" label="Высота правой брови" pose={pose} k="browR" />
        <FaceDial title="Левая" label="Высота левой брови" pose={pose} k="browL" />
        <FaceDial title="Наклон П" label="Наклон правой брови" pose={pose} k="tiltR" />
        <FaceDial title="Наклон Л" label="Наклон левой брови" pose={pose} k="tiltL" />
        <FaceDial title="Изгиб" pose={pose} k="arch" />
      </Section>
      <Section title="Рот и речь" initial={false}>
        <Row label="Форма рта">
          <Select
            label="Форма рта"
            value={mouths[q.mouth]}
            options={mouths}
            onChange={(value) => face('mouth', mouths.indexOf(value))}
          />
        </Row>
        <FaceDial title="Челюсть" pose={pose} k="jaw" min={0} />
        <FaceDial title="Улыбка" pose={pose} k="smile" />
        <FaceDial title="Усмешка" pose={pose} k="smirk" />
        <FaceDial title="Ширина" label="Ширина рта" pose={pose} k="wide" />
        <FaceDial title="Щёки" pose={pose} k="cheeks" />
        <Row label="Зубы">
          <Toggle label="Зубы" checked={q.teeth} onChange={(v) => face('teeth', v)} />
        </Row>
        <Row label="Язык">
          <Toggle label="Язык" checked={q.tongue} onChange={(v) => face('tongue', v)} />
        </Row>
        <Row label="Капли пота">
          <Toggle label="Капли пота" checked={q.sweat} onChange={(v) => face('sweat', v)} />
        </Row>
        <button className="wide-btn" onClick={() => modal('speech')}>
          <MessageCircleMore size={16} />
          Добавить реплику
        </button>
      </Section>
    </>
  )
}

type Side = 'right' | 'left'
function LimbControls({
  actor,
  pose,
  legs = false,
  side,
  setSide,
}: Props & { legs?: boolean; side: Side; setSide: (v: Side) => void }) {
  const key: Limb = legs ? (side === 'left' ? 'll' : 'rl') : side === 'left' ? 'la' : 'ra'
  const bone = pose.u[key]
  const end = legs ? 'Стопа' : 'Кисть'
  const start = legs ? 'Бедро' : 'Плечо'
  const joint = legs ? 'Колено' : 'Локоть'
  const label = legs ? 'Нога' : 'Рука'
  const lock = legs ? 'Закрепить стопу' : 'Закрепить кисть'
  const angles = artwork(actor.character, pose).solution.limbs[key]
  const reset = () => {
    editPose((p, id) => {
      const next = neutral(id, p.view)
      return { ...p, u: { ...p.u, [key]: next.u[key] } }
    })
  }
  function editBone(change: Partial<RigBone>, group = '') {
    editPose((p) => ({ ...p, u: { ...p.u, [key]: { ...p.u[key], ...change } } }), group)
  }
  const supported = gestures(actor.character)
  const arm = key === 'ra' || key === 'la' ? key : null
  const gesture = arm
    ? pose.u.fingers?.[arm]
      ? hand(actor.character, pose, arm).p
      : pose.opt.hands[arm]
    : ''
  const selectedGesture = supported.find((g) => g.id === gesture || g.name === gesture)?.id ?? gesture
  return (
    <Section
      title={legs ? 'Ноги и стопы' : 'Руки и кисти'}
      initial={false}
      extra={
        arm && pose.u.pair ? undefined : (
          <Reset title={legs ? 'Сбросить углы ноги' : 'Сбросить углы руки'} reset={reset} />
        )
      }
    >
      <Segment
        label={label}
        value={side}
        options={[
          ['right', 'Правая'],
          ['left', 'Левая'],
        ]}
        onChange={setSide}
      />
      {arm && pose.u.pair ? (
        <p className="hint muted">
          Обе руки держат снаряд. Отпустите его в разделе «Хват двумя руками».
        </p>
      ) : (
        <>
          {arm && (
            <Row label="Жест">
              <GearPicker
                label="Жест кисти"
                value={selectedGesture}
                id={actor.character}
                entries={supported}
                gesture
                part={arm}
                outfit={pose.outfit}
                choose={(gesture) => editPose((p, id) => setGesture(id, p, arm, gesture))}
              />
            </Row>
          )}
          <Row label={lock} className="full-label">
            <Toggle
              label={lock}
              checked={bone.pin}
              onChange={(enabled) => editPose((p, id) => setPin(id, p, key, enabled))}
            />
          </Row>
          {bone.pin && bone.aim ? (
            <>
              <div className="two-fields">
                <NumberField
                  prefix="X"
                  min={-560}
                  max={1480}
                  value={bone.aim[0]}
                  label={end + ' · опора X'}
                  onChange={(v) =>
                    editPose(
                      (p) => ({
                        ...p,
                        u: {
                          ...p.u,
                          [key]: { ...p.u[key], pin: true, aim: [v, p.u[key].aim?.[1] ?? bone.aim![1]] },
                        },
                      }),
                      key + '-x',
                    )
                  }
                />
                <NumberField
                  prefix="Y"
                  min={-560}
                  max={1480}
                  value={bone.aim[1]}
                  label={end + ' · опора Y'}
                  onChange={(v) =>
                    editPose(
                      (p) => ({
                        ...p,
                        u: {
                          ...p.u,
                          [key]: { ...p.u[key], pin: true, aim: [p.u[key].aim?.[0] ?? bone.aim![0], v] },
                        },
                      }),
                      key + '-y',
                    )
                  }
                />
              </div>
              <Row label="Обратный сгиб" className="full-label">
                <Toggle
                  label="Обратный сгиб"
                  checked={bone.reverse}
                  onChange={(reverse) => editBone({ reverse })}
                />
              </Row>
            </>
          ) : (
            <>
              <Dial
                title={start}
                value={angles.swing}
                min={-180}
                max={180}
                unit="°"
                change={(swing) => editBone({ swing }, key + '-swing')}
              />
              <Dial
                title={joint}
                value={angles.fold}
                min={-155}
                max={155}
                unit="°"
                change={(fold) => editBone({ fold }, key + '-fold')}
              />
            </>
          )}
          <Dial
            title={end}
            value={bone.roll}
            min={-180}
            max={180}
            unit="°"
            change={(roll) => editBone({ roll }, key + '-roll')}
          />
          {!bone.pin && (
            <details className="rig-depth">
              <summary>Проекция в глубину</summary>
              <Dial
                title="До сгиба"
                value={(bone.lenA ?? 1) * 100}
                min={30}
                change={(v) => editBone({ lenA: v / 100 }, key + '-lenA')}
              />
              <Dial
                title="После сгиба"
                value={(bone.lenB ?? 1) * 100}
                min={30}
                change={(v) => editBone({ lenB: v / 100 }, key + '-lenB')}
              />
            </details>
          )}
        </>
      )}
    </Section>
  )
}
const spine = [
  ['dx', 'Сдвиг X', -390, 390, 'px'],
  ['dy', 'Сдвиг Y', -380, 380, 'px'],
  ['hip', 'Таз', -90, 90, '°'],
  ['waist', 'Поясница', -39, 39, '°'],
  ['chest', 'Грудь', -24, 24, '°'],
  ['neck', 'Шея', -23, 23, '°'],
] as const

function RigBody({ pose }: Pick<Props, 'pose'>) {
  const reset = () =>
    editPose((p) => ({ ...p, u: { ...p.u, dx: 0, dy: 0, hip: 0, waist: 0, chest: 0, neck: 0 } }))
  return (
    <Section title="Корпус" initial={false} extra={<Reset title="Сбросить корпус" reset={reset} />}>
      {spine.map(([key, title, min, max, unit]) => (
        <Dial
          key={key}
          title={title}
          min={min}
          max={max}
          value={pose.u[key]}
          unit={unit}
          change={(value) => editPose((p) => ({ ...p, u: { ...p.u, [key]: value } }), 'body-' + key)}
        />
      ))}
    </Section>
  )
}

function PoseControls({ actor, pose }: Props) {
  const joints = useEditor((s) => s.tool === 'joints')
  const motion = actor.motion
  const { alerts } = artwork(actor.character, pose).solution
  return (
    <Section
      title="Поза"
      extra={
        <Reset
          title="Сбросить позу"
          reset={() =>
            editActor((a) => {
              if (a.rig) assignPose(a, neutral(a.character, a.rig.view))
            })
          }
        />
      }
    >
      <div className="pose-actions">
        <button
          className={'wide-btn' + (joints ? ' pressed' : '')}
          aria-pressed={joints}
          disabled={actor.hidden}
          onClick={toggleJoints}
        >
          <PersonStanding size={17} />
          Суставы
        </button>
        <button
          className="wide-btn"
          onClick={addPoseKey}
          title="Скопировать позу в новый кадр"
          aria-label="Добавить ключ"
        >
          <DiamondPlus size={16} />
          Ключ
        </button>
      </div>
      {joints && (
        <p className="hint muted">
          Потяните точку на сцене. Двойной щелчок закрепит или освободит кисть и стопу.
        </p>
      )}
      {alerts.length > 0 && <p className="hint alert-note">{alerts[0]}</p>}
      <Row label="Ракурс">
        <Select
          label="Ракурс корпуса"
          disabled={!!pose.u.pair}
          value={directions[pose.view]}
          options={directions}
          onChange={(view) => editActor((a) => turnBody(a, directions.indexOf(view)))}
        />
      </Row>
      {motion && (
        <div className="pose-phases">
          <div className="phases-label">
            <span>{motion.kind === 'walk' ? 'Ходьба' : 'Бег'}</span>
            <small>Фаза {motion.phase + 1} из 8</small>
          </div>
          <div role="group" aria-label="Фаза движения">
            {Array.from({ length: 8 }, (_, phase) => (
              <button
                key={phase}
                aria-label={'Фаза ' + (phase + 1)}
                aria-pressed={motion.phase === phase}
                onClick={() =>
                  editActor((a) => {
                    if (a.rig) changePhase(a, motion.kind, phase)
                  })
                }
              >
                {phase + 1}
              </button>
            ))}
          </div>
        </div>
      )}
    </Section>
  )
}

export function PuppetInspector({ actor, pose }: Props) {
  const [arm, setArm] = useState<Side>('left')
  const [leg, setLeg] = useState<Side>('left')
  return (
    <>
      <PoseControls actor={actor} pose={pose} />
      <Expression actor={actor} pose={pose} />
      <LimbControls actor={actor} pose={pose} side={arm} setSide={setArm} />
      <LimbControls actor={actor} pose={pose} side={leg} setSide={setLeg} legs />
      {!pose.u.pair && <RigBody pose={pose} />}
      <Details actor={actor} onChange={editPose} arm={arm} setArm={setArm} leg={leg} setLeg={setLeg} />
      <Section title="Тень" initial={false}>
        <Row label="Под ногами">
          <Toggle
            label="Тень под ногами"
            checked={actor.shadow}
            onChange={(v) =>
              editActor((a) => {
                a.shadow = v
              })
            }
          />
        </Row>
      </Section>
    </>
  )
}
