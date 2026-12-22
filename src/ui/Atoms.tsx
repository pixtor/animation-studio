import {useEffect,useLayoutEffect,useRef,useState} from 'react'
import type {ButtonHTMLAttributes,CSSProperties,InputHTMLAttributes,ReactNode,RefObject} from 'react'
import {createPortal} from 'react-dom'
import {ChevronDown,ChevronRight,Minus,Plus,X} from 'lucide-react'
import type {LucideIcon} from 'lucide-react'
import {clamp,round} from '../core/model'
import type {Changes,Component} from '../art/vector'
import {paintDetail} from '../art/paint'

export function Icon({icon:Symbol,label,size=19,active,children,className='',...rest}:ButtonHTMLAttributes<HTMLButtonElement>&{icon?:LucideIcon;label:string;size?:number;active?:boolean}){
 return <button type="button" className={'icon '+className+(active?' active':'')} title={label} aria-label={label} aria-pressed={active} {...rest}>
 {Symbol&&<Symbol size={size} aria-hidden/>}{children}</button>
}
export function Art({art,changes,pad=.055,whole=false,className='',angle=0}:{art:Component;changes?:Changes;pad?:number;whole?:boolean;className?:string;angle?:number}){
 const ref=useRef<HTMLCanvasElement>(null)
 useLayoutEffect(()=>{
  const el=ref.current!
  const paint=()=>{
   const r=Math.max(1.75,Math.min(2.5,devicePixelRatio||1))
   const w=Math.round(el.clientWidth*r),h=Math.round(el.clientHeight*r)
   if(!w||!h)return
   el.width=w;el.height=h
   paintDetail(el.getContext('2d')!,art,w,h,changes,pad,whole)
  }
  paint()
  const obs=new ResizeObserver(paint);obs.observe(el)
  return ()=>obs.disconnect()
 },[art,changes,pad,whole])
 return <canvas aria-hidden ref={ref} className={'part-art '+className} style={angle?{transform:'rotate('+angle+'deg)'}:undefined}/>
}
export function Section({title,children,extra,initial=true,bare=false}:{title:string;children:ReactNode;extra?:ReactNode;initial?:boolean;bare?:boolean}){
 const [open,setOpen]=useState(initial)
 const ref=useRef<HTMLElement>(null),reveal=useRef(false)
 useLayoutEffect(()=>{
  if(!open||!reveal.current||!ref.current)return
  reveal.current=false
  const panel=ref.current.closest<HTMLElement>('.inspector>.scroll-content')
  if(!panel)return
  const rect=ref.current.getBoundingClientRect(),box=panel.getBoundingClientRect()
  if(rect.bottom>box.bottom)panel.scrollTop+=Math.min(rect.top-box.top,rect.bottom-box.bottom+8)
 },[open])
 return <section ref={ref} className={'section'+(bare?' bare':'')}>
  <div className="section-title"><button onClick={()=>{reveal.current=!open;setOpen(!open)}} aria-expanded={open}>
   <span>{title}</span>{open?<ChevronDown size={15}/>:<ChevronRight size={15}/>}
  </button>{extra}</div>
  {open&&<div className="section-body">{children}</div>}
 </section>
}
export type Option=string|[string,string]
export function Select({value,options,onChange,label,disabled,className='',children}:{value:string;options:Option[];onChange:(v:string)=>void;label:string;disabled?:boolean;className?:string;children?:ReactNode}){
 return <label className={'select '+className+(disabled?' disabled':'')} title={label}>
  {children}<select aria-label={label} value={value} onChange={e=>onChange(e.currentTarget.value)} disabled={disabled}>
  {options.map(o=>{const [key,label]=typeof o==='string'?[o,o]:o;return <option value={key} key={key}>{label}</option>})}
  </select><ChevronDown size={14} aria-hidden/>
 </label>
}
export function Row({label,children,className=''}:{label:string;children:ReactNode;className?:string}){
 return <div className={'field-row '+className}><span>{label}</span>{children}</div>
}
export function Segment<T extends string>({value,options,onChange,label,small=false}:{value:T;options:readonly (readonly [T,ReactNode])[];onChange:(v:T)=>void;label:string;small?:boolean}){
 return <div role="group" aria-label={label} className={'segment'+(small?' sm':'')}>{options.map(([id,text])=><button key={id} onClick={()=>onChange(id)} className={value===id?'active':''} aria-pressed={value===id}>{text}</button>)}</div>
}
export function NumberField({value,onChange,label,prefix,suffix,step=1,min=-9999,max=9999,precision=1,disabled=false,className=''}:{
 value:number;onChange:(n:number)=>void;label:string;prefix?:ReactNode;suffix?:ReactNode;step?:number;min?:number;max?:number;precision?:number;disabled?:boolean;className?:string
}){
 const [draft,setDraft]=useState<string>()
 const origin=useRef<{x:number;n:number}|null>(null)
 const fmt=(n:number)=>String(round(n,10**precision))
 const save=(n:number)=>{if(Number.isFinite(n))onChange(clamp(round(n,10**precision),min,max))}
 return <label title={label} className={'number-field '+className+(disabled?' disabled':'')}>
 {prefix&&<span className="drag-number" onPointerDown={e=>{if(disabled)return;origin.current={x:e.clientX,n:value};e.currentTarget.setPointerCapture(e.pointerId)}}
 onPointerMove={e=>{const start=origin.current;if(start&&e.currentTarget.hasPointerCapture(e.pointerId))save(start.n+Math.round((e.clientX-start.x)/2)*step)}}
 onLostPointerCapture={()=>origin.current=null}>{prefix}</span>}
 <input aria-label={label} type="text" inputMode="decimal" role="spinbutton" aria-valuenow={value} aria-valuemin={min} aria-valuemax={max}
  value={draft??fmt(value)} disabled={disabled} onFocus={e=>e.currentTarget.select()}
  onChange={e=>setDraft(e.target.value)}
  onBlur={()=>{if(draft?.trim())save(Number(draft.replace(',','.')));setDraft(undefined)}}
  onKeyDown={e=>{
    if(e.key==='Enter')e.currentTarget.blur()
    if(e.key==='Escape'){setDraft(undefined);requestAnimationFrame(()=>{(document.activeElement as HTMLElement)?.blur()})}
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){
     e.preventDefault();setDraft(undefined)
     save(value+step*(e.shiftKey?10:1)*(e.key==='ArrowUp'?1:-1))
    }
  }}/>
  {suffix&&<span>{suffix}</span>}
 </label>
}
export function Range({value,min=0,max=100,step=1,onChange,label,className='',disabled}:{
 value:number;min?:number;max?:number;step?:number;label:string;onChange:(n:number)=>void;className?:string;disabled?:boolean
}){
 return <input type="range" className={'range '+className} min={min} max={max} step={step} disabled={disabled}
  value={value} onChange={e=>onChange(Number(e.currentTarget.value))} aria-label={label}
  style={{'--value':((value-min)/(max-min)*100)+'%'} as CSSProperties}/>
}
export function Nudge({value,min=1,max=100,onChange,label}:{value:number;min?:number;max?:number;label:string;onChange:(n:number)=>void}){
 return <div className="nudge"><Icon icon={Minus} size={15} label={'Уменьшить · '+label} disabled={value<=min} onClick={()=>onChange(value-1)}/>
 <NumberField value={value} min={min} max={max} precision={0} label={label} onChange={onChange}/>
 <Icon icon={Plus} size={15} label={'Увеличить · '+label} disabled={value>=max} onClick={()=>onChange(value+1)}/></div>
}
export function Toggle({label,checked,onChange}:{label:string;checked:boolean;onChange:(v:boolean)=>void}){
 return <button className="toggle" role="switch" aria-label={label} aria-checked={checked} title={label} onClick={()=>onChange(!checked)}><i/></button>
}
export function Color({value,onChange,label,compact=false}:{value:string;onChange:(s:string)=>void;label:string;compact?:boolean}){
 return <label className={'color'+(compact?' compact':'')} title={label}><i style={{background:value}}/>{!compact&&value.toUpperCase()}
 <input type="color" value={value} onChange={e=>onChange(e.target.value)} aria-label={label}/></label>
}
export function Search({label,...props}:InputHTMLAttributes<HTMLInputElement>&{label:string}){
 return <input type="search" className="input" placeholder={label} aria-label={label} {...props}/>
}
export function useMedia(query:string) {
 const [matches,setMatches]=useState(()=>matchMedia(query).matches)
 useEffect(()=>{
  const mq=matchMedia(query)
  const update=()=>setMatches(mq.matches)
  mq.addEventListener('change',update);update()
  return ()=>mq.removeEventListener('change',update)
 },[query])
 return matches
}
export const smallScreen='(max-width: 860px), (max-height: 540px)'
type AnchorRef=RefObject<HTMLElement|null>
function Flyout({anchor,align,close,children,width}:{anchor:AnchorRef;align:'left'|'right'|'center';close:()=>void;children:ReactNode;width:number}){
 const root=useRef<HTMLDivElement>(null)
 useLayoutEffect(()=>{
  function place(){
   if(!root.current||!anchor.current)return
   const box=anchor.current.getBoundingClientRect(),el=root.current
   const h=el.offsetHeight,w=el.offsetWidth
   const top=box.bottom+7+h>window.innerHeight-8&&box.top>window.innerHeight-box.bottom?box.top-7-h:box.bottom+7
   const left=align==='left'?box.left:align==='right'?box.right-w:box.left+(box.width-w)/2
   el.style.left=clamp(left,8,window.innerWidth-w-8)+'px'
   el.style.top=clamp(top,8,window.innerHeight-h-8)+'px'
  }
  place()
  function outside(e:Event){if(!root.current?.contains(e.target as Node)&&!anchor.current?.contains(e.target as Node))close()}
  function key(e:KeyboardEvent){if(e.key==='Escape'){e.stopPropagation();close()}}
  document.addEventListener('pointerdown',outside,true);window.addEventListener('keydown',key,true);window.addEventListener('resize',place)
  const s=new ResizeObserver(place);s.observe(root.current!)
  return ()=>{s.disconnect();document.removeEventListener('pointerdown',outside,true);window.removeEventListener('keydown',key,true);window.removeEventListener('resize',place)}
 },[anchor,align,close])
 return createPortal(<div role="dialog" className="pop" style={{width}} ref={root}>{children}</div>,document.body)
}
export function Pop({button,children,width=226,align='left',className=''}:{button:(toggle:()=>void,open:boolean)=>ReactNode;children:(close:()=>void)=>ReactNode;width?:number;align?:'left'|'right'|'center';className?:string}){
 const [open,set]=useState(false)
 const anchor=useRef<HTMLDivElement>(null)
 const close=()=>set(false)
 return <div className={'pop-anchor '+className} ref={anchor}>
 {button(()=>set(!open),open)}
 {open&&<Flyout anchor={anchor} close={close} align={align} width={width}>{children(close)}</Flyout>}
 </div>
}
export function Item({icon:Symbol,children,shortcut,danger,...props}:ButtonHTMLAttributes<HTMLButtonElement>&{icon?:LucideIcon;shortcut?:string;danger?:boolean}){
 return <button className={'menu-item'+(danger?' danger':'')} {...props}>{Symbol&&<Symbol size={16}/>}<span>{children}</span>{shortcut&&<kbd>{shortcut}</kbd>}</button>
}
export function Dialog({title,close,children,className='',busy=false}:{title:string;close:()=>void;children:ReactNode;className?:string;busy?:boolean}){
 const ref=useRef<HTMLDialogElement>(null)
 useLayoutEffect(()=>{
  const dialog=ref.current!
  dialog.showModal()
  return ()=>dialog.close()
 },[])
 return <dialog aria-label={title} ref={ref} className={'dialog '+className} onCancel={e=>{e.preventDefault();if(!busy)close()}}
 onPointerDown={e=>{if(e.target===ref.current&&!busy){
   const b=e.currentTarget.getBoundingClientRect()
   if(e.clientX<b.left||e.clientY<b.top||e.clientX>b.right||e.clientY>b.bottom)close()
 }}}>
  <header><h2>{title}</h2><Icon icon={X} label="Закрыть" onClick={close} disabled={busy}/></header>{children}
 </dialog>
}

export interface DialProps {
 title:string;label?:string;value:number;change:(v:number)=>void;min?:number;max?:number;unit?:string
}
export function Dial({title,label=title,value,change,min=-100,max=100,unit='%'}:DialProps){
 return <Row label={title} className="rig-dial">
  <div>
   <Range min={min} max={max} value={value} onChange={change} label={label}/>
   <NumberField min={min} max={max} value={value} onChange={change} suffix={unit} precision={0} label={label}/>
  </div>
 </Row>
}
