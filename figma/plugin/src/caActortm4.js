// У Кореша и Тимера совпадают точки крепления и механика мимики.
function tmHead(view=0,q={},marks=null,timer=false){
 const {depth,dir}=ilPlane(view),back=depth>2.49,v=ilClip(depth,0,2),pitch=ilPerc(q.pitch)
 const pins={crown:[0,31]},c=tmC,{jaw}=tmMouthShape(q)
 let L=[]
 if(back){
  L=timer?timerBack(depth):tmBackHead(depth)
  if(depth<3.41){pins.jaw=[-39,259];pins.hinge=[-41,194]}
 }else{
  const H=ilLayer('hair','Виски и затылок')
  if(timer)tmFill(H,'Виски',ilSubShape(tmOutline.hair,v),timerInk.side,{colors:[timerInk.hair,timerInk.light,'#C69172'],stops:[0,.54,1]},c.stroke,2)
  else tmFade(H,ilSubShape(tmOutline.hair,v))
  const ears=[]
  if(v<.7)ears.push(tmEar(-73-v*7,190,-1,1-.94*v))
  const ear=tmEar(tmTween(v,72,60,15),190,1)
  ears.push(ear)
  const {skin,J,N}=timer?timerFace(v,q):tmMainFace(v,q)
  const lip=tmSpeech(v,q,pins)
  const right=tmEyes(v,-1,dir,q,pins,timer),left=tmEyes(v,1,dir,q,pins,timer)
  pins.nose=[tmTween(v,-2,-54,-104),205]
  pins.jaw=[tmTween(v,0,-35,-69),277]
  pins.hinge=[tmTween(v,61,40,-4),193]
  const fringe=timer?timerFringe(v):tmQuiff(v)
  L=[H,...(v<1.3?ears:[]),skin,J,...(v>=1.3?ears:[]),lip,N,...right,...left,fringe]
 }
 const project=(key,point)=>{
  let [x,y]=point
  const fixed=key.startsWith('ear')||key==='hair'
  const stretch=ilSmooth(y,209,279)
  if(!back&&!fixed){
   if(key!=='mouth')y+=jaw*17*stretch
   if(key==='jaw'&&y>235)y+=jaw*7.2*ilSmooth(y,230,252)*(1-ilSmooth(y,261,283))
   y+=pitch*12*ilSmooth(y,38,116)*(1-ilSmooth(y,210,279))
   x+=pitch*ilSmooth(v,1,2)*ilSmooth(y,143,261)*5.45
  }
  return [110+x*dir*tmK,185+(y-tmPivot)*tmK]
 }
 if(marks){
   marks.root=[110,185]
   for(const k of Object.keys(pins))marks[k]=project(k,pins[k])
 }
 return L.map(g=>{
   const a=ilMapLayer(g,p=>project(g.key,p),tmK)
   if(dir<0&&a.key.startsWith('ear')){
    const left=a.key==='earR';a.key=left?'earL':'earR';a.name=left?'Левое ухо':'Правое ухо'
   }
   return a
 })
}
function timerHead(view,q,marks){return tmHead(view,q,marks,true)}
function timerPins(view,q){const p={};timerHead(view,q,p);return p}
function tmPins(view=0,q={}){const p={};tmHead(view,q,p);return p}
