import {useEffect,useState} from 'react'
import {ScanLine,LoaderCircle} from 'lucide-react'
import type {Frame,Format} from '../../core/model'
import type {CharacterId} from '../types'
import type {StoryPlan} from '../storyboard'
import {rehearse} from './natural'

type Audit=ReturnType<typeof rehearse>
type Props={
 plan:StoryPlan
 format:Format
 fps:number
 summer:CharacterId[]
 start?:Frame
 apply:(result:Audit)=>void
 select:(issue:Audit['original'][number])=>void
}
export function PoseCheck({plan,format,fps,summer,start,apply,select}:Props){
 const [result,show]=useState<Audit>()
 const [running,run]=useState(false)
 const [error,warn]=useState(false)
 useEffect(()=>{
  run(false);show(undefined);warn(false)
 },[plan,format,fps,summer,start])
 useEffect(()=>{
  if(!running)return
  const timer=window.setTimeout(()=>{
   try{show(rehearse(plan,{format,fps,summer,start}))}
   catch{warn(true)}
   finally{run(false)}
  },30)
  return ()=>clearTimeout(timer)
 },[running,plan,format,fps,summer,start])
 return <div className="motion-check">
  <button type="button" className="ghost" disabled={running} aria-expanded={!!result}
   onClick={()=>{warn(false);if(result)show(undefined);else run(true)}}>
   {running?<LoaderCircle className="spin" size={15}/>:<ScanLine size={15}/>}
   {result?'Скрыть проверку':running?'Проверяю…':'Проверить позы'}
  </button>
  {!result&&!error&&<small>На устройстве · без API</small>}
  {error&&<small role="alert">Не удалось проверить эту раскадровку.</small>}
  {result&&<div className="motion-findings">
   <strong>Проверено позиций · {result.poses}</strong>
   {!result.original.length?<p>Не нашёл резких скачков, заломов и потери опоры.</p>:<>
    <p>Выберите замечание, чтобы посмотреть кадр.</p>
    <div>{result.original.map(item=><button type="button" key={item.beat+item.actor+item.reason} onClick={()=>select(item)}>
     {item.message}
    </button>)}</div>
    {!!result.changes&&<button type="button" className="ghost" onClick={()=>apply(result)}>Показать с правками · {result.changes}</button>}
   </>}
  </div>}
 </div>
}
