import { createContext, useState } from 'react'
import { DetailView } from '../Details'
import {hand} from '../index'
import type {CharacterId, RigPose} from '../types'
import {PuppetArt} from '../../ui/PuppetArt'
import type { PoseKey } from './script.mjs'
export const PreviewPose=createContext<(id:CharacterId,at:number)=>RigPose|undefined>(()=>undefined)
export function JointExample({id,pose,part}:{id:CharacterId;pose?:RigPose;part:'rl'|'ll'|'portrait'|'pose'}){
 if(!pose)return null
 return <div className="key-wide key-crop">
  {part==='ll'||part==='rl'?<DetailView id={id} part={part} pose={pose} guides/>:<PuppetArt id={id} pose={pose} mode={part}/>}
 </div>
}
export type Choice = [value: string | number | boolean, label: string]
export const printed = (value: number) => String(Number(value.toFixed(5)))

export function NumberInput({
  label,
  value,
  min,
  max,
  change,
  required = false,
}: {
  label: string
  value?: number
  min: number
  max: number
  change: (n?: number) => void
  required?: boolean
}) {
  const [draft, setDraft] = useState<string>()
  const [error, warn] = useState('')
  function apply(bad: boolean) {
    if (draft === undefined) return
    const empty = draft.trim() === ''
    const n = Number(draft.replace(',', '.'))
    setDraft(undefined)
    if (bad || (!empty && (!Number.isFinite(n) || n < min || n > max)) || (empty && required)) {
      warn('От ' + min + ' до ' + max)
      return
    }
    warn('')
    if (!empty && value !== undefined && printed(value) === draft) return
    change(empty ? undefined : n)
  }
  return (
    <label>
      {label}
      <input
        type="number"
        step="any"
        min={min}
        max={max}
        aria-label={label}
        aria-invalid={!!error}
        placeholder={required ? '' : '—'}
        value={draft ?? (value === undefined ? '' : printed(value))}
        onChange={(event) => {
          setDraft(event.currentTarget.value)
          warn('')
        }}
        onBlur={(event) => apply(event.currentTarget.validity.badInput)}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            event.preventDefault()
            event.currentTarget.blur()
          }
          if (event.key === 'Escape') {
            event.preventDefault()
            event.stopPropagation()
            setDraft(undefined)
            warn('')
          }
        }}
      />
      {error && (
        <span className="key-warning" role="alert">
          {error}
        </span>
      )}
    </label>
  )
}

export function ChoiceInput({
  label,
  value,
  choices,
  change,
  wide = false,
  empty = 'Без правки',
}: {
  label: string
  value: unknown
  choices: Choice[]
  change: (value: unknown) => void
  wide?: boolean
  empty?: string
}) {
  const selected = value === undefined ? '' : String(value)
  const labelForValue = choices.find(([v]) => String(v) === selected)?.[1]
  const custom = selected !== '' && !labelForValue
  return (
    <label className={wide ? 'key-wide' : ''}>
      {label}
      <select
        aria-label={label}
        title={labelForValue ?? (custom ? selected : empty)}
        value={selected}
        onChange={(event) => change(choices.find(([v]) => String(v) === event.currentTarget.value)?.[0])}
      >
        {empty && <option value="">{empty}</option>}
        {custom && (
          <option value={selected}>
            {Array.isArray(value) ? 'По координатам' : 'Свой вариант · ' + selected}
          </option>
        )}
        {choices.map(([v, name]) => (
          <option key={String(v)} value={String(v)}>
            {name}
          </option>
        ))}
      </select>
    </label>
  )
}

const digitNames = [
  ['thumb', 'Большой'], ['index', 'Указательный'], ['middle', 'Средний'],
  ['ring', 'Безымянный'], ['pinky', 'Мизинец'],
] as const
export const enabledOptions: Choice[] = [[true,'Да'],[false,'Нет']]
export const bendOptions: Choice[] = [[1,'По часовой'],[-1,'Против часовой']]
type Digit = (typeof digitNames)[number][0]
const order=['index','middle','ring','pinky','thumb'] as const
const joints=['base','mid','tip'] as const
export function FingerFields({ current, side, set, character, pose }: {
  character: CharacterId
  pose?: RigPose
  current: PoseKey
  side: 'left'|'right'
  set: (path: string, value: unknown) => void
}) {
  const values = current.hands?.[side]?.fingers
  const prefix = 'hands.' + side + '.fingers.'
  const [detail, detailFor] = useState<Digit>()
  const finger = detail ?? digitNames.find(([id])=>values?.[id]!==undefined)?.[0] ?? 'index'
  function editDigit(id:Digit, key:'bend'|'base'|'mid'|'tip'|'splay', value?:number) {
    const currentValue = values?.[id]
    const patch = typeof currentValue==='number'? {bend:currentValue}:{...currentValue}
    if(value===undefined)delete patch[key]
    else patch[key]=value
    const keys=Object.keys(patch)
    set(prefix+id,!keys.length?undefined:keys.length===1&&keys[0]==='bend'?patch.bend:patch)
  }
  const [guides,toggle]=useState(false)
  const arm=side==='right'?'ra':'la'
  const q=pose?hand(character,pose,arm):undefined
  const f=values?.[finger]
  return <div className="key-wide finger-controls">
   {pose&&<div className="finger-zoom">
    <DetailView id={character} pose={pose} part={arm} guides={guides} active={order.indexOf(finger)}
     select={digit=>detailFor(order[digit])} adjust={(digit,joint,n)=>editDigit(order[digit],joints[joint],n)}/>
    <div><button type="button" aria-pressed={guides} onClick={()=>toggle(!guides)}>Суставы</button>
     <small>{guides?'Перетащите точку на пальце':'Кисть на ключе'}</small>
    </div>
   </div>}
   <div className="finger-head"><strong>Сгиб пальцев</strong><small>0 — прямо, 100 — кулак</small></div>
   {digitNames.map(([id,label])=>{
    const digit=values?.[id],n=typeof digit==='number'?digit:digit?.bend
    return <div className="finger-row" key={id}>
     <span>{label}</span>
     <input type="range" min={0} max={100} step={1} value={n??q?.b[order.indexOf(id)]??0} onFocus={()=>detailFor(id)} aria-label={label+' · сгиб'} data-set={n!==undefined} onChange={e=>editDigit(id,'bend',+e.target.value)}/>
     <button type="button" className="finger-clear" title={'Сбросить сгиб · '+label} aria-label={'Сбросить сгиб · '+label} disabled={n===undefined} onClick={()=>editDigit(id,'bend')}>{n===undefined?'—':Math.round(n)+'%'}</button>
    </div>
   })}
   <details>
    <summary>Отведение и фаланги</summary>
    <div className="key-grid">
     <ChoiceInput label="Палец" choices={digitNames.map(([id,name])=>[id,name])} value={finger} empty="" wide change={v=>detailFor(v as Digit)}/>
     {([['splay','Отведение, °',24],['base','Основание, °',54],['mid','Середина, °',54],['tip','Кончик, °',54]] as const).map(([field,label,range])=>
       <NumberInput key={current.at+side+finger+field} label={label} min={-range} max={range}
        value={typeof f==='object'?f[field]:undefined} change={n=>editDigit(finger,field,n)}/>)}
     <button type="button" className="key-undo key-wide" disabled={f===undefined} onClick={()=>set(prefix+finger,undefined)}>Сбросить палец на этом ключе</button>
    </div>
   </details>
  </div>
}

