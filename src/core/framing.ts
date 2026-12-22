import {byLocation,clamp,round} from './model'
import type {Background,Point} from './model'

export interface Crop {
 origin:Point
 shift:Point
 factor:number
}
export function imageSize(w:number,h:number,img:{width:number;height:number},bg:Background){
 const factor=(bg.fit==='cover'?Math.max:Math.min)(w/img.width,h/img.height)*bg.zoom
 return {w:img.width*factor,h:img.height*factor}
}
export const isFlat=(bg:Background)=>bg.source==='transparent'||bg.source==='solid'

/** Document-space transform. Keep the point under the pointer stationary on
 * zoom, then translate. Normalized offsets stay inside the image's margins. */
export function reframe(bg:Background,[w,h]:[number,number],delta:Crop,source?:{width:number;height:number}){
 if(isFlat(bg))return bg
 const size=source??byLocation.get(bg.source)
 const zoom=round(clamp(bg.zoom*delta.factor,.1,20),10000)
 if(!size)return {...bg,zoom}
 const prev=imageSize(w,h,size,bg),k=zoom/bg.zoom
 const axis=(dim:number,old:number,ratio:number,at:number,shift:number,flip=false)=>{
  const left=(dim-old)*(flip?1-ratio:ratio)
  const next=at-(at-left)*k+shift
  if(Math.abs(dim-old*k)<.01)return ratio
  const p=clamp(next/(dim-old*k),0,1)
  return round(flip?1-p:p,100000)
 }
 return {...bg,zoom,x:axis(w,prev.w,bg.x,delta.origin.x,delta.shift.x,bg.flip),
    y:axis(h,prev.h,bg.y,delta.origin.y,delta.shift.y)}
}
