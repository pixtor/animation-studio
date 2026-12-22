// Летняя пара Тимура. Та же колодка и тот же нижний контур, что у tmShoe.
// Так на смене костюма не съезжают пятка и носок в уже поставленных ключах.
function uniTimurKeds(V,A,k,opt={}){
 const shoe=tmShoe(V,A,k,opt),side=V.oblique||V.edge?V.dir:A.screen
 const [upper,rim]=shoe.paths
 const far=A.far,ink='#2B251E',cloth=far?'#827563':'#A1947A'
 const dark=far?'#665A48':'#85775F',light=far?'#A89982':'#C3B296'
 const lace=far?'#7A705E':'#998A73',line=far?'#453A2F':'#514535'
 const G=ilLayer(k+'Keds','Шнуровка, язычок и задник')
 function laces(x1,y1,x2,y2,dx,dy,w,n){
   const holes=[],strips=[]
   for(let j=0;j<n;j++){
     const x=x1+dx*j,y=y1+dy*j,u=x2+dx*j,v=y2+dy*j,m=1+w*j
     holes.push(ilOval(u,v,2.55,2.12))
     strips.push(ilD('M',x,y,'C',ilMix(x,u,.26),y-2.7*m,ilMix(x,u,.74),v-4*m,u,v))
   }
   ilSolid(G,'Блочки',holes.join(' '),ink)
   ilLine(G,'Тень шнурков',strips.join(' '),5.18,line)
   ilLine(G,'Шнурки',strips.join(' '),2.6,lace)
 }
 if(V.edge){
   ilSolid(G,'Задник','M 31 -8 C 42 -6 44 14 46 30 L 24 33 C 30 18 30 3 31 -8 Z',dark)
   ilP(G,'Язычок','M -73 13 C -62 9 -42 -10 -27 -19 L -15 -10 C -28 -6 -37 6 -51 19 C -61 19 -68 17 -73 13 Z',dark,line,1.4)
   ilLine(G,'Подъём','M -8 -9 C -17 0 -18 13 -12 23 C -7 33 12 33 27 31 M 31 -7 C 29 5 31 16 24 32',1.45,line)
   ilLine(G,'Рант','M -109 32 C -81 38 11 33 43 29',1.45,light)
   ilLine(G,'Борт','M -14 -12 C -5 -6 15 -5 27 -12',2.1,line)
   laces(-37,-14,-24,-4,-9.6,7.2,.06,4)
 }else if(V.slot===1){
   ilSolid(G,'Задник','M 31 -6 C 38 -3 42 13 41 24 L 26 27 C 29 18 31 8 31 -6 Z',dark)
   ilP(G,'Язычок','M -55 14 C -42 8 -34 -13 -24 -20 L -2 -12 C -13 0 -15 12 -23 20 C -33 24 -48 20 -55 14 Z',dark,line,1.45)
   ilLine(G,'Подъём','M 3 -8 C -3 -1 -6 14 1 22 C 6 28 17 28 27 24 M 29 -6 C 30 7 28 19 25 27',1.44,line)
   ilLine(G,'Борт','M -1 -14 C 7 -9 18 -9 25 -13',1.8,line)
   ilLine(G,'Рант','M -73 31 C -40 39 1 34 39 22',1.4,light)
   laces(-29,-14,-5,-5,-6.8,7.45,.09,4)
 }else if(V.slot===3){
   ilSolid(G,'Задник','M -10 0 C 9 10 30 7 36 4 C 41 11 42 27 43 34 C 28 38 6 36 -11 33 C -4 23 -4 9 -10 0 Z',dark)
   ilLine(G,'Подъём','M -21 -12 C -29 1 -18 14 -33 22 C -38 25 -54 21 -62 17 M -10 0 C -4 8 -4 23 -11 33 M 34 6 C 38 19 39 28 38 35',1.4,line)
   ilLine(G,'Борт','M -22 -12 C -13 5 22 9 31 2',1.95,line)
   ilLine(G,'Рант','M -79 20 C -51 26 18 41 42 32',1.43,light)
   laces(-34,-6,-30,1,-9,4.6,.02,3)
 }else if(V.back){
   ilSolid(G,'Задник','M -24 0 C -15 8 13 10 29 3 C 36 14 29 26 30 38 C 11 41 -10 40 -23 37 C -18 26 -18 12 -24 0 Z',dark)
   ilLine(G,'Задник','M -25 1 C -20 12 -19 25 -23 36 M 30 4 C 34 16 29 24 30 37',1.65,line)
   ilLine(G,'Борт','M -24 0 C -15 8 13 10 29 3',1.96,line)
   ilLine(G,'Рант','M -33 32 C -19 40 46 37 53 31',1.43,light)
 }else{
   ilP(G,'Язычок','M -14 -10 C -9 -19 11 -20 17 -13 C 23 -6 24 7 34 15 C 27 20 8 23 -2 20 C -9 15 -18 0 -14 -10 Z',dark,line,1.6)
   ilLine(G,'Подъём','M 22 -6 C 32 7 33 14 38 17 C 42 19 47 20 50 21 M -24 0 C -24 13 -17 20 -18 35',1.44,line)
   ilLine(G,'Рант','M -32 33 C -21 39 40 38 53 31',1.41,light)
   laces(-13,-7,16,-9,4.45,7.25,.04,4)
 }
 const detail=ilMapLayer(G,p=>[120+side*p[0],120+p[1]])
 const bottom=shoe.paths.slice(2).filter(p=>p.name==='Низ подошвы'||p.name==='Протектор')
 return {...shoe,name:(A.left?'Левый':'Правый')+' кед · песочный',paths:[
  {...upper,fill:cloth,stroke:ink},...detail.paths,
  {...rim,fill:far?'#CAC4B9':'#EEE8DA',stroke:ink},
  ...bottom.map(p=>p.fill?{...p,fill:'#D2C6AC',stroke:ink}:{...p,stroke:'#9F9279'})
 ]}
}
