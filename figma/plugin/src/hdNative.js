const HD_TAG='skull26';
function hdMark(n,label){n.setPluginData(HD_TAG,label);return n}
function hdTag(n){return n.getPluginData(HD_TAG)}
function hdPaint(t){return !t||t==='none'||t==='transparent'?[]:skPaint(t)}
function hdPathAt(p,rec){
 const shape=skVector(p,rec.name||'Контур',[{windingRule:rec.rule==='EVENODD'?'EVENODD':'NONZERO',data:rec.d}],hdPaint(rec.fill),hdPaint(rec.stroke),rec.w??1.7,rec.cap||rec.lineCap||'ROUND',rec.join||rec.lineJoin||'ROUND');
 if(rec.grad&&rec.grad.colors?.length>=2){const g=rec.grad;shape.fills=[{type:'GRADIENT_LINEAR',gradientTransform:[[0,1,0],[-1,0,1]],gradientStops:g.colors.map((hex,i)=>({color:{...skPaint(hex)[0].color,a:1},position:g.stops?.[i]??i/(g.colors.length-1)}))}]}
 if(rec.opacity!==undefined&&rec.opacity!==1)shape.opacity=clamp2(rec.opacity);
 if(rec.mask){shape.isMask=true;shape.maskType='ALPHA'}
 return shape
}
function hdDrawLayers(p,layers,pins={},label=true){
 const out=[];
 for(const a of layers){
   if(a.asset40&&typeof uniMountItem==='function'){
     const item=uniMountItem(p,a.asset40,a.name)
     if(item){
       if(label){hdMark(item,'bone/'+a.key);if(pins[a.key])jointMark(item,a.name,pins[a.key])}
       out.push(item);continue
     }
   }
   const made=[];for(const path of a.paths){
     if(!path.d||!(path.fill&&path.fill!=='none'||path.stroke&&path.stroke!=='none')||path.opacity===0)continue;
     try{made.push(hdPathAt(p,path))}catch(e){throw Error(a.name+' '+path.name+' '+e.message)}
   }
   if(!made.length)continue;
   const node=made.length===1?made[0]:figma.group(made,p);
   if(made.length>1)node.name=a.name||a.key;
   if(label){hdMark(node,'bone/'+a.key);if(pins[a.key])jointMark(node,a.name,pins[a.key])}
   out.push(node)
 }
 return out
}
function hdConnections(pts){
 return [['root','hinge','jaw','mouth','nose'],['root','nose','crown'],['leftMouth','mouth','rightMouth'],['eyeR','nose','eyeL'],['rimR','eyeR','browR','tiltR'],['rimL','eyeL','browL','tiltL'],['root','nape','hinge']].map(list=>list.map(k=>pts[k]).filter(Boolean)).filter(q=>q.length>1)
}
function hdAxes(p,points){
 const bars=hdConnections(points);
 const wire=bars.map(a=>skWire(a)).join(' ');
 if(wire){
  skJointCurve(p,'Связи · обводка',wire,'#112642',3.65,.91);
  skJointCurve(p,'Связи с шеей и челюстью',wire,'#62EFDF',1.8)
 }
 for(const [keys,fill,rad,title]of [[['root'],'paper',4.3,'Крепление шеи'],[['browL','browR','mouth','jaw'],'#FFB14B',3.7,'Сгибы и улыбка'],[['crown','nose','hinge','nape','eyeL','eyeR'],'#58F8DA',3.15,'Взгляд и поворот'],[['tiltL','tiltR','leftMouth','rightMouth'],'paper',2.4,'Края бровей и губ']]){
   const arr=keys.map(k=>points[k]).filter(Boolean);if(arr.length)skDots(p,title,arr,fill,'#112239',rad,1.4)
 }
 p.locked=true;return p
}
function hdNativeFace(p,q,name='Исходная голова'){
 const t=skAt(p,hdMain(q.turn,q.emo),name,0,0);hdMark(t,'reference');return t
}
function hdBuildFace(p,raw,native=false,clean=false,actor='em'){
 const art=caHeadArt(actor,raw),q=art.q;
 const wrap=hdMark(skRect(p,'Лицо · скелет',0,0,220,224),'skull');
 try{
  if(native&&actor==='em'){const t=hdNativeFace(wrap,q,'Оригинал · '+HD_MOODS[q.emo]);t.visible=false}
  const ink=skRect(wrap,'Черты лица',0,0,220,224);
  hdDrawLayers(ink,art.layers,art.points,!clean);
  if(q.guide)hdAxes(skRect(wrap,'Оси головы',0,0,220,224),art.points);
  if(!clean)skSetMeta(wrap,'facePins',{turn:HD_D[q.turn],mouth:HD_MOUTH[q.mouth],points:art.points});
  return wrap
 }catch(err){if(!wrap.removed)wrap.remove();throw err}
}
function hdBodyImage(g,u,prev){
 const n=g.reg.face;if(!n||!u.faceRig&&!prev)return;
 const q=u.faceRig,host=n.parent;
 const old=host.children.find(c=>hdTag(c)==='skull');
 if(!q){if(old)old.remove();n.visible=true;return}
 const actual=comp(n),pose=hdNames(q);
 if(actual['Поворот']!==pose['Поворот']||actual['Эмоция']!==pose['Эмоция'])n.setProperties(pose);
 const id=JSON.stringify(q);
 if(old&&old.getPluginData('hdPainted')===id){n.visible=false;old.relativeTransform=n.relativeTransform;return}
 const a=hdBuildFace(host,q,false);
 try{
  a.setPluginData('hdPainted',id);skMark(a,'render');
  if(Math.abs(n.width-220)>.005)a.rescale(n.width/220);
  a.relativeTransform=n.relativeTransform;host.insertChild(host.children.indexOf(n)+1,a);
  n.visible=false;if(old)old.remove()
 }catch(err){if(!a.removed)a.remove();throw err}
}
function hdFromFigure(g){const q=hdFrom(g.state.faceRig,comp(g.reg.face)||{});q.roll=g.state.head||0;return q}
function hdFaceDetails(g,state,details){
 if(!state?.faceRig)return;
 const q=state.faceRig,h=details?.face;
 if(h){q.turn=hdDir(h['Поворот']);q.emo=hdId(h['Эмоция'],HD_MOODS)}
}
function hdPoseFrames(a,b,u,details,f){
 if(!a.u.faceRig&&!b.u.faceRig)return;
 const from=hdFrom(a.u.faceRig,a.details.face),to=hdFrom(b.u.faceRig,b.details.face);
 u.faceRig=hdMix(from,to,f);u.faceRig.roll=0;details.face=hdNames(u.faceRig)
}