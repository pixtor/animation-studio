// Мимика и фонемы. Челюсть ведёт за собой нижнюю губу, участок кожи и край бороды.
const ilDefaultJaw=[0,0,85,24,49,31,16,46,30,11,0,82,0,18,0,62,18,46]
function ilArticulation(q){
 const mouth=ilClip(Number.isFinite(q.mouth)?Math.round(q.mouth):0,0,17)
 const jaw=ilPerc(Number.isFinite(q.jaw)?q.jaw:ilDefaultJaw[mouth],0,1)
 const round=[4,5,15,17].includes(mouth)
 const baseS=[.48,0,.04,.67,0,0,-.17,.23,0,0,.99,1,-.98,0,.78,0,.89,-.06][mouth]
 const smile=ilClip(baseS+ilPerc(q.smile),-1.1,1.3)
 const smirk=ilClip((mouth===14?1:mouth===16?.5:0)+ilPerc(q.smirk),-1,1)
 const width=[20,25,21,24,10.6,6.6,21,22,14.4,22,24,28,21,22,24,10.5,23,11][mouth]
 const w=ilClip(width*(1+ilPerc(q.wide)*.3),5,30.5)
 const h=jaw**.84*(round?31:29)
 return {mouth,jaw,round,smile,smirk,w,h}
}
function ilSpeak(face,q,v){
 const c=ilColor,s=ilArticulation(q),{mouth:m,jaw,round,smile,smirk,w,h}=s
 const deep=ilClip(v-1),front=ilClip(v)
 const plane=ilMix(ilMix(0,-33,front),-75.5,deep),wide=ilMix(1,.54,deep)
 const z=ilClip(v-1.5,0,.5)*2
 const dx=round?-1.4*deep:0,dy=m===5?1.5:0
 const C=ilLayer('chin','Подбородок · окно бороды'),L=ilLayer('mouth','Губы и речь')
 const k=ilClip(.9+(w-20)*.012+.085*jaw,.78,1.12)
 const top=-6.65-Math.max(jaw-.6,0)*4,mid=20+jaw*15.3,low=26+jaw*15.7
 const bridge=mid+1.2
 const near=ilD('M',-35,3,'C',-32,top-5,-24,top-1.4,-12,top+.3,'C',-6,top+1.1,-3,top+.3,0,top-1.7,
  'C',8,top+1.9,13,top+1.3,22,top-.9,'C',31,top-2.7,35,top+1.5,35,3,
  'C',36,mid-6,24,low-.8,18,low,'C',10,low+1.6,7,mid+4,7,mid-2.6,
  'C',1.8,mid-1.2,-2.4,mid-1.4,-7.3,mid-2.6,'C',-7.3,mid+4,-11,low+1.7,-18,low,
  'C',-25,low-1,-36,mid-6,-35,3,'Z')
 const prof=ilD('M',-36,0,'C',-34,-4,-31,top+1,-28,top+1,'C',-18,top+2,-9,top+2,1,top,
  'C',11,top-2,14,top-3,19,top-3,'C',31,top-4,38,top+2,38,4,
  'C',40,mid-3,27,low-.3,14,low,'C',3,low+1,0,mid+3,0,mid-3,
  'C',-4,mid-3,-9,mid-2.3,-16,mid-3,'C',-23,mid-2,-30,mid-3,-30,mid-8,
  'C',-30,mid-13,-40,mid-11,-36,0,'Z')
 const baseD=ilBetween(near,prof,z)
 ilP(C,'Кожа у губ',ilWarp(baseD,([x,y])=>[x*k+deep*(-2),y]),c.skin,c.line,1.6)
 const chinD=ilBetween(ilD('M',-11*k,mid-4,'C',-6*k,bridge-2,6*k,bridge-2,11*k,mid-3.7),
   ilD('M',-21*k,mid-2.8,'C',-12*k,mid-1.9,-6*k,mid-1.6,5*k,mid-4.9),z)
 if(z<.85)ilLine(C,'Складка под губой',chinD,1.18)
 const x0=-w, x1=w
 const left=-smile*2.7+smirk*1.7,right=-smile*2.7-smirk*4
 const lineY=smile<0?2:0
 if(h<1.6){
   const curve=smile*7.2+smirk*1.2+lineY
   ilLine(L,'Смыкание губ',ilD('M',x0,left,'C',-.43*w,curve+.4,.49*w,curve,right===left?x1:x1-1,right),m===1?1.86:1.55)
   if(smirk<-.1)ilLine(L,'Уголок улыбки',ilD('M',-w+4.7,left+.1,'C',-w+2.8,left-2.1,-w-.4,left-.65,-w-2.6,left+1.85),1.25)
   if(smirk>.1)ilLine(L,'Уголок улыбки',ilD('M',w-4.7,right+.1,'C',w-2.8,right-2.1,w+.4,right-.65,w+2.6,right+1.85),1.25)
 }else if(round){
   const t=Math.max(2.2,h*.65),cy=t-3.6
   ilP(L,'Округлённые губы',ilOval(0,cy,w,t),c.throat,c.ink,1.7)
   if(m===17&&jaw>.38){
     const y=cy+t*.58
     ilSolid(L,'Язык',ilD('M',-w*.65,y,'C',-w*.35,cy+t*.26,w*.22,cy+t*.28,w*.65,y,'C',w*.45,cy+t*.95,-w*.45,cy+t*.95,-w*.65,y,'Z'),c.tongue)
   }
 }else{
   const sealed=[3,6,8,9,13,16].includes(m)&&h<=11
   const D=sealed?Math.max(h*1.51,4):h,T=-Math.min(2.8,D*.19)
   const topLift=ilClip((D-2)/11),yL=T+left+topLift*2,yR=T+right+topLift*2
   const frown=sealed&&m===6,wideTeeth=sealed&&m!==6
   const topA=ilMix(T-.7,T+smile*3.1,topLift),botA=T+D
   const centreA=ilMix((yL+yR)*.5-s.smile*.4,topA,.81)
   const curveTop=(centreA-(yL+yR)*.125)/.75
   const lowY=(botA-(yL+yR)*.125)/.75
   const lead=ilMix(.93,1.03,topLift)
   const flat=m===9||m===13||m===8
   const f=flat?.99:m===6?.51:m===2?.99:.84
   const yA=frown?botA+.3:yL,yB=frown?botA+.3:yR
   const middle=frown?botA*.77:botA
   const path=ilD('M',x0,yA,'C',x0*lead,curveTop,x1*lead,curveTop,x1,yB,
     'C',x1*f,(middle-yB*.25)/.75,x0*f,(middle-yA*.25)/.75,x0,yA,'Z')
   ilP(L,'Полость рта',path,sealed?c.white:c.throat,c.black,1.7)
   if(!sealed){
    if(jaw>.38){
      const frac=.57,side=middle-D*.18,tx=w*frac
      ilP(L,'Язык',ilD('M',-tx,side,'C',-tx*.72,middle-D*.46,tx*.62,middle-D*.46,tx,side,
       'C',tx*.56,middle+D*.045,-tx*.5,middle+D*.045,-tx,side,'Z'),c.tongue,c.black,1.45)
    }
    if(![2,12].includes(m)&&D>=7){
     const margin=.874,edgeTop=ilMix(centreA,yA,.32),edgeEnd=ilMix(centreA,yB,.32)
     const ht=Math.min(7.5,D*.36),Y=centreA+ht
     ilP(L,'Верхние зубы',ilD('M',-w*margin,edgeTop,'C',-w*.55,centreA+.25,w*.55,centreA+.25,w*margin,edgeEnd,
      'L',w*(margin-.08),edgeEnd+ht*.79,'C',w*.48,Y+.3,-w*.48,Y+.3,-w*(margin-.08),edgeTop+ht*.79,'Z'),c.white,c.black,1.25)
    }
   }else if(flat){
     const Y=ilMix(centreA,botA,.48)
     ilLine(L,'Стык зубов',ilD('M',x0*.91,Y,'C',x0*.46,Y+.45,x1*.55,Y+.45,x1*.91,Y),1.1)
   }else if(wideTeeth&&smile>.35){
     ilLine(L,'Край зубов',ilD('M',x1*.7,ilMix(yB,botA,.4),'C',x1*.83,ilMix(yB,botA,.4),x1*.92,ilMix(yB,botA,.25),x1*.96,ilMix(yB,botA,.18)),1.12)
   }
 }
 const skinFn=([x,y])=>[plane+wide*x,201+y]
 const lipFn=([x,y])=>[plane+dx+wide*x-deep*(round?4.8:3.1),201+dy+y]
 return [ilMapLayer(C,skinFn),ilMapLayer(L,lipFn)]
}
