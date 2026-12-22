import { arms, isProp } from '../art/depth'
import type { Actor, Frame } from '../core/model'
import { moveArmOver } from '../core/store'
import { Row, Section, Select } from './Atoms'
import type { Option } from './Atoms'

export function ArmDepth({ actor, frame }: { actor: Actor; frame: Frame }) {
  const props = frame.layers.filter(isProp)
  if (!props.length && !actor.armsOver) return null
  const names = new Map<string, number>()
  const options: Option[] = [['', 'По порядку слоёв']]
  let behind = false
  for (const l of props) {
    const n = (names.get(l.name) ?? 0) + 1
    names.set(l.name, n)
    if (frame.layers.indexOf(l) < frame.layers.indexOf(actor)) behind = true
    const label = (l.name || 'Предмет') + (n > 1 ? ' · ' + n : '')
    options.push([l.id, label + (l.hidden || !l.opacity ? ' · скрыт' : '')])
  }
  return (
    <Section title="Руки поверх предметов" initial={!!actor.armsOver}>
      {arms.map((k) => {
        const label = k === 'ra' ? 'Правая' : 'Левая'
        const target = actor.armsOver?.[k] ?? ''
        const missing = target && !props.some((l) => l.id === target)
        return (
          <Row key={k} label={label}>
            <Select
              label={label + ' рука поверх предмета'}
              options={missing ? [...options, [target, 'Предмет удалён']] : options}
              value={target}
              onChange={(v) => moveArmOver(k, v)}
            />
          </Row>
        )
      })}
      <p className="hint muted">
        Кисть, рукав и часы движутся вместе.
        {behind && ' При выборе предмета позади героя корпус переместится за этот предмет.'}
      </p>
    </Section>
  )
}
