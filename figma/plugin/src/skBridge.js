function skAxisFootGuide(p,g,ref){
 const h=skRect(p,'Опорные точки',0,0,854,1012),col='nav';
 const hips=skFeet.map(k=>g.limbs[k].points[0]),o=g.body.hip;skJointCurve(h,'Ось таза',skWire(hips),'night',7);
 skJointCurve(h,'Тазобедренные суставы',skWire(hips),col,3.8);skDots(h,'Бедро',hips,'paper',col,6,2.4);skDots(h,'Таз',[o],'night','paper',9,2.4);
 const p1=g.limbs.rl.points[2][1]+g.limbs.rl.contacts[1][1]+2;
 skJointCurve(h,'Опорная плоскость',skWire([[78,p1],[776,p1]]),col,2.6);
 h.visible=false;h.locked=true;skPrepToggle(p,h,ref);return h
}
function skEIDs(n){return n.exposedInstances.map(a=>[a.name,comp(a)])}
async function skInstallPose(page,info,files){
 const z=await getAssembly(),set=z.poses,panel=z.poses.parent,bank=skNatSamples(page,false),nat=skFind(bank,'rig-sources'),room=skStudio(page),board=skFind(room,'native-board');
 check(board&&nat,'Проверьте свободную позу');
 const lock=skFind(panel,'sk-extend'),current=skFind(set,'pose-extension-0'),root=await node('72:278870');
 check(['FRAME'].includes(panel.type)&&panel.layoutMode==='NONE'&&set.layoutMode==='NONE','Нестандартное расположение');
 const origin=boxOf(set),wr=boxOf(panel),prev=set.children.filter(a=>!skId(a).startsWith('pose-extension')).slice(0,60).map(a=>[a.id,a.name,boxOf(a).join(',')]);
 const ctl=Object.keys(set.componentPropertyDefinitions).find(a=>a.startsWith('Опорные точки#'));
 check(ctl&&prev.length===60,'Нужна полная сборка');
 const footer=await Promise.all(['23:113996','23:113997','23:113998','43:843330'].map(id=>node(id)));
 const kit=skBackbone(page),temp=skRect(page,'Эмиль · сверка перехода',-9300,800,4000,3000),made=[];
 const beforeY=root.y,top=panel.height,hh=set.height;
 try{
  if(!lock){
   check(Math.abs(top-11942)<1&&Math.abs(hh-11590)<1,'Проверьте высоту витрины');
   const target=beforeY+1159;
   const overlap=page.children.filter(a=>a.id!==root.id&&a.visible&&a.x+a.width>root.x&&a.x<root.x+root.width&&a.y+a.height>target&&a.y<target+root.height);check(!overlap.length,'Пересечение. '+overlap.map(a=>a.name).join(' '));
   root.y=target;panel.resizeWithoutConstraints(wr[2],top+1159);set.resizeWithoutConstraints(origin[2],hh+1159);
   for(const a of footer)a.y+=1159;
   const newRow=skMark(skRect(panel,'Свободная поза  /  Панель управления',44,11798,5664,1159),'sk-extend');made.push(newRow);
   skText(newRow,'Свободная',43,29,30,'bold','ink');skText(newRow,'прямой',907,32,23,'base','slate','right');skText(newRow,'зеркальный',1850,32,23,'base','slate','right');
   skBox(newRow,'Линия',44,77,1800,2,'line');skBox(newRow,'Линия',1888,36,2,1115,'line');
   for(let j=0;j<2;j++){
    const q=skRect(newRow,['Как изменить руку','Как изменить ногу'][j],1934+1888*j,35,1800,1084,j?'tint':'ice');
    const d=j===0?[2,'la',[0,75,0]]:[1,'ll',[45,90,30]];
    const example=skAt(q,skPoseBy(nat,d[0]),'Эмиль',381,540,.89,0,427,506);
    skNativeLimb(example,d[1],d[2],true);
    if(j===0)skNativeHand(example,'la','Кулак',1);
    skText(q,j?'Бедро, колено, стопа':'Плечо, локоть, запястье',793,176,46,'bold','ink');
    skText(q,j?'Откройте настройки левой ноги. Бедро поднято на 45°, колено согнуто на 90°. Выберите положение стопы и фазу кроссовка.':'Выберите «Свободная» в списке поз. В левой руке измените угол локтя, затем выберите жест во вложенной кисти.',793,318,37,'base','body','left',841);
    skLink(q,j?'Все восемь направлений':'Попробовать в Figma',j?nat.id:board.id,793,801,36)
   }
  }
  info.position=[boxOf(panel),boxOf(set),boxOf(root)];
  for(let i=0;i<2;i++){
   const tag='pose-extension-'+i,v=i===0?1:7;let sc=skFind(set,tag);
   if(!sc){
    sc=skMark(skComp(set,'Поза=Свободная, Разворот='+(i?'Зеркальный':'Прямой'),45+944*i,11699,854,1012),tag);made.push(sc);
    const q=skAt(sc,skPoseBy(nat,v),'Свободная поза',0,0);skExposeNode(q);
    const m=await skBuildFree(temp,set.children[skFacePose[v]],kit,v);
    skAxisFootGuide(sc,m.meta,ctl);m.top.remove();sc.description='Поза со сгибами суставов. Настройте ракурс, наклон, отдельные руки и ноги во вложенном экземпляре.';
   }
   info.refs.push(sc.id)
  }
  const act=skAt(temp,set.children[0],'Эмиль · проверка',0,0);act.setProperties({'Поза':'Свободная'});
  info.start=skEIDs(act);check(comp(act)['Поза']==='Свободная'&&act.exposedInstances.length>=18,'Настройки не раскрылись');
  const idsA=act.exposedInstances[0].id;
  await shot(files,act,'before',505);
  skNativeLimb(act,'la',[15,75,-15],true);skNativeLimb(act,'rl',[30,60,30],true);skNativeHand(act,'la','Кулак',2);
  info.bent=skEIDs(act);await shot(files,act,'dials',520);
  act.setProperties({'Разворот':'Зеркальный'});info.flip=skEIDs(act);await shot(files,act,'after',520);
  act.setProperties({'Поза':'Показывает','Разворот':'Прямой'});info.reset=comp(act);await shot(files,act,'reset',480);
  act.setProperties({'Поза':'Свободная'});info.reopen=skEIDs(act);
  info.changes=prev.filter(([id,n,b],i)=>{const a=set.children[i];return a.id!==id||a.name!==n||boxOf(a).join(',')!==b});
  check(!info.changes.length,'Сдвиг исходных поз');
  const index=props(set);info.total=set.children.length;info.options=index['Поза'].variantOptions;
 }catch(e){
  if(!lock){for(const c of made.reverse())if(!c.removed)c.remove();if(panel.height!==top){panel.resizeWithoutConstraints(wr[2],top);set.resizeWithoutConstraints(origin[2],hh);for(const n of footer)if(n.y>12000)n.y-=1159}root.y=beforeY}
  throw e
 }finally{temp.remove()}
}