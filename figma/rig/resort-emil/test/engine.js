const [UNI_EM,UNI_FOOT_SKINS,assert,render,params]=args;
const standardRole=caRole,standardMeta=caMeta;
caRole=id=>id==='em'?{id:'em'}:standardRole(id);
caMeta=(id,v)=>id==='em'?uniHandMeta('em',uniEmMeta(v)):standardMeta(id,v);
uniEmLoad();uniFeetLoad(UNI_FOOT_SKINS);
function sample(p,original=false){
 const rec=uniHandsPrepare({...p,outfit:original?'native':'resort'}),meta=caMeta('em',rec.view);
 const u=uniFeetPrepare(rec,meta),sol=skKinematics(meta,u);
 const raw=uniEmDraw(rec,meta,u,sol);
 const d=uniAssemble(rec,raw);
 const face=caHeadArt('em',d.q).layers.map(l=>({...l,paths:uniDPaths(l.paths,d.mat.face)}));
 const layers=d.parts.slice(0,d.first).concat(face,d.parts.slice(d.last+1));
 return {d,raw,layers}
}
function select(view,kind,index,patch){
 let p=kind==='walk'||kind==='run'?uniEmLoop(kind,view)[index]:uniEmRec(view);
 if(['sit','point','wave','like','jump','lift','drink','curl','phone'].includes(kind))p=uniMotionPose(p,kind,index||.5);
 if(patch)patch(p);
 return p
}
