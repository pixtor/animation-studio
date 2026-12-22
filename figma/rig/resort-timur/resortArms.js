function tmrDial(rec,b){
 // Здесь нет манжеты. Часы занимают её место в общем порядке хватов,
 // чтобы при двух руках ремешок оставался поверх стыка с кистью.
 const t=uniHandPose(rec,'la'),side=[7,8,12,16].includes(t.v)?-1:1
 const face=hfDorsal(t),arc=[2,8,11,12,15,16].includes(t.v)
 const G=ilLayer('laCuff','Часы · левое запястье')
 const ink='#171419',body='#2D272A'
 ilP(G,'Ремешок','M -19 -20 C -10 -18 13 -18 19 -20 L 18 2 C 8 5 -11 4 -18 1 Z',body,ink,1.96)
 if(face){
   const fn=p=>[(arc?7:0)+p[0]*(arc?.88:1),p[1]-9]
   const panel='M -13 -10 C -13 -14 -10 -15 -6 -15 L 7 -15 C 12 -15 14 -11 14 -7 L 14 8 C 14 12 11 15 7 15 L -7 15 C -11 15 -13 12 -13 8 Z'
   ilP(G,'Корпус',ilWarp(panel,fn),'#4C4342',ink,1.86)
   ilP(G,'Стекло',ilWarp(panel,p=>fn(ilScale(p,.84))),'#252328',ink,1.46)
   ilLine(G,'Отражение',ilWarp('M -8 2 L -8 -5 C -8 -8 -6 -9 -4 -9 L 3 -9',fn),1.68,'#706660')
   ilSolid(G,'Кнопка',ilWarp('M 13 -8 L 16 -8 L 16 -1 L 13 -1 Z',fn),'#181719')
 }else{
   ilP(G,'Пряжка','M -10 -18 L 0 -18 L 0 2 L -10 2 Z','#4B4240',ink,1.61)
   ilLine(G,'Петля','M -7 -16 L -7 1',1.42,'#968981')
   ilP(G,'Торец','M 15 -21 C 22 -24 22 -16 22 -11 L 22 -4 C 22 4 19 5 15 4 Z',body,ink,1.73)
 }
 return ilMapLayer(G,p=>ilNode(b.w,b.b,side*p[0],p[1]))
}
function tmrSleeve(V,A,sol,k,b,far){
 const G=ilLayer(k+'Shoulder',(A.left?'Левый':'Правый')+' рукав · плечо')
 const P=ilLayer(k+'PalmPrint','Рукав · пальмы')
 const s=A.screen,t=b.a,h=b.lengthA*.65,w=V.edge?36:34
 const at=(x,y)=>ilNode(b.s,t,x*s,y)
 const angle=ilDelta(90-ilAngle(b.s,b.e))*s
 const reach=V.edge?1:ilSmooth(-angle,26,72)
 const lift=ilSmooth(angle,60,158)
 const coast=ilSmooth(angle,12,120)
 const chest=(x,y)=>ilGarmentPoint(sol,[s*x,y])
 const last=at(-w+4,16)
 const n=ilPoint(chest(V.oblique?39:45,V.back?280:284),last,reach)
 const o=at(w-.5,19),a=at(w+3,h-2.9),i=at(-w-1,h+1.4)
 const p=ilPoint(ilPoint(ilPoint(n,at(w*.71,-48),.82),chest(62,292),coast),at(-w+3,-47),reach)
 const f=ilPoint(at(w-.2,ilMix(-24,10,lift)),at(w-1,-44),reach)
 const cap=ilD('M',n,'C',p,f,o,'C',at(w,35),at(w+1,h*.87),a)
 const bottom=ilD('C',at(21,h-1),at(-16,h+6.6),i)
 const pit=ilPoint(last,chest(89,393),lift)
 const edge=ilD('C',at(-w-.2,h*.67),ilPoint(at(-w+2,29),at(-w-8,-9),lift),pit)
 const split=ilPoint(ilPoint(pit,n,.42),at(-w+5,-30),.31*(1-lift))
 const close=reach>.995?'':ilD('C',split,ilPoint(n,pit,.33),n)
 const shape=[cap,bottom,edge,close,'Z'].join(' ')
 tmFill(G,'Ткань',shape,far?'#DD8343':'#FB9949',far?TMR_DYE.far:TMR_DYE.sleeve)
 const center=V.edge?25:V.oblique?29:33
 const size=V.edge?.64:.585
 const xy=([x,y])=>at(x*size,ilMix(center+size*y,(center+size*y)*h/80,.57))
 const end=(h-7-(center*ilMix(1,h/80,.57)))/(size*ilMix(1,h/80,.57))
 tmrPalm(P,xy,Math.max(14,end),V.back?-13:12,far?'#35402B':TMR_DYE.print)
 ilLine(P,'Подгиб',ilD('M',at(w+1,h-8),'C',at(13,h-6),at(-17,h+1),at(-w,h-5)),1.44,'#D67537')
 ilLine(P,'Край рукава',[cap,bottom,edge].join(' '),2.1,tmC.stroke)
 if(close&&reach<.96)ilLine(P,'Пройма',ilD('M',pit,close),1.32,'#A75931')
 return [G,P]
}
function tmrArm(V,rec,d,k){
 const A=ilSide(V,k),q=d.sol.limbs[k]
 const raw=d.parts.filter(p=>uniHandLayer(k,p))
 const pal=uniHandPalette('tm',raw),skin=pal.skin,far=skin===tmC.skinFar
 const b=ilBand(q,{r:[25,23.2,16],bulge:[2.3,-1.7,7,-.05],start:24})
 const [a,z,j]=ilSegments(b,k,A.left?'Левая рука':'Правая рука',['Плечо','Предплечье','Локоть'],skin,tmC.stroke,2.07,false)
 const at=(x,y)=>ilNode(b.s,b.a,x,y)
 const h=b.lengthA*.65
 const shadow=ilD('M',at(-22,h-4),'L',at(22,h-6),'L',at(23,h+6),'C',at(12,h+9),at(-12,h+11),at(-22,h+9),'Z')
 ilSolid(a,'Тень рукава',shadow,far?'#D88C76':'#E9A088')
 if(b.j>.11){
   const p=b.insidePart.x,H=ilPoint(p,b.e,.57)
   ilLine(j,'Локтевой сгиб',ilD('M',p,'C',ilStep(p,b.a,3),ilStep(H,b.a,1),H),1.51,far?'#B16A60':'#B77160')
 }else if(V.back){
   const t=(x,y)=>ilNode(b.e,b.a,x,y)
   ilLine(j,'Локтевой отросток',ilD('M',t(-7,-3),'C',t(-4,6),t(3,8),t(7,-2)),1.55,far?'#AF6658':'#BD796B')
 }
 const sleeve=tmrSleeve(V,A,d.sol,k,b,far)
 const wrist=ilLayer(k+'Base','Запястье')
 // В штатном хвате ладонь начинается на три пикселя выше запястья.
 // Соединяем её с предплечьем касательными, сохраняя радиус сустава.
 const axis=ilRot([0,1],q.thetaEnd)
 if(Math.abs(ilDelta(ilAngle(b.e,b.w)-90-q.thetaEnd))<42){
  const u=(x,y)=>ilNode(b.w,b.b,x,y),v=(x,y)=>ilNode(b.w,axis,x,y)
  ilSolid(wrist,'Стык запястья',ilD('M',u(-15,-8),'L',u(15,-8),'L',v(15,4),'L',v(-15,4),'Z'),skin)
  if(Math.abs(ilDelta(ilAngle(b.e,b.w)-90-q.thetaEnd))>8)
   for(const s of [-16,16])ilLine(wrist,'Стык',ilD('M',u(s,-2),'C',u(s,0),v(s,-2),v(s,1)),2,tmC.stroke)
 }
 return {upper:[a,...sleeve],lower:[z,j,...(wrist.paths.length?[wrist]:[])],watch:A.left?[tmrDial(rec,b)]:[]}
}
