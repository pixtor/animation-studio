import { useLayoutEffect, useRef, useState } from 'react'
import type { PointerEvent } from 'react'
import { Eye, EyeOff, RotateCcw } from 'lucide-react'
import { artwork, paintBox } from '../art/puppet'
import type { Box } from '../art/vector'
import { modal, toast, ui } from '../core/store'
import { clamp } from '../core/model'
import { carryWardrobe, preserveFace } from '../core/puppets'
import type { Actor } from '../core/model'
import { Dial, Icon, NumberField, Row, Section, Segment, Select, Toggle } from '../ui/Atoms'
import { GearPicker } from '../ui/GearPicker'
import { PuppetArt } from '../ui/PuppetArt'
import {
  changeView,
  directions,
  neutral,
  foot,
  grip,
  gripPin,
  hand,
  handAllowed,
  handViews,
  pair,
  props as objects,
  resolve,
  setFoot,
  setHand,
  shoePhases,
  shoes,
} from './index'
import type { CharacterId, HandConfig, RigPoint, RigPose } from './types'
import { fitHeldProp, gripHint } from './choreo/actionView'
import './details.css'

type Side = 'right' | 'left'
type Hand = 'ra' | 'la'
type Leg = 'rl' | 'll'
type Update = (p: RigPose, id: CharacterId) => RigPose
type OnChange = (update: Update, group?: string, keepMotion?: boolean) => void
type Base = { id: CharacterId; pose: RigPose; onChange: OnChange }
type Props = {
  actor: Actor
  onChange: OnChange
  arm: Side
  setArm: (v: Side) => void
  leg: Side
  setLeg: (v: Side) => void
}
type JointDrag = {
  finger: number
  index: number
  start: RigPoint
  value: number
  axis: RigPoint
  box: Box
}
const fingers = ['Указательный', 'Средний', 'Безымянный', 'Мизинец', 'Большой']
const joints = ['Основание', 'Середина', 'Кончик']
const sides = [
  ['right', 'Правая'],
  ['left', 'Левая'],
] as const

function fit(points: RigPoint[], minimum: number): Box {
  const xs = points.map((p) => p[0]),
    ys = points.map((p) => p[1])
  const x = Math.min(...xs),
    y = Math.min(...ys),
    w = Math.max(...xs) - x,
    h = Math.max(...ys) - y
  const size = Math.max(minimum, w + 36, (h + 32) * 1.6)
  return [x + w / 2 - size / 2, y + h / 2 - size / 3.2, size, size / 1.6]
}

function cursor(e: PointerEvent<SVGSVGElement>, box: Box): RigPoint {
  const rect = e.currentTarget.getBoundingClientRect()
  return [
    box[0] + ((e.clientX - rect.left) * box[2]) / rect.width,
    box[1] + ((e.clientY - rect.top) * box[3]) / rect.height,
  ]
}

// A finger can curl to the right, left, or towards the viewer. Probe its own
// projected movement at drag start, including the reversed axis of the thumb.
function curlAxis(
  id: CharacterId,
  pose: RigPose,
  k: Hand,
  digit: number,
  index: number,
  here: RigPoint,
): RigPoint {
  const j = hand(id, pose, k).j.map((row) => row.slice())
  const value = j[digit][index]
  const step = value > 34 ? -20 : 20
  j[digit][index] = value + step
  const sample = setHand(id, pose, k, { j })
  const target = resolve(id, sample).hands[k]?.fingers[digit].points[index + 1]
  if (!target) return [0, -2]
  const dx = (target[0] - here[0]) / step,
    dy = (target[1] - here[1]) / step
  const rate = Math.hypot(dx, dy)
  if (rate < 0.01) return [0, -2]
  const scale = rate * Math.max(0.26, rate)
  return [dx / scale, dy / scale]
}

type DetailViewProps = {
  id: CharacterId
  pose: RigPose
  part: Hand | Leg
  guides: boolean
  active?: number
  select?: (digit: number) => void
  adjust?: (digit: number, index: number, value: number) => void
}

// The magnifier and its SVG controls use the same local box as the rendered
// artwork. Freeze the box during a drag so the finger cannot push its target.
export function DetailView({ id, pose, part, guides, active, select, adjust }: DetailViewProps) {
  const art = artwork(id, pose)
  const palm = part === 'la' || part === 'ra' ? art.hands?.[part] : undefined
  const shoe = part === 'll' || part === 'rl' ? art.feet?.[part] : undefined
  const points = palm
    ? [palm.wrist, ...palm.fingers.flatMap((f) => f.points)]
    : shoe
      ? [...shoe.contacts, ...Object.values(shoe.bones)]
      : [art.solution.limbs[part].w]
  const crop = art.parts[part]
  if (crop && (!palm || !guides)) {
    const [x, y, w, h] = crop
    points.push([x, y], [x + w, y + h])
  }
  const [drag, setDrag] = useState<JointDrag>()
  const bounds = drag?.box ?? fit(points, palm ? 142 : 176)
  const [x, y, w, h] = bounds
  const canvas = useRef<HTMLCanvasElement>(null)
  useLayoutEffect(() => {
    const ctx = canvas.current!.getContext('2d')!
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height)
    paintBox(ctx, id, pose, [x, y, w, h], palm?.q.prop && !guides ? part : undefined)
  }, [id, pose, x, y, w, h, part, palm, guides])
  function start(e: PointerEvent<SVGSVGElement>) {
    const node = (e.target as SVGElement).closest<SVGElement>('[data-digit]')
    if (!node || !palm) return
    const digit = Number(node.dataset.digit)
    select?.(digit)
    const index = Number(node.dataset.bone)
    if (!Number.isInteger(index) || index < 0 || index > 2) return
    if (part !== 'ra' && part !== 'la') return
    try {
      const axis = curlAxis(id, pose, part, digit, index, palm.fingers[digit].points[index + 1])
      e.currentTarget.setPointerCapture(e.pointerId)
      setDrag({
        finger: digit,
        index,
        axis,
        value: palm.q.j[digit][index],
        box: bounds,
        start: cursor(e, bounds),
      })
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Не удалось определить сгиб пальца')
    }
  }
  function move(e: PointerEvent<SVGSVGElement>) {
    if (!drag || !e.currentTarget.hasPointerCapture(e.pointerId)) return
    const [x, y] = cursor(e, drag.box)
    const delta = (x - drag.start[0]) * drag.axis[0] + (y - drag.start[1]) * drag.axis[1]
    adjust?.(drag.finger, drag.index, clamp(Math.round(drag.value + delta), -54, 54))
  }
  return (
    <div className="detail-view">
      <canvas ref={canvas} aria-hidden width={640} height={400} />
      {guides && (
        <svg
          aria-hidden
          viewBox={bounds.join(' ')}
          className={palm ? 'finger-points' : 'foot-points'}
          onPointerDown={start}
          onPointerMove={move}
          onLostPointerCapture={() => setDrag(undefined)}
        >
          {palm &&
            [...palm.fingers.keys()]
              .sort((a, b) => Number(a === active) - Number(b === active))
              .map((digit) => {
                const nodes = palm.fingers[digit].points
                return (
                  <g key={digit} data-digit={digit} className={active === digit ? 'chosen' : ''}>
                    <polyline points={nodes.map((p) => p.join(',')).join(' ')} />
                    {nodes.map(([cx, cy], i) => (
                      <circle
                        key={i}
                        cx={cx}
                        cy={cy}
                        r={w * (active === digit ? 0.018 : 0.012)}
                        data-digit={digit}
                        data-bone={i - 1}
                      />
                    ))}
                  </g>
                )
              })}
          {shoe && (
            <>
              <polyline
                points={['H', 'A', 'B', 'D', 'E', 'T']
                  .map((k) => shoe.bones[k])
                  .filter(Boolean)
                  .map((p) => p.join(','))
                  .join(' ')}
              />
              {shoe.contacts.map(([cx, cy], i) => (
                <circle
                  key={i}
                  cx={cx}
                  cy={cy}
                  r={w * 0.017}
                  className={i === shoe.anchor ? 'chosen' : ''}
                />
              ))}
            </>
          )}
        </svg>
      )}
    </div>
  )
}

function HandPanel({
  id,
  pose,
  onChange,
  side,
  setSide,
}: Base & { side: Side; setSide: (v: Side) => void }) {
  const k: Hand = side === 'right' ? 'ra' : 'la'
  const [digit, choose] = useState(0),
    [markers, show] = useState(true)
  const q = hand(id, pose, k)
  const paired = !!pose.u.pair
  const state = pose.u[k]
  const pinned = state.pin && state.anchor === 2
  const views = handAllowed(q.prop)
  const hint = gripHint(pose, k, q.prop)
  function patch(change: Partial<HandConfig>, group = '') {
    onChange((p, actor) => setHand(actor, p, k, change), group)
  }
  function finger(index: number, field: 'a' | 'b', value: number) {
    onChange(
      (p, actor) => {
        const list = hand(actor, p, k)[field].slice()
        list[index] = value
        return setHand(actor, p, k, { [field]: list })
      },
      'finger-' + k + field + index,
    )
  }
  function phalanx(index: number, joint: number, value: number) {
    onChange(
      (p, actor) => {
        const j = hand(actor, p, k).j.map((row) => row.slice())
        j[index][joint] = value
        return setHand(actor, p, k, { j })
      },
      'phalanx-' + k + index + '-' + joint,
    )
  }
  return (
    <>
      <Segment label="Кисть для настройки" value={side} options={sides} onChange={setSide} />
      {!paired && (
        <>
          <Row label="Предмет">
            <GearPicker
              id={id}
              label="Предмет в кисти"
              part={k}
              value={String(q.prop)}
              outfit={pose.outfit}
              entries={objects.map((name, index) => ({ id: String(index), name }))}
              choose={(value) => {
                patch({ prop: Number(value) })
                show(value === '0')
              }}
            />
          </Row>
          {q.prop > 0 && (hint || pose.view !== 0) && (
            hint ? <p className="hint muted">{hint}</p> :
            <button
              className="wide-btn"
              onClick={() => onChange((p, actor) => fitHeldProp(actor, p, k))}
            >
              Взять в текущем ракурсе
            </button>
          )}
          {q.prop > 0 && !state.pin && (
            <button
              className="wide-btn"
              onClick={() =>
                onChange((p, actor) =>
                  grip(actor, p.view === 0 ? p : changeView(actor, p, 0), k, q.prop),
                )
              }
            >
              {pose.view === 0 ? 'Подобрать хват и позу' : 'Повернуть анфас и взять'}
            </button>
          )}
          <Select
            label="Ракурс кисти"
            value={String(q.v)}
            options={views.map((v) => [String(v), handViews[v - 1]])}
            onChange={(v) => patch({ v: Number(v) })}
          />
          {!q.prop && [2, 3, 7, 8].includes(q.v) && (
            <Row label="Упор ладонью" className="full-label">
              <Toggle
                label="Упор ладонью"
                checked={!!q.flat}
                onChange={(flat) => patch({ p: 'Ладонь', flat })}
              />
            </Row>
          )}
          <Row label="Закрепить хват" className="full-label">
            <Toggle
              label="Закрепить хват"
              checked={pinned}
              onChange={(on) => onChange((p, actor) => gripPin(actor, p, k, on ? undefined : false))}
            />
          </Row>
        </>
      )}
      <div className="detail-focus">
        <DetailView
          id={id}
          pose={pose}
          part={k}
          guides={markers}
          active={digit}
          select={choose}
          adjust={phalanx}
        />
        <Icon
          icon={markers ? Eye : EyeOff}
          active={markers}
          size={16}
          label="Суставы пальцев"
          onClick={() => show(!markers)}
        />
      </div>
      <div className="detail-choice">
        <strong>{fingers[digit]}</strong>
        <div role="group" aria-label="Палец">
          {fingers.map((name, i) => (
            <button
              key={name}
              title={name}
              aria-label={name}
              aria-pressed={i === digit}
              onClick={() => choose(i)}
            >
              {i + 1}
            </button>
          ))}
        </div>
      </div>
      <Dial
        title="Сгиб"
        label="Сгиб пальца"
        min={0}
        value={q.b[digit]}
        change={(v) => finger(digit, 'b', v)}
      />
      <Dial
        title="В сторону"
        label="Боковой угол пальца"
        min={-24}
        max={24}
        unit="°"
        value={q.a[digit]}
        change={(v) => finger(digit, 'a', v)}
      />
      {joints.map((name, i) => (
        <Dial
          key={name}
          title={name}
          label={name + ' пальца'}
          min={-54}
          max={54}
          unit="°"
          value={q.j[digit][i]}
          change={(v) => phalanx(digit, i, v)}
        />
      ))}
      <Dial
        title="Развести"
        label="Разведение пальцев"
        min={0}
        value={q.s}
        change={(s) => patch({ s }, 'spread-' + k)}
      />
      {!paired && (
        <button className="wide-btn" onClick={() => onChange((p, actor) => setHand(actor, p, k, null))}>
          <RotateCcw size={14} />
          Исходная кисть
        </button>
      )}
    </>
  )
}

function PairPanel({ id, pose, onChange }: Base) {
  const paired = pose.u.pair
  function assign(kind: 'rail' | 'bar' | null) {
    onChange((p, actor) => {
      const front = kind && p.view !== 0 ? changeView(actor, p, 0) : p
      const next = kind && p.gait ? carryWardrobe(actor, p, preserveFace(p, neutral(actor, 0))) : front
      return pair(actor, next, kind, 0, false, 0)
    })
  }
  function set(field: 'gap' | 'level' | 'show', value: number | boolean) {
    if (!paired) return
    onChange((p, actor) => {
      const state = p.u.pair ?? paired
      const cfg = { ...state, [field]: value }
      return pair(
        actor,
        p.view === 0 ? p : changeView(actor, p, 0),
        paired.kind,
        cfg.level,
        cfg.show,
        cfg.gap ?? 0,
      )
    }, 'pair-' + field)
  }
  return (
    <>
      {pose.view !== 0 && <p className="hint muted">Для хвата двумя руками персонаж повернётся анфас.</p>}
      <div className="two-fields pair-choices">
        <button className="wide-btn" aria-pressed={paired?.kind === 'bar'} onClick={() => assign('bar')}>
          Штанга
        </button>
        <button
          className="wide-btn"
          aria-pressed={paired?.kind === 'rail'}
          onClick={() => assign('rail')}
        >
          Турник
        </button>
      </div>
      {paired && (
        <>
          <div className="pair-portrait">
            <PuppetArt id={id} pose={pose} mode="cycle" />
          </div>
          <Dial
            title="Подъём"
            label="Высота подъёма"
            min={0}
            value={paired.level}
            change={(n) => set('level', n)}
          />
          <Dial
            title="Ширина"
            label="Ширина хвата"
            min={-24}
            max={24}
            unit="px"
            value={paired.gap ?? 0}
            change={(n) => set('gap', n)}
          />
          <Row label="Показать опоры" className="full-label">
            <Toggle
              label="Показать опоры хвата"
              checked={paired.show}
              onChange={(v) => set('show', v)}
            />
          </Row>
          <button
            className="wide-btn"
            onClick={() => {
              ui({
                cycleSource: undefined,
                cycle: paired.kind === 'rail' ? 'Подтягивание' : 'Подъём штанги',
              })
              modal('cycle')
            }}
          >
            Вставить повтор
          </button>
          <button className="wide-btn" onClick={() => assign(null)}>
            Отпустить снаряд
          </button>
        </>
      )}
    </>
  )
}

function ShoePanel({
  id,
  pose,
  onChange,
  side,
  setSide,
}: Base & { side: Side; setSide: (v: Side) => void }) {
  const k: Leg = side === 'right' ? 'rl' : 'll'
  const [both, setBoth] = useState(true),
    [markers, show] = useState(false)
  const config = foot(id, pose, k)
  const catalog = shoes(id, pose.outfit)
  const model = catalog.find((shoe) => shoe.id === config.model) ?? catalog[0]
  const pinned = config.plant !== undefined
  const current = pose.u[k]
  const separate = foot(id, pose, 'll').model !== foot(id, pose, 'rl').model
  const value = both && separate ? 'mixed' : model.id
  function patch(set: Parameters<typeof setFoot>[3], key = '') {
    onChange((p, actor) => setFoot(actor, p, k, set), key ? 'foot-' + k + '-' + key : '')
  }
  return (
    <>
      <Row label="Обе ноги" className="full-label">
        <Toggle label="Сменить обувь на обеих ногах" checked={both} onChange={setBoth} />
      </Row>
      <GearPicker
        id={id}
        label="Модель обуви"
        part={k}
        value={value}
        outfit={pose.outfit}
        entries={catalog}
        choose={(model) =>
          onChange((p, actor) => setFoot(actor, p, both ? 'both' : k, { model }), '', true)
        }
      />
      <Segment label="Стопа для настройки" value={side} options={sides} onChange={setSide} />
      <div className="detail-focus">
        <DetailView id={id} pose={pose} part={k} guides={markers} />
        <Icon
          icon={markers ? Eye : EyeOff}
          active={markers}
          size={16}
          label="Точки опоры стопы"
          onClick={() => show(!markers)}
        />
      </div>
      <Row label="Ракурс">
        <Select
          label="Ракурс стопы"
          value={directions[config.view ?? pose.view]}
          options={directions}
          onChange={(name) => patch({ view: directions.indexOf(name) })}
        />
      </Row>
      <Row label="Фаза">
        <Select
          label="Фаза стопы"
          value={shoePhases[config.phase ?? 0]}
          options={shoePhases}
          onChange={(phase) => patch({ phase: shoePhases.indexOf(phase) })}
        />
      </Row>
      <Row label="Опора">
        <Select
          label="Точка опоры стопы"
          value={String(config.plant ?? -1)}
          options={[
            ['-1', 'Свободно'],
            ['0', 'Щиколотка'],
            ['1', 'Подошва'],
            ['2', 'Пятка'],
            ['3', 'Носок'],
          ]}
          onChange={(v) => {
            patch(v === '-1' ? { release: true } : { plant: Number(v) })
            show(v !== '-1')
          }}
        />
      </Row>
      {pinned && config.plant !== 0 && (
        <>
          <Row label="Пол">
            <NumberField
              label="Уровень пола"
              min={-560}
              max={1480}
              value={config.floor ?? current.aim?.[1] ?? 970}
              suffix="px"
              onChange={(floor) =>
                onChange((p, actor) => {
                  const state = foot(actor, p, k)
                  if (!state.plant) return p
                  const next = setFoot(actor, p, k, {
                    plant: state.plant,
                    follow: state.follow,
                    rock: state.rock,
                    floor,
                  })
                  return setFoot(actor, next, k, { flex: state.flex, tip: state.tip })
                }, 'floor-' + k)
              }
            />
          </Row>
          <Row label="Опора по перекату" className="full-label">
            <Toggle
              label="Менять опору по перекату"
              checked={!!config.follow}
              onChange={(follow) => patch({ follow })}
            />
          </Row>
        </>
      )}
      <Dial
        title="Перекат"
        label="Перекат стопы"
        value={config.rock}
        change={(rock) => patch({ rock }, 'rock')}
      />
      <Dial
        title="Сгиб"
        label="Сгиб стопы"
        min={-18}
        max={model.max}
        value={config.flex}
        unit="°"
        change={(flex) => patch({ flex }, 'flex')}
      />
      <Dial
        title="Мысок"
        label="Наклон мыска"
        min={-14}
        max={model.toe}
        value={config.tip}
        unit="°"
        change={(tip) => patch({ tip }, 'tip')}
      />
      <button className="wide-btn" onClick={() => patch({ neutral: true })}>
        <RotateCcw size={14} />
        Выпрямить стопу
      </button>
    </>
  )
}

export function Details({ actor, onChange, arm, setArm, leg, setLeg }: Props) {
  const { character: id, rig: pose } = actor
  if (!pose) return null
  const common = { id, pose, onChange }
  return (
    <>
      <Section title="Пальцы и предметы" initial={false}>
        <HandPanel {...common} side={arm} setSide={setArm} />
      </Section>
      <Section title="Хват двумя руками" initial={false}>
        <PairPanel {...common} />
      </Section>
      {(id === 'emil' || id === 'timur') && (
        <Section title="Образ" initial={false}>
          <Segment
            label="Образ"
            value={pose.outfit ?? 'classic'}
            options={[
              ['classic', 'Обычный'],
              ['resort', 'Курортный'],
            ]}
            onChange={(outfit) =>
              onChange(
                (p, actor) => (actor === 'emil' || actor === 'timur' ? { ...p, outfit } : p),
                '',
                true,
              )
            }
          />
        </Section>
      )}
      <Section title="Обувь и опора" initial={false}>
        <ShoePanel {...common} side={leg} setSide={setLeg} />
      </Section>
    </>
  )
}
