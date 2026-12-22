function gtGetLoop(clip){
 const rec=skGetMeta(clip,'motion');
 if(!rec)return null;
 if(rec.type==='rope')return {title:'Скакалка',set:skMenuIds.ropeSet,n:18,rope:true,j:-1,hz:30,end:90,order:rec.seq.order.map(([f,k])=>[f,rec.seq.unique[k].phase])};
 if(rec.type==='gait')return {title:['Бег','Ходьба'][rec.j],set:rec.set,n:8,rope:false,j:rec.j,hz:rec.seq.hz,end:rec.seq.end,order:rec.seq.order};
 return null
}
function gtCopyTake(master,rec){
 const t=skFind(master,'figure');check(t,'В фазе нет скелета');
 const g=skPoseRead(t),data=skFrameData(g);
 const orig=skGetMeta(master,"take");if(orig)data.u.actionPhase=orig.frame;
 if(rec.rope)data.u.ropeDeg=skLightMask(g).turn;
 data.u.markers=false;data.u.contacts=false;return data
}
async function gtImportMovement(app,clip,e){
 const rec=gtGetLoop(clip);check(rec,'Выберите бег, ходьбу или скакалку');
 const set=await node(rec.set);check(set&&set.type==='COMPONENT_SET','Не найдены компоненты движения');
 const ix=Number(e.i),v=Number(e.v);
 check(Number.isInteger(ix)&&ix>=0&&ix<rec.n&&Number.isInteger(v)&&v>=0&&v<8,'Проверьте ракурс и фазу');
 const masters=[];
 for(let i=0;i<rec.n;i++){
  const m=skFind(set,rec.rope?'rope-'+v+'-'+i:'gait-'+rec.j+'-'+v+'-'+i);check(m,'Нет фазы '+skNum(i+1));
  masters.push(m)
 }
 const place=app.temp?{root:app.temp,x:1050,y:520}:skPlaceFor(app.page);
 const seed=skFind(masters[ix],'figure');check(seed,'Нет источника');
 const clone=skClone(place.root,seed,offset(place.x,place.y));
 try{
  clone.visible=true;clone.locked=false;
  clone.name='Эмиль · '+rec.title+' · '+skDirs8[v]+' · '+(e.all?'цикл':'фаза '+skNum(ix+1));
  const g=skPoseRead(clone),current=gtCopyTake(masters[ix],rec);
  const sol=skRunState(g,current.u,Object.assign({},app,{refit:true}));
  check(!sol.alerts.length,'Проверьте фиксацию опоры');
  skFrameSet(g,e.all?masters.map(t=>gtCopyTake(t,rec)):[]);
  skSetMeta(clone,'clipSource',rec);if(e.all)skSetMeta(clone,'loop',rec);
  skSetMeta(clone,'startPose',skFrameData(g));
  return {select:clone,data:Object.assign(skPanelState({kind:'free',node:clone},g),{selectedKey:e.all?ix:-1}),message:e.all?'В «Ключах» доступен весь цикл. Редактируется рабочая копия.':'Фаза '+skNum(ix+1)+' открыта в «Моих позах».'}
 }catch(err){if(!clone.removed)clone.remove();throw err}
}
function gtReplayTiming(rec,keys){
 check(rec&&rec.n===keys.length,'Количество фаз изменилось. Соберите движение с обычным переходом.');
 return {frames:keys.map((t,i)=>[i,i,0]),order:rec.order,end:rec.end,hz:rec.hz,mode:'hold'}
}