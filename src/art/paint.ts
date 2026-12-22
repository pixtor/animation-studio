import {hitPuppet,paintPuppet,puppetBounds} from './puppet'
import {catalog,drawComponent,library} from './vector'
import type {Box,Changes,Component} from './vector'
import {peekImage} from './resources'
import type {Actor,Background,Caption,Decor,Frame,Layer,Point,Shape,Stroke} from '../core/model'
import {clamp} from '../core/model'
import {paintOrder} from './depth'
import type {Plane} from './depth'

type Ctx=CanvasRenderingContext2D
export const actorComponent=(a:Actor)=>catalog(a.set)[a.index]??catalog('poses')[0]
export function paintDetail(ctx:Ctx,c:Component,w:number,h:number,changes:Changes={},pad=.055,whole=false){
 const box:Box=whole?[0,0,c.w,c.h]:c.box
 const [x,y,bw,bh]=box,s=Math.min(w*(1-pad*2)/bw,h*(1-pad*2)/bh)
 ctx.save();ctx.translate(w/2,h/2);ctx.scale(s,s);ctx.translate(-x-bw/2,-y-bh/2)
 drawComponent(ctx,c,changes);ctx.restore()
}
export function font(t:Caption){
 return (t.italic?'italic ':'')+(t.bold?(t.style==='title'?'850 ':'730 '):'450 ')+t.size+'px '+t.font+', sans-serif'
}
let metrics:Ctx
export function typeset(t:Caption){
 if(!metrics)metrics=document.createElement('canvas').getContext('2d')!
 metrics.font=font(t)
 const measure=(s:string)=>Math.ceil(metrics.measureText(s).width)
 const lines:string[]=[]
 const max=Math.max(50,t.width)
 for(const row of t.text.split('\n')){
  let line=''
  for(const token of row.split(/(\s+)/)){
   if(line&&measure(line+token)>max){
    lines.push(line.trimEnd());line=''
   }
   if(!line&&/^\s+$/.test(token))continue
   if(measure(token)>max){
    for(const letter of token){
     if(line&&measure(line+letter)>max){lines.push(line);line=''}
     line+=letter
    }
   }else line+=token
  }
  lines.push(line.trimEnd())
 }
 const w=Math.max(t.size*.6,...lines.map(measure))
 const h=t.size*1.23*lines.length
 const box=['speech','tag','thought','subtitle'].includes(t.style)
 const bubble=['speech','thought'].includes(t.style)
 const dx=box?t.size*(bubble?.68:.41):t.size*.1,dy=box?t.size*(bubble?.39:.18):t.size*.1
 const width=w+dx*2,height=h+dy*2
 return {lines,w,h,width,height,bubble,box}
}
const boundsCache=new WeakMap<Actor,Box>()
function editedBounds(a:Actor,c:Component):Box{
 const original:Box=[c.box[0]-c.w/2,c.box[1]-c.h/2,c.box[2],c.box[3]]
 if(Object.keys(a.changes).length===0)return original
 const cached=boundsCache.get(a)
 if(cached)return cached
 // Tiny alpha map for arbitrary changed sleeves, fingers or shoes.
 const cv=document.createElement('canvas');cv.width=cv.height=288
 const ctx=cv.getContext('2d',{willReadFrequently:true})!
 const k=240/Math.max(c.w,c.h)
 ctx.translate(144,144);ctx.scale(k,k);ctx.translate(-c.w/2,-c.h/2);drawComponent(ctx,c,a.changes)
 const p=ctx.getImageData(0,0,288,288).data
 let x1=288,x2=0,y1=288,y2=0
 for(let i=3;i<p.length;i+=4){
  if(p[i]<24)continue
  const x=(i>>2)%288,y=Math.floor((i>>2)/288)
  x1=Math.min(x,x1);x2=Math.max(x,x2);y1=Math.min(y,y1);y2=Math.max(y,y2)
 }
 const result:Box=x1<x2?[(x1-144)/k,(y1-144)/k,(x2+1-x1)/k,(y2+1-y1)/k]:original
 boundsCache.set(a,result)
 return result
}
export function localBounds(l:Layer):Box{
 if(l.kind==='actor'&&l.rig)return puppetBounds(l.character,l.rig)
 if(l.kind==='actor')return editedBounds(l,actorComponent(l))
 if(l.kind==='decor'){
  const c=catalog(l.set)[l.index]
  return [c.box[0]-c.w/2,c.box[1]-c.h/2,c.box[2],c.box[3]]
 }
 if(l.kind==='text'){
  const g=typeset(l)
  return [-g.width/2,-g.height/2,g.width,g.height+(g.bubble?l.size*.5:0)]
 }
 const border=l.kind==='stroke'?l.size:l.kind==='shape'?l.weight:0
 return [-l.w/2-border/2,-l.h/2-border/2,l.w+border,l.h+border]
}
export const rad=(a:number)=>a*Math.PI/180
export function rotate(p:Point,angle:number){
 const a=rad(angle),c=Math.cos(a),s=Math.sin(a)
 return {x:p.x*c-p.y*s,y:p.x*s+p.y*c}
}
export function toWorld(l:Layer,p:Point){
 const q=rotate({x:p.x*l.scale*(l.flip?-1:1),y:p.y*l.scale},l.angle)
 return {x:l.x+q.x,y:l.y+q.y}
}
export function toLocal(l:Layer,p:Point){
 const q=rotate({x:p.x-l.x,y:p.y-l.y},-l.angle)
 return {x:q.x/l.scale*(l.flip?-1:1),y:q.y/l.scale}
}
// A transparent part of a prop (for example a gap between table legs) must
// still let the author select the body. Probe only a linked layer on a click.
let pickContext:Ctx|undefined
function propAlpha(l:Layer,p:Point){
 if(!pickContext){
  const c=document.createElement('canvas')
  c.width=c.height=1
  pickContext=c.getContext('2d',{willReadFrequently:true})!
 }
 pickContext.resetTransform()
 pickContext.clearRect(0,0,1,1)
 pickContext.translate(.5-p.x,.5-p.y)
 paintLayer(pickContext,l)
 return pickContext.getImageData(0,0,1,1).data[3]
}
export function hitLayer(f:Frame,p:Point,pad:number){
 const candidates=paintOrder(f.layers).reverse()
 const targets=new Set<string>(),covered=new Set<string>()
 for(const {layer:l,plane} of candidates){
  if(!plane?.body||l.kind!=='actor')continue
  for(const k of ['ra','la'] as const)if(!plane[k]&&l.armsOver?.[k])targets.add(l.armsOver[k]!)
 }
 for(const {layer:l,plane} of candidates){
  if(l.hidden||l.opacity<=0)continue
  if(targets.has(l.id)){
   const alpha=propAlpha(l,p)
   if(!alpha)continue
   if(alpha===255)covered.add(l.id)
  }
  if(l.locked)continue
  if(plane&&l.kind==='actor'&&l.armsOver&&Object.values(l.armsOver).some(id=>covered.has(id)))continue
  const q=toLocal(l,p),[x,y,w,h]=localBounds(l)
  const d=pad/l.scale
  if(q.x<x-d||q.x>x+w+d||q.y<y-d||q.y>y+h+d)continue
  if(l.kind==='actor'&&l.rig&&!hitPuppet(l.character,l.rig,q.x,q.y,d,plane,l.changes))continue
  if(l.kind==='shape'&&l.shape==='oval'&&Math.hypot(q.x/(w/2+d),q.y/(h/2+d))>1)continue
  if(l.kind==='stroke'&&!l.points.some(v=>Math.hypot(v.x-q.x,v.y-q.y)<l.size+d+6))continue
  return l
 }
}
export function bgSize(w:number,h:number,src:HTMLImageElement,bg:Background){
 const factor=(bg.fit==='cover'?Math.max:Math.min)(w/src.naturalWidth,h/src.naturalHeight)*bg.zoom
 return {w:src.naturalWidth*factor,h:src.naturalHeight*factor}
}
// Build the blurred backing once per source. Reusing the same small raster
// keeps scrubbing and full-resolution exports independent of filter cost.
const backings=new WeakMap<HTMLImageElement,HTMLCanvasElement>()
function softBacking(img:HTMLImageElement){
 const prior=backings.get(img)
 if(prior)return prior
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')!
 const supportsBlur=typeof ctx.filter==='string'
 const ratio=(supportsBlur?420:32)/Math.max(img.naturalWidth,img.naturalHeight)
 const w=canvas.width=Math.max(1,Math.round(img.naturalWidth*ratio))
 const h=canvas.height=Math.max(1,Math.round(img.naturalHeight*ratio))
 // Overscan by four blur radii to prevent a bright halo along the frame edge.
 const pad=Math.min(w,h)*.15
 if(supportsBlur)ctx.filter='blur('+(pad/4)+'px)'
 const cover=1+2*pad/Math.min(w,h)
 ctx.drawImage(img,w*(1-cover)/2,h*(1-cover)/2,w*cover,h*cover)
 if(supportsBlur)ctx.filter='none'
 ctx.fillStyle='rgba(16, 13, 33, .13)'
 ctx.fillRect(0,0,w,h)
 backings.set(img,canvas)
 return canvas
}
function paintBackground(ctx:Ctx,w:number,h:number,bg:Background){
 if(bg.source==='transparent')return
 ctx.fillStyle=bg.color;ctx.fillRect(0,0,w,h)
 const img=peekImage(bg.source)
 if(!img)return
 const size=bgSize(w,h,img,bg)
 ctx.save()
 if(bg.flip){ctx.translate(w,0);ctx.scale(-1,1)}
 if(bg.extend&&(size.w<w-.01||size.h<h-.01)){
  const scale=Math.max(w/size.w,h/size.h)
  const width=scale*size.w,height=scale*size.h
  ctx.drawImage(softBacking(img),(w-width)*bg.x,(h-height)*bg.y,width,height)
 }
 ctx.drawImage(img,(w-size.w)*bg.x,(h-size.h)*bg.y,size.w,size.h);ctx.restore()
}
function shadow(ctx:Ctx,actor:Actor,c:Component){
 if(!actor.shadow||actor.set==='toasts'||actor.set==='press'||actor.set==='sport'&&actor.index<6)return
 let floor=c.h*.467
 if(actor.set==='walk')floor=c.h*.446
 if(actor.set==='sport')floor=c.h*.456
 dropShadow(ctx,floor,clamp(c.box[2]*.55,155,350))
}
function dropShadow(ctx:Ctx,floor:number,sw:number){
 ctx.save();ctx.translate(0,floor);ctx.scale(sw,26)
 const fade=ctx.createRadialGradient(0,0,.08,0,0,1.04)
 fade.addColorStop(0,'rgba(22,12,35,.38)');fade.addColorStop(.68,'rgba(22,12,35,.23)');fade.addColorStop(1,'rgba(22,12,35,0)')
 ctx.fillStyle=fade;ctx.fillRect(-1.1,-1.1,2.2,2.2);ctx.restore()
}

function drawText(ctx:Ctx,t:Caption){
 const g=typeset(t), {width:w,height:h}=g
 if(g.box){
  ctx.fillStyle=t.back
  const top=-h/2,left=-w/2
  ctx.lineWidth=Math.max(2,t.size*.047)
  ctx.strokeStyle='#191626'
  ctx.beginPath()
  ctx.roundRect(left,top,w,h,g.bubble?Math.min(h*.43,t.size*.64):t.size*.15)
  ctx.fill()
  if(g.bubble){
   ctx.stroke()
   const x=t.tail*w*.32,y=h/2,d=t.size*.25
   if(t.style==='speech'){
    ctx.beginPath()
    ctx.moveTo(x-d,y-ctx.lineWidth*.6);ctx.lineTo(x+t.tail*t.size*.51,y+t.size*.58);ctx.lineTo(x+d,y-ctx.lineWidth*.6);ctx.fill();ctx.stroke()
   }else{
    for(let i=0;i<2;i++){
     ctx.beginPath();ctx.arc(x+t.tail*d*i,y+d*(1+i),d*(.66-.22*i),0,Math.PI*2);ctx.fill();ctx.stroke()
    }
   }
  }
 }
 ctx.font=font(t);ctx.textAlign=t.align;ctx.textBaseline='middle'
 ctx.fillStyle=t.color;ctx.lineJoin='round'
 if(t.style==='title'||t.style==='text'){
  ctx.strokeStyle=t.back;ctx.lineWidth=t.size*(t.style==='title'?.145:.065)
 }
 const x=t.align==='center'?0:t.align==='left'?-g.w/2:g.w/2
 g.lines.forEach((s,i)=>{
  const y=(i-(g.lines.length-1)/2)*t.size*1.23+t.size*.045
  if(!g.box)ctx.strokeText(s,x,y)
  ctx.fillText(s,x,y)
 })
}
function drawShape(ctx:Ctx,s:Shape){
 const w=s.w/2,h=s.h/2
 ctx.fillStyle=s.color;ctx.strokeStyle=s.outline;ctx.lineWidth=s.weight||1;ctx.lineJoin='round';ctx.lineCap='round'
 ctx.beginPath()
 const path=(p:number[][])=>p.forEach(([x,y],j)=>j?ctx.lineTo(x*w,y*h):ctx.moveTo(x*w,y*h))
 switch(s.shape){
  case 'box':case 'line':ctx.roundRect(-w,-h,2*w,2*h,Math.min(w,h,s.shape==='line'?h:s.round));break
  case 'oval':ctx.ellipse(0,0,w,h,0,0,2*Math.PI);break
  case 'arrow':path([[-1,-.32],[.27,-.32],[.27,-1],[1,0],[.27,1],[.27,.32],[-1,.32]]);break
  case 'triangle':path([[0,-1],[1,1],[-1,1]]);break
  case 'heart':
   ctx.moveTo(0,h);ctx.bezierCurveTo(-.5*w,.52*h,-1.22*w,-.03*h,-.93*w,-.65*h)
   ctx.bezierCurveTo(-.72*w,-1.11*h,-.24*w,-1.04*h,0,-.63*h)
   ctx.bezierCurveTo(.24*w,-1.04*h,.72*w,-1.11*h,.93*w,-.65*h)
   ctx.bezierCurveTo(1.22*w,-.03*h,.5*w,.52*h,0,h);break
  case 'star':case 'burst':{
   const count=s.shape==='star'?5:14
   for(let i=0;i<2*count;i++){
    const a=i*Math.PI/count-Math.PI/2,r=i%2===0?1:count===5?.49:.7
    ctx.lineTo(Math.cos(a)*r*w,Math.sin(a)*r*h)
   }
   break
  }
  case 'lightning':path([[0,-1],[.73,-1],[.14,-.12],[.75,-.12],[-.52,1],[-.2,.17],[-.75,.17]]);break
  case 'cloud':
   ctx.moveTo(-.65*w,.78*h);ctx.bezierCurveTo(-1.1*w,.72*h,-1.11*w,-.31*h,-.59*w,-.36*h)
   ctx.bezierCurveTo(-.45*w,-1.18*h,.29*w,-1.16*h,.44*w,-.32*h)
   ctx.bezierCurveTo(1.1*w,-.65*h,1.15*w,.78*h,.62*w,.78*h);break
 }
 ctx.closePath();ctx.fill();if(s.weight)ctx.stroke()
}
export function line(ctx:Ctx,s:Pick<Stroke,'color'|'points'|'size'>){
 const p=s.points
 if(!p.length)return
 ctx.beginPath();ctx.strokeStyle=s.color;ctx.lineJoin='round';ctx.lineCap='round';ctx.lineWidth=s.size
 ctx.moveTo(p[0].x,p[0].y)
 if(p.length===1)ctx.lineTo(p[0].x+.1,p[0].y)
 for(let i=1;i<p.length-1;i++){
  const a=p[i],b=p[i+1];ctx.quadraticCurveTo(a.x,a.y,(a.x+b.x)/2,(a.y+b.y)/2)
 }
 ctx.lineTo(p[p.length-1].x,p[p.length-1].y);ctx.stroke()
}
// Skin, shadow, line, sleeve and cuff from the same seven rig palettes.
// The stopwatch dial, its text, and the cooler bottle keep their original art.
const cutawayColors={
 emil:['#a76540','#905336','#110d0d'],
 ilya:['#f2ac8b','#d68a69','#120e0c'],
 ivan:['#6c4533','#583828','#100b09'],
 andrey:['#fac29f','#e2a27f','#120e10','#556e89','#516a85'],
 timur:['#ffbea8','#eca089','#100d0c','#e06042','#a3432b'],
 koresh:['#ffbea8','#eca089','#100d0c','#dfccbd','#8b786a'],
 vlad:['#fabb98','#e09f7d','#171312'],
 'alpha-andrey':['#ffbf95','#e8a37e','#120e10','#918d94','#656166'],
 askar:['#ffc298','#dc976f','#120f11','#232323','#202021']
}
function prop(ctx:Ctx,l:Decor,omitBar:boolean){
 const c=catalog(l.set)[l.index]
 ctx.translate(-c.w/2,-c.h/2)
 const parts=library().nodes[c.index].c??[]
 if(omitBar&&parts.length===3){
  drawComponent(ctx,c,undefined,undefined,{omit:[parts[2]]})
  return
 }
 const wrist=l.set==='bases'&&l.index===1
 const cooler=l.set==='decors'&&l.index>=10&&l.index<=14
 const tap=l.set==='decors'&&l.index===20
 if(!l.performer||l.performer==='emil'||!(wrist||cooler||tap)){
  drawComponent(ctx,c);return
 }
 const [skin,shade,line,sleeve,cuff]=cutawayColors[l.performer]
 const omit=sleeve?[]:wrist?[parts[3]]:cooler?parts.slice(-2):[]
 drawComponent(ctx,c,undefined,undefined,{omit,palette:{
  '#a76540':skin,'#905336':shade,'#110d0d':line,'#130f16':line,
  '#232742':sleeve??skin,'#ff8010':sleeve??skin,'#181c32':cuff??shade,
  '#20243e':cuff??shade,'#303654':sleeve??skin,'#303755':sleeve??skin,
 }})
}

export function paintLayer(ctx:Ctx,l:Layer,omitBar=false,plane?:Plane){
 if(l.hidden||l.opacity<=0)return
 ctx.save();ctx.translate(l.x,l.y);ctx.rotate(rad(l.angle));ctx.scale(l.flip?-l.scale:l.scale,l.scale)
 ctx.globalAlpha*=l.opacity
 switch(l.kind){
  case 'actor':{
   if(l.rig){
    paintPuppet(ctx,l.character,l.rig,l.shadow,l.motion,l,plane)
    break
   }
   const c=actorComponent(l)
   shadow(ctx,l,c)
   ctx.translate(-c.w/2,-c.h/2)
   drawComponent(ctx,c,l.changes);break
  }
  case 'decor':prop(ctx,l,omitBar);break
  case 'image':{
   const img=peekImage(l.source)
   if(img)ctx.drawImage(img,-l.w/2,-l.h/2,l.w,l.h)
   break
  }
  case 'text':drawText(ctx,l);break
  case 'shape':drawShape(ctx,l);break
  case 'stroke':line(ctx,l);break
 }
 ctx.restore()
}
// Apply opacity to a composite so that overlapping body parts stay opaque to one another.
let buffer:HTMLCanvasElement|undefined
function composite(ctx:Ctx,l:Layer,alpha:number,omitBar=false,plane?:Plane){
 const strength=l.opacity*alpha
 if(strength<=0||l.hidden)return
 if(strength>=.999&&(!plane||plane.body)){paintLayer(ctx,l,omitBar,plane);return}
 if(!buffer)buffer=document.createElement('canvas')
 const cv=ctx.canvas
 if(buffer.width!==cv.width)buffer.width=cv.width
 if(buffer.height!==cv.height)buffer.height=cv.height
 const c=buffer.getContext('2d')!
 c.resetTransform();c.clearRect(0,0,cv.width,cv.height);c.setTransform(ctx.getTransform())
 paintLayer(c,{...l,opacity:1},omitBar,plane)
 ctx.save();ctx.resetTransform();ctx.globalAlpha=strength;ctx.drawImage(buffer,0,0);ctx.restore()
}
export function drawFrame(canvas:HTMLCanvasElement,f:Frame,size:[number,number],onions:Frame[]=[],preview?:Layer){
 const ctx=canvas.getContext('2d')!
 const [w,h]=size
 ctx.resetTransform()
 ctx.clearRect(0,0,canvas.width,canvas.height)
 ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0)
 ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high'
 paintBackground(ctx,w,h,f.bg)
 for(const near of onions){
  for(const l of near.layers)if(l.kind==='actor'||l.kind==='stroke')composite(ctx,l,.21)
 }
 for(const {layer:l,plane} of paintOrder(f.layers,preview)){
  const omitBar=l.kind==='decor'&&l.id==='gym-rack'&&l.index===5&&f.layers.some(a=>a.kind==='actor'&&!a.hidden&&a.rig?.u.pair?.kind==='rail')
  composite(ctx,l,1,omitBar,plane)
 }
 return ctx
}
