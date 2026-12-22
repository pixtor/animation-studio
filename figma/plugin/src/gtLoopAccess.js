const skMenuIds={mainSet:'72:664939',ropeSet:'72:781223',baseViews:'72:590405',homepage:'72:664953',motion:'72:788716',rope:'72:892243',detail:'72:844103',angles:'72:593109'};
const skHandKeys=['Рука','Жест','Ракурс'];
function skByProp(n,name){return n.type==='INSTANCE'&&comp(n)&&Object.prototype.hasOwnProperty.call(comp(n),name)}
function skBodyInstance(n){
 if(!n||n.type!=='INSTANCE')return '';
 const p=comp(n)||{};
 if(p['Поза']&&p['Разворот']&&n.width>0)return p['Поза']==='Свободная'?'wrapped':'preset';
 if(p['Ракурс']&&p['Наклон']&&skDirs8.includes(p['Ракурс']))return 'native';
 if(p['Ракурс']&&p['Фаза']&&skDirs8.includes(p['Ракурс'])&&Object.keys(n.componentProperties).some(a=>a.startsWith('Скелет#')))return p['Движение']?'gait':'rope';
 return ''
}
function skViewSelector(n){
 const is=skBodyInstance(n);if(is==='native')return n;
 if(is==='wrapped')return n.findOne(a=>skBodyInstance(a)==='native');return null
}
function skLocateFocus(selected){
 if(!selected)return null;
 let active=null,source=null,protectedArea=false;
 for(let p=selected;p&&p.type!=='PAGE';p=p.parent){
  if(p.type==='COMPONENT'&&p.parent&&p.parent.id===SID.poses)return {kind:'preset',node:p,master:true}
 }
 for(let p=selected;p&&p.type!=='PAGE';p=p.parent){
  if(p.type==='FRAME'&&skId(p)==='figure'){active=p}
  if(p.type==='COMPONENT'||p.type==='COMPONENT_SET')protectedArea=true;
  const kind=skBodyInstance(p);if(kind)source={kind,node:p};
 }
 if(protectedArea)return {kind:'library',node:selected};
 if(source)return source;
 if(active)return {kind:'free',node:active};
 if(selected.type==='FRAME'&&selected.children.length<65){
  const cards=selected.children.filter(a=>skBodyInstance(a)||(a.type==='FRAME'&&skId(a)==='figure'));
  if(cards.length===1)return skLocateFocus(cards[0])
 }
 return null
}
function skFindMain(p,k){return p.findOne(t=>t.type==='INSTANCE'&&t.name===skWords[k]&&!!t.variantProperties)}
function skDialRead(n){
 const p=skViewSelector(n);check(p,'Выберите «Свободную позу»');const variants=comp(p),v=skDirs8.indexOf(variants['Ракурс']);
 const data={view:v,wa:parseFloat(variants['Наклон']),limbs:{},hands:{},dials:{}};
 for(const k of skLimbs){
  const branch=skFindMain(p,k);check(branch,'Нет раздела «'+skWords[k]+'»');
  const list=[];
  for(const z of ['root','mid','end']){
   const key=skPropAngle(k,z),t=z==='root'?branch:branch.findOne(y=>skByProp(y,key));
   check(t,'Нет настройки '+key);list.push(parseFloat(comp(t)[key]));
   if(z==='mid'){
    const id=Object.keys(t.componentProperties).find(y=>y.startsWith('Оси '));data.dials[k]=id?!!t.componentProperties[id].value:false
   }
  }
  data.limbs[k]=list;
  if(k.endsWith('a')){const f=skGetHand(branch);if(f)data.hands[k]=comp(f)}
 }
 const face=p.findOne(y=>skByProp(y,'Эмоция')&&skByProp(y,'Поворот'));data.face=face?comp(face):null;
 return data
}
function skClosestAngle(v,k,d,q){return skValues(v,k,d).reduce((a,b)=>Math.abs(a-q)<=Math.abs(b-q)?a:b)}
function skAngleFold(v,k,depth,actual){return skClosestAngle(v,k,depth,actual*skViewFactor(v,k,depth))}
function skTranslateNative(n,old,v,tilt=null){
 const p=skViewSelector(n);check(p,'Выберите позу Эмиля');
 const next={'Ракурс':skDirs8[v],'Наклон':skParam(tilt===null?old.wa:tilt)};
 if(Object.keys(next).some(a=>comp(p)[a]!==next[a]))p.setProperties(next);
 const base=skViewSelector(n);const changed=[];
 for(const k of skLimbs){
   const angles=['root','mid','end'].map((d,j)=>skClosestAngle(v,k,d,old.limbs[k][j]));
   skNativeLimb(base,k,angles,old.dials[k]);
   if(JSON.stringify(angles)!==JSON.stringify(old.limbs[k]))changed.push(skWords[k]);
   if(k.endsWith('a')&&old.hands[k]){
    const q=skGetHand(skFindMain(base,k));const obj={'Жест':old.hands[k]['Жест']};if(v===old.view)obj['Ракурс']=old.hands[k]['Ракурс'];if(Object.keys(obj).some(a=>comp(q)[a]!==obj[a]))q.setProperties(obj)
   }
 }
 if(old.face)skNativeFace(base,skHeading(old.face['Поворот'],old.view,v),old.face['Эмоция']);
 const data=skDialRead(n);
 for(const k of skLimbs)for(const [i,d] of ['root','mid','end'].entries()){
  const wanted=skClosestAngle(v,k,d,old.limbs[k][i]);
  check(data.limbs[k][i]===wanted,'Проверьте выбранное значение '+skWords[k]+' · '+d)
 }
 return {changed,data}
}
function skNativeToBones(data){
 const v=data.view,u=skNeutral(v),side=v>4?-1:1;
 u.waist=data.wa*side*.73;u.chest=data.wa*side*.27;u.neck=-data.wa*.2*side;
 for(const k of skLimbs){
  const a=data.limbs[k];u[k].swing=a[0]*skViewFactor(v,k,'root');
  u[k].fold=a[1]*skViewFactor(v,k,'mid');u[k].roll=a[2]*skViewFactor(v,k,'end')
 }
 return u
}
function skApplyOptions(g,d){
 if(d.face)g.reg.face.setProperties({'Поворот':d.face['Поворот'],'Эмоция':d.face['Эмоция']});
 for(const k of skHands){if(d.hands[k])skGetHand(g.reg[k+'-hand']).setProperties({'Жест':d.hands[k]['Жест'],'Ракурс':d.hands[k]['Ракурс']})}
}
function skPresetDirection(n){
 const garment=child(child(n,'Верх'),'Корпус');let a=garment?comp(garment):null;if(!a)return 0;
 const opt=a['Ракурс'],turn=['Анфас','Три четверти','Профиль','Сзади ¾','Сзади'].indexOf(opt);
 const facing=proj(toParent(n,garment),[1,0])[0]-proj(toParent(n,garment),[0,0])[0];
 return turn<0?0:facing<0?(8-turn)%8:turn;
}
async function skActiveFrom(p,selection,app,view=-1){
 const {page,z,spine}=app,k=selection&&selection.kind||'new',n=selection&&selection.node;
 if(k==='preset'&&n.type==='COMPONENT'){
  check(n.parent&&n.parent.id===SID.poses,'Нужна исходная поза');
  const at=n.createInstance();p.appendChild(at);at.x=0;at.y=0;
  try{return await skActiveFrom(p,{kind:skBodyInstance(at),node:at},app,view)}finally{at.remove()}
 }
 if(k==='free'||k==='rope'||k==='gait'||k==='jump'){
   const src=k==='free'?n:skFind(await n.getMainComponentAsync(),'figure');
   check(src,'Выберите полную фигуру');const copy=skClone(p,src,offset(0,0)),g=skPoseRead(copy);
   if(k==='rope'||k==='gait'){
    const h=skLightMask(g);if(h)g.state.ropeDeg=h.turn;
    const cmp=n.componentProperties;for(const [key,field] of [['Скелет#','markers'],['Опоры#','contacts']]){const prop=Object.keys(cmp).find(c=>c.startsWith(key));if(prop)g.state[field]=cmp[prop].value}
    const face=n.findOne(q=>q.name==='Голова'&&skByProp(q,'Эмоция'));if(face)g.reg.face.setProperties(comp(face));
    skSetMeta(g.top,'state',g.state);skGuideUpdate(g,skKinematics(g.meta,g.state))
   }
   return g
 }
 if(k==='preset'){
  const src=await n.getMainComponentAsync();check(src&&src.parent.id===SID.poses,'Нужна полная поза');
  const stand=n.clone();p.appendChild(stand);stand.relativeTransform=offset(0,0);
  try{
   if(Math.abs(stand.width-854)>.01)stand.rescale(854/stand.width);
   const v=skPresetDirection(stand);const g=await skBuildFree(p,stand,spine,v);
   g.meta.pose=src.id;g.meta.poseMatch=src.name;skSetMeta(g.top,'body',g.meta);skGuideUpdate(g,skKinematics(g.meta,g.state));return g
  }finally{stand.remove()}
 }
 const d=skViewSelector(n)?skDialRead(n):null;
 const v=d?d.view:view<0?1:view;
 const g=await skBuildDialRig(p,app,v,d);
 const u=d?skProjectAngles(d):skNeutral(v);
 if(d)skApplyOptions(g,d);
 skRunState(g,u,{refit:true});return g
}
function skTransferCore(old,g){
 const u=skCopyData(old.state),m=g.meta,v=m.view,prev=old.meta.view;
 const side=(prev>4?-1:1)*(v>4?-1:1);
 u.view=v;u.dx*=side;for(const k of skBodyKeys)u[k]*=side;
 const oldPre=skKinematics(old.meta,old.state);
 const pins=[];
 for(const k of skLimbs){
   const c=u[k],s=oldPre.limbs[k];
   if(c.pin)pins.push([k,c.anchor,c.reverse]);
   for(const [name,depth] of [['swing','root'],['fold','mid'],['roll','end']])c[name]=s[name]*skViewFactor(v,k,depth)*skViewFactor(prev,k,depth);
   c.pin=false;c.reverse=false;c.aim=null;c.anchor=0;c.layer='auto';c.projLock=false;
   c.lenA=1;c.lenB=1
 }
 for(const [k,a,reverse] of pins){skPinTo(m,u,k,a);u[k].reverse=false}
 if(old.reg.face&&g.reg.face)g.reg.face.setProperties({'Эмоция':comp(old.reg.face)['Эмоция']});
 for(const k of skHands){const prev=skGetHand(old.reg[k+'-hand']),now=skGetHand(g.reg[k+'-hand']);if(prev&&now)now.setProperties({'Жест':comp(prev)['Жест']})}
 const attached=skLightMask(old);
 if(attached){skSetMeta(g.top,'prop',attached);skSetRopeHand(g,v)}
 return u
}