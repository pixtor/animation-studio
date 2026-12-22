// Все предметы в плоскости собственной точки хвата (0,0).
// Рука левая. Отражение для правой выполняет узел запястья.
const PK_EDGE='#251D1B',PK_STEEL='#182433'
function pkView(view){
 const i=Number(view),v=Number.isInteger(i)&&i>=1&&i<=18?i:2
 const flat=[1,.85,.235,.85,1,.85,.235,.85,.91,.86,.89,.87,.89,.87,.98,.98,.98,.98][v-1]
 const turn=[0,1,1,-1,0,1,-1,-1,.16,-.16,.68,.56,-.68,-.56,.23,.19,-.23,-.19][v-1]
 const pitch=[0,.06,.02,.08,0,-.1,-.04,-.11,.61,-.41,.4,-.23,.4,-.23,.22,-.16,.22,-.16][v-1]
 const screen=[4,5,6,13,14,17,18].includes(v)
 const dir=[1,2,8,9,10,11,12,15,16].includes(v)?1:-1
 const top=ilClip(1+pitch,.6,1.64)
 return {v,dir,turn,screen,flat,top,edge:v===3||v===7,pitch}
}
function pkBox(x,y,w,h,r=2){
 r=Math.min(w*.5,h*.5,r)
 const a=r*.552285,t=x+w,b=y+h
 return ilD('M',x+r,y,'L',t-r,y,'C',t-r+a,y,t,y+r-a,t,y+r,
  'L',t,b-r,'C',t,b-r+a,t-r+a,b,t-r,b,'L',x+r,b,
  'C',x+r-a,b,x,b-r+a,x,b-r,'L',x,y+r,'C',x,y+r-a,x+r-a,y,x+r,y,'Z')
}
function pkPose(B,F,V,pivot,scale=1,fn){
 const map=([x,y])=>{
  const z=fn?fn(x,y):[x,y]
  return [z[0]*scale+pivot[0],z[1]+pivot[1]]
 }
 const paths=g=>ilMapLayer(g,map).paths
 return {back:paths(B),front:paths(F)}
}
function pkMetal(g,name,d,ink=PK_STEEL,w=2.1,tint='#C8D1D1'){
 ilP(g,name,d,tint,ink,w)
}
function pkStud(g,x,y,w=2.2){
 ilP(g,'Заклёпка',ilOval(x,y,w),'#EFBD67','#513517',1.31)
 ilSolid(g,'Блик',ilOval(x-.45*w,y-.35*w,w*.32),'#FFF5B7')
}
function pkStar(x,y,R,r,rot=0){
 const pts=[]
 for(let n=0;n<10;n++){
  const a=(rot+36*n)*ilRad,l=n%2?r:R
  pts.push([x+l*Math.sin(a),y-l*Math.cos(a)])
 }
 return 'M '+pts.map(ilAt).join(' L ')+' Z'
}
