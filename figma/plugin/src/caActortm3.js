// Артикуляция. Края рта тянутся относительно рта, а не относительно рамки.
function tmMouthShape(q){
 const m=ilClip(Number.isFinite(q.mouth)?Math.round(q.mouth):0,0,17)
 const jaw=ilPerc(Number.isFinite(q.jaw)?q.jaw:ilDefaultJaw[m],0)
 const smile=ilClip([.51,.05,0,.68,0,0,-.7,.1,.02,0,1,1,-1,.1,.93,0,.95,-.48][m]+ilPerc(q.smile),-1,1.3)
 const smirk=ilClip((m===14?.91:m===16?.48:0)+ilPerc(q.smirk),-1,1)
 const w=ilClip([24.5,23,20,28.5,11,6.6,21,21.5,14,24,28,30,22,24,25,11,27,15][m]*(1+ilPerc(q.wide)*.35),5,30.5)
 const h=32*Math.pow(jaw,.86)
 return {m,jaw,smile,smirk,w,h}
}
function tmSpeech(v,q,pins){
 const c=tmC,{m,jaw,smile,smirk,w,h}=tmMouthShape(q)
 const g=ilLayer('mouth','Губы и речь'),deep=ilClip(v-1),x=tmTween(v,0,-38,-80),u=tmTween(v,1,.98,.545)
 const l=-smile*2.7+smirk*3.1,r=-smile*2.7-smirk*4
 const soft=smile*7.9+smirk*1.73
 const chin=(y,z=.48)=>ilLine(g,'Складка под губой',ilD('M',-w*z,y,'C',-w*z*.52,y+2,w*z*.45,y+2,w*z,y),1.52)
 if(h<1.6){
  ilLine(g,'Улыбка',ilD('M',-w,l,'C',-.62*w,soft,.55*w,soft,w,r),1.85)
  if(m!==1&&m!==12)chin(10,.39)
  if(Math.abs(smirk)>.3)ilLine(g,'Складка улыбки',smirk>0?
   ilD('M',w-2.8,r-.36,'C',w-2,r-2,w+.62,r-.5,w+1.9,r+1.3):
   ilD('M',-w+2.8,l-.36,'C',-w+2,l-2,-w-.62,l-.5,-w-1.9,l+1.3),1.4)
 }else if([4,5,15,17].includes(m)){
  const ry=Math.max(2.7,h*(m===4?.44:.56)),cy=ry-3
  ilP(g,'Округление',ilOval(0,cy,w,ry),c.mouth,c.black,1.8)
  if(m===17&&jaw>.31){
   const b=cy+ry*.55
   ilSolid(g,'Язык',ilD('M',-w*.72,b,'C',-w*.28,b-4,w*.35,b-4,w*.7,b,
    'C',w*.45,b+ry*.45,-w*.45,b+ry*.45,-w*.72,b,'Z'),c.tongue)
  }
  if(jaw<.66)chin(cy+ry+4.5,.57)
 }else if(m===2&&jaw>.22){
  const upper=-4.5,bt=h-3
  const path=ilD('M',-w,h*.49,
   'C',-w,-2,-w*.48,upper,0,upper,'C',w*.51,upper,w,-2,w,h*.49,
   'C',w,bt+4,-w,bt+4,-w,h*.49,'Z')
  ilP(g,'А',path,c.mouth,c.black,1.84)
  const side=h*.7,tx=.8*w
  ilP(g,'Язык',ilD('M',-tx,side,'C',-w*.55,h*.52,-w*.18,h*.56,0,h*.59,
   'C',w*.24,h*.51,w*.56,h*.54,tx,side,
   'C',w*.54,h*.99,-w*.54,h*.99,-tx,side,'Z'),c.tongue,c.black,1.3)
 }else{
  const pressed=[3,6,8,9,13].includes(m)&&h<=13
  const flat=m===6,wide=[3,11,16].includes(m)
  const D=pressed?Math.max(h*(wide?1.32:1.04),3):h
  const top=-Math.min(3.2,D*.18),bottom=D+top
  const yL=flat?bottom:top+l,yR=flat?bottom:top+r
  const curve=(flat?top-1.8:wide?top+soft*.6:top-1.15)
  const a=ilClip((D-2)/24)
  const t=(curve-.125*(yL+yR))/.75
  const b=(bottom-.125*(yL+yR))/.75
  const X=flat?.99:wide?1.03:1
  const U=wide?.72:1.04
  const upper=ilD('M',-w,yL,'C',-w*X,t,w*X,t,w,yR,'C',w*U,b,-w*U,b,-w,yL,'Z')
  ilP(g,'Внутри рта',upper,pressed?c.white:c.mouth,c.black,1.8)
  if(pressed&&!wide&&!flat)ilLine(g,'Стык зубов',ilD('M',-w*.93,D*.33,'C',-w*.38,D*.38,w*.42,D*.38,w*.94,D*.33),1.15)
  if(!pressed){
    if(jaw>.32){
      const offset=jaw>.51?.14*w:.055*w,side=bottom-D*.13,z=w*.52
      ilP(g,'Язык',ilD('M',-z+offset,side,'C',-z*.6+offset,D*.39,z*.56+offset,D*.35,z+offset,side-.92,
       'C',z*.33+offset,bottom+1.15,-z*.24+offset,bottom+.7,-z+offset,side,'Z'),c.tongue,c.black,1.3)
    }
    const Q=Math.min(6.7,D*.34),rr=w*.83
    if(D>5.9&&m!==12){
     const y=curve+.35,yA=ilMix(y,yL,.38),yB=ilMix(y,yR,.38)
     ilP(g,'Верхние зубы',ilD('M',-rr,yA,'C',-rr*.62,y+.61,rr*.6,y+.43,rr,yB,
      'L',rr*.89,yB+Q*.64,'C',rr*.6,y+Q+.67,-rr*.56,y+Q+.78,-rr*.91,yA+Q*.62,'Z'),c.white,c.black,1.38)
     if(wide&&Q>3.1){
       const marks=[-.62,-.21,.24,.64].map(t=>{
        const cutY=ilMix(y,t<0?yA:yB,t*t)
        return ilD('M',t*rr,cutY+.15,'L',t*rr+1.25,cutY+Q*(1-t*t*.22))
       })
       ilLine(g,'Зубы',marks.join(' '),1.25)
     }
    }
  }
  if(!flat&&m!==3&&D<22)chin(bottom+5.25,.36)
 }
 const y=226
 pins.mouth=[x,y+h*.34]
 return ilMapLayer(g,([a,b])=>[x+a*u-deep*1.2,y+b])
}
