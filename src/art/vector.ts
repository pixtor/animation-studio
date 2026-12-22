import {compose,fitJoints,followHand,identity,matrix,sleeveWarp} from './rig'
import type {Arm,Bones,Rig,Warp} from './rig'
/** Shared Figma playback for the editor, timeline, offline export and verification. */
export type Box = [number, number, number, number]
export type Mat = [number, number, number, number, number, number]
export type Values = Record<string,string>
export type Part = 'head'|'eyes'|'mouth'|'brows'|'rightArm'|'leftArm'|'rightHand'|'leftHand'|'rightLeg'|'leftLeg'|'leftFoot'|'rightFoot'|'watch'|'bottle'|'display'|'mat'|'item'|'saloon'
export interface Adjustment { values?: Values; angle?: number; bend?:number; hidden?: boolean; dx?:number; dy?:number; scale?:number }
export type Changes = Partial<Record<Part,Adjustment>>
export interface Slot { part:Part; set:string; values:Values }
export interface Component { id:string; w:number; h:number; index:number; values:Values; box:Box }
type Paint=string|['l'|'r',Mat,[number,string][]]
type Layer={
 m?:Mat|[number,number];a?:number;rig?:Rig;bound?:boolean;clip?:boolean;mask?:boolean
 w:number;h:number;slot?:Slot;d?:number[];c?:number[];rect?:number;
 font?:number;text?:string;color?:number
}
export interface Library {
 version:1;paths:string[];paints:Paint[];nodes:Layer[];sets:Record<string,Component[]>;sources:Record<string,string>
}

let art: Library
const contours=new Map<number,Path2D>()
const lookups=new Map<string,Component>()
const empty: Changes=Object.freeze({})
export function setLibrary(library: Library){
 if (library.version!==1||!library.sets.poses?.[0]||!library.sets.walk?.[0])throw Error('Повреждена библиотека Эмиля')
 art=library
 contours.clear()
 lookups.clear()
}
export function catalog(set:string): Component[]{return Object.hasOwn(art.sets,set)?art.sets[set]:[]}
export function library(){return art}
export function options(set:string,key:string,filter?:Values):string[]{
 const list=filter?catalog(set).filter(a=>matches(a.values,filter)):catalog(set)
 return [...new Set(list.map(a=>a.values[key]).filter(Boolean))]
}
export function matches(values:Values,props:Values){
 for(const key of Object.keys(props))if(values[key]!==props[key])return false
 return true
}
export function findVariant(set:string,props:Values):Component|undefined{
 const key=set+JSON.stringify(props)
 if(lookups.has(key))return lookups.get(key)
 const c=catalog(set).find(n=>matches(n.values,props))
 if(c)lookups.set(key,c)
 return c
}
export function swapped(slot:Slot,overrides?:Values){
 if(!slot.set||!overrides||!Object.keys(overrides).length)return undefined
 const full={...slot.values,...overrides}
 return findVariant(slot.set,full)??findVariant(slot.set,overrides)
}
function flipGaze(values:Values):Values{
 const gaze=values.Взгляд
 if(!gaze)return values
 return {...values,Взгляд:gaze.replace(/влево|вправо/gi,s=>{
  const word=s.toLowerCase()==='вправо'?'влево':'вправо'
  return s[0]==='В'?'В'+word.slice(1):word
 })}
}
function reflected(m?:Layer['m']){
 return !!m&&m.length===6&&(m[0]*m[3]-m[1]*m[2]<0)
}
export type Slots=Partial<Record<Part,Slot>>
export function getSlots(component:Component,changes:Changes=empty): Slots{
 const found: Slots={}
 function collect(id:number,parentMirrored=false){
  const n=art.nodes[id]
  const mirrored=parentMirrored!==reflected(n.m)
  const slot=n.slot
  if(slot){
   const value=changes[slot.part]
   const inverse=slot.part==='eyes'&&mirrored
   const replace=swapped(slot,inverse&&value?.values?flipGaze(value.values):value?.values)
   const values=replace?.values??slot.values
   found[slot.part]={...slot,values:inverse?flipGaze(values):values}
   if(value?.hidden)return
   if(replace){ collect(replace.index,mirrored); return }
  }
  n.c?.forEach(id=>collect(id,mirrored))
 }
 collect(component.index)
 return found
}
function ink(p:number){
 const i=Math.abs(p)-1
 let item=contours.get(i)
 if(!item){item=new Path2D(art.paths[i]);contours.set(i,item)}
 return item
}
type Palette=Readonly<Record<string,string>>
function color(ctx:CanvasRenderingContext2D,id:number,n:Layer,palette?:Palette) {
 const paint=art.paints[id]
 if(typeof paint==='string')return palette?.[paint]??paint
 const [type,[a,b,c,d,e,f],stops]=paint
 // Figma's gradientTransform maps local normalized bounds into the paint.
 const det=a*d-b*c
 if(!det)return stops[0][1]
 const x=(d*(-e)-c*(.5-f))/det*n.w,y=(a*(.5-f)+b*e)/det*n.h
 const vx=d/det*n.w,vy=-b/det*n.h
 const g=type==='l'?ctx.createLinearGradient(x,y,x+vx,y+vy):ctx.createRadialGradient(x+vx/2,y+vy/2,0,x+vx/2,y+vy/2,Math.hypot(vx,vy)/2)
 for(const [offset,c]of stops)g.addColorStop(Math.max(0,Math.min(1,offset)),c)
 return g
}
function transform(ctx:CanvasRenderingContext2D,m?:Layer['m']){
 if(!m)return
 if(m.length===2)ctx.translate(m[0],m[1]);else ctx.transform(...m)
}
export function pivot(part:Part,w:number,h:number):[number,number] {
 if(part==='head')return [w*.5,h*185/224]
 if(part.endsWith('Hand'))return [w*.5,h*22/150]
 if(part.endsWith('Arm'))return [w*.5,h*238/600]
 if(part.endsWith('Leg'))return [w*.5,h*58/520]
 return [w*.5,h*.5]
}
export type Skeleton=Partial<Record<Arm,Bones>>
// Return the actual anchors after all selected Figma instance swaps and mirrors.
export function armJoints(component:Component,changes:Changes=empty):Skeleton{
 const out:Skeleton={}
 function walk(i:number,global:Mat){
  const n=art.nodes[i],slot=n.slot
  const adjustment=slot&&changes[slot.part]
  if(adjustment?.hidden)return
  if(n.rig&&!n.rig.follow)out[n.rig.part]=fitJoints(global,n.rig.joints)
  const mat=compose(global,n.m)
  if(slot){
   if(slot.part!=='leftArm'&&slot.part!=='rightArm')return
   const other=swapped(slot,adjustment?.values)
   if(other){
    walk(other.index,compose(mat,[n.w/other.w,0,0,n.h/other.h,0,0]))
    return
   }
  }
  n.c?.forEach(k=>walk(k,mat))
 }
 walk(component.index,identity)
 return out
}
export type Visit=(part:Part,x:number,y:number,context:CanvasRenderingContext2D)=>void
export function drawComponent(ctx:CanvasRenderingContext2D,component:Component,changes:Changes=empty,visit?:Visit,style?:{palette?:Palette;omit?:number[]}){
 function layer(i:number,cloth?:Warp){
  const n=art.nodes[i], slot=n.slot, edit=slot&&changes[slot.part]
  if(edit?.hidden||style?.omit?.includes(i))return
  ctx.save()
  const rig=n.rig,adjustment=rig&&changes[rig.part]
  if(rig&&adjustment&&(adjustment.angle||adjustment.bend)){
   const parent=matrix(ctx.getTransform())
   const reflected=parent[0]*parent[3]-parent[1]*parent[2]<0
   const angles=reflected?{angle:-(adjustment.angle||0),bend:-(adjustment.bend||0)}:adjustment
   if(rig.follow)followHand(ctx,rig.joints,angles)
   else cloth=sleeveWarp(rig.joints,angles,parent,rig.seam)
  }
  transform(ctx,n.m)
  if(n.a!==undefined)ctx.globalAlpha*=n.a
  if(slot&&(edit||visit)){
    const [x,y]=pivot(slot.part,n.w,n.h)
    if(edit&&!n.bound){
      ctx.translate(x+(edit.dx||0),y+(edit.dy||0))
      if(edit.angle)ctx.rotate(edit.angle*Math.PI/180)
      if(edit.scale)ctx.scale(edit.scale,edit.scale)
      ctx.translate(-x,-y)
    }
    visit?.(slot.part,x,y,ctx)
    let props=edit?.values
    if(slot.part==='eyes'&&props){
     const m=ctx.getTransform()
     if(m.a*m.d-m.b*m.c<0)props=flipGaze(props)
    }
    const replacement=swapped(slot,props)
    if(replacement) {
      ctx.scale(n.w/replacement.w,n.h/replacement.h)
      layer(replacement.index,cloth)
      ctx.restore()
      return
    }
  }
  if(n.clip){ctx.beginPath();ctx.rect(0,0,n.w,n.h);ctx.clip()}
  if(n.rect!==undefined){ctx.fillStyle=color(ctx,n.rect,n,style?.palette);ctx.fillRect(0,0,n.w,n.h)}
  if(n.text&&n.color!==undefined){ctx.font='bold '+n.font+'px Georgia, serif';ctx.fillStyle=color(ctx,n.color,n,style?.palette);ctx.fillText(n.text,0,n.h*.84,n.w)}
  if(n.d){
   for(let j=0;j<n.d.length;j+=2){
    const p=n.d[j+1]
    ctx.fillStyle=color(ctx,n.d[j],n,style?.palette)
    ctx.fill(cloth?cloth(art.paths[Math.abs(p)-1],ctx):ink(p),p<0?'evenodd':'nonzero')
   }
  }
  if(n.c){
   let mask=false
   for(const id of n.c){
     const child=art.nodes[id]
     if(child.mask){
      if(mask)ctx.restore()
      ctx.save()
      mask=true
      const matrix=ctx.getTransform()
      // SVG-imported masks are often a group containing a transformed path.
      let shape=child
      transform(ctx,shape.m)
      while(!shape.d && shape.c?.length===1) {
        shape=art.nodes[shape.c[0]]
        transform(ctx,shape.m)
      }
      if(shape.d?.length){
       const p=shape.d[1];ctx.clip(cloth?cloth(art.paths[Math.abs(p)-1],ctx):ink(p),p<0?'evenodd':'nonzero')
      }else if(shape.w&&shape.h){
       ctx.beginPath();ctx.rect(0,0,shape.w,shape.h);ctx.clip()
      }
      ctx.setTransform(matrix)
     }else layer(id,cloth)
   }
   if(mask)ctx.restore()
  }
  ctx.restore()
 }
 layer(component.index)
}
