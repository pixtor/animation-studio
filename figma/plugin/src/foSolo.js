// Карточки стопы используют ту же геометрию, что и фигура, с локальной линией пола.
const FO_TAG='foot-26',FO_W=420,FO_H=360,FO_BASE=245;
function foMark(n,kind){n.setPluginData(FO_TAG,kind);return n}
function foTag(n){return n.getPluginData(FO_TAG)}
function foSoloDefaults(r={}){
 const q=foConfig(r),side=r.side==='rl'?'rl':'ll',v=Number.isInteger(r.view)&&r.view>=0&&r.view<8?r.view:2;
 const dir=r.dir||foViewFor(v,side),phase=r.phase||'Опора';
 const num=(x,a,b)=>clamp2(typeof x==='number'&&isFinite(x)?x:0,a,b);
 const anchor=[0,1,2,3].includes(r.anchor)?r.anchor:1;
 return {...q,side,view:v,dir,phase,anchor,angle:num(r.angle,-180,180),up:num(r.up,0,105),floor:r.floor!==false,bare:!!r.bare,follow:!!r.follow}
}
function foSoloSet(raw,key,val,app){
 const t=foSoloDefaults(raw),a=app.info.footwear;
 if(['tip','flex','angle','up','rock','guide','floor','bare'].includes(key)){
  t[key]=val;if(key==='rock'){
    if(!foDriven(foView(t.dir))||t.dir==='К пятке')t.dir=foViewFor(t.view,t.side);
    t.phase='Опора';if(t.follow)t.anchor=val<0?2:val>0?3:1
  }
 }else if(key==='model'){
  check(FO_SHOES.some(m=>m.id===val)&&foCache.sets[val],'Нет такой модели.');t.model=val
 }else if(key==='side'||key==='view'){
   if(key==='view'){check(skDirs8[val],'Выберите ракурс');t.view=val}
   if(key==='side'){check(skFeet.includes(val),'Укажите ногу');t.side=val}
   const d=foViewFor(t.view,t.side);
   if(key==='side'&&t.dir.startsWith('Упор ¾'))t.dir=t.dir.endsWith('ближняя')?'Упор ¾ · дальняя':'Упор ¾ · ближняя';
   else if(key==='view'||FO_V.includes(t.dir))t.dir=d;
   if(!a[t.dir].includes(t.phase))t.phase='Опора'
 }else if(key==='dir'){
   check(a[val],'Выберите ракурс обуви');t.dir=val;
   if(!a[val].includes(t.phase))t.phase='Опора';
   const index=FO_V.indexOf(t.dir);if(index>=0)t.view=t.side==='ll'?index:(8-index)%8;
   if(!foDriven(foView(t.dir)))t.rock=0
 }else if(key==='phase'){
   check(a[t.dir].includes(val),'Выберите фазу');t.phase=val;t.rock=0
 }else if(key==='anchor'){t.anchor=val;t.follow=false}
 else if(key==='plant'){
   check([1,2,3].includes(val),'Нет такой опоры');
   if(!foDriven(foView(t.dir))||t.dir==='К пятке')t.dir=foViewFor(t.view,t.side);
   Object.assign(t,{anchor:val,follow:true,angle:0,up:0,rock:val===1?0:val===2?-74:82,tip:0,flex:0,phase:'Опора'})
 }else if(key==='neutral')Object.assign(t,{rock:0,angle:0,flex:0,tip:0,up:0,anchor:t.follow?1:t.anchor});
 else if(key==='reset')return foSoloDefaults({view:t.view,side:t.side});
 else throw Error('Нет настройки стопы');
 return foSoloDefaults(t)
}
function foStageMatrix(raw){
 const q=foSoloDefaults(raw),key=q.dir+'|'+q.phase;
 const entry=foEntry(q,key),{plan,z}=entry;
 const dir=foReflect(q.view,q.side),mat=[dir,0,0,1];
 const t=spinM([0,0],q.angle),cr=[t[0][0]*dir,t[0][1],t[1][0]*dir,t[1][1]];
 const a=foClearance(q,entry,mat,q.angle),deep=foDeep(plan.pr.v);
 const from=foMemo(q.dir+'|Опора','run'),rest=foMemo(key,q.model),x0=FO_W/2+dir*(deep?0:24);
 const support=q.anchor===2?'h':q.anchor===3?'t':'c',F=foProject(z[support],cr),P=foProject(from[support],mat);
 const axis=plan.pr.turn<0?'h':'t',change=dir*(z[axis][0]-rest[axis][0])*(deep?.18:1);
 let ankle;
 if(q.anchor===0)ankle=[x0,FO_BASE-(from.c[1]-120)-q.up];
 else if(q.anchor===1)ankle=[x0-change,FO_BASE-a.low-q.up];
 else ankle=[x0+P[0]-F[0],FO_BASE-(q.follow?a.low:F[1])-q.up];
 const loc=point=>add2(ankle,foProject(point,cr)),m=[[cr[0],cr[1],ankle[0]-120*(cr[0]+cr[1])],[cr[2],cr[3],ankle[1]-120*(cr[2]+cr[3])]];
 const gap=FO_BASE-ankle[1]-a.low,marker=q.anchor===0?ankle:q.anchor===1||q.follow?[ankle[0]+a.x,ankle[1]+a.low]:loc(z[support]);
 return {q,plan,key,entry,ankle,mat,loc,m,marker:round2(marker),gap:r(gap),pins:[ankle,loc(z.h),loc(plan.B),loc(plan.D),loc(plan.E),loc(z.t)].map(round2)}
}
function foSoloDrawing(p,raw,mode='active'){
 const a=foStageMatrix(raw),{entry,q,m,key,marker,gap}=a;
 const host=foMark(skRect(p,'Скелет стопы',0,0,FO_W,FO_H),'skin');
 try{
  if(q.floor){
   skBox(host,'Линия пола',31,FO_BASE+1.5,FO_W-62,1.3,'#B3C9D3',.65);
   if(Math.abs(gap)<1.5){
    const u=q.anchor===1&&Math.abs(q.rock)<8?50:17;
    skBox(host,'Пятно опоры',marker[0]-u,FO_BASE+.6,2*u,2.65,'nav',1.31)
   }
  }
  const axes=skRect(host,'Голеностоп',0,0,240,240);
  axes.relativeTransform=m;
  const n=skAt(axes,foMaster(q.model,key),'Обувь · '+foModel(q).name,0,0);
  if(q.model!=='run')n.setPluginData('footModel26',q.model);
  if(q.bare){n.visible=false;foWires(skRect(axes,'Оси стопы',0,0,240,240),entry.plan,entry.z,q.anchor)}
  else foPatch(n,q,entry,true,q.anchor);
  skSetMeta(axes,'footJoint',{key,ankle:FO_A,side:q.side,view:q.view,rock:q.rock,ball:round2(entry.plan.B),toe:round2(entry.plan.D),heel:round2(entry.z.h),end:round2(entry.z.t)});
  if((q.guide||q.bare)&&q.anchor>0){
    const z=marker;
    skJointCurve(host,'Метка опоры',skWire([[z[0],z[1]+9],[z[0],z[1]+17]]),'#DE701D',2.45)
  }
  return host
 }catch(e){if(!host.removed)host.remove();throw e}
}
function foRenderSolo(n,q){
 const prev=n.children.find(c=>foTag(c)==='skin');
 const art=foSoloDrawing(n,q),data=skGetMeta(n,'foot');
 if(data&&data.style){const z=data.style;art.rescale(z.s);art.x=z.x-(z.pivot||[210,245])[0]*z.s;art.y=z.y-(z.pivot||[210,245])[1]*z.s}
 else if(n.width!==FO_W)art.rescale(n.width/FO_W);
 if(prev)prev.remove();return art
}
function foWidget(p,name,x,y,raw,marks=[],scale=1,guard=true){
 const q=foSoloDefaults(raw),f=foMark(skRect(p,name,x,y,FO_W,FO_H),'widget');
 try{
  foRenderSolo(f,q);
  skSetMeta(f,'foot',{q,init:q,marks:marks.map(foSoloDefaults),guard,base:f.id});
  if(scale!==1)f.rescale(scale);return f
 }catch(e){if(!f.removed)f.remove();throw e}
}
function foPickSolo(sel){
 if(!sel)return null;
 for(let p=sel;p&&p.type!=='PAGE';p=p.parent){
   const role=foTag(p);
   if(role==='movie')return {kind:'footMotion',node:p};
   if(role==='widget')return {kind:'foot',node:p};
   if(role==='figureCard')return null;
   if(foNativeRole(p)||p.type==='COMPONENT'&&p.parent&&[SID.shoes,PAGES.foCourtSet].includes(p.parent.id))return {kind:'footSource',node:p};
   if(skId(p)==='figure'&&p.parent&&foTag(p.parent)==='figureCard')break
 }
 return null
}
function foActiveLeg(n,g){
 for(let p=n;p&&p.id!==g.top.id&&p.type!=='PAGE';p=p.parent){
  for(const k of skFeet)if(skId(p)===k+'-tip'||skId(p)===k+'-shoe')return k
 }
 return ''
}
function foSoloFromMain(n){
 if(foNativeRole(n))return foReadAssembly(n);
 const v=n.variantProperties,dir=v['Ракурс'],phase=v['Фаза'],ix=FO_V.indexOf(dir);
 const model=n.parent.id===SID.shoes?'run':'court';
 return foSoloDefaults({model,dir,phase,view:ix<0?2:ix})
}
function foSoloState(f){
 const n=f.node,source=f.kind==='footSource',movie=f.kind==='footMotion';
 const data=source?{q:foSoloFromMain(n),guard:true,marks:[]}:skGetMeta(n,movie?'foClip':'foot');
 check(data,'Скопируйте карточку стопы целиком.');
 const common={id:n.id,title:n.name,kind:f.kind,view:(data.q||{}).view||0};
 if(movie)return {...common,caption:data.caption,src:data.src,hz:data.seq.hz,end:data.seq.end,n:data.n,emil:!!data.emil,has:!!data.marks};
 const a=foStageMatrix(data.q),warning=a.gap< -1.6&&data.q.floor?'Край обуви ниже пола на '+r(-a.gap)+' px. Проверьте угол или выберите «Вся подошва».':'';
 return {...common,art:foIcon(a.q),q:a.q,marks:data.marks,guard:data.guard&&n.id===data.base||!!(data.guard&&!data.base)||source,pins:a.pins,gap:a.gap,support:a.marker,warnings:warning?[warning]:[]}
}
function foSoloAngle(a,b,w){
 if(w<=0)return skCopyData(a);if(w>=1)return skCopyData(b);
 const q=foSoloDefaults(w<.5?a:b);
 if(a.dir===b.dir&&a.phase===b.phase){
  for(const name of ['rock','tip','flex'])q[name]=mix1(a[name],b[name],w)
 }
 if(a.anchor!==b.anchor&&a.anchor&&b.anchor){q.follow=true;q.anchor=q.rock<0?2:q.rock>0?3:1}
 q.up=mix1(a.up,b.up,w);q.angle=keepAngle(a.angle,b.angle,w);
 return q
}
