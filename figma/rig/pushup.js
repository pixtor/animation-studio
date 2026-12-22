// Perspective of a three-quarter push-up. The torso is foreshortened towards
// the waist. The transverse axis of the shoulders and hips recedes across
// the mat. Keep the head, hands and footwear at their own drawing scales.
function uniPushLeg(S,E,W,s,aim){
 // The same toe pin places different ankle sockets on a shoe change.
 // Only the projected length changes; never stretch either bone.
 return Math.min(1,1.001*dist2(s,aim)/(dist2(S,E)+dist2(E,W)))
}
function uniPushProjection(meta,u,result){
 if(!u.pushup||u.view!==3)return null
 const home=meta.body,body=result.body,m=result.m
 const matrix=(origin,at,x,y)=>[
  [x[0],y[0],at[0]-x[0]*origin[0]-y[0]*origin[1]],
  [x[1],y[1],at[1]-x[1]*origin[0]-y[1]*origin[1]]
 ]
 const axis=angle=>rot2([0,.78],angle)
 const torso=(key,angle)=>matrix(home[key],body[key],rot2([.94,0],angle),axis(angle))
 const waist=u.hip+u.waist,chest=waist+u.chest,neck=chest+u.neck
 m[0]=torso('hip',u.hip)
 body.waist=proj(m[0],home.waist)
 m[1]=torso('waist',waist)
 body.chest=proj(m[1],home.chest)
 m[2]=torso('chest',chest)
 body.neck=proj(m[2],home.neck)
 m[3]=torso('neck',neck)
 body.head=proj(m[3],home.head)
 m[4]=spinM(home.head,neck+u.head,body.head)
 const mid=mix2(meta.limbs.ra.points[0],meta.limbs.la.points[0],.5)
 const shoulders=proj(m[2],[home.hip[0],mid[1]])
 return {
  legLength:uniPushLeg,
  arms:matrix(mid,shoulders,[-.82,-.24],axis(chest)),
  legs:matrix(home.hip,body.hip,[-.91,-.56],axis(u.hip))
 }
}

// The collar covers the back of the neck while the chin turns to camera.
// Emil's pendant hangs vertically even as the jacket turns with the body.
function uniPushFinish(rec,d){
 if(!rec.u?.pushup||rec.view!==3)return d
 const {neck,head}=d.sol.body
 if(rec.actor==='an'){
  const paths=p=>[{...p[0],d:hfDisk(mix2(neck,head,.4),34)}]
  return {...d,parts:d.parts.map(p=>p.key==='neck'?{...p,paths:paths(p.paths)}:p)}
 }
 if(rec.actor!=='em'||d.parts.some(p=>p.key==='pendant'||p.key==='emrPendant'))return d
 const resort=rec.outfit==='resort',x=neck[0]+8,y=neck[1]+(resort?39:47)
 const cord='M '+hfX([x-21,neck[1]+4])+' Q '+hfX([x-17,y-9])+' '+hfX([x,y])+' Q '+hfX([x+17,y-11])+' '+hfX([x+26,neck[1]+4])
 const parts=d.parts.slice(),pins={...d.pins}
 if(resort){
  const at=parts.findIndex(p=>p.key==='emrNecklace')
  if(at<0||at>=d.first)return d
  // Reuse the enamel pendant facing forward, with the ring at (x,y).
  const [chain,pendant]=emrChain({v:0,sol:{m:{2:offset(x-427,y-334)}}})
  for(const path of chain.paths)path.d=cord
  chain.origin=pins.emrNecklace=neck
  pins.emrPendant=pendant.origin
  parts.splice(at,1,chain,pendant)
 }else{
  const art=UNI_EM.body[0].pieces.find(q=>q.k==='pendant')
  if(!art)return d
  const paths=uniDPaths(art.paths,offset(x-64,y-44))
  paths[0].d=paths[1].d=cord
  pins.pendant=[x,y]
  parts.splice(d.first,0,{key:'pendant',name:'Цепочка и медальон',paths})
 }
 return {...d,parts,pins,first:d.first+1,last:d.last+1}
}

// A linear tween of two solved poses is not the analytic push-up at the
// interpolated depth. Keep the two source keys and their mix operation.
// In the flat list a number is a key, [fraction] blends the last two poses.
// This also represents a tween subdivided several times without losing
// precision or producing nested data deeper than the scene format allows.
function uniPushBlend(w,from,to,f){
 const a=from.opt?.pushupDepth,b=to.opt?.pushupDepth
 if(!from.u?.pushup||!to.u?.pushup||!Number.isFinite(a)||!Number.isFinite(b))return
 const keys=(p,t)=>Array.isArray(p.opt.pushupMix)?p.opt.pushupMix:[t]
 const left=keys(from,a),right=keys(to,b)
 // Saved rig settings allow arrays of at most 256 entries.
 const mix=left.length+right.length<256?[...left,...right,[f]]:[a,b,[f]]
 w.opt={...w.opt,pushupDepth:a+(b-a)*f,pushupMix:mix}
}
