import {memo,useEffect,useLayoutEffect,useRef,useState} from 'react'
import {drawFrame} from '../art/paint'
import {frameImages,imageUrl,loadImage,peekImage} from '../art/resources'
import {formats} from '../core/model'
import type {Frame,Format,Media} from '../core/model'

export type PreviewOverlay=(ctx:CanvasRenderingContext2D,frame:Frame)=>void
export const Preview=memo(function Preview({frame,format,media,className='',small=false,pixels=0,label='Предпросмотр',overlay}:{
 frame:Frame;format:Format;media:Record<string,Media>;small?:boolean;pixels?:number;className?:string;label?:string;overlay?:PreviewOverlay
}){
 const ref=useRef<HTMLCanvasElement>(null)
 const [visible,setVisible]=useState(!small)
 useEffect(()=>{
  if(!small){setVisible(true);return}
  const elem=ref.current!
  const obs=new IntersectionObserver(a=>setVisible(a[0].isIntersecting),{rootMargin:'190px 280px'})
  obs.observe(elem);return ()=>obs.disconnect()
 },[small])
 useLayoutEffect(()=>{
  if(!visible)return
  const cv=ref.current!
  const [w,h]=formats[format]
  let dead=false
  const paint=()=>{
   if(dead)return
   const scale=pixels?pixels/w:Math.min(2,Math.max(1.35,devicePixelRatio))*Math.max(1,cv.clientWidth)/w
   const width=Math.min(3840,Math.round(scale*w)),height=Math.round(width*h/w)
   if(cv.width!==width||cv.height!==height){cv.width=width;cv.height=height}
   const ctx=drawFrame(cv,frame,[w,h])
   overlay?.(ctx,frame)
  }
  const keys=Array.from(frameImages(frame))
  const ready=keys.every(id=>peekImage(id))
  if(ready)paint()
  else Promise.all(keys.map(id=>loadImage(id,imageUrl(media,id)))).then(paint,paint)
  const obs=new ResizeObserver(()=>{if(keys.every(id=>peekImage(id)))paint()})
  obs.observe(cv)
  return ()=>{dead=true;obs.disconnect()}
 },[visible,frame,format,media,pixels,overlay])
 return <canvas aria-label={label} className={'preview '+className} ref={ref} style={{aspectRatio:format.replace(':',' / ')}}/>
})
