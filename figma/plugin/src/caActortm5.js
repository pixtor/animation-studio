// Общая геометрия Тимера и Кореша. Общий формат кинематики, собственные длины костей и упоры.
function tmMeta(view=0){
 const meta=ilMeta(view),V=ilView(view),d=V.dir
 meta.body={hip:ilHome(0,581),waist:ilHome(0,523),chest:ilHome(0,408),neck:ilHome(0,289),head:ilHome(0,tmPivot)}
 for(const k of Object.keys(meta.limbs)){
   const lm=meta.limbs[k],A=ilSide(V,k),s=A.screen
   const arm=[
    [[91*s,351],[119*s,475],[131*s,587]],
    A.near?[[83*d,353],[108*d,479],[101*d,589]]:[[-84*d,351],[-108*d,475],[-108*d,586]],
    [[16*d,356],[13*d,480],[-14*d,590]],
    A.near?[[-83*d,352],[-108*d,475],[-106*d,589]]:[[84*d,351],[108*d,476],[111*d,586]],
    [[91*s,351],[119*s,475],[131*s,587]]
   ][V.slot]
   const leg=[
    [[42*s,582],[47*s,765],[50*s,939]],
    A.near?[[41*d,583],[48*d,767],[57*d,941]]:[[-36*d,580],[-40*d,762],[-38*d,937]],
    [[-9*d,582],[-13*d,762],[-6*d,938]],
    A.near?[[-40*d,583],[-48*d,766],[-58*d,941]]:[[36*d,580],[34*d,762],[27*d,937]],
    [[42*s,582],[47*s,765],[50*s,939]]
   ][V.slot]
   const points=(lm.leg?leg:arm).map(t=>ilHome(...t))
   const [S,E,W]=points
   lm.points=points
   lm.turnAngle=ilDelta(ilAngle(E,W)-ilAngle(S,E))
   if(lm.leg)lm.contacts=V.edge?[[0,0],[-35*d,56],[39*d,52],[-101*d,54]]:
     V.oblique?V.back?[[0,0],[1*d,56],[36*d,52],[-74*d,31]]:[[0,0],[-21*d,56],[30*d,38],[-57*d,53]]:
     [[0,0],[0,56],[-28*s,49],[42*s,52]]
 }
 return meta
}
function tmAttachments(view,solution,opt={}){
 const m=ilAttachments(view,solution,opt),b=solution.m[4]
 m.face=ilM([110,185],Math.atan2(b[1][0],b[0][0])/ilRad,solution.body.head,1/tmK)
 return m
}
function tmGestures(){
 return {free:'Свободная',fist:'Кулак',open:'Ладонь',one:'Один',quiet:'Тише',cup:'Чашка кофе',offer:'Ладонь вверх',
  type:'Набирает текст',cross:'На локте',grip:'Гриф',phone:'Телефон',text:'Вторая рука у телефона'}
}
function tmColorize(g,far){
 const c=tmC,map={}
 map[ilColor.skin]=far?c.skinFar:c.skin
 map[ilColor.skinFar]=far?c.skinFar:c.skin
 map[ilColor.skinDim]=c.skinDim
 map[ilColor.ink]=c.stroke
 return {...g,paths:g.paths.map(a=>({...a,fill:map[a.fill]||a.fill,stroke:map[a.stroke]||a.stroke}))}
}
function tmDial(V,A,k,b,g){
 const c=tmC,W=ilLayer(k+'Watch','Часы · левое запястье')
 const back=V.back&&!V.edge||g==='open'||g==='offer'
 const x=V.edge?0:V.oblique?8:11
 ilP(W,'Кожаный ремешок','M -20 -10 C -9 -12 13 -11 20 -8 L 20 4 C 11 2 -12 2 -20 4 Z',c.watch,c.stroke,2)
 if(back){
   ilLine(W,'Пряжка','M 3 -9 L 3 2 M 7 -8 L 7 2',1.45,c.watchLow)
   ilP(W,'Край корпуса','M 18 -12 C 24 -12 23 5 18 7 L 16 6 L 15 -10 Z','#CFC6C1',c.stroke,1.56)
 }else{
   const width=V.edge?12.4:V.oblique?11.2:9.8
   ilP(W,'Корпус',ilOval(x-1,-3,width+1.6,13.3),'#D3C9C6',c.stroke,1.85)
   ilP(W,'Циферблат',ilOval(x+1,-3,width,12.1),c.white,c.stroke,1.38)
   ilLine(W,'Стрелки',ilD('M',x+2.7,-10,'L',x+1,-3,'L',x+3.1,-.9),1.25)
   ilSolid(W,'Ось',ilOval(x+1,-3,.96),c.black)
 }
 return ilMapLayer(W,p=>ilNode(b.w,b.b,p[0]*A.screen,p[1]))
}
function tmCup(A,k){
 const c=tmC,H=ilLayer(k+'Hand',A.left?'Левая кисть':'Правая кисть')
 const T=ilLayer(k+'Thumb','Большой палец'),M=ilLayer(k+'Cup','Жёлтая чашка')
 ilP(T,'Большой палец','M 6 -54 C 10 -68 17 -79 24 -80 C 36 -82 40 -68 30 -62 L 25 -45 Z',c.skin,c.stroke,1.93)
 ilP(M,'За ручкой','M 43 -71 C 25 -79 19 -73 17 -64 L 17 -31 C 17 -21 29 -15 44 -18 L 45 -28 C 28 -23 26 -24 26 -36 L 26 -58 C 26 -64 31 -66 43 -61 Z','#EDAB40',c.stroke,2)
 ilP(M,'Чашка','M 39 -71 C 39 -85 103 -84 103 -71 L 101 -12 C 101 2 41 2 41 -12 Z','#F2AF44',c.stroke,2)
 ilSolid(M,'Блик','M 48 -66 C 48 -71 57 -71 57 -65 L 56 -24 C 56 -19 48 -19 48 -24 Z','#FFD17E')
 ilP(M,'Край',ilOval(71,-71,32,8.5),'#FFD17A',c.stroke,1.5)
 ilSolid(M,'Кофе',ilOval(71,-70,25.3,4.7),'#945115')
 ilLine(M,'Отражение','M 49 -68 C 54 -72 67 -72 72 -72',1.2,'#B66B26')
 ilLine(M,'Дно','M 43 -10 C 58 -17 85 -16 99 -10',1.5,'#A46824')
 ilP(H,'Хват за ручку','M -16 3 C -25 -9 -19 -40 -15 -55 C -10 -72 8 -72 23 -68 C 34 -65 34 -53 27 -51 C 35 -47 36 -37 28 -34 C 34 -29 33 -21 26 -18 C 29 -10 24 -6 15 -6 L 16 3',c.skin,c.stroke,2.1)
 ilLine(H,'Четыре пальца','M 0 -54 C 9 -55 20 -55 27 -51 M 2 -37 C 14 -36 21 -37 28 -34 M 3 -21 C 14 -20 20 -21 26 -18 M 9 -7 L 15 -6',1.74)
 return ilOn([T,M,H],p=>[74+A.side*p[0],22-p[1]])
}
function tmHand(V,A,k,g){
 const c=tmC,H=ilLayer(k+'Hand',A.left?'Левая кисть':'Правая кисть')
 if(g==='cup')return tmCup(A,k)
 if(g==='type')return tmType(A,k)
 if(g==='quiet'){
   ilP(H,'Указательный палец','M -16 3 C -20 -14 -16 -32 -8 -44 C -1 -54 -1 -78 5 -96 C 9 -108 24 -105 22 -91 L 16 -49 C 29 -50 39 -45 39 -34 C 39 -21 31 -19 28 -19 C 28 -10 20 -7 17 -7 L 16 3',c.skin,c.stroke,2.12)
   ilP(H,'Три пальца','M 5 -48 C 17 -54 31 -49 33 -41 C 35 -35 32 -31 31 -30 C 32 -22 27 -19 24 -18 C 26 -11 19 -7 14 -8',c.skin,c.stroke,1.92)
   ilLine(H,'Сгибы','M 9 -34 C 19 -35 28 -33 31 -30 M 11 -21 C 16 -21 21 -20 24 -18 M 16 -49 L 18 -57',1.63)
   return ilOn([H],p=>[74+A.side*p[0],22-p[1]])
 }
 if(g==='cross'){
   ilP(H,'Кисть на рукаве','M -16 -3 C -27 13 -25 44 -13 56 C -4 68 13 73 21 70 C 26 70 30 65 29 60 C 36 57 36 50 32 46 C 36 40 34 31 29 29 C 32 21 25 14 19 10 L 16 -3',c.skin,c.stroke,2)
   ilLine(H,'Пальцы','M -4 48 C 4 56 18 60 29 60 M -7 34 C 8 44 17 45 32 46 M -5 19 C 10 29 18 30 29 29',1.65)
   return ilOn([H],p=>[74+A.side*p[0],22+p[1]])
 }
 return ilHand(V,A,k,g).map(t=>tmColorize(t,A.far&&g!=='offer'))
}
