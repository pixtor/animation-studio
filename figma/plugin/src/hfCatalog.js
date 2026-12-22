const HF_ITEM={
 3:{id:'60:148166',w:192,h:180,point:[143.4,85],space:[141,88],size:1.0,rot:0,diam:16},
 4:{id:'33:330405',w:132,h:174,point:[110,274],space:[66,97],size:.267,rot:0,diam:55},
 5:{id:'17:9349',w:132,h:174,point:[78,121],space:[66,94],size:.49,rot:-8.5,diam:57},
 6:{id:'17:9315',w:172,h:380,point:[163.1,434],space:[86,188],size:.411,rot:-8.96,diam:13.6}
};
const hfItemRefs={};
async function hfReadItemRefs(){
 for(const i of [3,4,5,6]){const n=await node(HF_ITEM[i].id);check(n&&n.type==='COMPONENT','Проверьте реквизит '+HF_PROP_NAMES[i]);hfItemRefs[i]=n}
 hfItemRefs[7]=await node('30:59115')
}
function hfProductMaster(parent,type,v,x,y){
 const def=HF_ITEM[type],src=hfItemRefs[type],front=v>=4&&v<=6,mirror=front&&(type===3||type===6),label=HF_PROP_NAMES[type];
 const m=hfMark(skComp(parent,label+' / '+HF_VIEWS[v-1],x,y,def.w,def.h),'gripMaster');
 const center=def.space.slice();if(mirror)center[0]=def.w-center[0];
 const cell=skRect(m,'За пальцами',0,0,def.w,def.h);
 const a=skAt(cell,src,label,def.space[0],def.space[1],def.size,def.rot,def.point[0],def.point[1]);
 if(type===5&&!front){
   for(const c of a.children)if(c.name!=='Корпус')c.visible=false;
   const body='#1D1D28',b=skBox(cell,'Модуль камер',44,43,17,28,'#242630',5.7);
   b.strokes=skPaint('#101017');b.strokeWeight=1.05;
   for(const y of [50.3,62.9]){
    skVector(cell,'Кольцо',hfDisk([52.5,y],5.03),skPaint('#373944'),skPaint('#0B0B12'),1.1);
    skVector(cell,'Линза',hfDisk([52.5,y],3.7),skPaint('#0A1321'));
    skVector(cell,'Блик',hfDisk([51.5,y-1.6],1.22),skPaint('#7495B4'))
   }
   skVector(cell,'Вспышка',hfDisk([65.7,52],2.54),skPaint('#DED8C7'),skPaint('#15151D'),.98)
 }
 if(mirror)a.relativeTransform=relMatrix([[-1,0,def.w],[0,1,0]],a.relativeTransform);
 hfMarkSocket(m,center,false,true);
 skSetMeta(m,'socket',{point:center,width:def.diam,part:type,v,depth:['far']});
 m.description='Хват по центру слоя «Точка хвата». Угол слоя задаёт направление предмета. '+HF_VIEWS[v-1]+'.';
 return m
}
function hfMakeProps(p){
 let y=0;
 for(const type of [1,2,3,4,5,6]){
  const list=hfAllowed(type);let x=0;
  for(const v of list){hfGripMaster(p,type,v,x,y);x+=258}
  y+=(type<=2?190:type===6?430:226)
 }
 hfDiscoverProps(p)
}