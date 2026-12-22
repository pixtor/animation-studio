import { useMemo, useState } from 'react'
import { ArrowRight, Bone, ZoomIn } from 'lucide-react'
import { skeleton } from '../rig/choreo/previewSkeleton'
import { partCloseup } from '../core/partCloseup'
import type { Easing } from '../core/animation'
import { allParts, partNames, partRange, previewPart } from '../core/partTween'
import type { BodyPart, PartTween } from '../core/partTween'
import { betweenPart, currentScene, modal, selectedActor, useEditor } from '../core/store'
import { Nudge, Row, Segment, Select, Toggle } from './Atoms'
import { LoopPreview } from './LoopPreview'

export function EasingField({ value, onChange }: { value: Easing; onChange: (v: Easing) => void }) {
  return (
    <Row label="Движение">
      <Select
        value={value}
        label="Кривая перехода"
        onChange={(v) => onChange(v as Easing)}
        options={[
          ['smooth', 'Плавно'],
          ['linear', 'Равномерно'],
          ['in', 'С ускорением'],
          ['out', 'С замедлением'],
        ]}
      />
    </Row>
  )
}

const notes: Record<BodyPart, string> = {
  ra: 'Плечо, локоть и поворот запястья. Для смены жеста отметьте также правую кисть.',
  la: 'Плечо, локоть и поворот запястья. Для смены жеста отметьте также левую кисть.',
  rh: 'Ракурс кисти, жест и сгибы пальцев правой руки.',
  lh: 'Ракурс кисти, жест и сгибы пальцев левой руки.',
  rl: 'Бедро, колено и поворот щиколотки. Для переката добавьте правую стопу.',
  ll: 'Бедро, колено и поворот щиколотки. Для переката добавьте левую стопу.',
  rf: 'Ракурс, перекат и сгиб правой стопы. Обувь сохранится.',
  lf: 'Ракурс, перекат и сгиб левой стопы. Обувь сохранится.',
  hip: 'Сдвиг и наклон таза внутри позы. За тазом следуют ноги и корпус.',
  torso: 'Наклон в талии и грудной клетке. Руки и голова следуют за плечами.',
  head: 'Поворот, наклон головы и шея. Взгляд и речь сохранятся.',
  view: 'Разворот тела в пространстве. Для поворота лица отметьте также голову.',
  eyes: 'Направление взгляда, зрачки и моргание.',
  brows: 'Высота, наклон и изгиб бровей.',
  mouth: 'Форма рта, улыбка и челюсть. Существующая артикуляция изменится.',
  expression: 'Общее выражение лица, щёки и капли пота. Глаза, брови и рот выбираются отдельно.',
}
function summary(parts: BodyPart[]) {
  if (!parts.length) return 'Отметьте части тела, которые должны двигаться между ключами.'
  if (parts.length === 1) return notes[parts[0]]
  if (parts.includes('mouth'))
    return 'Чтобы сохранить движения губ во время реплик, снимите галочку «Рот».'
  if (
    parts.length === 2 &&
    ((parts.includes('la') && parts.includes('lh')) || (parts.includes('ra') && parts.includes('rh')))
  )
    return 'Рука и кисть движутся вместе от плеча до кончиков пальцев.'
  return 'Изменятся только отмеченные части. Положение героя в сцене и артикуляция сохранятся.'
}
function PartPicker({ parts, select }: { parts: BodyPart[]; select: (parts: BodyPart[]) => void }) {
  return (
    <div className="part-picker" role="group" aria-label="Части тела">
      <div className="part-tasks">
        <strong>
          Выбрано {parts.length} из {allParts.length}
        </strong>
        <button
          type="button"
          disabled={parts.length === allParts.length}
          onClick={() => select(allParts)}
        >
          Выбрать всё
        </button>
        <button type="button" disabled={!parts.length} onClick={() => select([])}>
          Снять всё
        </button>
      </div>
      <div className="part-grid">
        {allParts.map((part, index) => {
          const checked = parts.includes(part)
          return (
            <label key={part} className={index < 8 ? 'part-pair' : ''} title={notes[part]}>
              <input
                type="checkbox"
                checked={checked}
                onChange={() => select(checked ? parts.filter((k) => k !== part) : [...parts, part])}
              />
              <span>{partNames[part]}</span>
            </label>
          )
        })}
      </div>
    </div>
  )
}

export function PartPanel() {
  const state = useEditor(),
    frames = currentScene(state).frames,
    n = frames.length
  const [[start, end], range] = useState(() => partRange(state.i, state.anchor, n))
  const actors = frames[start].layers.filter((l) => l.kind === 'actor')
  const selected = selectedActor(state)
  const [role, pick] = useState(() => {
    if (selected) {
      const same = actors.filter((a) => a.character === selected.character)
      return same.find((a) => a.id === selected.id)?.id ?? (same.length === 1 ? same[0].id : selected.id)
    }
    return (actors.find((a) => a.rig && !a.hidden) ?? actors[0])?.id ?? ''
  })
  const actor = actors.find((a) => a.id === role)?.id ?? (role ? '' : (actors[0]?.id ?? ''))
  const [parts, setParts] = useState<BodyPart[]>([])
  const [link, setLink] = useState(false)
  const [keepContacts, keep] = useState(true)
  const [mode, choose] = useState<Easing>('smooth')
  const [closeup, zoom] = useState(false)
  const [bones, guide] = useState(false)
  const [show, compare] = useState<'before' | 'after'>('after')
  const opts = useMemo<PartTween>(
    () => ({ start, end, actor, mode, parts, link, keepContacts }),
    [start, end, actor, mode, parts, link, keepContacts],
  )
  const plan = useMemo(() => previewPart(frames, opts), [frames, opts])
  const before = useMemo(() => frames.slice(start, end + 1), [frames, start, end])
  const detail = useMemo(
    () => (closeup && !plan.error ? partCloseup(before, plan.frames, opts) : undefined),
    [before, plan, closeup, opts],
  )
  function selectRange(first: number, last: number) {
    range([first, last])
    setLink(false)
    keep(true)
  }
  const canApply = !plan.error && plan.changed > 0
  const names: [string, string][] = actors.map((a, i) => [
    a.id,
    actors.filter((b) => b.name === a.name).length > 1 ? a.name + ' · слой ' + (i + 1) : a.name,
  ])
  const warning = parts.length > 0 && plan.error
  const hint =
    n < 3
      ? 'Для этого режима нужны три кадра. Добавьте промежуточный рисунок на вкладке «Весь кадр».'
      : warning ||
        (!parts.length || plan.changed
          ? summary(parts)
          : plan.contacts && keepContacts
            ? 'Опоры удерживают позу. Отключите «Сохранить опоры», чтобы менять их положение.'
            : 'Выбранные части уже движутся по этой кривой.')
  return (
    <>
      <div className="modal-body part-panel">
        <div className="part-preview stack">
          <LoopPreview
            key={start + '-' + end}
            keepFrame
            frames={plan.frames}
            display={detail?.[show] ?? (show === 'before' ? before : undefined)}
            firstNumber={start + 1}
            format={detail ? '4:3' : state.doc.format}
            fps={state.doc.fps}
            media={state.doc.media}
            repeatDelay={0.48}
            overlay={bones ? skeleton : undefined}
            extra={
              <div className="part-preview-tools">
                <button disabled={!!plan.error} aria-pressed={!!detail} onClick={() => zoom(!closeup)}>
                  <ZoomIn size={14} />
                  Крупно
                </button>
                <button aria-pressed={bones} onClick={() => guide(!bones)}>
                  <Bone size={14} />
                  Скелет
                </button>
              </div>
            }
          />
          <Segment
            label="Сравнить движение"
            value={show}
            onChange={compare}
            options={[
              ['before', 'До'],
              ['after', 'После'],
            ]}
          />
        </div>
        <div className="part-config stack">
          <div className="part-range">
            <div>
              <span>Первый ключ</span>
              <Nudge
                label="Первый ключ"
                value={start + 1}
                min={1}
                max={Math.max(1, n - 2)}
                onChange={(v) => selectRange(v - 1, Math.max(end, v + 1))}
              />
            </div>
            <ArrowRight size={15} aria-hidden />
            <div>
              <span>Последний ключ</span>
              <Nudge
                label="Последний ключ"
                value={end + 1}
                min={Math.min(3, n)}
                max={n}
                onChange={(v) => selectRange(Math.min(start, v - 3), v - 1)}
              />
            </div>
          </div>
          <div className="part-options">
            <Row label="Персонаж">
              <Select
                label="Персонаж для перехода"
                value={actor}
                options={!actor ? [['', 'Выберите героя'], ...names] : names}
                onChange={(v) => {
                  pick(v)
                  setLink(false)
                  keep(true)
                }}
                disabled={!actors.length}
              />
            </Row>
            <EasingField value={mode} onChange={choose} />
          </div>
          {plan.canLink && (
            <Row label="Связать разные слои героя">
              <Toggle label="Связать разные слои героя" checked={link} onChange={setLink} />
            </Row>
          )}
          <PartPicker
            parts={parts}
            select={(value) => {
              setParts(value)
              keep(true)
              compare('after')
            }}
          />
          {!!plan.contacts && (
            <Row label={'Сохранить опоры · ' + plan.contacts}>
              <Toggle label="Сохранить опоры" checked={keepContacts} onChange={keep} />
            </Row>
          )}
        </div>
        <div className="part-summary stack">
          <div className={'hint part-info' + (warning ? ' replace-note' : '')} role="status">
            {hint}
          </div>
          {canApply && (
            <p className="hint muted">
              {plan.contacts && keepContacts ? 'Опоры останутся дополнительными ключами. ' : ''}
              {start + 2 === end ? 'Кадр ' + end : 'Кадры ' + (start + 2) + '–' + end} сохранят
              длительность. Обе крайние позы останутся прежними.
            </p>
          )}
        </div>
      </div>
      <footer>
        <button className="ghost" onClick={() => modal(null)}>
          Отмена
        </button>
        <button className="primary" disabled={!canApply} onClick={() => betweenPart(opts, plan)}>
          {canApply ? 'Применить · ' + plan.changed : 'Применить'}
        </button>
      </footer>
    </>
  )
}
