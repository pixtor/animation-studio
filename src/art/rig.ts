import type {Adjustment,Mat} from './vector'
import type {Point} from '../core/model'
import {clamp,round} from '../core/model'

export type Arm='leftArm'|'rightArm'
export type Bones=[number,number,number,number,number,number]
export interface Rig {part:Arm;joints:Bones;seam?:[number,number];follow?:boolean}
export const asPoints=([sx,sy,ex,ey,wx,wy]:Bones)=>({s:{x:sx,y:sy},e:{x:ex,y:ey},w:{x:wx,y:wy}})
export const limits={shoulder:65,elbow:78}
const deg=Math.PI/180
const rotate=(x:number,y:number,a:number)=>[x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)] as const
const wrap=(rad:number)=>Math.atan2(Math.sin(rad),Math.cos(rad))
export function articulated(joints:Bones,edit?:Adjustment):Bones{
 const [sx,sy,ex,ey,wx,wy]=joints
 const a=(edit?.angle??0)*deg,b=(edit?.bend??0)*deg
 const [x,y]=rotate(ex-sx,ey-sy,a),[u,v]=rotate(wx-ex,wy-ey,a+b)
 return [sx,sy,sx+x,sy+y,sx+x+u,sy+y+v]
}
/** Two-bone inverse kinematics. Both valid elbow branches are considered.
 * Project an unreachable point onto the permitted arc instead of stretching. */
export function solveArm(joints:Bones,target:Point,edit:Adjustment={},joint:'wrist'|'elbow'='wrist'){
 const [sx,sy,ex,ey,wx,wy]=joints
 const a0=Math.atan2(ey-sy,ex-sx),b0=wrap(Math.atan2(wy-ey,wx-ex)-a0)
 const arm=Math.hypot(ex-sx,ey-sy),forearm=Math.hypot(wx-ex,wy-ey)
 const dx=target.x-sx,dy=target.y-sy,aim=Math.atan2(dy,dx)
 const angle=(a:number)=>clamp(round(wrap(a-a0)/deg,10),-limits.shoulder,limits.shoulder)
 if(joint==='elbow')return {angle:angle(aim),bend:edit.bend??0}
 const bend=Math.acos(clamp((dx*dx+dy*dy-arm*arm-forearm*forearm)/(2*arm*forearm),-1,1))
 const preferred=Math.sign(b0+(edit.bend??0)*deg)||1
 const choices=[preferred,-preferred].map(sign=>{
  const diff=clamp(wrap(sign*bend-b0)/deg,-limits.elbow,limits.elbow)
  const phi=b0+diff*deg
  const shoulder=angle(aim-Math.atan2(forearm*Math.sin(phi),arm+forearm*Math.cos(phi)))
  const result={angle:shoulder,bend:round(diff,10)}
  const moved=articulated(joints,result)
  const error=Math.hypot(moved[4]-target.x,moved[5]-target.y)
  const cost=error+.23*Math.abs(diff-(edit.bend??0))+.16*Math.abs(shoulder-(edit.angle??0))
  return {result,cost}
 })
 return choices[1].cost<choices[0].cost?choices[1].result:choices[0].result
}
export const identity:Mat=[1,0,0,1,0,0]
export function matrix(m:DOMMatrix):Mat{return [m.a,m.b,m.c,m.d,m.e,m.f]}
export function compose([a,b,c,d,e,f]:Mat,m?:Mat|[number,number]):Mat{
 if(!m)return [a,b,c,d,e,f]
 if(m.length===2)return [a,b,c,d,a*m[0]+c*m[1]+e,b*m[0]+d*m[1]+f]
 const [u,v,w,x,y,z]=m
 return [a*u+c*v,b*u+d*v,a*w+c*x,b*w+d*x,a*y+c*z+e,b*y+d*z+f]
}
export function inverse([a,b,c,d,e,f]:Mat):Mat{
 const det=a*d-b*c
 return [d/det,-b/det,-c/det,a/det,(c*f-d*e)/det,(b*e-a*f)/det]
}
export function fitJoints(m:Mat,joints:Bones){
 const out:Bones=[0,0,0,0,0,0]
 for(let j=0;j<6;j+=2){
  out[j]=m[0]*joints[j]+m[2]*joints[j+1]+m[4]
  out[j+1]=m[1]*joints[j]+m[3]*joints[j+1]+m[5]
 }
 return out
}
export function followHand(ctx:CanvasRenderingContext2D,joints:Bones,edit:Adjustment){
 const [sx,sy,ex,ey]=joints
 ctx.translate(sx,sy);ctx.rotate((edit.angle||0)*deg)
 ctx.translate(ex-sx,ey-sy);ctx.rotate((edit.bend||0)*deg)
 ctx.translate(-ex,-ey)
}

// The sleeve consists of actual Figma vector fills, expanded stroke paths and
// clipping masks. Sample cubic segments along the fabric, leaving rigid cuff,
// watch and fingers on a common transform. No bitmap interpolation or sprites.
type VertexList=number[][]
const flatPaths=new Map<string,VertexList>()
function flatten(path:string){
 const previous=flatPaths.get(path)
 if(previous)return previous
 const words=path.match(/[MLCQZ]|[-+]?(?:\d*\.\d+|\d+\.?)(?:e[-+]?\d+)?/gi)!
 const curves:VertexList=[]
 let active:number[]=[],x=0,y=0,i=0
 const read=()=>Number(words[i++])
 function segment(b:number,c:number,d:number,e:number,f:number,g:number){
  const n=Math.max(1,Math.ceil((Math.hypot(x-b,y-c)+Math.hypot(b-d,c-e)+Math.hypot(d-f,e-g))/4))
  for(let k=1;k<=n;k++){
   const t=k/n,u=1-t,l=u*u*u,m=3*u*u*t,o=3*u*t*t,p=t*t*t
   active.push(l*x+m*b+o*d+p*f,l*y+m*c+o*e+p*g)
  }
  x=f;y=g
 }
 function straight(u:number,v:number){
  if(Math.abs(x-u)+Math.abs(y-v)<.025)return
  segment(x+(u-x)/3,y+(v-y)/3,x+(u-x)*2/3,y+(v-y)*2/3,u,v)
 }
 while(i<words.length){
  switch(words[i++]){
   case 'M':active=[x=read(),y=read()];curves.push(active);break
   case 'L':straight(read(),read());break
   case 'C':segment(read(),read(),read(),read(),read(),read());break
   case 'Q':{
    const b=read(),c=read(),d=read(),e=read()
    segment((x+2*b)/3,(y+2*c)/3,(d+2*b)/3,(e+2*c)/3,d,e);break
   }
   case 'Z':straight(active[0],active[1]);break
   default:return []
  }
 }
 flatPaths.set(path,curves)
 return curves
}
const ramp=(t:number)=>t<0?0:t>1?1:t*t*(3-2*t)
export type Warp=(path:string,ctx:CanvasRenderingContext2D)=>Path2D
export function sleeveWarp(joints:Bones,edit:Adjustment,parent:Mat,seam?:[number,number]):Warp{
 const [sx,sy,ex,ey,wx,wy]=joints
 const upper=Math.hypot(ex-sx,ey-sy),fore=Math.hypot(wx-ex,wy-ey)
 const ux=(ex-sx)/upper,uy=(ey-sy)/upper,fx=(wx-ex)/fore,fy=(wy-ey)/fore
 const div=Math.max(.12,Math.hypot(ux+fx,uy+fy)),bx=(ux+fx)/div,by=(uy+fy)/div
 const ax=seam?seam[0]:sx-ux*65,ay=seam?seam[1]:sy-uy*65
 const collar=Math.max(77,Math.min(126,Math.hypot(ax-sx,ay-sy)*1.42))
 const elbow=Math.min(37,upper*.37,fore*.37)
 const inv=inverse(parent)
 const shoulder=(edit.angle??0)*deg,bend=(edit.bend??0)*deg
 const [vx,vy]=rotate(ax-sx,ay-sy,shoulder)
 return (path,ctx)=>{
  const contours=flatten(path)
  if(!contours.length)return new Path2D(path)
  const pose=compose(inv,matrix(ctx.getTransform()))
  const [a,b,c,d,e,f]=pose,[g,h,j,k,l,m]=inverse(pose)
  const result=new Path2D()
  for(const points of contours){
   for(let i=0;i<points.length;i+=2){
    const x=points[i]*a+points[i+1]*c+e,y=points[i]*b+points[i+1]*d+f
    const px=x-ex,py=y-ey
    const across=px*bx+py*by
    const lower=ramp(.5+across/(2*elbow))
    const fixed=(1-ramp((Math.hypot(x-ax,y-ay)-7)/collar))*(1-lower)
    const b1=bend*lower,r=shoulder
    const mx=px*Math.cos(b1)-py*Math.sin(b1)+ex-sx,my=py*Math.cos(b1)+px*Math.sin(b1)+ey-sy
    const X=sx+mx*Math.cos(r)-my*Math.sin(r)+(ax-sx-vx)*fixed,Y=sy+my*Math.cos(r)+mx*Math.sin(r)+(ay-sy-vy)*fixed
    if(i===0)result.moveTo(g*X+j*Y+l,h*X+k*Y+m)
    else result.lineTo(g*X+j*Y+l,h*X+k*Y+m)
   }
   result.closePath()
  }
  return result
 }
}
