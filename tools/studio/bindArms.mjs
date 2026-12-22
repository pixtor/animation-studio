/**
 * Find the two arm segments in the exported Figma garment. Never reorder
 * children: in several views the hand and cuff are siblings behind the torso.
 * These measurements are only used when posing; the rest drawing is unchanged.
 */
import {createCanvas,Path2D} from '@napi-rs/canvas'

const point=(m,x,y)=>[m[0]*x+m[2]*y+m[4],m[1]*x+m[3]*y+m[5]]
const norm=(x,y)=>Math.hypot(x,y)
const cache=new Map()
function cuffAxis(cuff,hand){
 const link=cuff?.c?.find(k=>/Манжета/i.test(k.n))
 const m=cuff?.m??hand.m
 const [x,y]=link?[m[0]*link.m[2]+m[2]*link.m[3],m[1]*link.m[2]+m[3]*link.m[3]]:[m[2],m[3]]
 const k=Math.hypot(x,y)||1
 return [x/k,y/k]
}
const width=512,canvas=createCanvas(width,width),ctx=canvas.getContext('2d',{willReadFrequently:true})
function measure(sleeve,hand,cuff,paths,base){
 const [wx,wy]=point(hand.m,hand.w/2,hand.h*22/150)
 const [fx,fy]=cuffAxis(cuff,hand)
 const key=[base,sleeve.m,sleeve.c?.map(c=>c.fill?.map(q=>paths[Math.abs(q)-1])),wx,wy,fx,fy].join('|')
 if(cache.has(key))return cache.get(key)
 ctx.resetTransform();ctx.clearRect(0,0,width,width)
 // Two design units per sample. Keep the sleeve itself, not the accessory detail.
 ctx.scale(.5,.5);ctx.translate(70,80)
 function paint(n){
  if(n.mask||/Отделка|Контур ткани|Залом/.test(n.n))return
  ctx.save()
  if(n.m)ctx.transform(...n.m)
  if(n.fill?.length&&n.f?.length&&n.w*n.h>330){
   for(const p of n.fill)ctx.fill(new Path2D(paths[Math.abs(p)-1]),p<0?'evenodd':'nonzero')
  }
  n.c?.forEach(paint)
  ctx.restore()
 }
 paint(sleeve)
 const img=ctx.getImageData(0,0,width,width).data
 const dist=new Float32Array(width*width)
 let minY=width,maxY=0,minX=width,maxX=0
 for(let y=1;y<width-1;y++)for(let x=1;x<width-1;x++){
  const i=y*width+x
  if(img[4*i+3]<120)continue
  dist[i]=Math.min(1+dist[i-1],1+dist[i-width],1.414+dist[i-width-1],1.414+dist[i-width+1])
  minY=Math.min(minY,y);maxY=Math.max(maxY,y);minX=Math.min(minX,x);maxX=Math.max(maxX,x)
 }
 if(!maxY)throw Error('Пустой рукав '+sleeve.n)
 for(let y=maxY;y>=minY;y--)for(let x=maxX;x>=minX;x--){
  const i=y*width+x
  if(dist[i])dist[i]=Math.min(dist[i],1+dist[i+1],1+dist[i+width],1.414+dist[i+width-1],1.414+dist[i+width+1])
 }
 const radius=(x,y)=>2*(dist[Math.round((x+70)/2)+width*Math.round((y+80)/2)]||0)
 let sx=371,sy=238
 if(!base){
  // The sleeve cap is the widest point near the upper seam. On front-facing
  // frames avoid a raised fist being taken for the shoulder.
  let best=-Infinity
  const top=minY*2-80
  for(let y=top+20;y<=top+98;y+=2)for(let x=minX*2-70;x<=maxX*2-70;x+=2){
    const score=Math.min(radius(x,y),36)-.145*Math.abs(y-top-52)-.24*Math.max(0,110-norm(wx-x,wy-y))
    if(score>best){best=score;sx=x;sy=y}
  }
 }
 // The cuff's local y axis indicates the incoming direction of the forearm.
 // Fit a two-bone centreline to the sleeve. Foreshortened bones may be shorter.
 let best=-Infinity,ex=0,ey=0
 for(let distance=26;distance<=166;distance+=2)for(let off=-47;off<=47;off+=2){
   const x=wx-fx*distance+fy*off,y=wy-fy*distance-fx*off
   const upper=norm(x-sx,y-sy)
   if(upper<32||upper>186)continue
   const support=(x,y)=>Math.min(radius(x,y),29)
   let score=support(x,y)*1.45-Math.abs(upper-119)*.115-Math.abs(distance-119)*.105-Math.abs(off)*.195
   for(const t of [.22,.42,.62,.82]){
    score+=support(sx+(x-sx)*t,sy+(y-sy)*t)
    score+=support(wx+(x-wx)*t,wy+(y-wy)*t)
   }
   if(score>best){best=score;ex=x;ey=y}
 }
 if(!Number.isFinite(best))throw Error('Не найдена линия рукава '+sleeve.n)
 const result=[sx,sy,ex,ey,wx,wy].map(n=>Math.round(n*100)/100)
 cache.set(key,result)
 return result
}
function bind(parent,side,sleeve,hand,cuff,watch,paths,base){
 if(!sleeve||!cuff)return
 if(!hand){
  // The hand is fully occluded on two rear frames. The cuff still supplies
  // a wrist location; do not add a visible hand in front of the jacket.
  const link=cuff.c?.find(k=>/Манжета/i.test(k.n))
  const centre=link?point(link.m,36,39):[36,39]
  const [x,y]=point(cuff.m,...centre)
  hand={w:0,h:0,m:[1,0,0,1,x,y]}
 }
 const part=side+'Arm'
 const joints=measure(sleeve,hand,cuff,paths,base)
 const coat=sleeve.c?.find(t=>t.fill?.length&&/^(Крой рукава|Цельный рукав|Vector)$/.test(t.n))
 let seam
 if(coat){
  const pair=paths[Math.abs(coat.fill[0])-1].match(/[-+]?(?:\d*\.\d+|\d+\.?)(?:e[-+]?\d+)?/gi).slice(0,2).map(Number)
  seam=point(sleeve.m,...point(coat.m,...pair)).map(v=>Math.round(v*100)/100)
  if(norm(seam[0]-joints[0],seam[1]-joints[1])>145)seam=undefined
 }
 sleeve.rig={part,joints,seam}
 if(base)parent.bound=true
 else sleeve.moving=true
 for(const n of [hand,cuff,watch])if(n)n.rig={part,joints,follow:true}
}
export function attachArms(set,node,paths){
 function visit(n){
  if(!n.c)return
  const {c}=n
  if(set==='walk'){
   for(const [side,word]of [['left','лев'],['right','прав']]){
    const sleeve=c.find(t=>new RegExp('^'+word+'.* рукав','i').test(t.n))
    if(!sleeve)continue
    const hand=c.find(t=>new RegExp('^'+word+'.* кисть','i').test(t.n))
    const cuff=c.find(t=>new RegExp(word+'.* манжет','i').test(t.n))
    const watch=side==='left'?c.find(t=>t.n==='Часы'):null
    bind(n,side,sleeve,hand,cuff,watch,paths,false)
   }
  }else if(Math.abs(n.w-742)<.01&&Math.abs(n.h-600)<.01){
   const sleeve=c.find(t=>t.n==='Крой · связанный рукав')
   if(sleeve){
    const hand=c.find(t=>t.v?.Рука&&t.v?.Жест)
    const cuff=c.find(t=>t.n==='Манжета')
    const watch=c.find(t=>/^Часы/.test(t.n))
    const side=hand?.v.Рука==='Левая'?'left':'right'
    bind(n,side,sleeve,hand,cuff,watch,paths,true)
    return
   }
  }
  for(const child of c)visit(child)
 }
 if(['walk','poses','actions','left','right','curls'].includes(set))visit(node)
}
