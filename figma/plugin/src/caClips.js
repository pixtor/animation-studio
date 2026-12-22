async function caSlot(app,id,w,h){
 const pg=caPageKey(id)===CA_MAIN?app.page:await node(CA_TWO);
 if(pg.type==='PAGE')await pg.loadAsync();
 const ref=pg.children.find(t=>skId(t)==='caWorkspace');
 let room=app.caTemp||ref;
 if(!room){
  const first=pg.id===CA_MAIN;
  let x=first?-10840:31800,y=first?-16480:50;
  for(let i=0;i<60&&pg.children.some(n=>n.visible&&n.x+n.width>x-120&&n.x<x+10300&&n.y+n.height>y-80&&n.y<y+4020);i++)x+=first?-10400:10400;
  room=skSection(pg,'caWorkspace','Мои сборки и дубли',x,y,10240,3900,'#E7EFF6')
 }
 const cellX=Math.max(1010,w+128),cols=Math.max(1,Math.floor((room.width-140)/cellX));
 let y=152;
 for(let line=0;line<100;line++){
  const busy=room.children.filter(n=>n.y+n.height>y-96&&n.y<y+h+96);
  for(let i=0;i<cols;i++){
   const x=94+i*cellX+(cellX-w)*.5;
   if(busy.some(n=>n.x+n.width>x-86&&n.x<x+w+86))continue;
   if(y+h+130>room.height){
     const height=Math.ceil(y+h+130);
     check(height<92000&&!room.parent.children.some(t=>t.visible&&t.id!==room.id&&t.x+t.width>room.x&&t.x<room.x+room.width&&t.y<room.y+height&&t.y+t.height>room.y+room.height),'Освободите место под разделом «Мои сборки и дубли».');
     room.resizeWithoutConstraints(room.width,height)
   }
   return {room,x,y,no:room.children.length+1}
  }
  y=Math.max(y+80,Math.min(...busy.map(n=>n.y+n.height+122)))
 }
 throw Error('Нет места для новой позы.')
}
function caBind(stage,layers,seq,src,marks=[],extra={}){
 check(layers.length>1&&seq.order.length>1,'Укажите несколько разных ключей');
 skTimeline(stage,seq.end/seq.hz);
 for(const [i,n]of layers.entries())atTimes(n,i,seq.order,seq.hz);
 const audit=skRunChecks(stage,layers,seq);
 check(!audit.problems.length,'Проверьте смену фаз на шкале времени.');
 hdMark(stage,'movie');
 const clip={type:'cast26',src:src||'',seq,...extra};
 skSetMeta(stage,'motion',clip);
 if(marks[0])caPut(stage,{rec:marks[0],marks,guard:true,base:stage.id,clip});
 return audit
}
async function caOutput(app,n,d,opt={}){
 const marks=d.marks,rec=marks[0];check(marks.length>=2,'Нужно минимум два ключа.');
 const {seq,frames}=caTrack(marks,opt),name=caRole(rec.actor).title;
 const w=rec.u?1180:640,h=rec.u?1210:568;
 const {room,x,y,no}=await caSlot(app,rec.actor,w,h);
 const stage=skRect(room,name+' · Дубль '+skNum(no)+' · Play',x,y,w,h,opt.transparent?null:'paper',false);
 try{
  app.cancelled=false;skTimeline(stage,seq.end/seq.hz);
  const a=[];
  for(const [i,state]of frames.entries()){
   if(app.cancelled)throw Error('Сборка остановлена. Ключи сохранены.');
   const phase=hfTrack(stage,i);a.push(phase);
   const item=caPaint(phase,state,true);
   if(rec.u){item.x=(w-854)*.5;item.y=(h-1012)*.5}
   else{item.rescale(2);item.relativeTransform=spinM(mul2(HD_P,2),state.q.roll,mul2(CA_ROOT,2))}
   if(i%4===0){feedback('Сборка движения · '+(i+1)+' из '+frames.length);await new Promise(ok=>setTimeout(ok,18))}
  }
  caBind(stage,a,seq,n.id,marks);
  return caResult(stage,'Дубль собран. Нажмите Play.')
 }catch(err){if(!stage.removed)stage.remove();throw err}
}
function caResult(n,message='',select=true){
 const f=skPanelFocus(n);check(f,'Не найден исходный скелет.');
 return {select:select?n:null,data:skPanelState(f),message}
}
async function caCreate(app,rec,marks=[],message='Рабочая копия готова.'){
 const [w,h]=rec.u?CA_FORM:CA_FRAME;
 const {room,x,y,no}=await caSlot(app,rec.actor,w,h);
 const t=caWidget(room,skCopyData(rec),skCopyData(marks));
 t.name=caRole(rec.actor).title+' · '+(rec.u?rec.label:'Голова')+' · '+skNum(no);t.x=x;t.y=y;
 return caResult(t,message)
}
function caListEdit(d,e){
 const list=d.marks,i=e.idx,op=e.action;
 if(op==='save'){
  check(list.length<48,'Заполнены 48 ключей. Начните новый дубль.');
  list.push(skCopyData(d.rec));return 'Ключ '+list.length+' добавлен.'
 }
 skAssertKey(i,list);
 if(op==='restore'){d.rec=skCopyData(list[i]);return 'Выбран ключ '+(i+1)+'.'}
 if(op==='replace')list[i]=skCopyData(d.rec);
 else if(op==='drop')list.splice(i,1);
 else if(op==='shift'){const j=i+(e.dir===1?1:-1);skAssertKey(j,list);list.splice(j,0,list.splice(i,1)[0])}
 else if(op==='timing')list[i].len=clamp2(Math.round(e.v)||1,1,96);
 else throw Error('Нет такого действия с ключом');
 return 'Ключи обновлены.'
}