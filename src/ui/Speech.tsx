import { useMemo, useState } from 'react'
import { MessageCircleMore } from 'lucide-react'
import {
  addScene,
  bounds,
  currentFrame,
  currentScene,
  insertFrames,
  modal,
  selectedActor,
  totalFrames,
  useEditor,
} from '../core/store'
import { castActor, uid } from '../core/model'
import { direction, motionViews } from '../core/animation'
import { faceValues, speechFrames } from '../core/speech'
import type { SpeechPlan } from '../core/speech'
import { moods, turns } from '../rig'
import { Dialog, Range, Row, Select, Toggle } from './Atoms'
import type { Option } from './Atoms'
import { LoopPreview } from './LoopPreview'

const close = () => modal(null)
const yawOptions = turns.filter((value) => !value.startsWith('Сзади'))

export function Speech() {
  const state = useEditor()
  const { doc } = state,
    scene = currentScene(state),
    [from, to] = bounds(state)
  const actor = selectedActor(state) ?? currentFrame(state).layers.find((l) => l.kind === 'actor')
  const fallback = useMemo(() => castActor(doc.format), [doc.format])
  const subject = actor ?? fallback
  const selection = scene.frames.slice(from, to + 1)
  const ticks = selection.reduce((count, frame) => count + frame.ticks, 0)
  const over = !!actor && ticks > 1 && !!selection[0].layers.find((l) => l.id === actor.id)
  const [plan, set] = useState<SpeechPlan>(() => ({
    text: 'Привет!',
    ...faceValues(subject),
    rate: 1,
    blink: true,
    captions: false,
    action: 'stay',
    method: over ? 'range' : 'after',
    view: direction(subject) ?? motionViews[1],
  }))
  const update = (patch: Partial<SpeechPlan>) => set({ ...plan, ...patch })
  const replace = plan.method === 'range' || plan.method === 'replace'
  const source = replace ? from : state.i
  const result = useMemo(() => {
    try {
      const next = speechFrames(doc, scene, source, to, actor?.id ?? null, plan)
      if (totalFrames(doc) + next.frames.length - (replace ? to - from + 1 : 0) > 5000)
        throw Error('В проекте может быть до 5 000 кадров')
      return { next }
    } catch (e) {
      return { error: e instanceof Error ? e.message : 'Не удалось собрать реплику' }
    }
  }, [plan, doc, scene, from, to, source, actor, replace])
  const methods: Option[] = [
    ['after', 'После кадра ' + (to + 1)],
    ['replace', from === to ? 'Вместо кадра ' + (from + 1) : 'Вместо выделения'],
    ['scene', 'Новая сцена'],
  ]
  if (over) methods.unshift(['range', 'На выделении · ' + ticks + ' такт.'])
  function insert() {
    if (!result.next) return
    const { frames, layer } = result.next
    if (plan.method === 'scene')
      addScene({ id: uid(), name: 'Реплика · ' + subject.name, frames }, layer)
    else
      insertFrames(frames, replace ? to - from + 1 : 0, replace ? from : to + 1, {
        layer,
        anchor: null,
        modal: null,
        scope: 'frame',
        tool: 'select',
      })
  }
  return (
    <Dialog title={'Реплика · ' + subject.name} close={close} className="speech-dialog">
      <div className="modal-body stack">
        <label className="stack label">
          Текст реплики
          <textarea
            autoFocus
            onFocus={(e) => e.currentTarget.select()}
            aria-label="Текст реплики"
            maxLength={280}
            value={plan.text}
            onChange={(e) => update({ text: e.currentTarget.value })}
          />
        </label>
        <div className="speech-columns">
          <div className="stack">
            {result.next ? (
              <LoopPreview
                frames={result.next.frames}
                format={doc.format}
                media={doc.media}
                fps={doc.fps}
                repeatDelay={0.4}
                label="Предпросмотр реплики"
              />
            ) : (
              <p className="error" role="alert">
                {result.error}
              </p>
            )}
            <p className="hint muted">
              Буквы задают форму рта, знаки препинания добавляют паузы. Запись голоса можно добавить в
              разделе «Звук».
            </p>
          </div>
          <div className="stack">
            <Row label="Вставка">
              <Select
                label="Вставка реплики"
                value={plan.method}
                options={methods}
                onChange={(value) => update({ method: value as SpeechPlan['method'] })}
              />
            </Row>
            {plan.method === 'range' ? (
              <p className="hint muted">
                Сохранятся движение и длительность фрагмента. Кадры с несколькими тактами разделятся для
                смены мимики.
              </p>
            ) : (
              <>
                <Row label="Действие">
                  <Select
                    label="Действие персонажа"
                    value={plan.action}
                    options={[
                      ['stay', 'Текущая поза'],
                      ['portrait', 'Крупный план'],
                      ['walk', 'Ходьба'],
                      ['run', 'Бег'],
                    ]}
                    onChange={(value) => update({ action: value as SpeechPlan['action'] })}
                  />
                </Row>
                {(plan.action === 'run' || plan.action === 'walk') && (
                  <Row label="Направление">
                    <Select
                      label="Направление движения"
                      value={plan.view}
                      options={motionViews}
                      onChange={(view) => update({ view })}
                    />
                  </Row>
                )}
                <Row label={'Темп · ' + plan.rate.toLocaleString('ru-RU') + '×'}>
                  <Range
                    label="Темп речи"
                    min={0.5}
                    max={2}
                    step={0.05}
                    value={plan.rate}
                    onChange={(rate) => update({ rate })}
                  />
                </Row>
              </>
            )}
            <Row label="Поворот">
              <Select
                label="Поворот головы"
                value={plan.yaw}
                options={yawOptions}
                onChange={(yaw) => update({ yaw })}
              />
            </Row>
            <Row label="Эмоция">
              <Select
                label="Эмоция"
                value={plan.mood}
                options={moods}
                onChange={(mood) => update({ mood })}
              />
            </Row>
            <Row label="Моргание">
              <Toggle label="Моргание" checked={plan.blink} onChange={(blink) => update({ blink })} />
            </Row>
            <Row label="Субтитры">
              <Toggle
                label="Субтитры"
                checked={plan.captions}
                onChange={(captions) => update({ captions })}
              />
            </Row>
          </div>
        </div>
      </div>
      <footer>
        <button className="ghost" onClick={close}>
          Отмена
        </button>
        <button className="primary" onClick={insert} disabled={!result.next}>
          <MessageCircleMore size={16} />
          Вставить реплику
        </button>
      </footer>
    </Dialog>
  )
}
