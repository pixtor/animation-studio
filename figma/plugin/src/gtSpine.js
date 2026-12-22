const skChestNames=['Поясница','Позвоночник','Грудная клетка','Шея','Воротник','Горловина'];
const skChestDims=[316,348,488,316,450,368];
function skCoatGeom(src){
 const g=jointGuide(src,/^Плечи и пояс$/);check(g.length===4,'Оси корпуса '+src.id);
 const [neck,pel,a,b]=g;
 const spine=mix2(pel,neck,.34),up=toUnit(pel,neck),band=Math.min(36,dist2(pel,neck)*.135);
 return {neck,pel,a,b,spine,band,up,anchors:[pel,spine,spine,neck,neck,neck]}
}
function skCSections(n){
 let middle=false,back=false;
 const arr=[[],[],[],[]];
 for(const c of n.children){
   if(['Голова','Плечи и пояс','Эмблема','Дальняя эмблема','Стойка спинки','Цепочка'].includes(c.name))continue;
   if(c.name==='Шея')middle=true;
   if(middle&&c.name!=='Шея'&&c.name!=='Тень под подбородком')back=true;
   const ix=['Грудь','Ключицы','Майка'].includes(c.name)?3:back?2:middle?1:0;arr[ix].push(c);
 }
 return arr
}
function skCoatCut(n,bins){
 const g=skCoatGeom(n),plane1=cPlane(g.spine,g.up,-g.band),plane2=cPlane(g.spine,g.up,g.band);
 const options=[[plane1],[cPlane(g.spine,g.up,-g.band,true),plane2],[cPlane(g.spine,g.up,g.band,true)],[],[],[]];
 const art=skCSections(n);
 const parts=[];
 for(let ix=0;ix<6;ix++){
  const group=art[ix<3?0:ix-2],name=skChestNames[ix],w=skChestDims[ix];
  if(!group.length){parts.push(null);continue}
  let source=bins[ix].children.find(k=>k.type==='COMPONENT'&&k.name===n.name);
  if(!source){
   source=skComp(bins[ix],n.name,0,0,w,w);const delta=sub2([w*.5,w*.5],g.anchors[ix]);
   for(const v of group){
    check(v.type==='VECTOR'||v.type==='GROUP','Часть '+v.name+' '+v.type);
    const raw=rawGroup(n,v);if(v.visible)skClipTree(source,raw,options[ix],delta,{pad:v.name==='Молния'?4.15:1.55});
   }
   check(source.children.length>0,'Пустой участок '+name+' '+n.name);
   skSetMeta(source,'backbone',{source:n.id,geom:g,index:ix});source.description=name+'. Поворот относительно центра рамки. '+n.name.replace('Ракурс=','').replace(', Корпус=',', ')+'.';
  }
  parts.push(source);
 }
 return {geom:g,parts}
}
function skBodySheet(page,make=false){
 let frame=skFind(page,'spineRack');if(!frame&&make){const bounds=[25200,36120,20160,3680];skSpace(page,...bounds);frame=skSection(page,'spineRack','Эмиль · Корпус и шея',...bounds,'#EEF3F9')}
 check(frame,'В макете не найден исходный блок «Корпус и шея». Проверьте раздел «Части тела».');return frame
}
function skBodyBin(page,i,make=false){
 const s=skBodySheet(page,make),tag='chest-'+i;
 let b=skFind(s,tag);
 if(!b&&make){
 b=skMark(skRect(s,'Корпус   /   '+skChestNames[i],165+3320*i,135,3080,3340,'paper',true),tag);
 skHead(b,'0'+(i+1)+'    '+skChestNames[i],i>=4?'Передние ракурсы':'5 ракурсов    ·    5 положений',37);
 for(let j=0;j<(i===5?2:i===4?3:5);j++){if(j%2===0)skBox(b,'Поле',30,250+578*j,3020,578,'tint');skText(b,skDir[j],54,518+578*j,27,'bold','ink')}
 for(const [j,l] of ['Стоит','Наклон','Бежит','Отклоняется','Сидит'].entries())skText(b,l,562+548*j,158,26,'medium','slate','center');
 if(i===5)skNotice(b,'Здесь собраны майка, ключицы и вырез олимпийки. Поверх них проходит цепочка.',60,1760,2200);if(i===4)skNotice(b,'Со спины воротник проходит перед затылком. Для этих ракурсов служит «Край воротника» из полной фигуры.',60,2230,2100);
 skLink(b,'К сборке персонажа','23:91711',48,3226,28);skLink(b,'Олимпийка','23:91714',3028,3226,28,'right')
 }
 check(b,'Нет набора '+i);return b
}
function skBodyPack(p,i){
 let m=skFind(p,'chestSet');if(m)return m;const all=p.children.filter(v=>v.type==='COMPONENT');
 check(all.length===(i===5?10:i===4?15:25),'Количество моделей спины '+i+' '+all.length);
 const arrange=(n,local)=>{const [r,k]=n.name.replace('Ракурс=','').split(', Корпус='),row=skDir.indexOf(r),col=['Стоит','Наклон','Бежит','Отклоняется','Сидит'].indexOf(k);
 check(row>=0&&col>=0,'Позиция '+n.name);n.x=(local?0:288)+548*(col+.5)-n.width/2;n.y=(local?0:250)+578*(row+.5)-n.height/2};
 all.forEach(n=>arrange(n,false));m=figma.combineAsVariants(all,p);m.name='Эмиль / Корпус / '+skChestNames[i];m.strokes=[];m.fills=[];m.clipsContent=false;
 m.resizeWithoutConstraints(2740,i===5?1156:i===4?1734:2890);m.x=288;m.y=250;for(const c of m.children)arrange(c,true);
 return skMark(m,'chestSet')
}
function skBackbone(page){
 const maps=skChestNames.map((name,i)=>refMap(skFind(skBodyBin(page,i),'chestSet')));
 return {maps,design(name){const parts=maps.map(a=>a[name]||null);check(parts[0]&&parts[1]&&parts[2]&&parts[3],'Форма корпуса '+name);
 const props=skGetMeta(parts[0],'backbone');return {parts,geom:props.geom}}}
}
function skPartsTorso(temp,src,kit,neckAngle=0,hinge=0){
 const {parts,geom:g}=kit,low=skPivot(temp,'Поясница',g.pel,310),high=skPivot(low,'Грудной отдел',inLocal(temp,low,g.spine),490);
 function add(p,i){const m=parts[i];if(!m)return;const q=inLocal(temp,p,g.anchors[i]);return skAt(p,m,skChestNames[i],q[0],q[1],1,0,m.width*.5,m.height*.5)}
 function cloneIn(p,a){if(a){const m=relMatrix(wrapInv(toParent(temp,p)),a.relativeTransform);return skClone(p,a,m)}}
 add(low,0);const spine=add(low,1);const upper=add(high,2);
 for(const t of ['Эмблема','Дальняя эмблема'])cloneIn(high,child(src,t));
 const neck=skPivot(high,'Ось шеи',inLocal(temp,high,g.neck),370);add(neck,3);
 const necklace=child(src,'Цепочка');add(high,5);if(necklace&&parts[5])cloneIn(high,necklace);
 add(high,4);
 if(necklace&&!parts[5])cloneIn(high,necklace);
 const head=cloneIn(neck,child(src,'Голова'));if(head)head.visible=false;
 const back=child(src,'Стойка спинки');if(back)cloneIn(high,back);
 if(neckAngle)rotateSelf(neck,neckAngle);if(hinge)rotateSelf(high,hinge);return {low,high,neck,spine}
}
function inLocal(root,n,p){return proj(wrapInv(toParent(root,n)),p)}