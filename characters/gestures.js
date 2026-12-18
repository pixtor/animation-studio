// Ритм жестов и реквизит. Все координаты в единицах модельного листа.
// У предметов своя точка захвата. Движение руки следует за этой точкой.
'use strict';
const Gestures=(()=>{
 const {sin,cos,PI}=Math;
 const mix=(a,b,t)=>a+(b-a)*t;
 const clamp=x=>Math.max(0,Math.min(1,x));
 const ease=t=>(t=clamp(t),t*t*(3-2*t));
 const ramp=(f,start,end)=>ease((f-start)/(end-start));
 const hold=(f,a,b,c,d)=>ramp(f,a,b)*(1-ramp(f,c,d));
 const clips={
   fingers:{
     name:'Кулак',title:'Собрать и раскрыть ладонь',hand:'left',total:64,
     summary:'Крайний палец начинает сгибаться первым. Большой ложится снаружи и первым освобождает остальные.',
     tip:'Посмотри на кисть со стороны часов. В начале и конце цикла запястье расслаблено.',
     keys:[0,14,25,39,54],labels:['Свободно','Сгиб','Кулак','Отпускает','Ладонь']
   },
   point:{
     name:'Указать',title:'Показать направление',hand:'right',total:62,
     summary:'Запястье поднимается. Указательный остаётся вытянутым, остальные пальцы собираются под ним.',
     tip:'На возврате первым смягчается кончик указательного. Кисть догоняет предплечье.',
     keys:[0,12,23,39,50],labels:['Покой','Подъём','Показывает','Сгиб','Возврат']
   },
   bag:{
     name:'Сумка',title:'Поднять сумку',hand:'right',total:82,reference:1,
     summary:'Пальцы собирают две ручки. Сначала выбирают слабину, потом отрывают сумку от пола.',
     tip:'Сумка начинает двигаться после натяжения ручек. При опускании дно касается пола раньше, чем раскрывается кисть.',
     keys:[0,14,24,39,68],labels:['Подход','Хват','Натяжение','Вес','На полу']
   },
   tube:{
     name:'Мундштук',title:'Взять мундштук',hand:'right',total:76,reference:2,
     summary:'Длинные пальцы обхватывают твёрдую часть. Большой прижимает её сверху. Шланг свисает под кистью.',
     tip:'При повороте рукоятки нижний конец шланга немного запаздывает.',
     keys:[0,13,22,40,61],labels:['Подход','Обхват','Прижим','Поворот','Возврат']
   },
   dumbbell:{
     name:'Гантель',title:'Удержать вес',hand:'left',total:84,reference:3,
     summary:'Гриф лежит в середине ладони. Сначала замыкается хват, затем поднимается предплечье.',
     tip:'Кисть и предплечье идут по одной оси. На опускании пальцы остаются на грифе до касания опоры.',
     keys:[0,14,26,43,69],labels:['К грифу','Фиксация','Подъём','Вверху','Опускание']
   }
 };
 const supports=(id,type)=>Hands.enabled(id)&&Object.hasOwn(clips,type);
 function page(id,type){
   const spec=clips[type],{keys,labels,title,summary,total}=spec;
   const ids=keys.map((_,i)=>i);
   const beats=labels.map((label,i)=>[label,summary]);
   const poseAt=f=>keys.findLastIndex(t=>t<=f);
   const choices=Object.entries(clips).map(([k,c])=>[k,c.name]);
   return {id,type,title,summary,kind:'fingers',gesture:true,spec,total,keys,beats,poseAt,ids,choices};
 }
 const reflected=(sign,[x,y])=>[x*sign,y];
 function free(id,type,f,side){
   const point=type==='point',wave=hold(f,3,22,36,56);
   const p=Hands.neutral();
   if(point){
     p.curl=[.22-.21*hold(f,8,21,36,46)+.17*hold(f,36,44,44,54),
       .28+.67*hold(f,7,18,42,55),.36+.62*hold(f,4,16,45,57)];
     p.thumb=.22+.68*hold(f,11,23,37,48);p.roll=.40*wave;
     p.bow=.14-.38*wave;p.fan=.10-.07*wave;
   }else{
     // От края ладони к указательному. Большой отпускает хват первым.
     p.curl=[0,1,2].map((c,i)=>mix(.06+.027*i,.96+.01*i,
       hold(f,10-2.7*i,23-2*i,37+2.2*i,52+1.6*i)));
     p.thumb=.07+.89*hold(f,15,26,32,44);
     p.roll=.42*hold(f,13,26,34,47);
     p.fan=.86*(1-hold(f,2,13,44,59));
     p.bow=-.13+.28*hold(f,7,21,40,58);
   }
   const k=side==='left'?1:-1;
   const band=PI+k*(point?-.16+.54*wave:-.08+.16*wave);
   const angle=band+k*(point?.27*hold(f,8,24,39,50):.095*sin(f*PI/32)*wave);
   const wrist=[k*(point?-6+16*wave:7*wave),point?51-26*wave:48-13*wave];
   const pHand=Hands.create(id,side,p,{angle,band,wrist});
   return {id,type,f,side,hand:pHand,wrist,angle,band,tips:Hands.markers(pHand)};
 }

 function sample(id,type,frame,side=clips[type].hand){
   const spec=clips[type],f=((frame%spec.total)+spec.total)%spec.total;
   return spec.reference?GripArt.sample(id,type,f,side):free(id,type,f,side);
 }
 function record(q,point){
   const round=x=>+x.toFixed(5);
   const {wrist,angle,band,hand:p}=q;
   const hand={angle:round(angle),forearm:round(band),curl:[p.thumb,...p.curl].map(round),tips:q.tips.map(point)};
   if(p.watch)hand.watchYaw=round(p.watchYaw);
   const data={[q.side]:{wrist:point(wrist),hand}};
   if(q.anchor)data.prop={anchor:point(reflected(q.sign,q.anchor)),angle:round(q.sign*q.tilt),
     locked:q.pressure>=.999};
   return data;
 }
 const ink='#120f15';
 const stroke=(g,d,w,c=ink)=>Hands.path(g,d,null,c,w);
 const ellipse=(g,x,y,w,h,body,edge=ink,weight=2)=>{
   g.beginPath();g.ellipse(x,y,w,h,0,0,2*PI);
   g.fillStyle=body;g.fill();
   if(edge){g.strokeStyle=edge;g.lineWidth=weight;g.stroke()}
 };
 function guides(g,tips,wrist,root){
   for(const tip of tips){
     const path=new Path2D();path.moveTo(...wrist);path.lineTo(...tip);
     stroke(g,path,.8,'#fff7ddbd');
     ellipse(g,...tip,2.1,2.1,'#e28a29','#fff',.9);
   }
   ellipse(g,...wrist,2.6,2.6,'#176e7a','#fff',1.1);
   if(root)ellipse(g,...root,2.7,2.7,'#2064b5','#fff',1.1);
 }
 function layout(type,w,h){
   if(clips[type].reference)return GripArt.layout(type,w,h);
   const scale=Math.min(w/186,h/189),y=4;
   return {w,h,ox:w/2,oy:h/2+y*scale,scale};
 }
 function draw(g,q,scene,guide=false){
   const {ox,oy,scale}=scene,p=q.hand;
   g.save();g.translate(ox,oy);g.scale(scale,scale);
   g.lineJoin='round';g.lineCap='round';
   const length=Math.hypot(scene.w,scene.h)/scale+160;
   if(q.anchor){
     g.save();g.scale(q.sign,1);
     GripArt.draw(g,q,length);
     g.restore();
   }else{
     Hands.sleeve(g,p,length);Hands.draw(g,p);Hands.band(g,p);
   }
   if(guide)guides(g,q.tips,q.wrist,q.anchor&&reflected(q.sign,q.anchor));
   g.restore();
 }
 // Одинаковая крупность для обоих запястий. Меняется только камера просмотра.
 function inspect(g,q,view,guide=false,cam=Angles.camera(view)){
   const {width:w,height:h}=g.canvas;
   const projected=Angles.active(view)?Angles.project(q,cam):q;
   const stacked=h>w*1.13;
   const width=stacked?w:w/2,height=stacked?h/2:h;
   const scale=Math.min(width/232,height/245);
   g.save();
   for(const [i,j] of [...projected.joints].reverse().entries()){
     const p=Hands.pose(q,j,view);
     p.wrist=[0,0];p.scale=1;
     g.save();g.translate(stacked?0:i*width,stacked?i*height:0);
     g.beginPath();g.rect(0,0,width,height);g.clip();
     g.fillStyle=i?'#f4f3ec':'#f1f5f4';g.fillRect(0,0,width,height);
     g.save();g.translate(width*.5,height*.5);g.scale(scale,scale);
     Hands.sleeve(g,p,Math.hypot(width,height)/scale);Hands.draw(g,p);Hands.band(g,p);
     if(guide)guides(g,Hands.markers(p),p.wrist);
     g.restore();
     const size=Math.max(11,Math.min(width/12,height/10,15*(globalThis.devicePixelRatio||1)));
     g.font='600 '+size+'px Segoe UI, sans-serif';g.textAlign='center';g.textBaseline='middle';
     const label=i?'Правая':'Левая',sw=g.measureText(label).width+size*1.6;
     g.fillStyle='#fffe';g.beginPath();g.roundRect((width-sw)/2,height-size*2.7,sw,size*1.9,size);g.fill();
     g.fillStyle='#333730';g.fillText(label,width/2,height-size*1.8);
     g.restore();
   }
   g.restore();
 }
 return {clips,supports,page,sample,record,layout,draw,inspect};
})();
