async function skPanelDispatch(app,f,e){
 const selected=f&&f.node;
 if(e.type==='refresh')return {data:skPanelState(f),message:''};
 if(e.type.startsWith('ca')||e.type.startsWith('hd'))return await caDispatch(app,f,e);
 if(e.type==='foNew'||e.type==='foSolo'||f&&['foot','footSource','footMotion'].includes(f.kind)&&e.type!=='new')return await foDispatch(app,f,e);
 if(f&&((f.kind==='handLibrary'&&e.type!=='new')||(f.kind==='handMotion'&&e.type==='hfPickMotion')))return await haFromShelf(app,f,e);
 if(f&&f.kind==='hand'&&e.type!=='new'&&e.type!=='hfCopy')return await hfSoloAction(app,f,e);
 if(f&&e.type!=='new'&&(f.kind==='handMotion'||f.kind==='handSource'||f.kind==='handProp'||f.kind==='hand'))return await hfFromClip(app,f,e);
 if(e.type==='new'||e.type==='copy'||(e.type==='turn'&&f&&f.kind==='free')){
  if(e.type!=='new')check(f&&selected,'Выберите одну позу Эмиля');
  if(e.type==='turn'&&f&&f.kind==='free'&&skGetMeta(f.node,'state').pair)throw Error('Для смены ракурса сначала снимите снаряд.');
  const g=await skPanelCopy(app,f,e);
  return {data:skPanelState({kind:'free',node:g.top},g),select:g.top,message:e.type==='turn'?'Ракурс собран в отдельной копии. Проверьте опоры и перекрытия.':'Готово. Перетащите кисть или стопу на схеме либо меняйте углы.'}
 }
 check(f&&selected&&!selected.removed,'Выберите фигуру на холсте');
 if(f.kind==='preset'&&e.type==='openCycle'){
  check(e.mov==='run'||e.mov==='walk','Выберите бег или ходьбу');
  const st=await node(e.mov==='run'?PAGES.run26:PAGES.walk26);check(st,'Не найдена анимация');
  return await gtImportMovement(app,st,{all:true,v:e.v,i:0})
 }
 if(f.kind==='motion'&&e.type==='motionCopy')return await gtImportMovement(app,selected,e);
 if(f.kind==='motion'&&e.type==='source'){
  const rec=skGetMeta(selected,'motion'),n=rec&&rec.src?await node(rec.src):null;check(n&&skId(n)==='figure','Исходная фигура не найдена');
  return {select:n,data:skPanelState(skPanelFocus(n)),message:'Выбран исходный скелет.'}
 }
 if((e.type==='turn'||e.type==='dial')&&(f.kind==='wrapped'||f.kind==='native')){
  const message=skApplyDials(f,e);return {data:skPanelState(f),message}
 }
 if((f.kind==='rope'||f.kind==='gait')&&(e.type==='turn'||e.type==='phase')){
  const newProps=e.type==='turn'?{'Ракурс':skDirs8[e.v]}:{'Фаза':skNum(e.v)};
  selected.setProperties(newProps);return {data:skPanelState(f),message:'Выбрана фаза '+comp(selected)['Фаза']+'.'}
 }
 check(f.kind==='free'&&!f.shield,'Создайте рабочую копию, чтобы сохранить исходник.');
 const g=skPoseRead(selected);
 check(g.reg.hip&&g.reg.face&&skLimbs.every(k=>g.reg[k]&&g.reg[k+'-bend']&&g.reg[k+'-tip']),'В копии отсутствует часть скелета. Скопируйте полную фигуру.');
 if(e.type==='build'){
  app.cancelled=false;
  const clip=await skMakeClip(app,g,e.opts||{},false);
  return {data:skPanelState({kind:'motion',node:clip.stage}),select:clip.stage,message:'Готово. '+clip.seq.end+' кадр. · '+Math.round(100*clip.seq.end/clip.seq.hz)/100+' с. Нажмите Play.'+(clip.warnings.length?' Проверьте радиус движения в '+clip.warnings.length+' фазах.':'')}
 }
 const before=skFrameData(g);
 let message='';
 try{
  if(e.type==='origin'){
   const rec=skGetMeta(g.top,'startPose');
   if(rec){skPutFace(g,rec.details);skRunState(g,rec.u,app)}else skEditRig(g,{type:'reset'},app);
   message='Возвращено исходное положение. Ключи сохранены.'
  }else message=skPoseStep(g,e,app);
 }catch(err){
  try{skPutFace(g,before.details);skRunState(g,before.u,app)}catch(x){}
  throw err
 }
 return {data:skPanelState(f,g),message}
}