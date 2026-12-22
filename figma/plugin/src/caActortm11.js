// Вызывать до записи нового жеста. Переход печать ↔ кружка меняет только одну руку.
// Сохраняем исходную проекцию, чтобы после глотка вернуться точно на те же клавиши.
function tmSetGesture(rec,k,gesture){
 if(!rec||!rec.u||!['ra','la'].includes(k)||!rec.u[k])return rec
 const old=rec.opt||{},from=ilGesture(old,k)
 const next=typeof gesture==='string'?gesture:gesture&&gesture.gesture
 if(!next)return rec
 const opt={...old,hands:{...old.hands}}
 const prior=opt.hands[k],hand=typeof prior==='object'&&prior?{...prior,gesture:next}:next
 opt.hands[k]=typeof gesture==='object'?gesture:hand
 const result={...rec,opt}
 if(next===from)return result
 const saved={...old.tmGripHome}
 const memory=saved[k]
 delete saved[k]
 if(Object.keys(saved).length)opt.tmGripHome=saved
 else delete opt.tmGripHome
 const pair=from==='cup'&&next==='type'||from==='type'&&next==='cup'
 if(!pair||rec.u[k].pin)return result
 const view=Number.isFinite(rec.view)?rec.view:rec.u.view||0
 const u={...rec.u,[k]:{...rec.u[k]}}
 result.u=u
 const stamp=arm=>['swing','fold','roll','lenA','lenB'].map(n=>Number((arm[n]||0).toFixed(4))).join(',')
 const layer=old.layers&&old.layers[k]
 if(memory&&memory.view===view&&memory.from===next&&memory.to===from&&memory.at===stamp(u[k])){
   u[k]={...memory.arm}
   if(memory.layers){
     opt.layers={...old.layers}
     if(memory.layer==null)delete opt.layers[k]
     else opt.layers[k]=memory.layer
   }else if(opt.layers&&Object.keys(opt.layers).length<=1)delete opt.layers
   else if(opt.layers){opt.layers={...opt.layers};delete opt.layers[k]}
   return result
 }
 const meta=tmMeta(view),V=ilView(view),side=k==='la'?1:-1
 const pose=skKinematics(meta,u)
 const [S,E,W]=meta.limbs[k].points,A=ilNorm(ilSub(E,S)),B=ilNorm(ilSub(W,E))
 const shoulder=pose.limbs[k].s
 let elbow,wrist,roll
 if(next==='cup'){
   const v=opt.headView==null?view:opt.headView
   const face=tmPins(v,rec.q||opt.face||{})
   const mouth=ilProj(tmAttachments(view,pose,opt).face,face.mouth||[110,174])
   roll=side*175
   // Верхняя кромка жёлтой кружки (71, -71) относительно правой кисти.
   const lip=ilRot([71*side,71],roll)
   wrist=ilSub(ilAdd(mouth,[3*side,7]),lip)
   const preferred=ilAdd(wrist,[side*B*.245,B*.965])
   const reach=ilNorm(ilSub(preferred,shoulder))
   elbow=ilStep(shoulder,ilUnit(shoulder,preferred),ilClip(reach,A*.56,A*1.03))
   const length=ilNorm(ilSub(wrist,elbow))
   if(length>B*1.06)wrist=ilStep(elbow,ilUnit(elbow,wrist),B*1.06)
 }else if(opt.prop==='laptop'){
   const at=(x,y)=>ilProj(pose.m[0],ilHome(x,y-94))
   wrist=side<0?at(-100,603):at(42,606)
   elbow=side<0?at(-144,564):at(129,548)
   roll=(side<0?-76:88)+(u.hip||0)
 }else{
   const p=V.edge?-V.dir*96:0
   elbow=ilAdd(shoulder,[side*39,102])
   wrist=ilProj(pose.m[0],ilHome(side*59+p,524))
   roll=side*85+(u.hip||0)
 }
 ilPoseAt(meta,u,k,elbow,wrist,roll)
 opt.layers={...old.layers,[k]:'front'}
 saved[k]={from,to:next,view,arm:{...rec.u[k]},at:stamp(u[k]),layers:!!old.layers,layer:layer==null?null:layer}
 opt.tmGripHome=saved
 return result
}
