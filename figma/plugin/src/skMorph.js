function skEase(t){t=clamp2(t);return t*t*(3-2*t)}
function skFade(t,a,b){return skEase((t-a)/(b-a))}
function cvEval(c,u){const t=1-u;if(c.length===2)return mix2(c[0],c[1],u);const w=[t*t*t,3*t*t*u,3*t*u*u,u*u*u];return [dp([c[0][0],c[1][0]],w)+c[2][0]*w[2]+c[3][0]*w[3],dp([c[0][1],c[1][1]],w)+c[2][1]*w[2]+c[3][1]*w[3]]}
function cvWarp(c,f,out=[],depth=0,eps=.048){
 const p0=f(c[0]),p1=f(c[c.length-1]);
 const start=mul2(sub2(f(cvEval(c,.001)),p0),1/.003),end=mul2(sub2(f(cvEval(c,.999)),p1),1/.003);
 const q=[p0,add2(p0,start),add2(p1,end),p1];let d=0;
 for(const t of [.21,.5,.79])d=Math.max(d,dist2(f(cvEval(c,t)),cvEval(q,t)));
 if(d>eps&&depth<7){const s=cSplit(c,.5);cvWarp(s[0],f,out,depth+1,eps);cvWarp(s[1],f,out,depth+1,eps)}
 else{if(c.length===2&&dist2(cvEval(q,.5),centroid2(p0,p1))<.004&&dist2(cvEval(q,.25),mix2(p0,p1,.25))<.004)out.push([p0,p1]);else out.push(q)}
 return out
}
function skUseWarp(root,surface,fn,eps=.05){
 const records=[];function read(n){if(n.type==='VECTOR'){const rel=toParent(root,n);const data=n.vectorPaths.map(v=>{
 const src=cPath(v.data,rel);let pp=src.map(a=>{let s=[];for(const c of a.s)cvWarp(c,fn,s,0,eps);return {a:fn(a.a),s,z:a.z}});
 return {windingRule:v.windingRule,data:cData(pp)}
 });records.push([n,data])}else if(n.children&&n.type!=='INSTANCE')for(const z of n.children)read(z)}
 read(surface);
 for(const [n,d] of records){n.relativeTransform=offset(0,0);n.vectorPaths=d}
 return records.length
}
function skFlexWarp(points,leg,delta,origin){
 const j=skAxis(points[0],points[1],points[2],leg),lim=Math.max(3,Math.max(7,j.band)-4);
 return p=>{
   const local=sub2(p,origin),t=dp(local,j.sum);
   if(t<=-lim)return p;if(t>=lim)return add2(origin,rot2(local,delta));
   return add2(origin,rot2(local,delta*skFade(t,-lim,lim)))
 }
}
function skBendArt(design,delta){
 const {parts,plan}=design,art=parts[2];
 if(!plan.split)skUseWarp(art,art,skFlexWarp(plan.joints,plan.leg,delta,[art.width/2,art.height/2]));
}
function skTurnTrial(copy,d,angle){const elbow=skFind(skFind(copy,'base'),'joint');rotateSelf(elbow,angle);
 if(!d.plan.split)skBendArt(d,angle)
}