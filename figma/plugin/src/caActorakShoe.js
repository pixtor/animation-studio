// Аскар. Локальная опора щиколотки (120, 120), как у сменной обуви.
// Носок, пятка и дуга подошвы согласованы с контактами в akMeta.
function akShoe(V,A,k,opt={}){
 const shoe=ilLayer(k+'Shoe',(A.left?'Левый':'Правый')+' кроссовок · зелёная замша')
 const sign=V.edge||V.oblique?V.dir:A.screen
 const ink='#120F11',green=A.far?'#2A3A29':'#354B32',dark=A.far?'#1E2B1F':'#283B29'
 const light=A.far?'#495841':'#5A7152',white=A.far?'#D8D6C9':'#FAF8EF'
 const gum=A.far?'#BC955D':'#DAB272'
 const shape=(name,d,fill,w=2.2)=>ilP(shoe,name,d,fill,ink,w)
 const line=(name,d,color=ink,w=1.5)=>ilLine(shoe,name,d,w,color)
 function stripes(x,y,dx,dy,pitch,width,rise=0){
  for(let i=0;i<3;i++){
   const a=x+i*pitch,b=y+i*rise
   ilSolid(shoe,'Белая полоса '+(i+1),ilD('M',a,b,'L',a+width,b-1,
     'C',a+width+dx*.6,b+.42*dy,a+width+dx,b+.82*dy,a+width+dx,b+dy,
     'L',a+dx,b+dy+1,'C',a+dx,b+.82*dy,a+dx*.65,b+.42*dy,a,b,'Z'),white)
  }
 }
 function lace(x,y,w,dy){
  const d=ilD('M',x,y,'C',x+w*.37,y-2,x+w*.67,y+dy-2,x+w,y+dy)
  line('Шнурок · край',d,ink,4.7)
  line('Шнурок',d,light,2.1)
 }
 function mark(x,y,s){
  const d='M 0 2 C -4 -2 -2 -6 0 -9 C 2 -6 4 -2 0 2 Z M -2 2 C -6 2 -9 -2 -9 -6 C -5 -5 -2 -3 -2 2 Z M 2 2 C 6 2 9 -2 9 -6 C 5 -5 2 -3 2 2 Z M -7 4 L 7 4 L 7 5 L -7 5 Z'
  ilSolid(shoe,'Знак',ilWarp(d,p=>[x+p[0]*s,y+p[1]*s]),white)
 }
 let sole
 if(V.edge){
  shape('Верх','M -114 36 C -113 15 -99 14 -80 11 C -60 8 -43 -19 -24 -22 C -5 -19 20 -22 40 -9 C 45 4 48 18 47 35 C 6 44 -64 50 -114 36 Z',green)
  ilSolid(shoe,'Носок','M -113 34 C -112 16 -99 15 -80 12 C -63 15 -60 24 -57 39 Z',dark)
  line('Шов мыска','M -80 12 C -62 14 -59 23 -56 39')
  line('Шов задника','M 33 -4 C 27 9 23 23 24 35')
  shape('Шнуровка','M -77 11 C -62 6 -45 -13 -24 -16 L -18 -3 C -31 5 -43 15 -55 20 C -66 21 -73 17 -77 11 Z',dark,1.5)
  for(let i=0;i<4;i++)lace(-69+i*11,9-i*7,9,6)
  stripes(-42,10,19,29,14,8,-4)
  sole='M -114 35 C -91 43 23 38 47 32 C 49 43 48 51 44 53 C 20 57 -87 60 -109 53 C -116 51 -116 44 -114 35 Z'
 }else if(V.slot===1){
  shape('Верх','M -78 38 C -75 16 -59 16 -49 9 C -34 -3 -34 -27 -15 -25 C 3 -23 20 -17 31 -10 C 40 -5 43 19 43 32 C 28 45 -47 56 -78 38 Z',green)
  ilSolid(shoe,'Носок','M -77 37 C -74 19 -62 18 -53 13 C -33 15 -25 26 -20 40 Z',dark)
  line('Шов мыска','M -53 13 C -35 15 -25 25 -20 40')
  shape('Язычок','M -53 12 C -42 2 -39 -17 -25 -21 L 1 -12 C -9 1 -15 12 -23 21 C -33 17 -42 13 -53 12 Z',dark,1.45)
  for(let i=0;i<3;i++)lace(-48+i*6,10-i*7,23,5)
  stripes(-19,12,16,25,11,6.8,-4)
  sole='M -78 35 C -45 43 -2 39 42 25 C 43 36 44 42 41 45 C 8 55 -55 62 -76 50 C -80 48 -80 42 -78 35 Z'
 }else if(V.slot===3){
  shape('Верх','M -82 25 C -80 7 -72 9 -58 4 C -39 -1 -29 -16 -19 -22 C -1 -28 30 -15 39 4 C 42 14 44 29 44 38 C 25 52 -48 47 -82 25 Z',green)
  line('Шов мыска','M -60 5 C -56 11 -52 20 -53 30')
  line('Шов задника','M 7 4 C 10 18 8 30 1 40')
  stripes(-48,9,10,28,12,6.8,-2)
  shape('Задник','M 3 6 C 11 14 29 13 39 8 L 41 21 C 32 27 14 25 5 18 Z',dark,1.55)
  mark(24,18,.74)
  sole='M -82 23 C -69 27 18 47 44 35 C 47 45 45 52 42 54 C 16 62 -63 46 -81 36 C -83 34 -84 30 -82 23 Z'
 }else{
  shape('Верх','M -35 39 C -36 14 -30 -13 -14 -18 C 9 -26 22 -20 35 1 C 43 15 56 13 56 37 C 39 51 -24 51 -35 39 Z',green)
  if(V.back){
   shape('Задник','M -27 4 C -20 -6 18 -8 33 4 L 28 27 C 15 33 -12 32 -23 26 Z',dark,1.65)
   mark(3,19,.98)
   line('Швы','M -24 25 L -22 40 M 28 27 L 31 39')
   stripes(32,16,4,22,6,3.8,3)
  }else{
   shape('Язычок','M -19 -11 L 15 -13 L 28 15 C 17 10 1 11 -14 15 Z',dark,1.6)
   mark(-2,-3,.72)
   for(let i=0;i<3;i++)lace(-14+i*2,4+i*6,34,0)
   stripes(-28,18,-6,21,6,3.9,-2)
   ilSolid(shoe,'Носок','M -11 41 C -2 17 37 15 55 31 L 55 39 Z',dark)
   line('Шов мыска','M -11 41 C -2 17 37 15 55 31')
  }
  sole='M -35 36 C -22 44 46 41 56 35 C 59 42 58 51 53 53 C 38 59 -11 59 -33 49 C -36 47 -36 41 -35 36 Z'
 }
 shape('Резиновая подошва',sole,gum)
 const lift=ilPerc(opt.soles?.[k],0)
 if(lift>.06&&!V.edge){
  const y=43-lift*42,w=V.oblique?39:38,x=V.oblique?-6:11
  const depth=56-y
  shape('Низ подошвы',ilD('M',x-w,y+depth*.46,
    'C',x-w,y+depth*.12,x-w*.57,y,x,y,
    'C',x+w*.57,y,x+w,y+depth*.12,x+w,y+depth*.46,
    'C',x+w,52,x+w*.52,56,x+1,56,'C',x-w*.5,56,x-w,52,x-w,y+depth*.46,'Z'),'#AD8551',1.8)
  for(const t of [.29,.5,.71]){
   const h=y+(56-y)*t
   line('Протектор',ilD('M',x-24,h,'L',x-11,h-1,'L',x,h+2,'L',x+11,h-1,'L',x+24,h),'#745630',1.45)
  }
 }
 return ilMapLayer(shoe,p=>[120+sign*p[0],120+p[1]])
}

function akDial(V,A,k,b,g){
 const W=ilLayer(k+'Watch','Часы · левое запястье'),ink='#120F11'
 const underside=V.back&&!V.edge||g==='open'||g==='offer'
 ilP(W,'Ремешок','M -19 -11 C -7 -12 8 -11 19 -9 L 19 4 C 8 2 -8 2 -19 4 Z','#242325',ink,2.1)
 if(underside){
  ilLine(W,'Пряжка','M 2 -9 L 2 1 M 6 -9 L 6 1',1.5,'#847E77')
  ilP(W,'Ободок','M 16 -12 C 24 -13 24 5 16 7 Z','#BEB8AF',ink,1.6)
 }else{
  const x=V.edge?0:V.oblique?7:10,w=V.edge?12:V.oblique?10:4
  ilP(W,'Ободок',ilOval(x,-3,w+2,14),'#77736E',ink,2)
  ilP(W,'Циферблат',ilOval(x,-3,w,12),'#F7F7F2',ink,1.35)
  if(w>5){
   ilLine(W,'Стрелки',ilD('M',x-1,-11,'L',x,-3,'L',x+4,-1),1.2,ink)
   ilSolid(W,'Ось',ilOval(x,-3,1),ink)
  }
 }
 return ilMapLayer(W,p=>ilNode(b.w,b.b,p[0]*A.screen,p[1]))
}
