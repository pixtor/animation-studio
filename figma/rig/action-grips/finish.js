// Вектор воды в системе сцены. Исходная маска бутылки, блики, пластик,
// горлышко и хват остаются в системе кисти. Работает и с ручным поворотом.
function uniMotionContour(d){
 const curve=cPath(d,offset(0,0))[0]
 const pts=[]
 for(const s of curve.s){
   const count=s.length===4?10:1
   for(let i=0;i<count;i++){
     if(!i){pts.push(s[0]);continue}
     const f=i/count,g=1-f
     pts.push([0,1].map(k=>s[0][k]*g*g*g+3*s[1][k]*f*g*g+3*s[2][k]*f*f*g+s[3][k]*f*f*f))
   }
 }
 return pts
}
function uniMotionArea(points){
 let sum=0
 for(let j=points.length-1,i=0;i<points.length;j=i++)
   sum+=points[j][0]*points[i][1]-points[j][1]*points[i][0]
 return Math.abs(sum)*.5
}
function uniMotionBelow(poly,y){
 const out=[]
 for(let j=poly.length-1,i=0;i<poly.length;j=i++){
   const a=poly[j],b=poly[i],high=a[1]>=y
   if(high!==(b[1]>=y))out.push([a[0]+(b[0]-a[0])*(y-a[1])/(b[1]-a[1]),y])
   if(b[1]>=y)out.push(b)
 }
 return out
}
function uniMotionWaterline(poly){
 const levels=poly.map(p=>p[1])
 let low=Math.min(...levels),high=Math.max(...levels)
 const full=uniMotionArea(poly)
 // Исходный уровень от нижней кромки до отметки 109.816 в базе 132×180.
 const volume=full*.346
 for(let i=0;i<14;i++){
   const y=(high+low)*.5
   if(uniMotionArea(uniMotionBelow(poly,y))>volume)low=y
   else high=y
 }
 const y=(high+low)*.5,wet=uniMotionBelow(poly,y)
 const ends=wet.filter(p=>Math.abs(p[1]-y)<.00001).map(p=>p[0])
 if(ends.length<2)return null
 return {y,left:Math.min(...ends),right:Math.max(...ends),wet}
}
function uniMotionBottle(layer,h){
 const mask=layer.paths.find(p=>p.mask)
 if(!mask||!h)return layer
 const poly=uniMotionContour(mask.d),level=uniMotionWaterline(poly)
 if(!level)return layer
 const {left,right,y}=level,span=right-left
 const mx=relMatrix(h.art,spinM([66,97],-hfNormal(h.q),hfSocket(h.q)))
 const scale=Math.hypot(mx[0][0],mx[0][1])
 const band=(l,r)=>{
   const poly=[[l,14],[r,14],[r,166],[l,166]].map(p=>proj(mx,p))
   const cut=uniMotionBelow(poly,y)
   return cut.length>2?hfLine(cut):null
 }
 const a=left-.16*scale,b=right+.16*scale,c=(a+b)*.5
 const P=(x,y)=>hfF(x)+' '+hfF(y)
 const h1=1.28*scale,q=span*.275,g=h1*.565
 const rim='M '+P(a,y)+' C '+P(a,y-g)+' '+P(c-q,y-h1)+' '+P(c,y-h1)+
    ' C '+P(c+q,y-h1)+' '+P(b,y-g)+' '+P(b,y)+
    ' C '+P(b,y+g)+' '+P(c+q,y+h1)+' '+P(c,y+h1)+
    ' C '+P(c-q,y+h1)+' '+P(a,y+g)+' '+P(a,y)+' Z'
 const crest='M '+P(a+.045*span,y-.2*g)+
    ' C '+P(a+.19*span,y-h1)+' '+P(c-.13*span,y-h1)+' '+P(c,y-.2*g)+
    ' C '+P(c+.11*span,y+g)+' '+P(b-.21*span,y+g)+' '+P(b-.08*span,y-.75*g)
 const forms={'Объём':band(32,100),'Свет на воде':band(32,41.1),
    'В глубине':band(85.7,100),'Мениск':rim,'Волна':crest}
 const paths=layer.paths.map(p=>{
   if(!Object.prototype.hasOwnProperty.call(forms,p.name))return p
   const d=forms[p.name]
   return d?{...p,d}:{...p,opacity:0}
 })
 return {...layer,paths}
}
function uniMotionLiquid(rec,dress){
 if(!dress?.hands||!skHands.some(k=>dress.hands[k]?.prop===4))return dress
 return {...dress,parts:dress.parts.map(p=>p.propPart===4?uniMotionBottle(p,dress.hands[p.handPart]):p)}
}
// В анфас при выносе гантели прямо на зрителя рукоятка и пальцы
// перекрывают ближнюю кромку манжеты и браслет.
function uniMotionFinish(rec,dress){
 let out=uniMotionLiquid(rec,uniMotionArmLayers(rec,dress))
 for(const k of skHands){
   const h=out?.hands?.[k]
   if(!h||![1,2].includes(h.prop)||h.q.v!==9||out.u[k]?.layer==='far')continue
   const front=out.parts.filter(p=>p.handPart===k)
   const keep=out.parts.filter(p=>p.handPart!==k)
   const first=keep.findIndex(p=>p.headPart)
   let last=first
   if(first>=0)while(keep[last+1]?.headPart)last++
   out={...out,parts:keep.concat(front),first,last}
 }
 return out
}