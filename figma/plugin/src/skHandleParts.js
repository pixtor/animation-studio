const skGripVer=['Торец','Почти спереди','Сбоку','Почти сзади','С тыла'];
const skHandlePivot=[76,22];const skCapEnds=[[2,0],[53,0],[67,0],[53,0],[1,0]];
function skRim(p,tag,x,y,w,h,body,stroke='#0D1323',sw=2.3){
 const n=figma.createEllipse();p.appendChild(n);n.name=tag;n.resize(w*2,h*2);n.x=x-w;n.y=y-h;n.fills=skPaint(body);if(stroke){n.strokes=skPaint(stroke);n.strokeWeight=sw;n.strokeAlign='CENTER'}return n
}
function skHandleSection(page,make=true){
 const room=skStudio(page),key='rope-handles';let card=skFind(room,key);
 if(!card&&make){card=skMark(skRect(room,'Скакалка / Рукоятки',4200,4650,2200,894,'paper',true),key);skHead(card,'Скакалка   /   Рукоятки','Под жест «Гриф»',37)}
 return card
}
function skHandleDraw(s,a){
 const h=skHandlePivot[0],y=skHandlePivot[1],ink='#0D172C',rubber='#23535C',lit='#39959B',cap='#FF891D',edge='#FFCD78';
 if(a===0||a===4){
  skRim(s,'Вставка',h,y,12.1,12.1,ink,ink,2.1);
  skRim(s,'Обод',h,y,9.3,9.3,cap,ink,1.7);
  skRim(s,'Подшипник',h,y,6.35,6.35,rubber,ink,1.9);
  if(a===0)skRim(s,'Крепление шнура',h+1,y,3.8,3.8,edge,ink,1.4);
  else skRim(s,'Заглушка',h,y,2.8,2.8,lit,null);
  skRim(s,'Блик',h-3.1,y-6,1.85,1.12,'#FFF1C9',null);return
 }
 const L=skCapEnds[a][0],x0=h-L+9,x1=h+L-7,m=a===2?2.45:5.25;
 const b=skBox(s,'Нескользящий грип',x0,y-9.15,x1-x0,18.3,rubber,6.7);b.strokes=skPaint(ink);b.strokeWeight=2.55;b.strokeAlign='CENTER';
 skBox(s,'Свет на рукоятке',x0+2.7,y-7,x1-x0-7.5,4.7,lit,2.2);skBox(s,'Тень на рукоятке',x0+3,y+3,x1-x0-7,4.4,'#173448',1.8);
 for(let i=0;i<4;i++){const x=x0+11+i*5.2;skJointCurve(s,'Насечка','M '+r(x)+' '+(y-7)+' l 0 14'.replace('l 0 14','L '+r(x)+' '+(y+7)),ink,1.25,.78)}
 for(const x of [x0+3,x1-15]){
  const n=skBox(s,'Оранжевая вставка',x,y-9.8,7.3,19.6,cap,1.6);n.strokes=skPaint(ink);n.strokeWeight=1.85;
  skBox(s,'Блик на вставке',x+1.3,y-7.7,4.7,3.4,edge,1)
 }
 skRim(s,'Заглушка',x0,y,a===3?m:2.5,10.8,rubber,ink,2.1);
 skRim(s,'Торец',x1,y,a===1?m:3,9.45,ink,ink,2.3);
 const q=skBox(s,'Замок',x1-1,y-4.9,8.5,9.8,'#DEE7DA',2.4);q.strokes=skPaint(ink);q.strokeWeight=1.7;
 skRim(s,'Шарнир',x1+6.6,y,4.3,4.3,cap,ink,1.75)
}
function skHandleSet(page,make=true){
 const card=skHandleSection(page,make);if(!card)return null;
 let m=skFind(card,'handles');
 if(!m&&make){
 const arr=[];
 for(let i=0;i<5;i++){
  const n=skComp(card,'Вид='+skGripVer[i],149+421*i,620,152,44);
  skHandleDraw(n,i);skMark(n,'knob-'+i);arr.push(n)
 }
 m=figma.combineAsVariants(arr,card);m.name='Эмиль / Скакалка / Рукоятка';m.resizeWithoutConstraints(2105,135);m.x=49;m.y=603;m.strokes=[];m.fills=[];
 for(const [i,t] of arr.entries()){
   t.x=421*i+134.5;t.y=44.5;const x=259.5+421*i;
   skBox(card,'Образец',50+421*i,169,412,295,i%2?'ice':'tint',2);skAt(card,t,skGripVer[i],x,300,2.55,0,76,22);
   skText(card,skGripVer[i],x,495,24,'bold','ink','center')
 }
 skMark(m,'handles');skText(card,'Точка выхода шнура закреплена на конце ручки. Кисти и часы остаются вложенными экземплярами.',54,789,23,'base','slate')
 }
 return {card,m,parts:skGripVer.map((v,i)=>skFind(m,'knob-'+i))}
}