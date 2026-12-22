function foBind(n,layers,seq,src,caption,extra={}){
 if(!n.timelines.length)throw Error('Для Play нужна рамка сцены верхнего уровня.');
 skTimeline(n,seq.end/seq.hz);
 for(const [i,l] of layers.entries())atTimes(l,i,seq.order,seq.hz);
 const audit=skRunChecks(n,layers,seq);
 check(audit.problems.length===0,'Одновременно видны несколько фаз');
 foMark(n,'movie');
 skSetMeta(n,'foClip',{src,seq,caption,n:layers.length,...extra});
 skSetMeta(n,'motion',{type:'feet26',src,seq});return audit
}
async function foSlot(app){
 const page=app.foPage||await node(PAGES.foPage);check(page,'Не найдена страница «Эмиль»');
 if(page.type==='PAGE')await page.loadAsync();
 let room=app.foTrial||page.children.find(n=>skId(n)==='foWork');
 if(!room){
   const src=page.children.find(n=>skId(n)==='foCatalog');
   const y=src?src.y:0;
   let x=src?src.x+src.width+215:page.children.reduce((hi,n)=>Math.max(hi,n.x+n.width+180),0);
   const blocks=page.children.filter(t=>t.y+t.height>y-80&&t.y<y+3560).sort((a,b)=>a.x-b.x);
   for(const b of blocks)if(b.x<x+4260&&b.x+b.width>x-140)x=b.x+b.width+216;
   room=skSection(page,'foWork','Эмиль · Мои стопы',Math.ceil(x),y,4120,3480,'#E5EDF5')
 }
 for(let i=0;i<320;i++){
  const x=110+(i%4)*982,y=116+Math.floor(i/4)*862;
  if(room.children.some(n=>n.x+n.width>x-35&&n.x<x+950&&n.y+n.height>y-35&&n.y<y+830))continue;
  if(y+868>room.height){
   check(room.type==='SECTION'&&!room.parent.children.some(t=>t.id!==room.id&&t.x<room.x+room.width&&t.x+t.width>room.x&&t.y<room.y+y+868&&t.y+t.height>room.y+room.height),'Не хватает места под разделом «Мои стопы».');
   room.resizeWithoutConstraints(room.width,y+868)
  }
  return {room,x,y,no:i+1}
 }
 throw Error('Свободное место в разделе «Мои стопы» закончилось.')
}
async function foCopySolo(app,raw,marks=[]){
 const {room,x,y,no}=await foSlot(app),q=foSoloDefaults(raw);
 const w=foWidget(room,'Стопа · '+skNum(no)+' · '+foModel(q).name,x,y,q,marks,2.14,false);
 w.cornerRadius=25;w.fills=skPaint('paper');
 return {select:w,data:foSoloState({kind:'foot',node:w}),message:'Копия в разделе «Мои стопы». Меняйте стопу и добавляйте ключи.'}
}
async function foCreateClip(app,src,marks,opts={}){
 check(marks.length>=2,'Добавьте ещё одну позу.');
 const hz=clamp2(Math.round(opts.fps||24),6,60),steps=clamp2(Math.round(opts.steps||7),2,30);
 const speed=opts.mode||'ease',way=opts.way||'back';
 const list=skClipFrames(marks,steps,speed,way),seq={end:list.end,hz,order:[]},frames=[],index={};
 for(const [j,t] of list.order){
   const [a,b,z]=list.frames[t],u=speed==='linear'?z:speed==='hold'?z<1?0:1:skEase(z);
   const p=foSoloAngle(marks[a],marks[b],u);if(typeof opts.wires==='boolean')p.guide=opts.wires;
   if(opts.transparent)p.floor=false;
   const code=JSON.stringify(p);
   if(index[code]===undefined){index[code]=frames.length;frames.push(p)}
   const at=index[code];
   if(!seq.order.length||seq.order[seq.order.length-1][1]!==at)seq.order.push([j,at])
 }
 const {room,x,y,no}=await foSlot(app),w=2.14;
 const stage=skRect(room,'Стопа · Дубль '+skNum(no)+' · Play',x,y,FO_W*w,FO_H*w,opts.transparent?null:'paper',false);
 try{
  app.cancelled=false;const layers=[];stage.cornerRadius=25;
  skTimeline(stage,seq.end/hz);
  for(const [i,raw] of frames.entries()){
   if(app.cancelled)throw Error('Сборка остановлена. Ключи сохранены.');
   const lay=hfTrack(stage,i),t=foSoloDrawing(lay,raw);
   t.rescale(w);layers.push(lay);
   if(i%4===0){feedback('Перекат · '+(i+1)+' из '+frames.length);await new Promise(ok=>setTimeout(ok,16))}
  }
  foBind(stage,layers,seq,src.id,'Стопа · Дубль '+skNum(no),{marks,opts});
  return {select:stage,data:foSoloState({kind:'footMotion',node:stage}),message:'Дубль собран. Нажмите Play.'}
 }catch(e){if(!stage.removed)stage.remove();throw e}
}
async function foDispatch(app,f,e){
 if(e.type==='foNew')return await foCopySolo(app,{view:2,side:'ll',guide:true});
 check(f&&f.node,'Выберите стопу или сцену.');
 const n=f.node;
 if(f.kind==='free'&&e.type==='foSolo'){
   const g=skPoseRead(n),k=e.k||'ll';
   const q=g.state.feet&&g.state.feet[k]||{},p=comp(g.reg[k+'-shoe']);
   const s=skKinematics(g.meta,g.state).limbs[k],c=g.state[k];
   return await foCopySolo(app,{...q,view:g.meta.view,side:k,dir:p['Ракурс'],phase:p['Фаза'],angle:normalizeDeg(s.thetaEnd),anchor:c.pin?c.anchor:0,floor:c.pin,guide:true,follow:!!c.foFollow})
 }
 if(f.kind==='footSource'&&e.type==='foCopy')return await foCopySolo(app,{...foSoloFromMain(n),guide:true});
 if(f.kind==='footMotion'){
   const info=skGetMeta(n,'foClip');
   if(e.type==='source'){
     const rec=await node(info.src);check(rec,'Пример не найден.');
     return {select:rec,data:skPanelState(skPanelFocus(rec)),message:'Открыт исходный пример.'}
   }
   if(e.type==='foCopy'){
     if(info.marks&&info.marks.length)return await foCopySolo(app,info.marks[0],info.marks);
     if(info.emil){
       const g=await skPanelCopy(app,skPanelFocus(await node(info.src)),{type:'copy'});
       return {select:g.top,data:skPanelState({kind:'free',node:g.top},g),message:'Копия с ключами в «Моих позах».'}
     }
   }
   throw Error('Откройте исходную стопу или создайте рабочую копию.')
 }
 check(f.kind==='foot'&&foTag(n)==='widget','Выберите образец стопы.');
 const data=skGetMeta(n,'foot'),list=data.marks;
 if(e.type==='foCopy')return await foCopySolo(app,n.id===PAGES.foSoloDemo?{...data.q,floor:true,anchor:3,follow:true}:data.q,list);
 check(!data.guard||n.id!==data.base,'Сначала создайте рабочую копию.');
 let message='',redraw=false;
 if(e.type==='foChange'){
   if(e.key==='initial')data.q=foSoloDefaults(data.init);
   else if(e.key==='allModel'){
    data.q=foSoloSet(data.q,'model',e.v,app);for(const t of list)t.model=data.q.model;
    message='Модель обновлена на всех ключах.'
   }else data.q=foSoloSet(data.q,e.key,e.v,app);
   redraw=true
 }else if(e.type==='foKey'){
   const i=e.idx;
   if(e.action==='save'){list.push(foSoloDefaults(data.q));message='Добавлен ключ '+list.length+'.'}
   else{
    skAssertKey(i,list);
    if(e.action==='drop'){list.splice(i,1);message='Ключ удалён.'}
    if(e.action==='replace'){list[i]=foSoloDefaults(data.q);message='Обновлён ключ '+(i+1)+'.'}
    if(e.action==='restore'){data.q=foSoloDefaults(list[i]);redraw=true;message='Ключ '+(i+1)+'.'}
    if(e.action==='shift'){const j=i+(e.dir===1?1:-1);skAssertKey(j,list);list.splice(j,0,list.splice(i,1)[0]);message='Порядок обновлён.'}
   }
 }else if(e.type==='foBuild')return await foCreateClip(app,n,list,e.opts);
 else throw Error('Выберите действие со стопой.');
 if(redraw){
  foRenderSolo(n,data.q);
  if(/^Стопа · \d+ · (Кроссовки|Кеды)$/.test(n.name))n.name=n.name.replace(/(Кроссовки|Кеды)$/,foModel(data.q).name)
 }
 skSetMeta(n,'foot',data);const state=foSoloState(f);
 return {data:state,message:message||state.warnings[0]||'Положение стопы сохранено.'}
}
