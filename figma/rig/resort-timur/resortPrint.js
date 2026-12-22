// Пальмы заданы на развёртке ткани. Долгота смещается вместе с корпусом.
// Листья у бокового шва сокращаются, за швом уходят из проекции.
const TMR_DYE={
  print:'#253328',distant:'#475036',fold:'#A3432B',
  front:{colors:['#E06042','#F78B44','#FFD667','#FFBE53','#F37541','#D65336'],stops:[0,.24,.53,.69,.89,1]},
  sleeve:{colors:['#E76740','#FC9A48','#FFCD60'],stops:[0,.54,1]},
  far:{colors:['#C75237','#E48A43','#F8B952'],stops:[0,.58,1]}
}
const TMR_FIELD=[
 // градусы, высота кроны, размер, наклон, высота основания
 [-160,409,.86,-15,540],[-117,383,1,18,538],[-82,427,.75,12,539],
 [-39,389,1.08,-23,544],[3,446,.71,-7,542],[46,383,1.1,22,540],
 [83,421,.76,-5,535],[123,386,1.02,-23,542],[159,437,.67,7,537]
]
const TMR_LEAF='M -1 1 C 13 -15 39 -12 51 9 C 45 4 41 2 37 2 L 40 6 L 32 1 L 33 4 L 25 0 L 27 3 C 20 1 11 -1 -1 3 Z'
const TMR_CROWN=[]
function tmrCrown(){
 if(TMR_CROWN.length)return TMR_CROWN
 for(const sign of [-1,1]){
  const list=[]
  for(const [angle,sx,sy] of [[-60,.83,.8],[-24,1,.95],[13,.96,1.03],[53,.8,.93]]){
   const t=(angle+(sign<0?5:0))*ilRad,c=Math.cos(t),s=Math.sin(t)
   list.push(ilWarp(TMR_LEAF,([x,y])=>[sign*(c*x*sx-s*y*sy),s*x*sx+c*y*sy]))
  }
  TMR_CROWN.push(list.join(' '))
 }
 return TMR_CROWN
}
function tmrPalm(G,fn,length,bend,color){
 const base=length,dx=bend
 const d=ilD('M',-2.8,0,'C',dx*.13,base*.42,dx-8,base*.74,dx-5,base,
  'L',dx+5.8,base,'C',dx+1.6,base*.79,dx*.32+3,base*.35,2.7,0,'Z')
 ilSolid(G,'Ствол',ilWarp(d,fn),color)
 for(const crown of tmrCrown())ilSolid(G,'Листья',ilWarp(crown,fn),color)
}
function tmrSurface(V,y){
 const pos=ilSmooth(y,309,370),low=ilSmooth(y,434,535)
 const m=V.edge?-1.5-6.5*low:V.oblique?(V.back?1:-1)*3:0
 const r=V.edge?71.4+5.9*low:V.oblique?82.3:86
 return [m,r-23*(1-pos)+low*1.6]
}
const TMR_PRINTS=[]
function tmrPattern(V){
 if(TMR_PRINTS[V.view])return TMR_PRINTS[V.view]
 const G=ilLayer('palmPrint','Рубашка · пальмы на ткани')
 const center=[0,37,90,143,180][V.slot]
 for(const [lng,top,size,wind,feet] of TMR_FIELD){
  const u=ilDelta(V.dir*lng-center)
  if(Math.abs(u)>92)continue
  const toSurface=([x,y])=>{
   const yy=top+y*size
   const [m,r]=tmrSurface(V,yy)
   const theta=ilClip(u*ilRad+size*x/90,-1.56,1.56)
   return [m+r*Math.sin(theta),yy]
  }
  const short=size<.9
  tmrPalm(G,toSurface,(Math.min(feet+16,V.edge?548:552)-top)/size,wind*V.dir,short?TMR_DYE.distant:TMR_DYE.print)
 }
 TMR_PRINTS[V.view]=G
 return G
}
function tmrHorizon(V){
 const G=ilLayer('sunset','Рубашка · закат')
 const bands=[
  [-.96,-.24,402,4],[-.67,.32,417,2.8],[.23,.99,428,5.1],[-.97,.41,440,3],
  [.2,.78,457,5.4],[-.94,-.21,460,3],[-.45,.95,471,3.8],[-.73,.14,482,4.7],
  [.14,.98,494,4],[-.9,.05,502,3.1]
 ]
 const paths=[[],[]]
 for(const [a,b,y,h] of bands){
  const [x,w]=tmrSurface(V,y),l=x+a*w,r=x+b*w
  const down=y>461
  paths[+down].push(ilD('M',l,y,'C',(l+r)*.5,y-h*.8,r-1,y-h*.72,r,y,
   'C',(l+r)*.5,y+h,l-1,y+h*.33,l,y,'Z'))
 }
 ilSolid(G,'Свет на воде',paths[0].join(' '),'#FFE58C')
 ilSolid(G,'Горизонт',paths[1].join(' '),'#FFA147')
 return G
}
