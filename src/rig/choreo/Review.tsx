import {Bone,LoaderCircle} from 'lucide-react'
import type {Progress,ProResult,Phase} from './client'
import dictionary from '../plan.json'
import {atOnce} from '../storyboard'
import type {StoryPlan} from '../storyboard'

const label:Record<Phase,string>={
 direct:'Планирую действия героев',act:'Разыгрываю роль',animate:'Ставлю ключи для каждого героя',
 simulate:'Проверяю опоры и суставы',review:'Сверяю постановку с заданием',repair:'Исправляю ошибки в ключах'
}
export function JobStatus({value}:{value?:Progress}){
 return <div className="story-status" role="status"><LoaderCircle size={16} className="spin"/>
  <div><strong>{value?label[value.stage]+(value.actor?' · '+dictionary.actors[value.actor]:''):'Готовлю сцену'}</strong>
  {value&&<small>{value.stats.quality==='flash'?'DeepSeek Flash · один запрос':'DeepSeek Pro · запрос '+value.stats.requests+' из '+(value.stats.limit??4)+' возможных'}</small>}</div>
 </div>
}
export function JobSummary({result,plan,notes}:{result?:ProResult;plan:StoryPlan;notes:string[]}){
 const keys=plan.beats.flatMap(atOnce).flatMap(a=>a.keys??[])
 const joints=keys.filter(k=>k.body).length
 const fingers=keys.filter(k=>k.hands?.left?.fingers||k.hands?.right?.fingers).length
 const guidance=[...new Set([...(result?.warnings??[]),...notes])]
 const report=result?.stats
 if(!keys.length&&!report&&!guidance.length)return null
 return <div className="story-tally">
  {!!keys.length&&<div><b>Ключи · {keys.length}</b><span>Тело · {joints}</span><span>Пальцы · {fingers}</span></div>}
  {report&&<small>DeepSeek {report.quality==='flash'?'Flash':'Pro'} · запросов {report.requests} · токенов на входе {report.input.toLocaleString('ru')}, на выходе {report.output.toLocaleString('ru')}</small>}
  {!!report?.checked&&<small>Проверено позиций · {report.checked}{report.fixes?' · Правок в ключах · '+report.fixes:''}</small>}
  {!!guidance.length&&<details><summary>Замечания к сцене · {guidance.length}</summary>{guidance.map(msg=><p key={msg}>{msg}</p>)}</details>}
 </div>
}

export function SkeletonToggle({checked,change}:{checked:boolean;change:(v:boolean)=>void}){
 return <button type="button" className="inspect-skeleton" aria-label="Скелет" aria-pressed={checked} title="Суставы поверх рисунка в предпросмотре" onClick={()=>change(!checked)}>
  <Bone size={14}/>Скелет
  {checked&&<span className="limb-key"><i/>Правая <i/>Левая</span>}
 </button>
}
