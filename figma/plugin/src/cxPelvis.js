function cxQuarter(v){return v===1||v===3||v===5||v===7}
function cxNearLeg(v){return v>4?'rl':'ll'}
function cxOpposite(key){return key==='ll'?'rl':'ll'}
function cxThighFront(pts,pivot,swing){
 const aim=rot2(sub2(pts[1],pts[0]),swing),side=Math.sign(pivot[0]-pts[0][0]);
 if(!side)return 0;
 const turn=Math.atan2(aim[0]*side,aim[1])/DEG;
 return skFade(turn,3,22)
}
function cxSetStack(root,list){
 if(root.itemReverseZIndex)list=list.slice().reverse();
 const nodes=root.children,slots=nodes.map((n,i)=>list.some(t=>t.id===n.id)?i:-1).filter(i=>i>=0);
 check(slots.length===list.length,'Сверьте слои ног и пояса');
 if(slots.every((i,j)=>list[j].id===nodes[i].id))return;
 const target=nodes.slice();slots.forEach((s,i)=>target[s]=list[i]);
 for(let j=0;j<target.length;j++){
  const t=target[j];if(root.children[j].id===t.id)continue;
  const old=t.relativeTransform;root.insertChild(j,t);t.relativeTransform=old
 }
 check(target.every((q,i)=>root.children[i].id===q.id),'Не удалось выставить ноги по глубине')
}
function cxCover(parent,src,mat,amount){
 let x=skOn(parent,'hip-fold');
 if(amount<.0005){if(x)x.remove();return}
 if(!x){
  x=skMark(skClone(parent,src,mat),'hip-fold');x.name='Таз · складка внизу пояса';
  x.locked=true
 }
 x.relativeTransform=mat;x.opacity=amount;
 return x
}
function cxLegPlanes(g,u,sol){
 const r=g.reg,h=r.hip,v=g.meta.view;
 if(!r.rl||!r.ll||!r.belt||!h||r.rl.parent.id!==h.id||r.ll.parent.id!==h.id||r.belt.parent.id!==h.id)return;
 const explicit=(u.rl.layer||'auto')!=='auto'||(u.ll.layer||'auto')!=='auto';
 let near=cxNearLeg(v);
 if(explicit)near=u.rl.layer==='near'||u.ll.layer==='far'?'rl':'ll';
 else if(v===0||v===4){
  const init=skGetMeta(g.top,'order');if(init&&init.rl&&init.ll)near=init.rl.idx>init.ll.idx?'rl':'ll'
 }
 const far=cxOpposite(near),q=sol.limbs[near];
 const ratio=explicit||v===2||v===6?1:cxQuarter(v)?cxThighFront(g.meta.limbs[near].points,g.meta.body.hip,q.swing):0;
 const front=ratio>.0005;
 const partial=front&&ratio<.9995;
 const fold=cxCover(h,r.belt,r.belt.relativeTransform,partial?1-ratio:0);
 if(fold&&h.children.indexOf(fold)!==h.children.indexOf(r[near])+1){
  const cap=h.children.indexOf(r[near]),under=h.children.indexOf(fold)<cap;
  h.insertChild(cap+1,fold);fold.relativeTransform=r.belt.relativeTransform;
 }
 const list=front?[r[far],r.belt,r[near]]:[r[far],r[near],r.belt];
 if(fold)list.push(fold);
 cxSetStack(h,list)
}
function cxCapStripe(m,j,o,angle,fn){
 const v=m.design['Ракурс'];
 if(!m.leg||m.role['Сгиб']!=='Прямая'||!((v==='Три четверти'&&angle>12)||(v==='Сзади ¾'&&angle< -12)))return fn;
 const mag=Math.abs(angle),amt=skFade(mag,12,53),axis=j.u,side=left2(axis),dir=Math.sign(angle);
 const run=Math.min(j.sep-4,9+.187*mag),radius=run/Math.tan(Math.min(171,mag)*DEG*.5);
 const start=mul2(axis,-run),focus=add2(start,mul2(side,dir*radius));
 fn.stripe=(p,name)=>{
  const raw=sub2(p,o),depth=dp(raw,axis),d=dp(raw,side);
  if(depth>=run)return p;
  if(depth<=-run)return add2(o,rot2(raw,-angle));
  const turn=angle*(depth+run)/(2*run);
  const local=add2(focus,rot2(mul2(side,d-dir*radius),turn));
  return mix2(fn(p),add2(o,rot2(local,-angle)),amt)
 };
 return fn
}