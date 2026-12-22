function skPreviewState(g){
 const cur=skFrameData(g);delete cur.u.markers;delete cur.u.contacts;
 return JSON.stringify([cur,skKeyStrip(g),skLightMask(g)])
}
async function skPriorView(current){
 const p=skGetMeta(current.top,'turn');
 if(!p||p.id===current.top.id||p.projected!==skPreviewState(current))return current;
 try{
  const owner=await node(p.id);
  if(!owner||owner.removed||skId(owner)!=='figure'||Math.abs(owner.width-854)>.02)return current;
  const z=skPoseRead(owner);if(p.before===skPreviewState(z))return z
 }catch(e){}
 return current
}
function skViewLink(a,b){
 const before=skPreviewState(a),projected=skPreviewState(b);
 if(before.length+projected.length<18400)skSetMeta(b.top,'turn',{id:a.top.id,before,projected})
}
function skRopeBaseline(meta,i){
 const f=skSkipCycle[i];if(!f)return null;
 const [n,air,bend,heel]=f;
 const state=skRopePosture({meta},meta.view,n*20+14,air,bend,heel);
 if(air>0)for(const k of skFeet)skReleaseProjected(meta,state,k);
 return state
}
function skRopeTransfer(a,b,orig,converted,phase){
 if(!phase||!Number.isInteger(phase.phase))return converted;
 const x=skRopeBaseline(a,phase.phase),y=skRopeBaseline(b,phase.phase);if(!x||!y)return converted;
 const u=skCopyData(converted),sol=skKinematics(a,orig),base=skKinematics(a,x);
 for(const key of ['hip','waist','chest','dx','dy','head','neck'])if(Math.abs(orig[key]-x[key])<.0005)u[key]=y[key];
 for(const k of skLimbs){
  const first=sol.limbs[k],last=base.limbs[k],c=orig[k],d=x[k];
  if(c.pin===d.pin&&c.anchor===d.anchor&&dist2(first.w,last.w)<.001&&dist2(first.e,last.e)<.001&&Math.abs(first.thetaEnd-last.thetaEnd)<.001)u[k]=Object.assign(skCopyData(y[k]),{layer:c.layer||'auto'})
 }
 return u
}