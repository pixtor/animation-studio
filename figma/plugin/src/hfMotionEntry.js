const skNewLinks=PAGES;
function skPanelList(src,key){
 const p=props(src)[key];return p&&p.variantOptions?p.variantOptions.slice():[]
}
function skPanelInfo(z){
 const obj={footwear:skPairShoes(z),dirs:skDirs8,parts:skWords,axes:{},opts:{},faces:skPanelList(z.head,'Поворот'),emotions:skPanelList(z.head,'Эмоция'),gestures:skPanelList(z.hands,'Жест'),projections:skPanelList(z.hands,'Ракурс'),watches:skPanelList(z.watch,'Вид')};
 for(const k of skLimbs){obj.axes[k]=skJointsID(k).slice(1);obj.opts[k]=skDirs8.map((q,v)=>['root','mid','end'].map(t=>skValues(v,k,t).sort((a,b)=>a-b)))}
 return obj
}
async function skPanelInit(){
 const page=await skPage();await gtRefreshSources(page);await hfLoadAssets();check(skStudio(page,false)&&await node(skMenuIds.mainSet),'Откройте макет скелета Эмиля');
 const z=await getAssembly(),app={page,z,spine:skBackbone(page),rope:skHandleSet(page,false),cancelled:false,info:skPanelInfo(z)};
 await foInit(z);await hdLoad(z);await caInit(page,app);app.info.shoeOptions=FO_SHOES.filter(x=>foCache.sets[x.id]);
 return app
}
function skPanelFocus(selected){
 if(!selected)return null;
 const role=caPick(selected);if(role)return role;
 const foot=foPickSolo(selected);if(foot)return foot;
 if(haShelf(selected))return {node:selected,kind:'handLibrary'};
 let shield=false;
 for(let p=selected;p&&p.type!=='PAGE';p=p.parent){
  if(hfTag(p)==='selfDesk'){const w=hfTagWidget(p);if(w)return w}
  if(p.type==='COMPONENT'&&['gripMaster','double-rail','double-bar'].includes(hfTag(p)))return {kind:'handProp',node:p};
  if(hfTag(p)==='handMotion')return {kind:'handMotion',node:p};
  if(p.type==='COMPONENT'&&(hfTag(p)==='handSource'||haKnown(p)))return {kind:'handSource',node:p};
  if(hfTag(p)==='widget')return {kind:'hand',node:p};
  if(['own-clip','exercise-play','rope-close','rope-even','gait-motion-0','gait-motion-1','gait-diag-0','gait-diag-1'].includes(skId(p)))return {kind:'motion',node:p};
  if(skId(p).startsWith('working-')||skId(p).startsWith('learn-test-'))shield=true
 }
 if(haDirectSource(selected))return {kind:'handSource',node:selected};
 const f=skLocateFocus(selected);
 if(f&&f.kind==='free'){
  for(let n=f.node.parent;n&&n.type!=='PAGE';n=n.parent)if(n.type==='INSTANCE')return {kind:'library',node:selected};
  f.inner=selected;f.shield=shield||Math.abs(f.node.width-854)>.02||Math.abs(f.node.height-1012)>.02
 }
 return f
}
function skPanelState(f,known=null){
 const base={kind:f?f.kind:'none',id:f?f.node.id:'',title:f?f.node.name:'',view:1};
 if(!f)return base;
 const n=f.node;
 if(CA_KINDS.includes(f.kind))return caState(f);
 if(['foot','footSource','footMotion'].includes(f.kind))return foSoloState(f);
 if(f.kind==='handLibrary')return Object.assign(base,{shelf:haShelf(n)});
 if(f.kind==='handProp')return Object.assign(base,{prop:hfPropState(n)});
 if(f.kind==='hand')return hfWidgetState(f);
 if(f.kind==='handMotion'||f.kind==='handSource')return Object.assign(base,{clip:hfClipReadable(n),model:f.kind==='handSource'?haModel(n):null});
 if(f.kind==='free'){
  const g=known||skPoseRead(n),data=skViewRig(g);
  return Object.assign(base,data,caFreeHead(g,f),{footLeg:foActiveLeg(f.inner,g),feetLive:foFigurePreviews(g),handsLive:hfFigureInfo(g),fingerArm:hfSelectDigit(f,f.inner,g),take:skGetMeta(g.top,'loop'),shield:!!f.shield,details:skPoseDetails(g),rope:!!skLightMask(g),faceTimes:skKeyStrip(g).length>1&&skKeyStrip(g).every(z=>z.hdTime),keys:skKeyStrip(g).map((w,i)=>({n:i+1,x:r(w.u.dx),y:r(w.u.dy),a:r(w.u.waist),grip:hfPairLabel(g,w),f:w.details&&w.details.face?w.details.face['Эмоция']:''}))})
 }
 if(f.kind==='native'||f.kind==='wrapped'){
  const data=skDialRead(n);return Object.assign(base,data,{details:{face:data.face,hands:data.hands}})
 }
 if(f.kind==='preset'){const pr=comp(n)||n.variantProperties;base.master=!!f.master;base.view=pr['Поза']==='Свободная'?(pr['Разворот']==='Зеркальный'?7:1):skPresetDirection(n);base.label=pr['Поза']+' · '+pr['Разворот']}
 if(f.kind==='rope'||f.kind==='gait'){const pr=comp(n);base.mov=pr['Движение']||'Скакалка';base.count=pr['Движение']?8:18;base.view=skDirs8.indexOf(pr['Ракурс']);base.phase=Number(pr['Фаза']);base.label=base.mov+' · фаза '+pr['Фаза']}
 if(f.kind==='motion'){const m=skGetMeta(n,'motion');const rec=gtGetLoop(n);base.cycle=rec?{title:rec.title,n:rec.n,initial:m&&m.diagonal?1:rec.rope?1:2}:null;base.src=m&&m.src;base.frames=m&&m.seq?m.seq.end:0;base.fps=m&&m.seq?m.seq.hz:0;base.ropeDemo=['rope-close','rope-even'].includes(skId(n))}
 return base
}
function skEnsureTmp(page){
 const room=skStudio(page,false),id='edit-room';let p=skFind(page,id);
 if(!p)p=skSection(room,id,'Мои позы',160,2200,6160,3350,'#DDEAF3');
 return p
}
function skPlaceFor(page){
 const root=skEnsureTmp(page),room=root.parent,items=root.children;
 const cols=Math.max(1,Math.floor(root.width/1500)),cell=root.width/cols;
 for(let j=0;j<800;j++){
  const x=Math.round(cell*(j%cols+.5)-427),y=1660*Math.floor(j/cols)+332;
  if(items.some(n=>n.x+n.width>x-410&&n.x<x+1264&&n.y+n.height>y-315&&n.y<y+1327))continue;
  const bottom=y+1344;
  if(bottom>root.height){
    check(bottom<92000,'Создайте свободное место в разделе «Мои позы».');
    const end=root.y+bottom+160;
    const overlap=root.parent.type==='SECTION'&&room.parent.children.some(t=>t.visible&&t.id!==room.id&&t.x<room.x+room.width&&t.x+t.width>room.x&&t.y<room.y+end&&t.y+t.height>room.y+room.height);
    check(!overlap,'Под разделом «Сборка персонажа» занято место. Сдвиньте нижний раздел.');
    if(room.type==='SECTION'&&room.height<end)room.resizeWithoutConstraints(room.width,end);
    root.resizeWithoutConstraints(root.width,bottom);
  }
  return {root,x,y}
 }
 throw Error('Нет подходящего свободного места для новой позы')
}
function skPanelPin(g,k,p){
 const x=g.state[k];if(x.pin)skUnpin(g.meta,g.state,k);skPinTo(g.meta,g.state,k,p)
}