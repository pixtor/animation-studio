function skTimeline(frame,sec){
 const ref=frame.timelines[0];check(ref,'Создайте сцену в верхней рамке');
 if(Math.abs(ref.duration-sec)>.0005)frame.setTimelineDuration(ref.id,sec);
 return frame.timelines[0]
}
function skLoopOrder(n,reps,blink=true){
 const order=[],unique=[],key=new Map();
 for(let j=0;j<reps;j++)for(let f=0;f<n;f++){
  const mode=blink&&j===2&&f>=6&&f<=8?(f===7?'Закрыты':'Прикрыты'):'';
  const id=f+' '+mode;
  if(!key.has(id)){key.set(id,unique.length);unique.push({phase:f,mode})}
  order.push([j*n+f,key.get(id)])
 }
 return {order,unique,end:reps*n,hz:30}
}
function skWindowProps(p,flags,eye='',show=false,points=false,shadow=true){
 let obj={};if(show)obj[flags.wires]=true;if(points)obj[flags.pins]=true;if(!shadow)obj[flags.shadow]=false;
 if(Object.keys(obj).length)p.setProperties(obj);
 if(eye){
 const n=p.findOne(x=>x.type==='INSTANCE'&&x.name==='Глаза'&&x.visible&&x.componentProperties['Взгляд']);
 if(n)n.setProperties({'Взгляд':eye})
 }
 return p
}
function skProgressLine(stage,x,y,w,n=18,small=false){
 const step=w/n,fs=small?16:27;
 const line=skRect(stage,'Фазы оборота',x,y,w,small?63:120);
 for(let j=0;j<n;j++){
  const tag=skNum(j+1),pad=small?2:5;
  skBox(line,'Позиция '+tag,j*step+pad,0,step-pad*2,small?4:8,'line',small?2:4);
  skText(line,tag,step*(j+.5),small?16:24,fs,'medium','slate','center')
 }
 return {step,x,y,small}
}
function skCursor(layer,data,ix){
 const {step,x,y,small}=data,p=small?2:5;
 skBox(layer,'Сейчас · '+skNum(ix+1),x+ix*step+p,y,step-2*p,small?4:8,'nav',small?2:4);
 skText(layer,skNum(ix+1),x+(ix+.5)*step,y+(small?16:24),small?16:27,'bold','nav','center')
}
function skBreakdown(st){
 const w=st.width;
 const x=[53,1040,2302],cw=[977,1252,w-2355],coords=[.5,.57,.566],col=[];
 for(let i=0;i<3;i++){
   const offX=x[i]+cw[i]*coords[i],y0=241,sc=1.011;
   const cell=skRect(st,skTitle(i),x[i],174,cw[i],1450,i===1?'ice':'tint',true);
   skText(cell,skNum(i+1),32,29,30,'bold','nav');
   skBox(cell,'Уровень пола',52,y0-174+sc*1207,cw[i]-104,2.4,'sep');
   skText(cell,skTitle(i),cw[i]/2,1344,35,'bold','ink','center');
   col.push({x:offX,y:y0,sc})
 }
 const rail=skProgressLine(st,60,1722,w-120);
 skText(st,'Выберите эту рамку и нажмите Play. Одна фаза длится 1/30 секунды.',60,1847,27,'base','slate');
 return {col,rail}
}
function skBigStage(scene,frame,v,pose,flags,u,skeleton=false){
 const {x,y,sc}=scene.col[v];
 const a=skAt(frame,pose,skTitle(v),x,y,sc,0,780,0);
 skWindowProps(a,flags,u.mode,skeleton,false);return a
}
function skSmallLayout(st){
 skBox(st,'Акцент',42,38,7,43,'orange');
 skText(st,'Скакалка',64,35,34,'bold','ink');skText(st,'Опора, хват и траектория шнура',1219,45,19,'base','slate','right');
 skBox(st,'Разделитель',42,108,1176,2,'line');
 const cfgs=[
 {x:42,y:139,w:612,h:616,scale:.465,ox:355,oy:12,ax:780,ay:0,v:1,sk:true,cont:false,shadow:true,name:'Фигура'},
 {x:664,y:139,w:554,h:304,scale:1.04,ox:277,oy:160,ax:695,ay:691,v:1,sk:false,cont:false,shadow:false,name:'Хват'},
 {x:664,y:453,w:554,h:302,scale:1.18,ox:277,oy:198,ax:755,ay:1142,v:2,sk:false,cont:false,shadow:true,name:'Стопы'}];
 for(const [i,t] of cfgs.entries()){
  const b=skRect(st,t.name,t.x,t.y,t.w,t.h,i===0?'ice':'tint',true);
  if(i===2)skBox(b,'Пол',20,t.oy+(1207-t.ay)*t.scale,t.w-40,1.3,'sep');
  if(i===0)skBox(b,'Пол',20,t.oy+1207*t.scale,t.w-40,1.3,'sep')
 }
 const rail=skProgressLine(st,43,786,1174,18,true);return {cfgs,rail}
}
function skSmallLayer(scene,frame,set,flags,u){
 for(const t of scene.cfgs){
  const cell=skRect(frame,t.name,t.x,t.y,t.w,t.h,null,true);
  const a=skAt(cell,skPhasesPick(set,t.v,u.phase),'Эмиль · '+t.name.toLowerCase(),t.ox,t.oy,t.scale,0,t.ax,t.ay);
  skWindowProps(a,flags,u.mode,t.sk,t.cont,t.shadow)
 }
}
function skRunChecks(stage,layers,seq){
 let max=0,keys=0,bad=[];
 const cache=layers.map(n=>n.manualKeyframeTracks.OPACITY.keyframes.map((t,i)=>{keys++;if(i>0&&(!t.easing||t.easing.type!=='HOLD'))bad.push([n.id,i,'transition']);return [t.timelinePosition,t.value.value]}));
 function read(f,t){let last=f[0][1];for(const k of f){if(k[0]>t+.00034)break;last=k[1]}return last}
 const samples=[];
 for(let it=0;it<seq.end*4;it++){
  const at=it*.25;const idx=seq.order.filter(a=>a[0]<=at).pop()[1],list=[];
  for(const [j,l] of cache.entries())if(read(l,at/seq.hz)>.5)list.push(j);
  if(list.length!==1||list[0]!==idx)bad.push([at,idx,list]);if(it%4===0)samples.push(list[0])
 }
 return {id:stage.id,name:stage.name,duration:stage.timelines[0].duration,tests:seq.end*4,keys,problems:bad,samples}
}
async function skPreviewShow(st,layers,seq,files,shots,title='demo',sz=1450){
 const copy=st.clone();
 try{
  const c=layers.map(a=>skFind(copy,skId(a)));for(const [i,f] of shots.entries()){
    for(const [j,l] of c.entries()){const delta=heldTime(layers[j],(f+.10)/seq.hz);if(l.opacity!==delta)l.opacity=delta}
    await shot(files,copy,title+f,sz)
  }
 }finally{copy.remove()}
}
async function skSkipPlay(page,set,flags,small,info,files){
 const key=small?'rope-close':'rope-even',parent=small?await node('60:409816'):skStudio(page);
 let stage=skFind(parent,key);const seq=skLoopOrder(18,5,!small),layers=[];
 if(!stage){
  if(small)check(!parent.children.some(a=>a.x>2750&&a.y>2070),'На листе движения занята последняя ячейка');
  stage=small?skRect(parent,'09 · Скакалка · опора и хват',2860,2120,1260,890,'paper',true):skRect(parent,'Скакалка  /  Три ракурса · Play',4200,136,3910,1960,'paper',true);
  try{
   if(!small)skHead(stage,'Скакалка   /   Три ракурса','5 оборотов     ·     100 оборотов в минуту     ·     3 секунды',45);
   const layout=small?skSmallLayout(stage):skBreakdown(stage);
   if(small){skLink(stage,'Настройки скакалки',set.id,1215,844,16,'right');skText(stage,'Три плана синхронизированы.',44,843,16,'base','slate')}
   else skLink(stage,'Все фазы в восьми ракурсах',set.id,3844,1846,27,'right');
   const tl=skTimeline(stage,seq.end/seq.hz);
   for(const [i,u] of seq.unique.entries()){
    const layer=skMark(skRect(stage,'Фаза '+skNum(u.phase+1)+(u.mode?' · моргание':''),0,0,stage.width,stage.height),'cell-'+i);
    if(small)skSmallLayer(layout,layer,set,flags,u);
    else for(const v of [0,1,2])skBigStage(layout,layer,v,skPhasesPick(set,v,u.phase),flags,u);
    skCursor(layer,layout.rail,u.phase);
    atTimes(layer,i,seq.order,seq.hz);layers.push(layer);if(i%3===0){skProgress('Монтаж · '+skNum(i+1));await new Promise(ok=>setTimeout(ok,26))}
   }
   skSetMeta(stage,'motion',{type:'rope',seq,small});skMark(stage,key);if(small)stampTm(stage,'stage8')
  }catch(e){if(!stage.removed)stage.remove();throw e}
 }else for(let i=0;i<seq.unique.length;i++)layers.push(skFind(stage,'cell-'+i));
 const audit=skRunChecks(stage,layers,seq);info.audit.push(audit);
 await skPreviewShow(stage,layers,seq,files,small?[0,5,8,13]:[0,2,5,8,13,17,43],small?'detail':'demo',small?1120:1450);
 return stage
}