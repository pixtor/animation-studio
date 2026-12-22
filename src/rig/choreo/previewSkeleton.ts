import {resolve} from '../index'
import type {RigPoint} from '../types'
import type {Frame} from '../../core/model'

// Read the same solved joints as the renderer, after camera, IK and mirroring.
// Only the director and tween previews request this pass. It never touches project data.
export function skeleton(ctx:CanvasRenderingContext2D,frame:Frame){
 const w=ctx.canvas.width
 const outline='#111a35'
 ctx.save()
 ctx.fillStyle='rgba(8,15,37,.28)'
 ctx.save()
 ctx.resetTransform()
 ctx.fillRect(0,0,w,ctx.canvas.height)
 ctx.restore()
 ctx.lineCap=ctx.lineJoin='round'
 for(const layer of frame.layers){
  if(layer.kind!=='actor'||!layer.rig||layer.hidden||layer.opacity<=0)continue
  const p=resolve(layer.character,layer.rig)
  const {body,limbs}=p.solution
  ctx.save()
  ctx.globalAlpha=Math.min(1,layer.opacity*1.25)
  ctx.translate(layer.x,layer.y)
  ctx.rotate(layer.angle*Math.PI/180)
  ctx.scale(layer.flip?-layer.scale:layer.scale,layer.scale)
  ctx.translate(-427,-506)
  const {a,b}=ctx.getTransform()
  const px=1/Math.max(.0001,Math.hypot(a,b))
  const width=Math.max(2*px,Math.min(4*px,5))
  function trace(points:RigPoint[],color:string,thickness=width){
   if(points.length<2)return
   ctx.beginPath()
   ctx.moveTo(...points[0])
   for(const p of points.slice(1))ctx.lineTo(...p)
   ctx.lineWidth=thickness+1.6*px
   ctx.strokeStyle=outline
   ctx.stroke()
   ctx.lineWidth=thickness
   ctx.strokeStyle=color
   ctx.stroke()
  }
  function mark(points:RigPoint[],color:string,radius=1.65*width){
   for(const p of points){
    ctx.beginPath()
    ctx.arc(p[0],p[1],radius,0,Math.PI*2)
    ctx.lineWidth=1.3*px
    ctx.strokeStyle=outline
    ctx.fillStyle=color
    ctx.fill();ctx.stroke()
   }
  }
  const spine=[body.hip,body.waist,body.chest,body.neck,body.head]
  trace(spine,'#fff')
  trace([limbs.ra.s,body.chest,limbs.la.s],'#fff')
  trace([limbs.rl.s,body.hip,limbs.ll.s],'#fff')
  mark(spine,'#fff',width*1.25)
  for(const [arm,leg,color] of [['ra','rl','#67f6ed'],['la','ll','#ffce58']] as const){
   for(const bone of [limbs[arm],limbs[leg]]){
    const chain=[bone.s,bone.e,bone.w]
    trace(chain,color)
    mark(chain,color)
   }
   const foot=p.feet[leg],palm=p.hands[arm]
   if(foot){
    trace(['H','A','B','D','E','T'].map(k=>foot.bones[k]).filter(Boolean),color,width*.8)
    mark(foot.contacts.filter((_,i)=>i===foot.anchor),color,width*1.1)
   }
   if(palm){
    const tip=Math.min(width*.7,Math.max(1.05*px,width*.43))
    for(const finger of palm.fingers){
     trace([palm.wrist,...finger.points],color,tip)
     mark(finger.points.slice(-1),color,tip*1.15)
    }
   }
  }
  ctx.restore()
 }
 ctx.restore()
}
