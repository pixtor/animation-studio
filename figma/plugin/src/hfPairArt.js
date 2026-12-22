const HF_PAIRS={bar:{name:'Штанга',span:154,y:577,upper:472},rail:{name:'Турник',span:182,y:36,upper:-193}};
let hfDual={};
function hfPairIndex(board){
 for(const p of board.findAllWithCriteria({types:['COMPONENT']})){
  const tag=hfTag(p);if(!tag.startsWith('double-'))continue;
  const type=tag.slice(7);if(HF_PAIRS[type])hfDual[type]=p
 }
}
function hfPairSlots(type){
 const m=hfDual[type],q=HF_PAIRS[type];
 if(!m||m.removed)return [[427-q.span,90],[427+q.span,90]];
 const pts=['ra','la'].map((k,i)=>{const a=hfFind(m,'slot-'+k);return a?proj(a.relativeTransform,[a.width/2,a.height/2]):[427+(i?1:-1)*q.span,90]});
 return pts
}
function hfRodObjects(p){
 const ink='#0D1020',soft='#353B4C',rim='#181C2B';
 function part(n,d,c,s='',w=0){return skVector(p,n,d,skPaint(c),s?skPaint(s):[],w)}
 function plate(n,x,r,w1,hue,light,back){
  const u=x+w1;
  const d='M '+hfX([x,90-r])+' L '+hfX([u,90-r])+' C '+[[u+16,90-r],[u+18,90+r],[u,90+r]].map(hfX).join(' ')+' L '+hfX([x,90+r])+' C '+[[x-15,90+r],[x-15,90-r],[x,90-r]].map(hfX).join(' ')+' Z';
  part(n+' · обод',d,hue,ink,2.95);
  part(n+' · низ','M '+hfX([x-6,90+r-12])+' C '+[[x-5,90+r-8],[u-3,90+r-7],[u+4,90+r-15]].map(hfX).join(' ')+' L '+hfX([u,90+r-1.6])+' L '+hfX([x,90+r-1.6])+' Q '+hfX([x-3,90+r-1.5])+' '+hfX([x-6,90+r-12])+' Z',rim);
  part(n+' · отражение',hfLine([[x-1,90-r+5],[u+1,90-r+5],[u,90-r+9],[x-4,90-r+9]]),light);
  const a=HF_UNIT.map(d=>[u+11*d[0],90+(r-.7)*d[1]]);
  part(n+' · торец',hfSmooth(a),back,ink,2.45);
  skVector(p,n+' · внутренняя фаска',hfSmooth(HF_UNIT.map(d=>[u+7.5*d[0],90+(r-9)*d[1]])),[],skPaint(soft),1.5)
 }
 function box(n,x,y,w,h,col,rad,st=0){const t=skBox(p,n,x,y,w,h,col,rad);if(st){t.strokes=skPaint(ink);t.strokeWeight=st;t.strokeAlign='CENTER'}return t}
 box('Гриф · сталь',13,79.7,828,20.6,'#626778',8.4,2.9);
 box('Нижняя грань',16,92,822,6.6,'#45495D',3.3);
 box('Блик',19,83,816,2.55,'#9BA3B2',1.25);
 function end(mir){
  const at=p.children.length;
  box('Насечка',194,80.8,150,18.3,'#4E5667',3.2);
  let d='';for(let j=0;j<20;j++){const v=195+j*7.4;d+=' M '+v+' 94 L '+(v+6)+' 84'}
  skVector(p,'Рельеф',d,[],skPaint('#6C7383'),1.8);
  box('Метка хвата',218,80.7,5,18.7,'#C6CAD2',1);
  box('Центровка',326,80.7,4.2,18.7,'#B3BAC5',1);
  box('Резьба',9,74,83,32,'#484E60',6,2.7);box('Торец рукояти',11,76,6,28,'#242A3B',3);box('Свет на втулке',20,78.5,60,4,'#757D8F',2);
  plate('Большой диск',63,77,26,'#333A50','#5B647A','#24293B');
  plate('Внутренний диск',99,62,18,'#444D64','#6D778C','#272D42');
  box('Стопор',123,68.4,19,43.2,'#303749',3.4,2.6);
  box('Оранжевая муфта',127.8,70.1,8.5,39.8,'#FC8019',2);
  box('Свет на муфте',129,72.7,6,4.2,'#FEB258',1.6);
  box('Зажим',30,65,21,50,'#2C3245',5.2,2.6);
  box('Полоса на зажиме',39,67,6,46,'#F67D12',1.3);
  if(mir)for(const m of p.children.slice(at))m.relativeTransform=relMatrix([[-1,0,854],[0,1,0]],m.relativeTransform)
 }
 end(false);end(true)
}
function hfPairMake(parent,type,x,y){
 const def=HF_PAIRS[type],w=854,H=180,c=[427,90],m=hfMark(skComp(parent,'Эмиль / Две руки / '+def.name,x,y,w,H),'double-'+type);
 if(type==='rail'){
  for(const s of [-1,1]){
   const u=427+s*343,f=skBox(m,'Кронштейн',u-22,27,44,91,'#34394A',6.5);f.strokes=skPaint('#121425');f.strokeWeight=2.85;
   skBox(m,'Ребро жёсткости',u+5*s-1.5,31,10,83,'#272B3B',2);
   for(const Y of [41,106]){
    skVector(m,'Крепление',hfDisk([u,Y],5.4),skPaint('#969BAD'),skPaint('#101220'),1.86);
    skVector(m,'Шлиц',hfLine([[u-2.7,Y+1.4],[u+2.7,Y-1.4]],false),[],skPaint('#1E253A'),1.7)
   }
  }
  skAt(m,hfItemRefs[7],'Перекладина · исходник Эмиля',427,90,1.1,0,331,31);
 }else hfRodObjects(m);
 for(const [k,s] of [['ra',-1],['la',1]]){
   const z=hfMarkSocket(m,[427+s*def.span,90],false,true);
   hfMark(z,'slot-'+k);z.name=k==='ra'?'Хват · правая рука':'Хват · левая рука'
 }
 skSetMeta(m,'sockets',{type,origin:c,ra:[427-def.span,90],la:[427+def.span,90]});
 m.description=(type==='rail'?'Перекладина закреплена. Эмиль подтягивается к ней.':'Высота грифа управляет обеими кистями.')+' Точки хвата отмечены по стороне Эмиля.';
 hfDual[type]=m;return m
}