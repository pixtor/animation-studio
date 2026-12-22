// Глаза. Сначала положение в орбите, затем видимая часть зрачка между веками.
function ilEyeFrame(view,side){
 // Координаты в системе щёк. Справа в профиле остаётся только ближний глаз.
 const far=side<0
 const f=far?[-32,142,22,20,-32,109,20.8,-1]:[32,142,22,20,32,109,20.8,1]
 const q=far?[-63.5,141,19.5,20,-58.5,109,18.3,-1]:[-4,141,22,20,-4,109,21.2,1]
 const p=far?[-82,141,0,15,-77,109,0,-1]:[-57.5,141.5,22,21,-57,110,21,1]
 let a=f,b=q,t=ilClip(view)
 if(view>1){a=q;b=p;t=ilClip(view-1)}
 const r=a.map((v,i)=>ilMix(v,b[i],t))
 if(view>1&&view<2&&far){r[4]-=t*1.1;r[2]=ilMix(19.5,0,t*ilMix(.5,1,t));r[5]=ilMix(109,111,t);r[6]=ilMix(18.3,0,t*ilMix(.65,1,t))}
 return r
}
function ilIris(cx,cy,rad,top,bot){
 const l=cx-rad,h=cx+rad
 // Видимый блик — простой контур. Когда веко пересекает зрачок, обрезаем его по кривой.
 if([l,cx,h].every(x=>cy-rad>=top(x)&&cy+rad<=bot(x)))return ilOval(cx,cy,rad)
 // Адаптивная отсечка глаза без зависимости от Figma-масок.
 const dots=[],edge=[]
 for(let i=0;i<=18;i++){
  const t=(i/18)*Math.PI,x=cx-Math.cos(t)*rad,k=Math.sin(t)*rad
  const y1=Math.max(cy-k,top(x)),y2=Math.min(cy+k,bot(x))
  if(y2>=y1-.004){dots.push([x,y1]);if(i&&i<18)edge.unshift([x,y2])}
 }
 const pts=dots.concat(edge)
 return pts.length>2?'M '+pts.map(ilAt).join(' L ')+' Z':''
}
function ilAperture(xr,y0,arc,ctrl){
 return x=>{
  const X=ilClip(x/xr,-1,1)
  let t=(1+X)*.5
  for(let n=0;n<4;n++){
    const u=1-t,v=3*ctrl,w=u*u,t2=t*t
    const xx=-u*w-v*t*w+v*t2*u+t*t2
    const slope=3*((1-ctrl)*(w+t2)+4*ctrl*t*u)
    t=ilClip(t+(X-xx)/slope)
  }
  return y0+3*t*(1-t)*arc
 }
}
function ilEyeGroup(depth,side,sign,q){
 const c=ilColor,[x,y,rx,ry,bx,by,bw,orient]=ilEyeFrame(depth,side)
 if(rx<1.4||depth>1.82&&side===-1)return []
 const lr=sign*orient<0?'R':'L',name=lr==='L'?'Левый':'Правый',which=lr==='L'?'Левая':'Правая'
 const eye=ilLayer('eye'+lr,name+' глаз'),brow=ilLayer('brow'+lr,which+' бровь')
 const b=ilPerc(q['blink'+lr]),close=ilClip(b),open=ilClip(-b)
 const cheek=ilClip((q.mouth===11?1:q.mouth===16?.53:q.mouth===10?.35:0)+ilPerc(q.smile)*.4+ilPerc(q.cheeks)*.8)
 const lx=ilPerc(q.gazeX)*sign,ly=ilPerc(q.gazeY),bias=ilMix(0,-.8,ilSmooth(depth,.25,2))
 const gx=ilClip(bias+lx*(lx>0?1-bias:1+bias),-1,1)
 const up=ilClip(-ly),down=ilClip(ly)
 const y0=-4.5-2*open-2*up+3.1*down,stretch=1.5+open*12.7+up*5.5
 const e=ilMix(y0,4+1.6*cheek,close)
 const eyelid=9.6-22.6*cheek
 const t0=ilMix(-stretch*1.333,eyelid,close)
 const t1=ilMix((ry-y0-cheek*3.1)*1.333,eyelid,Math.pow(close,.87))
 const x1=rx*ilMix(.53,.64,close),x2=rx*ilMix(.866,.64,close)
 const path=ilD('M',-rx,e,'C',-x1,e+t0,x1,e+t0,rx,e)
 const top=ilAperture(rx,e,t0,x1/rx),bot=ilAperture(rx,e,t1,x2/rx)
 // Зрачок смотрит под веком и не съезжает вниз при моргании.
 const R=ilMix(2.42,3.54,ilClip(rx/21))*(1+.46*ilPerc(q.pupil)),px=(rx-R-1.05)*gx
 const upper=ilAperture(rx,y0,-stretch*1.333,.53)(px)
 const lower=ilAperture(rx,y0,(ry-y0)*1.333,.866)(px)
 const py=ilClip(ilMix(ilMix(-3.2,1.1,open),ly<0?upper+R-.42:lower-R-.25,Math.abs(ly)),upper+R-.6,lower-R-.4)
 if(close<.97){
  const sclera=path+ilD(' C',x2,e+t1,-x2,e+t1,-rx,e,'Z')
  ilP(eye,'Белок',sclera,c.white,c.ink,1.55)
  const pupil=ilIris(px,py,R,top,bot)
  if(pupil)ilSolid(eye,'Зрачок',pupil,c.black)
  ilLine(eye,'Верхнее веко',path,1.4+close*.65)
  if(close>.2)ilLine(eye,'Нижнее веко',ilD('M',-rx,e,'C',-x2,e+t1,x2,e+t1,rx,e),1.5)
 }else ilLine(eye,'Сомкнутые веки',path,2.4)
 if(open<.88){
  const h=ry-2.2+ilClip(-ly)*1.1,r=rx,k=1-ilClip(close)*.25
  const lash=ilD('M',-r,e,'C',-r,Math.min(e-4,-h*.5),-r*.82,-h*.81,-r*.48,-h,
   'M',r,e,'C',r,Math.min(e-5,-h*.5),r*.81,-h*.83,r*.46,-h)
  if(close<.97||cheek>.4){
   if(side<0&&depth>.5||side>0&&depth>=1.8){
    ilP(eye,'Наружный уголок',ilD('M',-r,e,'C',-r,Math.min(e-4,-h*.5),-r*.82,-h*.81,-r*.48,-h,'L',.12*r,-h*.94,'L',.16*r,e-1.6,'L',-r*.5,e+1.4,'Z'),c.skin,'',0)
    const p0=eye.paths.pop();eye.paths.unshift(p0)
   }
   ilLine(eye,'Складка века',lash,k*1.18)
  }
 }
 // Приподнятая и сдвинутая к переносице бровь.
 if(ilPerc(q.cheeks)>.29&&close<.96){
  const d=e+.75*t1,rad=rx*.48*ilPerc(q.cheeks)
  ilLine(eye,'Поднятая щека',ilD('M',-rad,d+4,'C',-.4*rad,d+5.9,.45*rad,d+5.9,rad,d+4),1.2,c.skinDim)
 }
 const rise=ilPerc(q['brow'+lr]),tilt=ilPerc(q['tilt'+lr])
 const low=ilMix(.9,.48,open)
 const h=ilClip(by-rise*(rise>=0?11.8:6.4*low),95.8,115)
 const skew=tilt*7.7,amp=(rise>0?rise*3.2:rise*1.15)+ilPerc(q.arch)*6.2
 const bt=1.22*(rise+tilt)
 const w=ilClip(bw/20.5,.32,1.12)
 const shape=ilD('M',-20.4,1.3+skew,'C',-20.5,-4.2+skew,-19.8,-6.2+skew,-16.2,-6.6+skew,
  'C',-4.9,-8.2-amp,11.8,-4.7-amp-skew,18,3.1-skew,
  'C',20.5,6.1-skew,21.5,10.5-skew,17.4,8.7-skew,
  'C',7.4,4.2-amp-skew,-2.5,3.8-amp,-17.4,4.2+skew,
  'C',-19.4,4.2+skew,-20.4,3.8+skew,-20.4,1.3+skew,'Z')
 ilP(brow,'Изгиб',ilWarp(shape,([u,v])=>[bx+orient*(u*w-bt),h+v]),c.brow,c.ink,1.6)
 return [ilMapLayer(eye,([u,v])=>[x+u,y+v]),brow]
}
