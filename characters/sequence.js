// Покадровый экспорт без сервера. PNG уже сжаты, их можно положить в ZIP
// без повторного сжатия. В памяти одновременно хранится только один холст.
'use strict';
const Sequence=(()=>{
 const utf8=new TextEncoder();
 const checksumTable=Uint32Array.from({length:256},(_,i)=>{
   for(let b=0;b<8;b++)i=(i>>>1)^((i&1)?0xedb88320:0);
   return i;
 });
 function crc32(bytes){
   let value=-1;
   for(let i=0;i<bytes.length;i++)value=(value>>>8)^checksumTable[(value^bytes[i])&255];
   return (value^-1)>>>0;
 }
 function archive(){
   const data=[],directory=[];
   let offset=0;
   const now=new Date();
   const day=(now.getFullYear()-1980)<<9|(now.getMonth()+1)<<5|now.getDate();
   const time=now.getHours()<<11|now.getMinutes()<<5|now.getSeconds()>>1;
   function add(name,body){
     const key=utf8.encode(name),bytes=typeof body==='string'?utf8.encode(body):body;
     const check=crc32(bytes);
     function header(central){
       const base=central?46:30,buf=new Uint8Array(base+key.length);
       const view=new DataView(buf.buffer);
       const word=(i,v)=>view.setUint16(i,v,true),long=(i,v)=>view.setUint32(i,v,true);
       long(0,central?0x02014b50:0x04034b50);
       if(central){word(4,20);long(42,offset)}
       const n=central?6:4;
       word(n,20);word(n+2,0x800);
       word(n+6,time);word(n+8,day);long(n+10,check);
       long(n+14,bytes.length);long(n+18,bytes.length);word(n+22,key.length);
       buf.set(key,base);return buf;
     }
     const local=header(false);
     directory.push(header(true));data.push(local,bytes);
     offset+=local.length+bytes.length;
   }
   function close(){
     const end=new DataView(new ArrayBuffer(22));
     end.setUint32(0,0x06054b50,true);
     for(const i of [8,10])end.setUint16(i,directory.length,true);
     end.setUint32(12,directory.reduce((n,b)=>n+b.length,0),true);
     end.setUint32(16,offset,true);
     return new Blob([...data,...directory,end],{type:'application/zip'});
   }
   return {add,close};
 }

 async function image(key){
   const [mime,bytes]=(window.SLONYATA||window.SLONYATA_PROFILES)[key];
   const img=new Image();
   img.src='data:'+mime+';base64,'+bytes;
   await img.decode();return img;
 }
 async function png(canvas){
   const blob=await new Promise(r=>canvas.toBlob(r,'image/png'));
   if(!blob)throw new Error('Не удалось записать кадр');
   return new Uint8Array(await blob.arrayBuffer());
 }
 const round=n=>Math.round(n*1000)/1000;
 function track([model,offset],scene){
   const q=model;
   let {ox,oy,scale,cam}=scene;
   if(q.combo){
     ({ox,oy}=Combo.camera(scene,q.frame));
     model=Combo.project(q);
   }
   if(cam){model=Angles.project(model,cam);offset=0}
   const point=([x,y])=>[round(ox+(x+offset)*scale),round(oy+y*scale)];
   if(q.hand)return Gestures.record(q,point);
   const result={hip:point(model.hip)};
   if(q.combo){
     result.camera=[round(ox),round(oy)];
     result.prop={anchor:point(Combo.anchor(model)),locked:q.locked};
     const {mood,form,words,blink,down,look,expression,effort,shut,smile,puff,surprise,watch,reading}=q.face;
     result.face={mood,expression,form,words,blink,down,look,effort,shut,smile,puff,surprise,watch,reading};
   }
   if(cam)result.floorY=point(model.ground)[1];
   for(const j of model.joints){
     result[j.near?'left':'right']={
       planted:j.f.planted,heel:point(j.f.heel),toe:point(j.f.toe),
       ...(cam?{hip:point(j.root),support:j.f.planted?point(j.f.point):null}:{}),
       knee:point(j.leg),ankle:point(j.f.ankle),shoulder:point(j.shoulder),
       elbow:point(j.elbow),wrist:point(j.wrist),
       ...(Hands.enabled(q.id)?{hand:Hands.mark(Hands.pose(q,j,model.v),point)}:{})
     };
   }
   return result;
 }
 async function make(session,{world='',portrait=false,progress=()=>{},signal}={}){
   const {id,type,page:p}=session;
   const view=p.combo?'quarter':Angles.supports(session)&&Angles.active(session.view)?session.view:'profile';
   const extra=Angles.active(view);
   if(!hasLayers(p))throw new Error('Нужна анимация с отдельным слоем');
   if(!p.pass)world='';
   const [profile,place]=await Promise.all([
     p.gesture?null:image(Angles.model(id,view)),world?image('../locations/'+world+'.png'):null
   ]);
   signal?.throwIfAborted();
   const [w,h]=portrait?[1080,1920]:[1920,1080];
   const scene=Stage.layout(session,w,h,place,world);
   const cv=document.createElement('canvas');
   cv.width=w;cv.height=h;
   const g=cv.getContext('2d');
   const zip=archive(),frames=[];
   try{
     Stage.background(g,session,scene,place,world);
     zip.add('background.png',await png(cv));
     for(let f=0;f<p.total;f++){
       signal?.throwIfAborted();
       const pose=Stage.pose(id,p,f);
       g.clearRect(0,0,w,h);
       Stage.paint(g,pose,profile,scene);
       const file='frames/'+id+'_'+String(f+1).padStart(4,'0')+'.png';
       zip.add(file,await png(cv));
       frames.push({file,...track(pose,scene)});
       progress(f+1,p.total);
     }
     signal?.throwIfAborted();
     const [translate,dy]=Angles.delta(view,p.gait&&!p.pass?p.stride*scene.scale/p.tempo:0);
     const handData=Hands.enabled(id)?{
       fingerOrder:['thumb','index','middle','outer'],
     handUnits:'angles in radians, curl from 0 to 1, tips in pixels. watchYaw gives case rotation around the wrist, 0 faces the viewer, pi faces away',
       ...(p.gesture?{side:p.side||p.spec.hand}:{})
     }:{};
     zip.add('motion.json',JSON.stringify({
       character:id,motion:type,fps:30,width:w,height:h,...(p.gesture?{}:{floor:round(scene.oy)}),...handData,
       world,background:'background.png',count:p.total,offsetPerFrame:translate,
       ...(p.combo?{view,variant:p.variant,seatHands:p.seatHands,scale:scene.scale,cameraUnits:'projected world origin in px',
         speech:FaceTrack.preset(id,'speech').beats.map(b=>b[0]),acting:FaceTrack.preset(id,'acting').beats.map(b=>b[0])}:extra?{view,offsetYPerFrame:dy,floorReference:'center of track, see frames[].floorY'}:{}),
       positions:'px from top left, +x right, +y down',frames
     }));
     const instruction=extra&&!p.pass&&!p.combo?
       'Для перемещения сдвигай слой за один кадр по X на '+round(translate)+' и по Y на '+round(dy)+' пикс. Точные значения в motion.json в полях offsetPerFrame и offsetYPerFrame.':translate?
       'Цикл на месте. Для движения влево сдвигай слой на '+round(-translate)+' пикс. за кадр. Точное значение со знаком есть в motion.json в поле offsetPerFrame.':
       'Перемещение уже записано в кадрах. Совмести левый верхний угол обоих слоёв и оставь масштаб одинаковым.';
     zip.add('README.txt','Слонята · '+cast[id].name+' · '+p.title+(extra?' · '+Angles.label(view):'')+'\r\n'+
       w+' × '+h+' · '+p.total+' кадр. · 30 к/с\r\n\r\n'+
       'Положи background.png на нижнюю дорожку. Импортируй PNG из frames как одну последовательность с прозрачностью поверх фона.\r\n'+
       instruction+'\r\n\r\nВ motion.json координаты указаны в пикселях от левого верхнего угла. Left и right относятся к самому герою.'+
       (p.gesture?'':' Поле planted отмечает опору стопы.')+
       (Hands.enabled(id)?' Порядок пальцев в tips и curl задан в fingerOrder.':'')+
       (p.combo?' Камера уже следует за героем. Скамейка и сумка нарисованы на слое с Эмилем. Поля face.form и face.expression ссылаются на speech и acting с нуля. Текст пробы хранится в face.words.':'')+'\r\n');
     const blob=zip.close();
     return {blob,name:id+'_'+type+'_'+(p.combo?p.variant+'_'+p.seatHands+'_':'')+(p.gesture?(p.side||p.spec.hand)+'_':extra?view+'_':'')+w+'x'+h+'_30fps.zip',count:p.total};
   }finally{cv.width=cv.height=1}
 }
 return {image,make,track};
})();
