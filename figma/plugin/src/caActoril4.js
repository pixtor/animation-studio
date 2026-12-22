// Система осей силуэта Ильи. Координаты чертежа отсчитываются от макушки.
function ilView(v){
 const a=ilPlane(v),d=Math.round(a.depth)
 return {...a,slot:d,near:d>0&&d<4?(a.dir===1?'l':'r'):'',edge:d===2,oblique:d===1||d===3}
}
function ilSide(V,key){
 const left=key[0]==='l',side=left?1:-1,near=key[0]===V.near,far=!!V.near&&!near
 const screen=V.edge?(near?V.dir:-V.dir):side*(V.back?-1:1)
 return {left,side,near,far,screen}
}
function ilHome(x,y){return [427+x,y-9]}
function ilMeta(view=0){
 const V=ilView(view),limbs={},body={hip:ilHome(0,568),waist:ilHome(0,514),chest:ilHome(0,394),neck:ilHome(0,270),head:ilHome(0,238)}
 const titles=['Анфас','Три четверти','Профиль','Сзади ¾','Сзади']
 for(const k of ['ra','la','rl','ll']){
  const leg=k[1]==='l',A=ilSide(V,k),s=A.screen,d=V.dir
  const arm=[
    [[s*83,328],[s*105,455],[s*111,566]],
    A.near?[[70*d,326],[93*d,454],[87*d,568]]:[[-76*d,328],[-94*d,455],[-101*d,566]],
    A.near?[[21*d,326],[17*d,455],[-2*d,571]]:[[21*d,326],[17*d,455],[-2*d,571]],
    A.near?[[-74*d,326],[-94*d,454],[-92*d,568]]:[[76*d,328],[95*d,455],[99*d,566]],
    [[s*83,328],[s*105,455],[s*111,566]]
   ][V.slot]
  const legs=[
    [[s*37.7,569],[s*45,757],[s*51,956]],
    A.near?[[36*d,570],[44*d,758],[49*d,958]]:[[-34*d,567],[-39*d,753],[-43*d,954]],
    [[-4*d,569],[-8*d,757],[-3*d,956]],
    A.near?[[-36*d,570],[-49*d,758],[-58*d,958]]:[[34*d,567],[33*d,753],[29*d,954]],
    [[s*37.7,569],[s*45,757],[s*51,956]]
   ][V.slot]
  const points=(leg?legs:arm).map(t=>ilHome(...t))
  const turnAngle=ilDelta(ilAngle(points[1],points[2])-ilAngle(points[0],points[1]))
  const side=leg?(V.near?-d:s):(V.near?d:s)
  const contacts=leg?ilSolePoints(V,A):[[0,0],[0,85],[-s*3,45],[-s*12,32]]
  limbs[k]={points,leg,turnAngle,side,contacts,reflection:d,role:{'Ракурс':titles[V.slot],'Сгиб':leg?'Прямая':'Свободно'},key:k}
 }
 return {view:V.view,size:[854,1012],limbs,body}
}
function ilSolePoints(V,A){
 const d=V.dir
 if(V.edge)return [[0,0],[-19*d,48],[38*d,45],[-88*d,45]]
 if(V.oblique)return V.back?[[0,0],[1*d,48],[28*d,45],[-68*d,25]]:[[0,0],[-7*d,48],[31*d,41],[-54*d,44]]
 return [[0,0],[0,48],[-29*A.screen,44],[31*A.screen,45]]
}
function ilAttachments(view,solution,opt={}){
 const m=solution.m[4],angle=Math.atan2(m[1][0],m[0][0])/ilRad
 const a={face:ilM(ilHeadOrigin,angle,solution.body.head,1/ilHeadK)}
 for(const k of ['ra','la','rl','ll']){
  const p=solution.limbs[k],leg=k[1]==='l'
  a[k]=ilM(leg?[120,120]:[74,22],p.thetaEnd,p.w)
 }
 return a
}
function ilGarmentPoint(sol,p,d=1){
 const xy=ilHome(p[0]*d,p[1]),m=sol.m
 const c=ilProj(m[2],xy),a=ilProj(m[1],xy),b=ilProj(m[0],xy)
 return ilPoint(ilPoint(c,a,ilSmooth(p[1],377,476)),b,ilSmooth(p[1],494,563))
}
function ilGesture(opt,key){
 const h=opt.hands&&opt.hands[key]
 return typeof h==='string'?h:h&&h.gesture?h.gesture:'free'
}
function ilStringPath(pts){return pts[0]+' '+pts.slice(1).map(a=>Array.isArray(a)?ilAt(a):a).join(' ')}
function ilC(a,w,d){return ilD('C',a,w,d)}
function ilNode(start,t,x,y){
 return [start[0]+t[1]*x+t[0]*y,start[1]-t[0]*x+t[1]*y]
}
// Смежные детали имеют общие касательные. При сгибе внутренний край укорачивается,
// внешний идёт по дуге, две половины ткани расходятся без щели на колене.
function ilBand(pts,o){
 const {s,e,w}=pts,a=ilUnit(s,e),b=ilUnit(e,w)
 const angle=ilDelta(ilAngle(e,w)-ilAngle(s,e)),turn=Math.sign(angle)
 const lengthA=ilNorm(ilSub(e,s)),lengthB=ilNorm(ilSub(w,e))
 const L=Math.min(lengthA,lengthB),R=o.r[1]
 const theta=Math.min(Math.abs(angle),174)*ilRad,j=ilClip(theta/(Math.PI*.67))
 const gain=4/3*Math.tan(theta*.25),outerGain=Math.min(gain*R,.9*L)
 const startY=Math.min(o.start||0,lengthA*.5),endY=Math.max(0,Math.min(o.end||0,lengthB*.56))
 const norm=Math.tan(theta*.5),inside=Math.min(norm*R,.68*(lengthA-startY),.67*(lengthB-endY))
 const radius=norm>.00001?inside/norm:R
 const part=d=>{
  const inner=d*turn<0,dist=inner?inside:0
  const width=inner?radius:R
  const u=ilNode(s,a,o.r[0]*d,startY),x=ilNode(e,a,width*d,-dist),y=ilNode(e,b,width*d,dist)
  const v=ilNode(w,o.tip||b,o.r[2]*d,o.tip?-2.8:-endY)
  const r0=ilNorm(ilSub(u,x)),r1=ilNorm(ilSub(y,v))
  const ca=ilNode(u,a,d*o.bulge[0],.4*r0),cb=ilNode(x,a,d*o.bulge[1],-.32*r0)
  const cc=ilNode(y,b,d*o.bulge[2],.34*r1),cd=ilNode(v,o.tip?ilUnit([0,0],ilPoint(b,o.tip,.4)):b,d*o.bulge[3],-(o.tip?.27:.38)*r1)
  const jt=inner?0:outerGain,z=ilStep(x,a,jt),k=ilStep(y,b,-jt)
  return {u,x,y,v,z,k,inner,ca,cb,cc,cd}
 }
 const x=part(-1),y=part(1)
 const M=pt=>'M '+ilAt(pt),line=(pt)=>' L '+ilAt(pt),to=(...pts)=>' '+ilC(...pts)
 const upper=M(x.u)+to(x.ca,x.cb,x.x)+line(y.x)+to(y.cb,y.ca,y.u)
 const lower=M(x.y)+to(x.cc,x.cd,x.v)+line(y.v)+to(y.cd,y.cc,y.y)
 const edgeA=M(x.u)+to(x.ca,x.cb,x.x)+' '+M(y.u)+to(y.ca,y.cb,y.x)
 const edgeB=M(x.y)+to(x.cc,x.cd,x.v)+' '+M(y.y)+to(y.cc,y.cd,y.v)
 const join=M(x.x)+to(x.z,x.k,x.y)+line(y.y)+to(y.k,y.z,y.x)+' Z'
 const corner=turn<0?x:y,insidePart=turn<0?y:x
 const outer=turn?M(corner.x)+to(corner.z,corner.k,corner.y):''
 const ink=turn&&inside>1?M(insidePart.x)+line(insidePart.y):''
 const cap=M(x.u)+to(ilStep(x.u,a,-o.r[0]*1.3),ilStep(y.u,a,-o.r[0]*1.3),y.u)
 return {upper:upper+' Z',lower:lower+' Z',cap:cap+' Z',edgeA,edgeB,outer,ink,join,s,e,w,a,b,x,y,L,j,turn,angle,lengthA,lengthB,endY,insidePart,corner}
}
function ilSegments(band,key,title,nam,fill,line=ilColor.ink,width=2.1,cover=true){
 const a=ilLayer(key+'A',title+' · '+nam[0]),b=ilLayer(key+'B',title+' · '+nam[2])
 const m=ilLayer(key+'J',title+' · '+nam[1])
 if(cover)ilSolid(a,'Переход',band.cap,fill)
 const join=(p,q,axis)=>{
   const m=ilPoint(p,q,.5),u=ilPoint(p,m,.038),v=ilPoint(q,m,.038)
   return ilD('M',ilStep(u,axis,-3),'L',ilStep(v,axis,-3),'L',ilStep(v,axis,3),'L',ilStep(u,axis,3),'Z')
 }
 const {x,y}=band
 if(!band.endY)ilSolid(b,'Переход запястья',join(x.v,y.v,band.b),fill)
 ilSolid(a,'Переход сгиба',join(x.x,y.x,band.a)+' '+join(x.y,y.y,band.b),fill)
 if(band.endY>.1)ilSolid(b,'Переход манжеты',join(x.v,y.v,band.b),fill)
 ilSolid(a,nam[0],band.upper,fill)
 ilSolid(b,nam[2],band.lower,fill)
 ilSolid(m,nam[1],band.join,fill)
 ilLine(a,'Контур',band.edgeA,width,line)
 ilLine(b,'Контур',band.edgeB,width,line)
 if(band.outer)ilLine(m,'Сгиб',band.outer,width,line)
 if(band.ink&&ilNorm(ilSub(band.insidePart.x,band.insidePart.y))>.36)ilLine(m,'Изнутри',band.ink,1.64,line)
 return [a,b,m]
}
