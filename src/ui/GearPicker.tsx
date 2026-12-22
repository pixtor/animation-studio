import { memo, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { ChevronDown, Search as Lens, X } from 'lucide-react'
import { grip, neutral, setFoot, setGesture, setHand } from '../rig'
import type { CharacterId, Limb, RigPose } from '../rig'
import { Icon, Pop, Search, Select } from './Atoms'
import { PuppetArt } from './PuppetArt'

type Shape = { id: CharacterId; part: Limb; outfit?: RigPose['outfit']; gesture?: boolean }
type Option = { id: string; name: string }
interface GearProps extends Shape {
  label: string
  entries: Option[]
  value: string
  choose: (key: string) => void
}

function preview({ id, part, outfit, gesture }: Shape, key: string) {
  const foot = part === 'rl' || part === 'll'
  const pose = { ...neutral(id, foot ? (part === 'rl' ? 2 : 6) : 0), outfit }
  if (foot) return setFoot(id, pose, part, { model: key, view: pose.view })
  if (gesture) return setGesture(id, pose, part, key)
  if (key === '0') return setHand(id, pose, part, 'Ладонь')
  return grip(id, pose, part, Number(key))
}

// Only resolve silhouettes that are near the viewport. A catalogue can contain
// dozens of grips, while most phones show fewer than nine at once.
const Swatch = memo(function Swatch({ item, id, part, outfit, gesture }: { item: string } & Shape) {
  const ref = useRef<HTMLSpanElement>(null)
  const [visible, show] = useState(false)
  useLayoutEffect(() => {
    if (visible) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) show(true)
      },
      { rootMargin: '62px' },
    )
    observer.observe(ref.current!)
    return () => observer.disconnect()
  }, [visible])
  const pose = useMemo(() => {
    if (!visible) return null
    try {
      return preview({ id, part, outfit, gesture }, item)
    } catch {
      return null
    }
  }, [id, part, outfit, item, visible, gesture])
  return <span ref={ref}>{pose && <PuppetArt id={id} pose={pose} mode={part} pad={0.045} />}</span>
})

const normalized = (s: string) => s.toLowerCase().trim().replaceAll('ё', 'е')
const groups = [
  { name: 'Основные', from: 1, to: 7 },
  { name: 'Летние напитки', from: 8, to: 9 },
  { name: 'На каждый день', from: 10, to: 19 },
  { name: 'Спорт и мечи', from: 20, to: 29 },
  { name: 'Работа и творчество', from: 30, to: 39 },
]
function Options({ label, id, part, outfit, value, entries, choose, gesture }: GearProps) {
  const [query, search] = useState('')
  const [category, chooseCategory] = useState('Все предметы')
  const current = groups.find((g) => g.name === category)
  const items = entries.filter((item) => {
    const index = Number(item.id)
    return (
      (!current || !index || (index >= current.from && index <= current.to)) &&
      normalized(item.name).includes(normalized(query))
    )
  })
  return (
    <div className={'gear-menu' + (part.endsWith('l') ? ' shoe-menu' : '')}>
      <h4>{label}</h4>
      {entries.length > 12 && (
        <div className="gear-filters">
          <div className="searchbox">
            <Lens size={16} />
            <Search
              label="Поиск по названию"
              value={query}
              onChange={(e) => search(e.currentTarget.value)}
            />
            {query && <Icon icon={X} size={14} onClick={() => search('')} label="Очистить фильтр" />}
          </div>
          {!gesture && part.endsWith('a') && (
            <Select
              label="Категория предметов"
              value={category}
              onChange={chooseCategory}
              options={[
                'Все предметы',
                ...groups.filter((g) => g.from < entries.length).map((g) => g.name),
              ]}
            />
          )}
        </div>
      )}
      <div className="picker-grid gear-grid">
        {items.map((item) => (
          <button
            type="button"
            key={item.id}
            title={item.name}
            aria-pressed={item.id === value}
            className={item.id === value ? 'picked' : ''}
            onClick={() => choose(item.id)}
          >
            <Swatch id={id} item={item.id} part={part} outfit={outfit} gesture={gesture} />
            <small>{item.name}</small>
          </button>
        ))}
      </div>
      {!items.length && <p className="empty">Ничего не найдено</p>}
    </div>
  )
}

export function GearPicker(props: GearProps) {
  const { label, value, entries, choose } = props
  const name =
    entries.find((item) => item.id === value)?.name ??
    (value === 'mixed' ? 'Разные модели' : 'Своя настройка')
  return (
    <Pop
      width={330}
      align="right"
      className="visual-choice"
      button={(toggle, opened) => (
        <button
          className="choice-trigger gear-button"
          aria-label={label}
          title={name}
          onClick={toggle}
          aria-expanded={opened}
        >
          <span>{name}</span>
          <ChevronDown size={14} />
        </button>
      )}
    >
      {(close) => (
        <Options
          {...props}
          choose={(item) => {
            choose(item)
            close()
          }}
        />
      )}
    </Pop>
  )
}
