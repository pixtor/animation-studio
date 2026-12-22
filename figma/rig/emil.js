// Neutral artwork and contact data come from eight live, unmodified Figma rigs.
// Local coordinates are preserved when flexing a panel of fabric. Only then is
// the panel placed in scene coordinates, so a mirrored arm bends the right way.
function uniDPaths(paths, m, warp) {
  const scale=Math.hypot(m[0][0],m[1][0])
  return paths.filter(p=>p.d).map(p=>{
    let d
    if(!warp)d=cData(cPath(p.d,m))
    else{
      const data={name:p.name,paths:[{rule:p.rule,sub:cPath(p.d,offset(0,0))}]}
      skWarpTree(data,warp,.084)
      const tr=a=>proj(m,a)
      d=cData(data.paths.flatMap(z=>z.sub).map(sub=>({a:tr(sub.a),s:sub.s.map(segment=>segment.map(tr)),z:sub.z})))
    }
    return {...p,d,w:(p.w??1.7)*scale}
  }).filter(p=>p.d)
}
function uniEmLoad(){
 hdShelf.extra=UNI_EM.faces.extra
 Object.assign(hdShelf.art,UNI_EM.faces.art)
 Object.assign(hdShelf.source,UNI_EM.faces.source)
 Object.assign(foCache.skin,UNI_FOOT_SKINS)
}
function uniEmMeta(view){return skCopyData(UNI_EM.body[view].meta)}
function uniEmRec(view,raw=UNI_EM.body[view].base,label=skDirs8[view],len=4){
 const {u,details}=skCopyData({u:raw.u,details:raw.details})
 const q=hdFrom({...u.faceRig,roll:u.head||0},details.face)
 const hands={ra:details.hands.ra['Жест'],la:details.hands.la['Жест']}
 return {actor:'em',view,u,q,opt:{hands,shoes:details.shoes},details,label,len}
}
function uniEmLoop(name,view) {
 return UNI_EM.cycles[name][view].map((frame,i)=>uniEmRec(view,frame,(name==='run'?'Бег':'Ходьба')+' · '+skNum(i+1),name==='run'?2:3))
}
function uniEmPresets(){
 const out=skDirs8.map((t,v)=>({id:'angle-'+v,name:t,pose:uniEmRec(v)}))
 for(const m of ['run','walk'])for(const v of [1,2,3]){
  const pose=uniEmLoop(m,v)[0]
  pose.label=(m==='run'?'Бег':'Ходьба')+' · '+skDirs8[v]
  out.push({id:m+v,name:pose.label,pose})
 }
 return out
}
function uniEmWarp(piece,limb,joint,kind,u,meta) {
 const o=[piece.w*.5,piece.h*.5],src={width:piece.w,height:piece.h}
 if(limb){
  const fold=joint.fold*limb.reflection,da=joint.deltaA,db=joint.deltaB
  if(kind==='cap'&&Math.abs(joint.swing)>.012)return skBendCap(limb,joint.swing,src)
  if(kind==='seam')return skFoldExtra(limb,src,fold,db,da)
  if(kind==='upper'||kind==='lower'){
   const ix=kind==='upper'?0:1,amt=ix?db:da,j=skAxis(...limb.local,limb.leg)
   const axis=ix?j.v:j.u,d=limb.split?(limb.leg?38:29):j.band
   const lo=ix?d+3:j.sep+6,s=ix?Math.max(lo+22,j.bl-(j.leg?31:29)):Math.max(lo+22,j.al-d-3)
   const hi=ix&&limb.leg?Math.min(j.bl-5,Math.max(s,lo-amt*1.05)):s
   const fn=Math.abs(amt)<.014?null:ix&&!limb.leg?skFocusEnd(o,j,amt):p=>skStretchMap(p,axis,o,amt,lo,hi)
   return !limb.split&&Math.abs(fold)>22.01?skJoinMotion(j,fold,src,ix,da,db,fn,limb):fn
  }
 }else if(piece.k==='spinal'||piece.k==='neck-cloth'){
  const {up,sign,band}=meta.clothes,spine=piece.k==='spinal'
  const a=sign*(spine?u.chest:u.neck)
  if(Math.abs(a)>.012)return p=>{
   const d=sub2(p,o),s=spine?skFade(dp(d,up),6.8-band,band-6.8):skFade(dp(d,up),-3,20)-1
   return add2(o,rot2(d,a*s))
  }
 }
 return null
}
function uniEmOrder(source,rec,sol){
 const parts=source.slice(),v=rec.view,u=rec.u
 const explicit=skFeet.some(k=>u[k].layer&&u[k].layer!=='auto')
 let n=explicit?(u.rl.layer==='near'||u.ll.layer==='far'?'rl':'ll'):cxNearLeg(v)
 if(rec.opt.forwardLeg)n=rec.opt.forwardLeg
 const anterior=rec.opt.forwardLeg||explicit||v===2||v===6||cxQuarter(v)&&cxThighFront(UNI_EM.body[v].meta.limbs[n].points,UNI_EM.body[v].meta.body.hip,sol.limbs[n].swing)>.30
 const collect=k=>parts.filter(p=>p.k.startsWith(k+'-'))
 function move(k,index){
   const group=collect(k)
   for(const p of group)parts.splice(parts.indexOf(p),1)
   parts.splice(index==null?parts.length:index(),0,...group)
 }
 if(anterior)move(n,()=>parts.findIndex(p=>p.k==='belt')+1)
 for(const k of skHands){
  const depth=rec.opt.layers?.[k]||u[k].layer
  if(depth==='back'||depth==='far'||v===4&&depth==='auto')move(k,()=>0)
  else if(depth==='front'||depth==='over')move(k)
 }
 return parts
}
function uniEmDraw(rec,meta,u,sol){
 const v=rec.view,source=UNI_EM.body[v],parts=[],mat={},pins=caLimbPoints(sol),q=hdFrom(rec.q)
 let first=-1
 for(const p of uniEmOrder(source.pieces,rec,sol)){
  if(!p.visible||(!u.emblem&&(p.k==='logo'||p.k==='otherLogo')))continue
  const k=p.k.slice(0,2),kind=p.k.slice(3)
  const lm=meta.limbs[k],joint=sol.limbs[k]
  let m,art=p.paths
  if(lm){
   const [s,e,w]=lm.points
   const start=joint.theta+joint.swing,mid=start+joint.fold
   if(kind==='shoe'||kind==='hand')m=spinM(w,joint.thetaEnd,joint.w)
   else if(['cuff','watch','band','sock'].includes(kind))m=spinM(w,mid,joint.w)
   else if(kind==='lower'||kind==='seam')m=spinM(e,kind==='seam'?start:mid,joint.e)
   else m=spinM(s,start,joint.s)
   m=relMatrix(m,p.mat)
   if(kind==='hand'||kind==='shoe')mat[k]=m
   if(kind==='watch'&&rec.details?.watch&&UNI_EM.watches[rec.details.watch]){
    const b=UNI_EM.watches[rec.details.watch]
    if(Math.abs(p.w-b.w)<.01&&Math.abs(p.h-b.h)<.01)art=b.paths
   }
  }else{
   const i=['hip','waist','chest','neck','head'].indexOf(p.parent)
   m=relMatrix(sol.m[i<0?2:i],p.mat)
   if(p.k==='face'){
    mat.face=m;first=parts.length
    parts.push({key:'head',name:'Голова',headPart:true,paths:[]})
    continue
   }
  }
  const layer={key:p.k,name:p.name,paths:uniDPaths(art,m,uniEmWarp(p,lm,joint,kind,u,meta))}
  if(kind==='hand'){layer.key=k+'Hand';layer.handPart=k}
  if(kind==='shoe'){layer.key=k+'Shoe';layer.shoePart=k}
  parts.push(layer)
 }
 return {a:caRole('em'),v,u,sol,meta,opt:rec.opt,q,mat,parts,pins,first,last:first}
}
