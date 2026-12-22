// The same engine drives the Figma plugin and the web editor.
// Every actor is in an 854 × 1012 stage. Joint centers and lengths belong to that actor.
function uniAssemble(rec,d){
 if(rec.outfit==='resort'){
   if(rec.actor==='em')d=uniEmilResort(rec,d)
   if(rec.actor==='tm')d=uniTimurResort(rec,d)
 }
 // Optional watch for Ivan. Attach before the hand pass, which also handles
 // foreground grips, the two-handed bar and the head's insertion indices.
 if(rec.actor==='iv'&&rec.opt?.clock===true){
   const at=d.parts.findIndex(p=>uniHandLayer('la',p))
   if(at>=0&&!d.parts.some(p=>p.key==='watch')){
     const watch=uniHandWatch(rec,d,{id:'an',k:'la',t:uniHandPose(rec,'la')})
     const parts=d.parts.slice()
     parts.splice(at+1,0,watch)
     d={...d,parts,pins:{...d.pins,watch:d.sol.limbs.la.w}}
   }
 }
 const out=uniArmDepth(rec,uniMotionFinish(rec,uniHands(rec,uniFeetDress(rec,d))))
 return rec.u?.pushup?uniPushFinish(rec,out):out
}
function uniPrepare(rec){
 // Костюм этих героев определяется ролью, в том числе при переносе чужих ключей.
 if(rec.actor==='tm'||rec.actor==='kr')rec={...rec,outfit:rec.actor==='tm'?'resort':'classic'}
 const clean=uniHandsPrepare(rec),meta=caMeta(rec.actor,rec.view)
 return {...clean,u:uniFeetPrepare(clean,meta)}
}
function uniCastCycle(actor,kind,view,entries){
 const list=actor==='em'?uniEmLoop(kind,view):caCycleFloor(actor,kind,view,entries.map(w=>uniHandMotion(caFrom(actor,w,kind==='run'?2:3),kind)))
 for(const [phase,t] of list.entries())t.gait={kind,phase}
 return list
}
function uniBodyPresets(id){
 if(id==='em')return uniEmPresets().map(s=>[s.id,s.name,s.pose.view])
 return caRole(id).presets().map(w=>[w.id,w.name,w.view])
}
function uniCastView(rec,v,keep){
 if(rec.u?.pair&&rec.view!==v)rec=uniSetPair(rec,null)
 if(rec.view===v&&keep)return skCopyData(rec)
 const t=caGait(rec,v,keep)
 if(rec.outfit)t.outfit=rec.outfit
 if(!keep)return t
 if(t.actor==='em'){
  t.details=skCopyData(UNI_EM.body[v].base.details)
  t.opt.shoes=t.details.shoes
 }
 for(const k of skFeet){
  if(t.u.feet?.[k])t.u.feet[k]=uniFeetConfig(t.u.feet[k])
  delete t.u[k].foFollow;delete t.u[k].foBase
 }
 return uniPrepare(t)
}
function uniShoeSettings(rec){
 const feet={}
 for(const k of skFeet)if(rec.u.feet?.[k]){
   const f=uniFeetConfig(rec.u.feet[k])
   // Native footwear follows the destination actor. Explicit models travel with the pose.
   if(rec.actor==='em'&&f.model==='run'&&rec.u.feet[k].model==null)f.model='native'
   feet[k]=f
 }
 return feet
}
function uniDelta(a,b,c){return c==null?b:a+(b-c)}
function uniRootDirection(points){return ang(sub2(points[1],points[0]))}
function uniJointAngle(points){return normalizeDeg(ang(sub2(points[2],points[1]))-uniRootDirection(points))}
function uniRetargetBone(s,a,b,as,bs,key,mode){
 const from=s.u[key],c=skCopyData(from)
 const A=a.limbs[key],B=b.limbs[key],p=A.points,z=B.points
 const base=as?.u[key],target=bs?.u[key],anatomical=skHands.includes(key)
 if(base&&target&&JSON.stringify(from)===JSON.stringify(base))return skCopyData(target)
 const sourceAngle=uniRootDirection(p),destAngle=uniRootDirection(z)
 const swing=normalizeDeg(sourceAngle-destAngle),fold=normalizeDeg(uniJointAngle(p)-uniJointAngle(z))
 if(target&&base&&!from.pin&&!base.pin&&!target.pin){
   for(const name of ['swing','fold','roll'])c[name]=normalizeDeg(target[name]+normalizeDeg(c[name]-base[name]))
   for(const name of ['lenA','lenB'])c[name]=clamp2((target[name]||1)+(from[name]||1)-(base[name]||1),.2,1.08)
 }else if(!from.pin){
   const rest=from.fold===0&&from.swing===0&&from.roll===0
   if(!rest){
    c.swing=normalizeDeg(c.swing+swing)
    c.fold=normalizeDeg(c.fold+fold)
    c.roll=normalizeDeg(c.roll-swing-fold)
   }
 }
 // The local hand atlas of the original Emil rig has a different neutral axis.
 if(anatomical&&(!target||!base||from.pin)){
   const turn=ang(A.uniHand.y)-ang(B.uniHand.y)
   if(c.pin||from.fold||from.swing||from.roll||s.u.fingers?.[key])c.roll=normalizeDeg(c.roll+turn)
 }
 if(c.pin&&Array.isArray(c.aim)&&mode!=='absolute'){
    const ratio=(dist2(z[0],z[1])+dist2(z[1],z[2]))/(dist2(p[0],p[1])+dist2(p[1],p[2]))
    const shift=mul2(sub2(c.aim,add2(p[0],[s.u.dx,s.u.dy])),ratio)
    const goal=add2(add2(z[0],[s.u.dx,s.u.dy]),shift)
    if(!anatomical&&c.anchor)goal[1]=c.aim[1]
    c.aim=goal
 }
 delete c.foBase
 return c
}
function uniTransfer(original,id,mode='relative',memo={}){
 caRole(id)
 if(original.actor===id)return skCopyData(original)
 if(!original.u)return caHead(id,original.q,original.len)
 const pair=original.u.pair
 const s=pair?uniSetPair(original,null):original
 const v=s.view,g=s.gait
 const cycle=t=>{
  if(!g||!['walk','run'].includes(g.kind)||!Number.isInteger(g.phase)||g.phase<0||g.phase>7)return
  const p=t+'/'+v+'/'+g.kind
  if(!memo[p])memo[p]=caLoop(t,g.kind,v)
  return memo[p][g.phase]
 }
 const source=cycle(s.actor),dest=cycle(id)
 let rec=dest?skCopyData(dest):caBlank(id,v)
 const a=caMeta(s.actor,v),b=caMeta(id,v)
 const u=rec.u
 const neutral=skNeutral(v)
 for(const k of ['hip','waist','chest','neck','head','dx','dy']){
  u[k]=uniDelta(u[k],s.u[k],source?.u[k])
 }
 for(const k of ['contacts','markers','emblem'])u[k]=s.u[k]??neutral[k]
 for(const k of skLimbs)u[k]=uniRetargetBone(s,a,b,source,dest,k,mode)
 for(const prop of ['forwardLeg','layers','behind','front','overFace','emblem'])if(s.opt?.[prop]!=null)rec.opt[prop]=skCopyData(s.opt[prop])
 if(s.opt?.shoes&&!source){
   rec.opt.shoes=skCopyData(s.opt.shoes)
   if(rec.details)rec.details.shoes=skCopyData(s.opt.shoes)
 }
 const feet=uniShoeSettings(s)
 if(Object.keys(feet).length)u.feet=feet
 rec.label=s.label||skDirs8[v]
 rec.q=hdFrom(s.q);u.head=rec.q.roll
 rec.len=original.len||4
 for(const k of skHands){
   const pose=uniHandPose(s,k)
   const keep=!!s.u.fingers?.[k]||!!pose.prop||!source&&pose.p!=='Свободная кисть'||source&&uniHandName(s,k)!==uniHandName(source,k)
   if(keep)rec=uniSetHand(rec,k,pose)
 }
 if(pair){
   rec=uniSetPair(rec,pair.kind,pair.level,pair.show,pair.gap)
   for(const k of skHands)rec=uniSetHand(rec,k,uniHandPose(original,k))
 }
 return uniPrepare(rec)
}
function uniTransferStrip(rec,marks,id,mode){
 const cache={}
 return {rec:uniTransfer(rec,id,mode,cache),marks:marks.map(q=>uniTransfer(q,id,mode,cache))}
}
function uniFinalMix(w,from,to,f){
 if(!w.u)return w
 if(w.u.pushup)uniPushBlend(w,from,to,f)
 for(const k of skHands){
  const t=(f<.5?from:to).u.fingers?.[k]
  if(t?.prop>7){
    const q=w.u.fingers?.[k]
    const merged=q?{...t,a:q.a,b:q.b,j:q.j,s:q.s}:t
    w.u.fingers={...w.u.fingers,[k]:uniPropClean(merged)}
  }
 }
 const feet=uniFeetBlend(from.u.feet,to.u.feet,f)
 if(feet)w.u.feet=feet
 else delete w.u.feet
 if(w.actor==='em'&&w.details&&w.view!==(f<.5?from.view:to.view)){
  w.details=skCopyData(UNI_EM.body[w.view].base.details)
  w.opt.shoes=w.details.shoes
 }
 delete w.gait
 return uniPrepare(w)
}
