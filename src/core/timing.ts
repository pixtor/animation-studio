import {clamp} from './model'
import type {Frame} from './model'

export interface Timing {rate:number;cycles:number;reverse:boolean;pingPong:boolean}
export interface Sample {
 index:number
 time:number
 progress:number
 ticks:number
 source?:Frame
}
const total=(v:number[])=>v.reduce((a,b)=>a+b,0)
/**
 * Sample a sequence on the destination time base. Rounded cumulative boundaries
 * prevent drift at fractional frame rates. An overlay keeps every original cut.
 */
export function sample(durations:number[],ratio:number,opts:Timing,over?:Frame[]):Sample[]{
 const sequence=durations.map((_,i)=>i)
 if(!sequence.length)throw Error('Нет кадров для вставки')
 if(opts.reverse)sequence.reverse()
 if(opts.pingPong)sequence.push(...sequence.slice(1,-1).reverse())
 const repeated=Array.from({length:opts.cycles},()=>sequence).flat()
 const duration=total(repeated.map(i=>durations[i]))
 const ticks=over?total(over.map(f=>f.ticks)):Math.max(1,Math.round(duration*ratio/opts.rate))
 if(ticks>18_000_000||repeated.length>100_000)throw Error('Сократите длительность или число повторов')
 const result:Sample[]=[]
 let pos=0,sourceIndex=0,sourceEnd=over?.[0]?.ticks??0
 for(let j=0;j<repeated.length;j++){
  const index=repeated[j]
  let start=Math.round(pos*ticks/duration)
  pos+=durations[index]
  const end=Math.round(pos*ticks/duration)
  while(start<end){
   if(result.length>=5000)throw Error('Слишком много кадров. Уменьшите число повторов.')
   const next=Math.min(over?sourceEnd:end,end,start+3600)
   const phase=durations.length===1?1:index/(durations.length-1)
   result.push({index,time:phase,progress:0,ticks:next-start,source:over?.[sourceIndex]})
   start=next
   if(over&&start===sourceEnd){
    sourceIndex++
    sourceEnd+=over[sourceIndex]?.ticks??0
   }
  }
 }
 if(!result.length)throw Error('Выберите кадры для вставки')
 // A very fast sequence should still end at the last pose.
 if(result.length>=2){
  result[0].index=repeated[0]
  result.at(-1)!.index=repeated.at(-1)!
 }
 let elapsed=0
 const span=ticks-result.at(-1)!.ticks
 for(const s of result){
  s.time=durations.length===1?1:s.index/(durations.length-1)
  s.progress=span?clamp(elapsed/span,0,1):0
  elapsed+=s.ticks
 }
 return result
}
