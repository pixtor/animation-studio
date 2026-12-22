import { useContext, useEffect, useRef, useState } from 'react'
import {
  Braces,
  ChevronDown,
  Copy,
  Diamond,
  Hand,
  MapPin,
  PersonStanding,
  Plus,
  Smile,
  Trash2,
} from 'lucide-react'
import type { z } from 'zod'
import { directions, gestures, handViews, moods, mouths, poseGestures, props, shoes, turns } from '../index'
import type { CharacterId } from '../types'
import { places } from '../catalog'
import { poseKey, poses } from './script.mjs'
import type { PoseKey } from './script.mjs'
import {PreviewPose,JointExample,printed, NumberInput, ChoiceInput, FingerFields, enabledOptions, bendOptions} from './KeyInput'
import type {Choice} from './KeyInput'
import './key-editor.css'

interface KeyEditorProps {
  keys: PoseKey[]
  update: (list: PoseKey[] | undefined) => void
  location: string
  character: CharacterId
  jump?:(at:number)=>void
  poseOnly?: boolean
}


const sections = [
  ['place', 'Сцена', MapPin],
  ['arms', 'Руки', Hand],
  ['face', 'Лицо', Smile],
  ['body', 'Тело', PersonStanding],
] as const
type Section = (typeof sections)[number][0]

const eases: Choice[] = [
  ['smooth', 'Плавно'],
  ['linear', 'Равномерно'],
  ['in', 'С разгоном'],
  ['out', 'С замедлением'],
  ['hold', 'Держать до ключа'],
  ['cut', 'Сразу после прошлого'],
]
const targets: Choice[] = [
  ['ear', 'Ухо'],
  ['otherEar', 'Другое ухо'],
  ['temple', 'Висок'],
  ['forehead', 'Лоб'],
  ['crown', 'Макушка'],
  ['cheek', 'Щека'],
  ['nose', 'Нос'],
  ['mouth', 'Рот'],
  ['chin', 'Подбородок'],
  ['neck', 'Шея'],
  ['chest', 'Грудь'],
  ['heart', 'Сердце'],
  ['waist', 'Талия'],
  ['belt', 'Ремень'],
  ['hip', 'Бедро'],
  ['otherHip', 'Другое бедро'],
  ['shoulder', 'Плечо'],
  ['otherShoulder', 'Другое плечо'],
  ['thigh', 'Середина бедра'],
  ['otherThigh', 'Середина другого бедра'],
  ['knee', 'Колено'],
  ['otherKnee', 'Другое колено'],
  ['ankle', 'Щиколотка'],
  ['otherAnkle', 'Другая щиколотка'],
  ['otherHand', 'Другая кисть'],
  ['otherElbow', 'Другой локоть'],
  ['floor', 'Пол'],
]
const plants: Choice[] = [
  ['sole', 'Подошва'],
  ['heel', 'Пятка'],
  ['toe', 'Носок'],
  ['ankle', 'Щиколотка'],
  ['free', 'Отпустить'],
]
const indexNames = (names: string[], start = 0): Choice[] => names.map((name, i) => [i + start, name])


function gesturesFor(id: CharacterId): Choice[] {
  const list: Choice[] = poseGestures.map((name) => [name, name])
  for (const native of gestures(id)) {
    if (list.some(([value]) => value === native.id)) continue
    if (poseKey.safeParse({ at: 1, hands: { right: { gesture: native.id } } }).success)
      list.push([native.id, native.name + ' · особый'])
  }
  return list
}

// Paths come only from the fixed controls below. Change just that field, so
// custom finger joints, support points and all other JSON settings survive.
function field(key: PoseKey, path: string): unknown {
  return path
    .split('.')
    .reduce<unknown>(
      (part, name) => (part && typeof part === 'object' ? Reflect.get(part, name) : undefined),
      key,
    )
}
function withField(key: PoseKey, path: string, value: unknown) {
  function patch(source: object, parts: string[]): Record<string, unknown> {
    const [name, ...rest] = parts
    const next: Record<string, unknown> = { ...source }
    let result = value
    if (rest.length) {
      const current = next[name]
      const child = patch(current && typeof current === 'object' ? current : {}, rest)
      result = Object.keys(child).length ? child : undefined
    }
    if (result === undefined) delete next[name]
    else next[name] = result
    return next
  }
  return patch(key, path.split('.'))
}

function nextTime(keys: PoseKey[], selected: number) {
  if (!keys.length || (keys[selected]?.at < 1 && selected === keys.length - 1)) return 1
  const first = keys[selected],
    next = keys[selected + 1]
  if (first && next && next.at - first.at > 0.01) return (next.at + first.at) / 2
  let gap = 0,
    at = 0,
    from = 0
  for (const end of [...keys.map((k) => k.at), 1]) {
    if (end - from > gap) {
      gap = end - from
      at = from + gap / 2
    }
    from = end
  }
  return at
}

function reason(issue: z.core.$ZodIssue) {
  const [index, ...parts] = issue.path
  const path =
    typeof index === 'number'
      ? 'Ключ ' + (index + 1) + (parts.length ? ', ' + parts.map(String).join('.') : '') + ' — '
      : ''
  switch (issue.code) {
    case 'too_big':
      return (
        path +
        (issue.origin === 'array'
          ? 'не более ' + issue.maximum + ' ключей'
          : 'максимум ' + issue.maximum)
      )
    case 'too_small':
      return (
        path + (issue.origin === 'array' ? 'добавьте хотя бы один ключ' : 'минимум ' + issue.minimum)
      )
    case 'unrecognized_keys':
      return path + 'неизвестное поле «' + issue.keys.slice(0, 3).join('», «') + '»'
    case 'invalid_type':
      return (
        path +
        (issue.expected === 'array'
          ? 'нужен массив ключей в [ ]'
          : issue.expected === 'number'
            ? 'укажите число'
            : issue.expected === 'boolean'
              ? 'укажите true или false'
              : issue.expected === 'int'
                ? 'укажите целое число'
                : 'проверьте тип значения')
      )
    case 'invalid_value':
      return (
        path +
        'варианты — ' +
        issue.values.slice(0, 8).map(String).join(', ') +
        (issue.values.length > 8 ? '…' : '')
      )
    case 'invalid_union':
      if (parts.at(-1) === 'to') return path + 'укажите ориентир или пару [x, y] от −0,2 до 1,2'
      if (parts.at(-1) === 'pin') return path + 'укажите true, false или пару [x, y]'
      return path + 'проверьте тип и диапазон значения'
    case 'custom':
      return 'Время at должно возрастать без повторов.'
    default:
      return path + 'проверьте формат значения'
  }
}

function KeyFields({
  current,
  section,
  location,
  character,
  set,
  poseOnly,
}: { current: PoseKey; section: Section; set: (path: string, value: unknown) => void } & Pick<
  KeyEditorProps,
  'character' | 'location' | 'poseOnly'
>) {
  const pose=useContext(PreviewPose)(character,current.at)
  const [right, select] = useState(!!current.hands?.right || (!current.hands?.left&&(!!current.body?.ra||!current.body?.la)))
  function choose(label: string, path: string, choices: Choice[], wide = false, empty?: string) {
    return (
      <ChoiceInput
        label={label}
        value={field(current, path)}
        choices={choices}
        wide={wide}
        empty={empty}
        change={(value) => set(path, value)}
      />
    )
  }
  function number(label: string, path: string, min: number, max: number, scale = 1) {
    const value = field(current, path)
    return (
      <NumberInput
        key={current.at + path}
        label={label}
        value={typeof value === 'number' ? value * scale : undefined}
        min={min}
        max={max}
        change={(n) => set(path, n === undefined ? undefined : n / scale)}
      />
    )
  }
  if (section === 'place') {
    const points: Choice[] = (places[location]?.points ?? []).map((p) => [p.id, p.label])
    return (
      <div className="key-grid">
        {choose('Ракурс', 'view', indexNames(directions))}
        {!poseOnly&&<>{choose('Точка фона', 'contact', [['free', 'Отвязать'], ...points])}
        {number('Центр X, %', 'place.x', -50, 150)}
        {number('Стопы Y, %', 'place.foot', -50, 150)}
        {number('Рост, %', 'place.height', 3, 250)}
        {number('Поворот, °', 'place.angle', -360, 360)}</>}
        {(character === 'emil' || character === 'timur') &&
          choose(
            'Образ',
            'outfit',
            [
              ['classic', 'Обычный'],
              ['resort', 'Курортный'],
            ],
            true,
          )}
        {!poseOnly&&<details className="key-wide">
          <summary>Видимость и слой</summary>
          <div className="key-grid">
            {number('Видимость, %', 'place.opacity', 0, 100, 100)}
            {number('Глубина', 'place.depth', -20, 20)}
          </div>
        </details>}
      </div>
    )
  }
  if (section === 'face')
    return (
      <div className="key-grid">
        <JointExample id={character} pose={pose} part="portrait"/>
        {choose('Голова', 'face.turn', indexNames(turns))}
        {choose('Эмоция', 'face.emo', indexNames(moods))}
        {choose('Форма рта', 'face.mouth', indexNames(mouths), true)}
        {number('Кивок, %', 'face.pitch', -100, 100)}
        {number('Наклон, °', 'face.roll', -38, 38)}
        <details className="key-wide">
          <summary>Взгляд и веки</summary>
          <div className="key-grid">
            {number('Взгляд X', 'face.gazeX', -100, 100)}
            {number('Взгляд Y', 'face.gazeY', -100, 100)}
            {number('Левое веко, %', 'face.blinkL', 0, 100)}
            {number('Правое веко, %', 'face.blinkR', 0, 100)}
          </div>
        </details>
        <details className="key-wide">
          <summary>Брови и зрачки</summary>
          <div className="key-grid">
            {number('Левая бровь', 'face.browL', -100, 100)}
            {number('Правая бровь', 'face.browR', -100, 100)}
            {number('Наклон слева', 'face.tiltL', -100, 100)}
            {number('Наклон справа', 'face.tiltR', -100, 100)}
            {number('Изгиб бровей', 'face.arch', -100, 100)}
            {number('Зрачки', 'face.pupil', -65, 80)}
            {number('Сведение глаз', 'face.converge', -80, 80)}
            {choose('Пот', 'face.sweat', enabledOptions)}
          </div>
        </details>
        <details className="key-wide">
          <summary>Рот и щёки</summary>
          <div className="key-grid">
            {number('Челюсть', 'face.jaw', 0, 100)}
            {number('Улыбка', 'face.smile', -100, 100)}
            {number('Усмешка', 'face.smirk', -100, 100)}
            {number('Ширина', 'face.wide', -100, 100)}
            {number('Щёки', 'face.cheeks', -100, 100)}
            {choose('Зубы','face.teeth',enabledOptions)}
            {choose('Язык','face.tongue',enabledOptions)}
          </div>
        </details>
      </div>
    )
  if (section === 'body')
    return (
      <div className="key-grid">
        <JointExample id={character} pose={pose} part="pose"/>
        {number('Таз, °', 'body.spine.hip', -180, 180)}
        {number('Поясница, °', 'body.spine.waist', -90, 90)}
        {number('Грудь, °', 'body.spine.chest', -65, 65)}
        {number('Шея, °', 'body.spine.neck', -55, 55)}
        {choose('Правая стопа', 'body.rl.plant', plants)}
        {choose('Левая стопа', 'body.ll.plant', plants)}
        {number('Сдвиг X, %', 'body.spine.x', -45, 45, 100)}
        {number('Сдвиг Y, %', 'body.spine.y', -45, 45, 100)}
        {(['rl','ll'] as const).map((limb,i)=>{
          const prefix='body.'+limb+'.'
          const kit:Choice[]=[['native','Своя обувь'],...shoes(character,current.outfit).map(s=>[s.id,s.name] as Choice).filter(q=>q[0]!=='native')]
          return <details key={limb} className="key-wide">
            <summary>{i?'Левая нога':'Правая нога'} · суставы и обувь</summary>
            <div className="key-grid">
             <JointExample id={character} pose={pose} part={limb}/>
             {number('Бедро, °',prefix+'upper',-360,360)}
             {number('Голень, °',prefix+'lower',-360,360)}
             {choose('Сгиб колена',prefix+'bend',bendOptions)}
             {choose('Ориентир стопы',prefix+'to',targets)}
             {choose('Фиксация',prefix+'pin',enabledOptions)}
             {number('Стопа, °',prefix+'roll',-360,360)}
             {choose('Обувь',prefix+'shoe',kit,true)}
             {number('Перекат, %',prefix+'rock',-100,100)}
             {number('Подошва, °',prefix+'flex',-18,54)}
             {number('Мысок, °',prefix+'tip',-14,21)}
            </div>
          </details>
        })}
        <label className="key-reset key-wide">
          <input
            type="checkbox"
            checked={!!current.reset}
            onChange={(event) => set('reset', event.currentTarget.checked || undefined)}
          />
          Начать с нейтральной позы
        </label>
      </div>
    )
  const hand = right ? 'hands.right' : 'hands.left'
  const arm = right ? 'body.ra' : 'body.la'
  const prop = field(current, hand + '.prop')
  return (
    <div className="key-grid">
      <div className="key-sides key-wide" role="group" aria-label="Рука персонажа">
        <button type="button" aria-pressed={right} onClick={() => select(true)}>
          Правая
        </button>
        <button type="button" aria-pressed={!right} onClick={() => select(false)}>
          Левая
        </button>
      </div>
      {choose('Жест', hand + '.gesture', gesturesFor(character))}
      {choose('Ориентир', arm + '.to', targets)}
      {choose('Предмет', hand + '.prop', indexNames(props.map((name, i) => (i ? name : 'Отпустить'))))}
      {choose(
        'Фиксация',
        arm + '.pin',
        [
          [true, 'Закрепить'],
          [false, 'Снять'],
        ],
        false,
        field(current, arm + '.to') ? 'У цели' : undefined,
      )}
      {current.hands?.pair ? (
        <button type="button" className="key-wide key-undo" onClick={() => set('hands.pair', null)}>
          Снять общий хват
        </button>
      ) : (
        !!prop && <small className="key-wide">Предмет задаёт форму хвата.</small>
      )}
      <FingerFields key={hand} character={character} pose={pose} current={current} side={right?'right':'left'} set={set}/>
      <details className="key-wide">
        <summary>Кисть и углы руки</summary>
        <div className="key-grid">
          {choose('Ракурс кисти', hand + '.view', indexNames(handViews, 1), true)}
          {number('Кисть, °', arm + '.roll', -360, 360)}
          {number('Пальцы врозь, %', hand + '.spread', 0, 100)}
          {number('Плечо, °', arm + '.upper', -360, 360)}
          {number('Предплечье, °', arm + '.lower', -360, 360)}
          {choose('Сгиб локтя',arm+'.bend',bendOptions)}
          {choose('Ладонь на опоре',hand+'.flat',enabledOptions)}
          {choose('Автохват',hand+'.auto',enabledOptions)}
          {choose('Закрепить хват',hand+'.pin',enabledOptions)}
        </div>
      </details>
      <details className="key-wide">
        <summary>Две руки на снаряде</summary>
        <div className="key-grid">
         <ChoiceInput label="Общий хват" value={current.hands?.pair===null?'release':current.hands?.pair?.type} choices={[['bar','Штанга'],['rail','Турник'],['release','Отпустить']]} wide change={value=>set('hands.pair',value==='release'?null:value?{...current.hands?.pair,type:value}:undefined)}/>
         {number('Подъём, %','hands.pair.level',0,100)}
         {number('Ширина','hands.pair.gap',-24,24)}
         {choose('Метки опоры','hands.pair.show',enabledOptions,true)}
        </div>
      </details>
    </div>
  )
}

function JsonKeys({
  keys,
  apply,
  close,
}: {
  keys: PoseKey[]
  apply: (data: PoseKey[]) => void
  close: () => void
}) {
  const [source] = useState(() => JSON.stringify(keys))
  const [draft, setDraft] = useState(() => JSON.stringify(keys.length ? keys : [{ at: 1 }], null, 2))
  const [error, warn] = useState('')
  function submit() {
    if (JSON.stringify(keys) !== source) {
      warn('Ключи изменились. Закройте JSON и откройте текущую версию.')
      return
    }
    let raw: unknown
    try {
      raw = JSON.parse(draft)
    } catch (cause) {
      const position = cause instanceof Error ? /position (\d+)/.exec(cause.message) : undefined
      const location = position
        ? ' в строке ' + draft.slice(0, Number(position[1])).split('\n').length
        : ''
      warn('Ошибка JSON' + location + '. Проверьте кавычки, запятые и скобки.')
      return
    }
    const attempt = poses.safeParse(raw)
    if (!attempt.success) {
      warn(attempt.error.issues.slice(0, 3).map(reason).join('\n'))
      return
    }
    apply(attempt.data)
  }
  return (
    <div className="key-json">
      <label>
        Все ключи действия
        <textarea
          aria-label="JSON ключей позы"
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          value={draft}
          onChange={(e) => {
            setDraft(e.currentTarget.value)
            warn('')
          }}
        />
      </label>
      <small>До 20 ключей по порядку. Время at — от 0 до 1.</small>
      {error && (
        <span className="key-warning" role="alert">
          {error}
        </span>
      )}
      <div className="key-options">
        <button type="button" onClick={close}>
          Отмена
        </button>
        <button type="button" className="key-primary" onClick={submit}>
          Применить JSON
        </button>
      </div>
    </div>
  )
}

function KeyStrip({
  keys,
  index,
  select,
}: {
  keys: PoseKey[]
  index: number
  select: (index: number) => void
}) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const row = ref.current,
      button = row?.children[index] as HTMLElement | undefined
    if (!row || !button) return
    if (
      button.offsetLeft < row.scrollLeft ||
      button.offsetLeft + button.offsetWidth > row.scrollLeft + row.clientWidth
    )
      row.scrollLeft = button.offsetLeft - (row.clientWidth - button.offsetWidth) / 2
  }, [index, keys.length])
  return (
    <div role="group" className="key-strip" ref={ref} aria-label="Время ключей">
      {keys.map(({ at }, i) => (
        <button
          type="button"
          key={at}
          aria-pressed={i === index}
          onClick={() => select(i)}
          aria-label={'Ключ ' + (i + 1) + ' · ' + printed(at * 100) + '%'}
        >
          {printed(at * 100)}%
        </button>
      ))}
    </div>
  )
}

export function KeyEditor({ keys, update, location, character, jump, poseOnly }: KeyEditorProps) {
  const [open, expand] = useState(false)
  const [selected, select] = useState(0)
  const index = Math.max(0, Math.min(selected, keys.length - 1))
  const current = keys[index]
  const [section, show] = useState<Section>(keys.some(k=>k.hands)?'arms':keys.some(k=>k.body)?'body':keys.some(k=>k.face)?'face':'place')
  const [json, editJSON] = useState(false)
  const [error, warn] = useState('')
  const [deleted, remember] = useState<{ before: PoseKey[]; after: string; index: number }>()
  const at = nextTime(keys, index)

  function pick(i: number) {
    select(i)
    warn('')
  }
  function commit(raw: unknown, i: number) {
    const result = poses.safeParse(raw)
    if (!result.success) {
      warn(reason(result.error.issues[0]))
      return
    }
    remember(undefined)
    if(poseOnly&&result.data.some(k=>k.place||k.contact)){warn('В режиме позы движение слоя недоступно. Уберите place и contact из ключей.');return}
    pick(i)
    jump?.(result.data[i].at)
    update(result.data)
  }
  function add(copy: boolean) {
    const key = copy ? { ...current, at } : { at }
    const list = [...keys, key].sort((a, b) => a.at - b.at)
    expand(true)
    commit(list, list.indexOf(key))
  }
  function remove() {
    const list = keys.filter((_, i) => i !== index)
    remember({ before: keys, after: JSON.stringify(list), index })
    pick(Math.max(0, index - 1))
    jump?.(list[Math.max(0,index-1)]?.at??0)
    update(list.length ? list : undefined)
  }
  function change(path: string, value: unknown) {
    const next = withField(current, path, value)
    commit(
      keys.map((k, i) => (i === index ? next : k)),
      index,
    )
  }
  function move(time?: number) {
    if (time === undefined) return
    const target = time / 100
    if (keys.some((k, i) => i !== index && Math.abs(k.at - target) < 1e-10)) {
      warn('На ' + printed(time) + '% уже есть ключ. Выберите другое время.')
      return
    }
    const next = { ...current, at: target }
    const list = keys.map((k, i) => (i === index ? next : k)).sort((a, b) => a.at - b.at)
    commit(list, list.indexOf(next))
  }

  const addLabel =
    keys.length === 20
      ? 'В действии уже 20 ключей'
      : keys.length
        ? 'Добавить ключ на ' + printed(at * 100) + '%'
        : 'Создать ключ на 100%'
  return (
    <section className="story-span key-editor">
      <div className="key-header">
        <button type="button" className="key-toggle" aria-expanded={open} onClick={() => {if(!open&&current)jump?.(current.at);expand(!open)}}>
          <Diamond size={14} />
          Ключи позы · {keys.length}
          <ChevronDown size={14} />
        </button>
        {!json && (
          <button
            type="button"
            className="key-icon"
            disabled={keys.length >= 20}
            onClick={() => add(false)}
            title={addLabel}
            aria-label={addLabel}
          >
            <Plus size={16} />
          </button>
        )}
      </div>
      <div className="key-panel" hidden={!open}>
        {json ? (
          <JsonKeys
            keys={keys}
            close={() => editJSON(false)}
            apply={(data) => {
              commit(data, Math.min(index, data.length - 1))
              editJSON(false)
            }}
          />
        ) : (
          <>
            {deleted && deleted.after === JSON.stringify(keys) && (
              <button
                type="button"
                className="key-undo"
                onClick={() => commit(deleted.before, deleted.index)}
              >
                Вернуть удалённый ключ
              </button>
            )}
            {current ? (
              <>
                <div className="key-tools">
                  <KeyStrip keys={keys} index={index} select={i=>{pick(i);jump?.(keys[i].at)}} />
                  <button
                    type="button"
                    className="key-icon"
                    aria-label="Дублировать ключ"
                    title="Дублировать ключ"
                    disabled={keys.length >= 20}
                    onClick={() => add(true)}
                  >
                    <Copy size={14} />
                  </button>
                  <button
                    type="button"
                    className="key-icon"
                    aria-label="Удалить ключ"
                    title="Удалить ключ"
                    onClick={remove}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
                <div className="key-timing">
                  <NumberInput
                    key={current.at}
                    label="Время, %"
                    min={0}
                    max={100}
                    value={current.at * 100}
                    change={move}
                    required
                  />
                  <ChoiceInput
                    label="Переход"
                    value={current.ease ?? 'smooth'}
                    choices={eases}
                    empty=""
                    change={(v) => change('ease', v)}
                  />
                </div>
                {error && (
                  <span className="key-warning" role="alert">
                    {error}
                  </span>
                )}
                <div className="key-tabs" role="group" aria-label="Параметры ключа">
                  {sections.map(([key, title, Icon]) => (
                    <button
                      type="button"
                      key={key}
                      aria-label={title}
                      aria-pressed={section === key}
                      title={title}
                      onClick={() => show(key)}
                    >
                      <Icon size={15} />
                      <span>{title}</span>
                    </button>
                  ))}
                  <button
                    type="button"
                    aria-label="Редактировать JSON ключей"
                    title="Редактировать JSON ключей"
                    onClick={() => editJSON(true)}
                  >
                    <Braces size={16} />
                    <span>JSON</span>
                  </button>
                </div>
                {open&&<KeyFields
                  current={current}
                  character={character}
                  location={location}
                  section={section}
                  poseOnly={poseOnly}
                  set={change}
                />}
              </>
            ) : (
              <div className="key-empty">
                <small>Задайте позу в конце действия, затем добавьте промежуточные ключи.</small>
                <div className="key-options">
                  <button type="button" className="key-primary" onClick={() => add(false)}>
                    Ключ в конце
                  </button>
                  <button
                    type="button"
                    aria-label="Редактировать JSON ключей"
                    onClick={() => editJSON(true)}
                  >
                    <Braces size={15} />
                    JSON
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  )
}
