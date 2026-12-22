function skPoseDetails(g){
 const h=comp(g.reg.face),o={face:h?{'Поворот':h['Поворот'],'Эмоция':h['Эмоция']}:null,hands:{}};
 for(const k of skHands){const q=skGetHand(g.reg[k+'-hand']);const ref=q?comp(q):null;o.hands[k]=ref&&ref['Жест']==='Ладонь'&&[2,3,7,8].includes(parseInt(ref['Ракурс'],10))?{...ref,hfPad:haInContact(q)}:ref}
 o.shoes=skFootLook(g);const w=g.reg['la-watch'];if(w&&w.visible)o.watch=comp(w)['Вид'];return o
}
function skFrameData(g){
 const u=skCopyData(g.state);delete u.keys;return {u,details:skPoseDetails(g)}
}
function skPutFace(g,o){
 if(!o)return;skPutShoes(g,o);
 const face=g.reg.face;if(o.face&&face){
   const f=comp(face);if(f['Поворот']!==o.face['Поворот']||f['Эмоция']!==o.face['Эмоция'])face.setProperties(o.face)
 }
 for(const k of skHands){
   const a=skGetHand(g.reg[k+'-hand']);if(!a||!o.hands||!o.hands[k])continue;
   const now=comp(a),obj={'Жест':o.hands[k]['Жест'],'Ракурс':o.hands[k]['Ракурс']};if(now['Жест']!==obj['Жест']||now['Ракурс']!==obj['Ракурс'])a.setProperties(obj);
   if(typeof o.hands[k].hfPad==='boolean'&&obj['Жест']==='Ладонь')haSetContact(a,hfFromVariant(o.hands[k]))
 }
 const w=g.reg['la-watch'];if(w&&w.visible&&o.watch&&comp(w)['Вид']!==o.watch)w.setProperties({'Вид':o.watch})
}
function skKeyStrip(g){const d=skGetMeta(g.top,'clips')||[];return d}
function skFrameSet(g,list){skSetMeta(g.top,'clips',list)}
// When a bent arm crosses the camera axis, a signed elbow bend changes
// branch. Blending that number through zero extends the fist hundreds of
// pixels away from its path. Interpolate the two projected segments in
// shoulder space instead, allowing foreshortening towards the camera.
function skArmAcrossDepth(w,first,last,p,alpha){
 const vectors=(a,b)=>[ang(sub2(a.e,a.s)),ang(sub2(a.w,a.e)),ang(sub2(b.e,b.s)),ang(sub2(b.w,b.e))];
 const [a0,b0,a1,b1]=vectors(first,last);
 const f0=normalizeDeg(b0-a0),f1=normalizeDeg(b1-a1);
 if(Math.abs(f1-f0)<165||f0*f1>=0)return;
 const da=normalizeDeg(a1-a0),db=normalizeDeg(b1-b0);
 // A normal elbow extension should still move through a straight arm.
 if(Math.abs(db)<=0.001&&Math.abs(da)<.001||Math.abs(da)+Math.abs(db)>266)return;
 const segment=(deg,delta)=>{
   const u=delta*Math.PI/180;
   const x=1-alpha+alpha*Math.cos(u),y=alpha*Math.sin(u);
   const length=Math.hypot(x,y);
   const curve=Math.min(1,Math.max(0,(Math.abs(delta)-100)/60));
   const turn=length<.001?delta*alpha:Math.atan2(y,x)*180/Math.PI;
   const depth=.43*Math.sin(Math.PI*alpha)*Math.sin(u/2);
   return [deg+turn+(delta*alpha-turn)*curve,Math.min(1,Math.hypot(length,depth))];
 };
 const [a,lenA]=segment(a0,da),[b,lenB]=segment(b0,db);
 const theta=first.theta+(last.theta-first.theta)*alpha;
 w.swing=normalizeDeg(a-ang(sub2(p[1],p[0]))-theta);
 w.fold=normalizeDeg(b-ang(sub2(p[2],p[1]))-theta-w.swing);
 w.lenA*=lenA;w.lenB*=lenB
}
function skMixPose(meta,A,B,t,mode){
 const a=A.u,b=B.u;if(t<=0||mode==='hold'&&t<1)return skCopyData(A);if(t>=1)return skCopyData(B);
 const u=skCopyData(a),alpha=mode==='linear'?t:skEase(t),at=(x,y)=>mix1(x,y,alpha);
 for(const key of ['dx','dy','hip','waist','chest','neck','head'])u[key]=at(a[key],b[key]);
 if(a.ropeDeg!==undefined||b.ropeDeg!==undefined)u.ropeDeg=at(a.ropeDeg||0,b.ropeDeg||0);
 const fixA=skKinematics(meta,a),fixB=skKinematics(meta,b);
 for(const k of skLimbs){
  const la=a[k],lb=b[k],w=u[k],first=fixA.limbs[k],last=fixB.limbs[k];
  w.layer=alpha<.5?la.layer:lb.layer;
  if(la.pin&&lb.pin&&la.anchor===lb.anchor&&la.reverse===lb.reverse&&(la.pole||0)===(lb.pole||0)){
   w.aim=mix2(la.aim,lb.aim,alpha);w.roll=keepAngle(la.roll,lb.roll,alpha);w.pin=true;
   w.lenA=at(la.lenA||1,lb.lenA||1);w.lenB=at(la.lenB||1,lb.lenB||1);w.projLock=!!(la.projLock||lb.projLock);
  }else{
   w.pin=false;w.aim=null;w.projLock=false;w.anchor=0;
   w.swing=keepAngle(first.swing,last.swing,alpha);w.fold=at(first.fold,last.fold);w.roll=keepAngle(first.roll,last.roll,alpha);
   const p=meta.limbs[k].points;
   w.lenA=1+at(first.deltaA,last.deltaA)/dist2(p[0],p[1]);w.lenB=1+at(first.deltaB,last.deltaB)/dist2(p[1],p[2]);
   if((k==='ra'||k==='la')&&!a.pair&&!b.pair&&!a.pushup&&!b.pushup&&!a.fingers?.[k]?.prop&&!b.fingers?.[k]?.prop)skArmAcrossDepth(w,first,last,p,alpha)
  }
 }
 foMixFeet(u,A,B,alpha);if(u.feet)u.foMix=true;hfKeyBlend(u,A,B,alpha);hfMixPair(u,A,B,alpha);const details=skCopyData(alpha<.5?A.details:B.details);hdPoseFrames(A,B,u,details,alpha);return {u,details}
}
function skClipFrames(keys,steps,mode='ease',way='back'){
 check(keys.length>1,'Сохраните хотя бы две позиции');
 const frames=[],seq=[],out=[];let frame=0;
 const total=keys.length+(way==='loop'?1:0);
 for(let i=1;i<total;i++){
  const from=i-1,to=i%keys.length;
  for(let f=0;f<steps;f++){const j=frames.length;frames.push([from,to,f/steps]);seq.push([frame++,j])}
 }
 if(way!=='loop'){frames.push([keys.length-2,keys.length-1,1]);seq.push([frame++,frames.length-1])}
 if(way==='back')for(let j=frames.length-2;j>0;j--)seq.push([frame++,j]);
 return {frames,order:seq,end:frame,mode}
}
function skClipPlace(page,w,h,exclude=null){
 const list=page.children.filter(n=>skId(n)==='own-clip'&&(!exclude||exclude.id!==n.id));
 const num=list.reduce((n,a)=>Math.max(n,parseInt((a.name.match(/Дубль\s+(\d+)/)||[])[1])||0),list.length)+1;
 const x=Math.min(page.width-w-135,Math.max(8398,Math.round((8398+page.width-160-w)*.5)));
 let y=160;
 for(let j=0;j<650;j++){
  const busy=page.children.filter(s=>(!exclude||exclude.id!==s.id)&&s.visible&&s.x<x+w+70&&s.x+s.width>x-70&&s.y<y+h+70&&s.y+s.height>y-70);
  if(!busy.length)return [x,y,num];
  y=Math.max(...busy.map(t=>t.y+t.height+160))
 }
 throw Error('Нет свободного места для анимации')
}
function cxFitClip(page,stage){
 const before=page.height;
 const [x,y]=skClipPlace(page,stage.width,stage.height,stage),end=y+stage.height+160;
 if(end>before){
  check(end<92000,'Освободите место в разделе «Анимации».');
  check(!page.parent.children.some(t=>t.visible&&t.id!==page.id&&t.x<page.x+page.width&&t.x+t.width>page.x&&t.y<page.y+end&&t.y+t.height>page.y+before),'Освободите место под разделом «Анимации».');
  page.resizeWithoutConstraints(page.width,end)
 }
 stage.x=x;stage.y=y
}
function skRecreateGuide(g,flags){
 const sol=skKinematics(g.meta,g.state);skGuideUpdate(g,sol,flags);return sol
}
async function skMakeClip(app,g,opts={},focus=true){
 const page=app.clipRoom||skFind(app.page,'anim-room');check(page,'Откройте раздел «Анимации» в файле Эмиля');const keys=skKeyStrip(g),steps=clamp2(Math.round(opts.steps||8),2,30),fps=opts.original?30:clamp2(Math.round(opts.fps||24),6,60);
 const rec=skGetMeta(g.top,'loop');
 const seq=opts.hd?caTimedEm(keys):opts.original?gtReplayTiming(rec,keys):skClipFrames(keys,steps,opts.mode||'ease',opts.way||'back');seq.hz=opts.hd?24:fps;
 const loopBox=skLightMask(g),w=loopBox?1580:1360,h=loopBox?1418:1376;
 const [x,y,num]=skClipPlace(page,w,h);
 const stage=skRect(page,'Эмиль · Дубль '+skNum(num)+' · Play',x,y,w,h,opts.transparent?null:'tint',true);
 try{
  const fr=skRect(stage,'Рабочая копия',0,0,w,h);
  const a=skPoseRead(skClone(fr,g.top,offset((w-854)*.5,h-1115)));a.top.name='Эмиль';skFrameSet(a,[]);
  const tl=skTimeline(stage,seq.end/seq.hz),layers=[];
  const warnings=[],err=[];let minX=0,maxX=0,minY=0,maxY=0;
  for(const [i,[start,end,t]] of seq.frames.entries()){
   if(app.cancelled)throw Error('Сборка остановлена. Положения сохранены.');
   const v=skMixPose(g.meta,keys[start],keys[end],t,seq.mode);
   v.u.markers=opts.wires===undefined?g.state.markers:!!opts.wires;v.u.contacts=!!opts.contacts;if(v.u.faceRig)v.u.faceRig.guide=!!opts.wires;
   skPutFace(a,v.details);const sol=skRunState(a,v.u,app);
   if(sol.alerts.length)warnings.push([i,sol.alerts]);
   const p=skMark(skRect(stage,'Фаза '+String(i+1).padStart(2,'0'),0,0,w,h),'custom-phase-'+i);
   const copy=skClone(p,a.top);const active=skAllKeys(copy);
   const px=stage.absoluteTransform[0][2],py=stage.absoluteTransform[1][2];
   const box=copy.absoluteRenderBounds;
   if(box){minX=Math.min(minX,box.x-px);maxX=Math.max(maxX,box.x+box.width-px-w);minY=Math.min(minY,box.y-py);maxY=Math.max(maxY,box.y+box.height-py-h)}
   layers.push(p);
   if(i%2===0){feedback('Сборка Motion · '+(i+1)+' из '+seq.frames.length);await new Promise(ok=>setTimeout(ok,18))}
  }
  fr.remove();
  const dx=minX<0?Math.ceil(-minX+15):0,dy=minY<0?Math.ceil(-minY+15):0;
  if(dx||dy||maxX>0||maxY>0){
    const W=w+dx+(maxX>0?Math.ceil(maxX+15):0),H=h+dy+(maxY>0?Math.ceil(maxY+15):0);
    stage.resizeWithoutConstraints(W,H);for(const n of layers){n.resizeWithoutConstraints(W,H);for(const p of n.children){p.x+=dx;p.y+=dy}}
  }
  for(const [i,n] of layers.entries())atTimes(n,i,seq.order,seq.hz);
  skMark(stage,'own-clip');cxFitClip(page,stage);
  const audit=skRunChecks(stage,layers,seq);
  check(!audit.problems.length,'Проверьте частоту смены фаз');
  skSetMeta(stage,'motion',{type:'custom',src:g.top.id,seq,opts});
  if(focus){figma.currentPage.selection=[stage];figma.viewport.scrollAndZoomIntoView([stage])}
  return {stage,audit,seq,warnings}
 }catch(e){if(!stage.removed)stage.remove();throw e}
}