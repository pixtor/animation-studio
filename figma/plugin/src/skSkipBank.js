const skSkipDock=[33100,10040,19360,16540];
function skCableShelf(page,make=true){
 let sect=skFind(page,'rope-grid');if(!sect&&make){skSpace(page,...skSkipDock);sect=skSection(page,'rope-grid','Эмиль · Скакалка · фазы',...skSkipDock,'#E7EFF5')}
 check(sect,'Нужна матрица скакалки');return sect
}
function skSkipSeat(m,local=false){
 const w=skGetMeta(m,'take'),v=w.view,j=w.frame;
 m.x=(local?0:150)+(v%2)*9560+(j%6)*1584;m.y=(local?0:260)+Math.floor(v/2)*4100+Math.floor(j/6)*1293;
}
function skSkipName(v,j){return 'Ракурс='+skDirs8[v]+', Фаза='+skNum(j+1)}
function skPhasesPick(set,v,j){const f=skFind(set,'rope-'+v+'-'+j);check(f,'Нет фазы '+(j+1)+' · '+skDirs8[v]);return f}
function skPhasePanel(prefix,host,name,tag,w,h,x0,y0,loc){
 const m=figma.combineAsVariants(host.children.filter(a=>a.type==='COMPONENT'&&skId(a).startsWith(prefix)),host);
 m.name=name;m.fills=[];m.strokes=[];m.clipsContent=false;
 m.resizeWithoutConstraints(w,h);m.x=x0;m.y=y0;for(const c of m.children)loc(c,true);skMark(m,tag);return m
}
function skPhaseBooleans(m){
 const fields=[['wires','Скелет',false],['pins','Опоры',false],['shadow','Тень',true]];
 const flags={};
 for(const [key,name,defaultValue] of fields){
  const id=Object.keys(m.componentPropertyDefinitions).find(a=>a.startsWith(name+'#'))||m.addComponentProperty(name,'BOOLEAN',defaultValue);
  flags[key]=id;
  for(const n of m.children){
   const f=skFind(n,'figure'),part=skFind(key==='shadow'?n:f,key);
   check(part,'Нет '+name+' для '+n.id);
   if(!part.componentPropertyReferences||part.componentPropertyReferences.visible!==id)skPrepToggle(n,part,id)
  }
 }
 return flags
}
function skSkipPack(sect){
 let m=skFind(sect,'rope-set');
 if(!m){
  const a=sect.children.filter(t=>t.type==='COMPONENT'&&skId(t).startsWith('rope-'));
  check(a.length===144,'Не все фазы собраны, есть '+a.length);
  m=skPhasePanel('rope-',sect,'Эмиль / Скакалка','rope-set',19080,16136,150,260,skSkipSeat);
  m.description='Один оборот. Фазы 01–18. Для проверки включите слои «Скелет» и «Опоры». Измените ракурс, сохранив фазу. По три ряда на каждую сторону.';
  for(let v=0;v<8;v++){
    const x=150+(v%2)*9560,y=260+Math.floor(v/2)*4100;
    for(let i=0;i<18;i++)skBox(sect,'Подложка',x+(i%6)*1584,y+Math.floor(i/6)*1293,1560,1266,(v+Math.floor(i/6)+i)%2?'paper':'tint');
    skText(sect,skNum(v+1)+'    '+skDirs8[v],x+45,y-153,63,'bold','ink');
    skText(sect,'01–06      /      07–12      /      13–18',x+9360,y-141,49,'medium','slate','right')
  }
  sect.appendChild(m)
 }
 const flags=skPhaseBooleans(m);return {m,flags}
}
function skShootVariant(m,g,q){
 const figure=skClone(m,g.top,offset(353,229));figure.name='Эмиль';
 const shadow=skGround(m,g,[0,q.bend,0,0,0,q.air]);shadow.x=353;shadow.y=62;shadow.resizeWithoutConstraints(854,1196);
 const reg=skAllKeys(figure);skExposeNode(reg.face);if(reg['la-watch']&&reg['la-watch'].visible)skExposeNode(reg['la-watch']);
 return {figure,reg}
}
function skPhysCheck(q,v,j){
 const {sol,cab,feet}=q;
 let lowX=1e7,highX=-1e7,lowY=1e7,highY=-1e7;
 for(const a of cab.groups.far.concat(cab.groups.near))for(let b=0;b<=100;b++){
 const p=cvEval(a.s[0],.01*b);lowX=Math.min(lowX,p[0]+353);highX=Math.max(highX,p[0]+353);lowY=Math.min(lowY,p[1]+229);highY=Math.max(highY,p[1]+229)
 }
 const maxsole=Math.max(feet[0][1],feet[1][1]);
 const errors=[];
 if(lowX<4||highX>1556||lowY<4||highY>1211)errors.push('Граница шнура');
 if(j===0&&cab.bottom[1]<maxsole+8)errors.push('Просвет');
 if(sol.alerts.length)errors.push(sol.alerts.join(' '));
 return [v,j,[lowX,lowY,highX,highY,maxsole,cab.bottom[0],cab.bottom[1]].map(r),errors]
}
async function skSkipGenerate(views,finalize=false){
 const page=await skPage(),z=await getAssembly(),kit=skBackbone(page),temp=skRect(page,'Эмиль · разметка оборота',-8830,4000,8000,4000),info={checks:[],frames:[],issues:[],time:Date.now()},files=[];await skFonts();
 try{
 const handles=skHandleSet(page,true),sect=skCableShelf(page);info.sect=sect.id;
 const parent=skFind(sect,'rope-set')||sect;
 for(const v of views){
   const g=await skBuildFree(temp,z.poses.children[skFacePose[v]],kit,v,{name:'Эмиль'});
   try{
    skSetRopeHand(g,v);
    for(let j=0;j<18;j++){
     skProgress('Скакалка · '+skDirs8[v]+' · '+skNum(j+1)+' из 18');
     const prev=skFind(parent,'rope-'+v+'-'+j);
     if(prev){info.frames.push([v,j,prev.id,0]);continue}
     const q=skSkip(g,v,j,handles),check0=skPhysCheck(q,v,j);info.checks.push(check0);
     if(check0[3].length)info.issues.push(check0);
     const m=skComp(sect,skSkipName(v,j),0,0,1560,1266);
     try{
     const data=skShootVariant(m,g,q);
     skSetMeta(m,'take',{view:v,frame:j,turn:q.turn,check:check0[2]});skSkipSeat(m);
     skMark(m,'rope-'+v+'-'+j);info.frames.push([v,j,m.id,1]);
     if([0,8,13].includes(j))await shot(files,m,'key'+v+'f'+j,795);
     }catch(e){if(!m.removed)m.remove();throw e}
     if(j%3===0)await new Promise(ok=>setTimeout(ok,35))
    }
   }finally{g.top.remove()}
   await new Promise(ok=>setTimeout(ok,90));
 }
 if(finalize){
  const {m,flags}=skSkipPack(sect);info.component=m.id;info.flags=flags;info.params=props(m);
  const a=skAt(temp,skPhasesPick(m,0,0),'Эмиль · Скакалка',0,0);
  let u={};u[flags.wires]=true;u[flags.pins]=true;a.setProperties(u);info.samples=[];
  for(const v of [0,1,2,3,4,5,6,7]){
   a.setProperties({'Ракурс':skDirs8[v]});
   check(comp(a)['Фаза']===(v===0?'01':skNum(v)),'Сброс фазы '+v);
   a.setProperties({'Фаза':skNum(v+1)});
   info.samples.push([v,a.id,comp(a),a.componentProperties[flags.wires].value,a.componentProperties[flags.pins].value]);
   await shot(files,a,'joints'+v,605)
  }
 }
 }catch(e){info.err=skError(e)}finally{temp.remove()}
 info.runtime=Date.now()-info.time;return {info,files,note:'Фазы скакалки'}
}