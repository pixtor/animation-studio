function skPoseRead(top){
 const meta=skGetMeta(top,'body'),state=skGetMeta(top,'state'),reg=skAllKeys(top);check(meta&&meta.limbs&&reg.hip,'Нужен скелет Эмиля');return {top,reg,meta,state}
}
function skFrameSpin(f,angle,dx=0,dy=0){
 if(!f)return;
 const m=skGetMeta(f,'zero');if(!m)return;
 const pt=proj(m,[f.width/2,f.height/2]);setPolar(f,[pt[0]+dx,pt[1]+dy],angle)
}
function skWarpTree(raw,fn,eps=.046){
 if(raw.group){raw.group=raw.group.map(c=>skWarpTree(c,fn,eps));return raw}
 if(fn.sleeve&&fn.sleeve(raw))return raw;
 if(fn.stripe&&/Лампас/.test(raw.name)){const local=fn.stripe;fn=p=>local(p,raw.name)}
 const out=[];for(const p of raw.paths){
  const paths=p.sub.map(a=>{let s=[];for(const c of a.s)cvWarp(c,fn,s,0,eps);return {a:fn(a.a),s,z:a.z}});
  out.push({rule:p.rule,sub:paths})
 }
 raw.paths=out;return raw
}
function skShapeFollow(figure,key,token,fn,eps=.048){
 const src=figure.reg[key];check(src,'Нет участка '+key);
 const par=src.parent,prev=par.children.find(a=>a.name===src.name+' · посадка'&&skId(a)==='render');
 if(!fn){if(prev)prev.remove();if(!src.visible)src.visible=true;return src}
 const tag=String(token);
 if(prev&&prev.getPluginData('origin')===tag){if(src.visible)src.visible=false;return prev}
 const f=skMark(skRect(par,src.name+' · посадка',0,0,src.width,src.height),'render');
 try{
  for(const z of src.children){
    if(!z.visible)continue;const record=rawGroup(src,z);
    skClipTree(f,skWarpTree(record,fn,eps),[],[0,0],{pad:0})
  }
  f.relativeTransform=src.relativeTransform;f.setPluginData('origin',tag);
  par.insertChild(par.children.indexOf(src)+1,f);
  if(prev)prev.remove();src.visible=false;return f
 }catch(e){if(!f.removed)f.remove();throw e}
}
function skBendCap(limb,angle,view){
 const j=skAxis(...limb.local,limb.leg),origin=[view.width/2,view.height/2],top=limb.leg?-13:-43,end=Math.max(2,j.sep-6),a=angle*limb.reflection;
 const fn=p=>{
   const d=sub2(p,origin),u=dp(d,j.u),t=skFade(u,top,end);
   return t>.999999?p:add2(origin,rot2(d,(t-1)*a))
 };
 return cxCapStripe(limb,j,origin,a,skShapeOver(limb,j,origin,a,fn))
}
function skZipper(g,meta,state,role,delta){
 const spine=meta.clothes,src=g.reg[role],alpha=delta*spine.sign,o=[src.width*.5,src.height*.5],u=spine.up,lim=spine.band-6.8;
 const fn=role==='spinal'?p=>{const d=sub2(p,o),s=skFade(dp(d,u),-lim,lim);return add2(o,rot2(d,alpha*s))}:p=>{const d=sub2(p,o),s=skFade(dp(d,u),-3,20);return add2(o,rot2(d,alpha*(s-1)))};
 return skShapeFollow(g,role,r(alpha),Math.abs(delta)<.012?null:fn)
}
function skRotateParts(g,state=undefined,options={}){
 const {meta,reg,top}=g,u=state||g.state,sol=skKinematics(meta,u);
 skFrameSpin(reg.hip,u.hip,u.dx,u.dy);
 for(const prefix of ['','far-','mid-']){skFrameSpin(reg[prefix+'waist'],u.waist);skFrameSpin(reg[prefix+'chest'],u.chest)}
 skFrameSpin(reg.neck,u.neck);skFrameSpin(reg.nod,u.neck);skFrameSpin(reg.head,u.head);
 if(options.skin!==false){skZipper(g,meta,u,'spinal',u.chest);skZipper(g,meta,u,'neck-cloth',u.neck)}
 for(const k of skLimbs){
  const m=meta.limbs[k],c=sol.limbs[k],key=k+'-',tip=reg[key+'tip'];
  skFrameSpin(reg[k],c.swing);skStretchLimb(g,k,c);
  if(options.skin!==false){
    const src=reg[key+'seam'],delta=c.fold*m.reflection;
    skShapeFollow(g,key+'seam','b3/'+r(delta)+'/'+r(c.deltaA)+'/'+r(c.deltaB),skFoldExtra(m,src,delta,c.deltaB,c.deltaA));
    skShapeFollow(g,key+'cap',(m.leg?'pelvis5/':'s4/')+r(c.swing),Math.abs(c.swing)<.012?null:skBendCap(m,c.swing,reg[key+'cap']));
  }
 }
 const shifts=[];
 for(const k of skLimbs){
   const leg=meta.limbs[k].leg,part=reg[k+(leg?'-shoe':'-hand')],pt=inSpace(top,part,leg?[120,120]:[74,22]),distance=dist2(pt,sol.limbs[k].w);
   const elbow=skCenter(top,reg[k+'-bend']),e=dist2(elbow,sol.limbs[k].e);
   shifts.push([k,r(distance),r(e)]);
 }
 cxLegPlanes(g,u,sol);sol.deltas=shifts;const worst=Math.max(...shifts.map(t=>Math.max(t[1],t[2])));
 if(worst>.24)throw Error('Сверьте углы суставов · '+top.name+' '+JSON.stringify(shifts));
 skSetMeta(top,'state',u);g.state=u;return sol
}
function skGetActive(z,key){let n=z;while(n&&n.type!=='PAGE'){if(skId(n)===key)return n;n=n.parent}return null}
function skReadShot(g){
 const {meta,reg,top}=g;const result={};
 for(const k of skLimbs){const d=meta.limbs[k],t=reg[k+(d.leg?'-shoe':'-hand')];result[k]=[skCenter(top,reg[k]),skCenter(top,reg[k+'-bend']),inSpace(top,t,d.leg?[120,120]:[74,22])].map(round2)}
 return result
}