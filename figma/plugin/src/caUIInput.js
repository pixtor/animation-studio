function caHeadCmd(key,v){return {type:'hdEdit',key,v}}
function caPostBody(key,v,k=segment==='body'?null:segment){
 return {type:'caBody',k,key,v,keep:caKeep}
}
function caUpdateAxis(key,val,onchange){
 const k=key.slice(3);
 if(k.startsWith('u_')){uniAxis(k,val,onchange);return}
 if(key.startsWith('hd-'))queue(caHeadCmd(k,val),onchange);
 else queue(caPostBody(k,['lenA','lenB'].includes(k)?val/100:val),onchange)
}
function caChoice(k,checked,v,on){
 const prop=(checked||k).slice(3);
 if(prop.startsWith('u_')){uniSelect(prop,checked?on:v);return}
 if((checked||k).startsWith('hd-')){send(caHeadCmd(prop,checked?on:+v));return}
 if(prop==='headTurn'||prop==='headMood'){send(caHeadCmd(prop==='headTurn'?'turn':'emo',+v));return}
 if(prop==='direction'){S.view=+v;hdStart=-1;return}
 if(prop==='startingTurn'){hdStart=+v;S.view=cfg.hd.facing[hdStart];return}
 if(prop==='target'){caTarget=v;return}
 if(prop==='pair'){hdSides=on;return}
 if(prop==='pins'){hdPins=on;view();return}
 if(prop==='keep'){caKeep=on;return}
 if(prop==='pose'&&v==='')return;
 if(['mode','way','fps','wires','transparent'].includes(prop)){
  caOptions[prop]=checked?on:prop==='fps'?+v:v;view();return
 }
 const val=prop==='view'?+v:prop==='pose'?caPerson().poses.find(a=>String(a[0])===v)?.[0]:checked?on:v;
 send(caPostBody(prop,val),['view','pose'].includes(prop));
}
function caKeyAct(action,idx,dir=0,v=0){send({type:'caKey',action,idx,dir,v})}
function caClick(a,arg,i){
 if(a.startsWith('caU')&&a!=='caUp'){uniClick(a,arg);return}
 const id=caChoose(),v=S.view??1;
 if(a==='caPick'){hdIndex=arg;view();return}
 if(a==='caFace'||a==='caPresets'){switchTab('face');if(a==='caPresets')$('caLine')?.scrollIntoView?.({block:'center'});return}
 if(a==='caMode'){hdMode=arg;view(false);return}
 if(a==='caNew'||a==='caHead'){
  const actor=tab==='face'&&!S.headLive?hdIndex:id;
  caNext=a==='caHead'?'face':'pose';send({type:'caNew',actor,v,turn:tab==='face'&&!S.headLive?caStartTurn():undefined,body:a==='caNew'},true);return
 }
 if(a==='caRun'||a==='caWalk'){
  caNext='keys';caOptions.mode='hold';send({type:'caCycle',actor:arg,v,mov:a==='caRun'?'run':'walk'},true);return
 }
 if(a==='caReset'){send(caPostBody('reset',0));return}
 if(a==='caMirror'){send(caHeadCmd('mirror',1));return}
 if(a==='caClean'){send(caHeadCmd('initial',1));return}
 if(a==='caNative'){send({type:'hdNative'},true);return}
 if(a==='caEyes'){send(caHeadCmd('eyes',[[-84,-84],[0,-93],[84,-84],[-100,0],[0,0],[100,0],[-84,84],[0,95],[84,84]][i]));return}
 if(a==='caLids'){send(caHeadCmd('blink',i));return}
 if(a==='caMouth'){send(caHeadCmd('mouth',i));return}
 if(a==='caSave'){caKeyNo=S.keys.length;caKeyAct('save',-1);return}
 if(a==='caReplace'){caKeyAct('replace',caKeyNo);return}
 if(a==='caRecall'){caKeyNo=i;caKeyAct('restore',i);return}
 if(a==='caDrop'){caKeyNo=-1;caKeyAct('drop',i);return}
 if(a==='caUp'||a==='caDown'){const dir=a==='caUp'?-1:1;caKeyNo=i+dir;caKeyAct('shift',i,dir);return}
 if(a==='caTo'){caNext='face';send({type:'caTo',actor:caTarget},true);return}
 if(a==='caStory'){
   if(arg==='line'&&$('caLine'))hdText=$('caLine').value;
   caNext='keys';caOptions.mode='hold';caOptions.fps=24;caOptions.way='once';
   send({type:a,key:arg,text:hdText},true);return
 }
 if(a==='caBuild'){caNext='pose';send({type:a,opts:caOptions},true);return}
 if(a==='caHDPlay'){send({type:'build',opts:{...opts,hd:true,fps:24}},true);return}
 if(a==='caCopyAll'){caNext='keys';send({type:'caCopy'},true);return}
 if(a==='caCopy'||a==='caInitial'||a==='caExtract'||a==='caAttach'||a==='caSource'){
   if(a==='caExtract')caNext='face';if(a==='caAttach')caNext='pose';if(a==='caCopy'&&tab==='face')caNext='face';
   send({type:a},true)
 }
}
function caChanged(m,fresh){
 const s=m.data;
 if(fresh){
   caKeyNo=-1;hdFinger=null;hdMode='all';hdStart=-1;
   if(s.actor&&caPeopleUI().some(q=>q.id===s.actor))hdIndex=s.actor;
   if(s.kind==='free')hdIndex='em';
   if(s.kind==='actorMotion')tab='pose';
   else if(['actorSource','actor'].includes(s.kind))tab=s.hasBody?'pose':'face';
   else if(!s.headLive&&s.id&&tab==='face')tab='pose';
   if(caNext){tab=caNext;caNext=''}
 }
 if(s.headFocus&&(fresh||m.seq===-1)&&s.headLive&&!s.shield&&s.kind!=='actorMotion')tab='face';
 if(s.keys&&caKeyNo>=s.keys.length)caKeyNo=s.keys.length-1
}
function caPinStart(e){
 const t=e.target?.closest?.('[data-hdpin]');if(!t||!S.headLive||S.shield)return false;
 const grid=$('caSkull');if(!grid)return false;
 e.preventDefault();hdFinger={k:t.dataset.hdpin,pid:e.pointerId,x:e.clientX,y:e.clientY,q:{...S.headLive.q},matrix:grid.getScreenCTM().inverse()};root.setPointerCapture(e.pointerId);return true
}
function caPinMove(e,finish=false){
 const t=hdFinger;if(!t||e.pointerId!==t.pid)return false;
 if(e.type==='pointercancel'){hdFinger=null;queue({type:'hdAll',q:t.q},true);return true}
 const p=new DOMPoint(e.clientX-t.x,e.clientY-t.y,0,0).matrixTransform(t.matrix);
 const q=caLocalDrag(t.q,t.k,p.x,p.y,hdSides);
 if(finish)hdFinger=null;queue({type:'hdAll',q},finish);return true
}
function caRealtime(){
 const n=$('caPortrait');
 if(n&&S.headLive)n.innerHTML=caVector(S.headLive,'editFace',hdPins&&!S.shield);
 if(caIn()&&S.hasBody&&$('map'))$('map').innerHTML=schematic()
}