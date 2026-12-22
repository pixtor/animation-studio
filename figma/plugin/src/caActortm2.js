// Взгляд. Оба века остаются видимы при прищуре. Границу века пересекает только
// видимая часть зрачка, отсечённая кубическими кривыми.
function tmOrbit(v,side){
 const blend=(a,b,c)=>tmTween(v,a,b,c),d=ilClip(v-1),far=side<0
 return {
  x:far?blend(-35.5,-75,-91):blend(35,-7,-69),y:blend(169,169,168),
  brow:far?blend(-39,-75,-88):blend(35,-8,-65),
  rx:far?blend(24.6,22,0)+(d-d*d)*4:blend(24.5,25,22),
  width:far?blend(22.8,17,0):blend(24,25,21)
 }
}
function tmEyes(v,side,d,q,pins,timer=false){
 const {x,y,brow,rx,width}=tmOrbit(v,side),z=side*d
 if(rx<1.6||side<0&&v>1.8)return []
 const lr=z>0?'L':'R',c=tmC
 const g=ilLayer('eye'+lr,z>0?'Левый глаз':'Правый глаз')
 const h=ilLayer('brow'+lr,z>0?'Левая бровь':'Правая бровь')
 const raw=ilPerc(q['blink'+lr]),closed=ilClip(raw),open=ilClip(-raw)
 const lx=ilPerc(q.gazeX)*d,ly=ilPerc(q.gazeY),up=ilClip(-ly),down=ilClip(ly)
 const cheek=ilClip(ilPerc(q.cheeks)+([10,14,16].includes(q.mouth)?.25:q.mouth===11?.58:0))
 const bias=timer?tmTween(v,0,-.35,-.84):tmTween(v,0,-.87,-.91),aim=ilClip(bias+lx*(lx>0?1-bias:1+bias),-1,1)
 const e0=ilMix(timer?-8.8:-6.7,-9.6,open)+down*7-up*4
 const b0=ilMix(10.2,12.5,open)-cheek*4
 const height=ilMix(2,9,closed)
 const e=ilMix(e0,height,closed),bt=ilMix(b0,height,closed)
 const squint=ilMix(8.7,-13.7,cheek)
 const ca=ilMix(-2.2-12.8*open-up*5,squint,closed)
 const cb=ilMix(1.2+down*10+open*4-cheek*9,squint,closed)
 const wid=ilClip(rx*.12,1,3.8)*(1-.84*closed),edgeIn=side<0?ilClip(v)*closed*(5.2+ilClip(v-1)*7):0,left=-rx+wid+edgeIn,right=rx-wid-closed*.7
 const arc=(p,y,a)=>ilD(p,left,y,'C',-.61*rx,y+a,.61*rx,y+a,right,y)
 const ease=.28*(bt-e)
 const sclera=arc('M',e,ca)+' '+ilD('C',rx+1.32,e+ease,rx+1.39,bt-ease,right,bt,'C',.61*rx,bt+cb,-.61*rx,bt+cb,left,bt,'C',-rx-1.39,bt-ease,-rx-1.32,e+ease,left,e,'Z')
 const r=ilMix(2.84,3.54,ilClip(rx/21))*(1+.47*ilPerc(q.pupil))
 const cx=(rx-r-1.15-down*2.35)*aim
 const py=ilMix(ilMix(timer?-.5:-3.82,1,open),ly<0?e0+r*.91+ca*.62:ilAperture(right,b0,1.2+down*10+open*4-cheek*9,.61*rx/right)(cx)-r-.55,Math.abs(ly))
 const top=ilAperture(right,e,ca,.61*rx/right),bot=ilAperture(right,bt,cb,.61*rx/right)
 if(closed<.96){
   ilP(g,'Белок',sclera,c.white,c.black,1.76)
   const pupil=ilIris(cx,py,r,top,bot)
   if(pupil)ilSolid(g,'Зрачок',pupil,c.black)
   ilLine(g,'Верхнее веко',arc('M',e,ca),1.82)
 }else ilLine(g,'Закрытые веки',arc('M',e,ca),2.16)
 const edge=ilD('M',left,e,'C',left+.8,e-5,-rx*.77,-13,-rx*.58,-17,
  'M',right,e,'C',right-.8,e-5,rx*.77,-13,rx*.57,-17)
 if(closed>.9){
   ilLine(g,'Верхние дуги',ilD('M',left+2.5,1,'C',left+3,-6,left+5.5,-11,left+9,-14,'M',right-2.5,1,'C',right-3,-6,right-5.5,-11,right-9,-14),1.38)
 }else if(open<.65)ilLine(g,'Верхние дуги',edge,1.44)
 if(ly<.65&&closed<.89){
  const fold=ilD('M',left,bt,'C',-rx*.83,bt+3,-rx*.72,bt+7,-rx*.37,bt+9,
      'M',right,bt,'C',rx*.83,bt+4,rx*.72,bt+7,rx*.37,bt+8)
  ilLine(g,'Нижние дуги',fold,1.43)
 }
 if(cheek>.4){
  const vy=bt+5
  ilLine(g,'Щека',ilD('M',left,vy+3,'C',-rx*.89,vy-1,-rx*.63,vy-3,-rx*.43,vy),1.32)
 }
 const raise=ilPerc(q['brow'+lr]),tilt=ilPerc(q['tilt'+lr])
 const by=139-raise*(raise>0?12:7.8),lift=tilt*7.1,arch=raise*4.2+ilPerc(q.arch)*7.15
 const sx=width/22.8*(timer?1.09:1)
 const browD=ilD('M',-22,2+lift,'C',-25,-3+lift,-18,-4.5+lift,-12,-5+lift,
  'C',-1,-7-arch,16,-4-arch-lift,22,4-lift,'C',23.5,6.6-lift,23,7-lift,19,5.5-lift,
  'C',10,1.7-lift,-3,1.7-arch,-16,4.7+lift,'C',-19,5.5+lift,-21,4.5+lift,-22,2+lift,'Z')
 ilP(h,'Дуга',ilWarp(browD,([u,t])=>[brow+side*(u*sx-tilt*2),by+t*(timer?1.24:1)]),timer?timerInk.hair:c.quiff,c.black,1.73)
 pins['eye'+lr]=[x,y+(e+bt)*.5]
 pins['brow'+lr]=[brow,by-1.42-arch*.57]
 return [ilMapLayer(g,([u,t])=>[x+u,y+t]),h]
}
