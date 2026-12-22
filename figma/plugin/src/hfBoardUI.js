const sceneNames={foInst:"Экземпляр стопы",foSquat:"Приседание · Play",foPress:"Упор лёжа · Play",foActions:"Стопы в движении",foRoom:"Стопы · обзор",foStart:"Скелет стопы",foNear:"Опоры и сгиб",foTurn:"Восемь ракурсов",foShoes:"Модели обуви",foGround:"Стопы в позах",foSoloDemo:"Пять ключей стопы",foExample:"Эмиль · перекат",foCourt:"Кеды · 75 вариантов",foRunSource:"Кроссовки · 75",foRoll:"Перекат · Play",foMotion:"Обувь в движении",foWalk:"Шаг · Play",foRun:"Толчок · Play",foJump:"Прыжки · Play",foBend:"На носках · Play",haExtra:"Хваты в глубину",haTurn:"Жесты · Play",haControls:"Кисти и глубина","hfLab":"Кисти · обзор","hfStart":"Скелет кисти","hfPoses":"Жесты и ракурсы","hfKey":"Сгибы пальцев","hfPair":"Правая и левая","hfSet":"Хваты предметов","hfProps":"Точки хвата","hfActors":"Эмиль с реквизитом","hfExCup":"Кружка","hfExBottle":"Бутылка","hfExWeight":"Гантель","hfExPhone":"Телефон","hfExMouth":"Трубка кальяна","hfExWelcome":"Приветствие","hfExRail":"Турник","hfExBar":"Штанга","hfFold":"Кулак · Play","hfHold":"Хваты · Play","hfSport":"Турник и штанга · Play",parts:'Части тела',bank:'Исходники',supports:'Детали опоры',joint:'Углы суставов',hands:'Кисти для поз',accessories:'Реквизит',shoulders:'Руки и ноги',neck:'Корпус и шея',"home":"Сборка персонажа","rig":"Свободная поза","figures":"Восемь ракурсов","work26":"Мои позы","example26":"Открыть два ключа","keys26":"Ключи и опоры","anim26":"Все анимации","allposes":"Позы и развороты",run26:'Бег · Play',walk26:'Ходьба · Play',runQ:'Бег в ¾ · Play',walkQ:'Ходьба в ¾ · Play',"show26":"Скакалка · Play","details26":"Хват и стопы · Play","squat26":"Приседание · Play","clip26":"Дубль 01 · Play"};
function boardsPanel(){
 const rows=[['Стопы и обувь','foStart foNear foTurn foInst foShoes foGround foActions foSoloDemo foExample foRunSource foCourt foRoom'],['Стопы в движении','foRoll foBend foWalk foRun foJump foPress foSquat foMotion'],['Кисти и предметы','hfStart hfPoses hands haControls hfSet haExtra hfProps hfActors hfPair hfKey hfLab'],['Позы для настройки','hfExBar hfExRail hfExWeight hfExWelcome hfExCup hfExBottle hfExPhone hfExMouth'],['Кисти в движении','haTurn hfFold hfHold hfSport'],['Сборка','home rig figures work26 allposes keys26'],['Детали','parts bank shoulders neck joint accessories supports'],['Анимации','run26 runQ walk26 walkQ show26 squat26 details26 clip26 anim26']];
 return '<div class="stack">'+caBoards()+rows.map(([t,l])=>'<h3>'+esc(t)+'</h3><div class="navset">'+l.split(' ').map(k=>btn(sceneNames[k],'go:'+k,'')).join('')+'</div>').join('<div class="line"></div>')+'<div class="pale stack"><h2>Приседание</h2><p>Откройте позу с двумя ключами, чтобы изменить движение и собрать свой дубль.</p>'+btn('Открыть два ключа','go:example26','primary','save')+btn('Ключи и опоры','go:keys26','flat')+'</div>'+btn('Проверить сборку','go:check','flat')+'</div>'
}
function howPanel(){const row=(a,b)=>'<li><h2>'+esc(a)+'</h2><p>'+esc(b)+'</p></li>';return '<div class="stack">'+heading('Как собрать движение',caPerson().title)+'<ol class="how">'+row('Выберите героя','Нажмите на портрет, выберите ракурс и создайте позу. У готового образца выберите «Рабочая копия».')+row('Настройте лицо','Во вкладке «Лицо» тяните за точки бровей, век, глаз и рта. Голова вращается независимо от корпуса. Слева и справа обозначают стороны героя.')+row('Поставьте реплику','В блоке «Движения и речь» введите короткую фразу и нажмите «Разложить». Отредактируйте ключи в новой копии и соберите дубль.')+row('Перенесите мимику','В блоке «Передать мимику» выберите героя и нажмите «Перенести». Кнопка «На фигуру» соединит новую голову с телом, сохранив ключи.')+row('Откройте готовое движение','В «Листах» выберите сцену Play. Нажмите «Копия с ключами», чтобы изменить кадры. Для ходьбы и бега в старте позы есть циклы по восемь фаз.')+row('Выберите образ Андрея','Нажмите портрет Андрея, затем выберите основной образ или «Альфа-Андрей».')+'</ol><div class="line"></div><h3>Дополнительно для Эмиля</h3><ol class="how">'+row('Сборка Эмиля','В Design у экземпляра «Поза» выберите «Свободная». У самой фигуры доступны углы конечностей, наклон, поворот головы и эмоция.')+row('Создайте рабочую копию','Для плавной настройки откройте «Позу» здесь и нажмите «Рабочая копия». Сохраняйте в ней исходный размер 854 × 1012.')+row('Возьмите готовый цикл','На вкладке «Листы» выберите бег, ходьбу или скакалку. Выберите ракурс и скопируйте одну позу или весь цикл. В «Ключах» нажмите «Собрать с исходным ритмом».')+row('Направьте движение','Оранжевый цвет обозначает левую сторону Эмиля, бирюзовый — правую. Потяните за кисть или стопу на схеме. Чтобы снова задать углы вручную, снимите фиксацию.')+row('Согните пальцы','В рабочей позе откройте нужную руку и «Пальцы и предмет». Нажмите на палец или потяните его вверх и вниз. Для точных сгибов откройте «Фаланги».')+row('Возьмите предмет','В «Листах» найдите «Точки хвата», выберите компонент и сделайте копию с кистью. В анфас у корпуса можно добавить турник или штангу. Высота управляет сразу двумя руками.')+row('Настройте стопу','Откройте ногу и «Стопа и обувь». Потяните пятку для переката или кончик носка для сгиба. Кнопки «На пятке», «Вся стопа» и «На носке» сразу ставят опору. «Пара на все ключи» меняет модель в каждой позе.')+row('Добавьте ключи','На вкладке «Ключи» добавьте текущую позу. Вернитесь в «Позу», опустите таз при закреплённых стопах. Добавьте второй ключ.')+row('Соберите анимацию','Укажите число шагов и частоту кадров. В созданной рамке нажмите Play. В любой момент можно вернуться к исходной позе.')+'</ol><div class="callout">После смены ракурса проверьте направление рук, точки опоры и порядок слоёв. Исходные образцы сохраняются отдельно от рабочих копий.</div>'+btn('К позе','pose','primary','arrow')+'</div>'}
function view(reset=false){
 if(!cfg)return;
 const y=reset?0:root.scrollTop,kl=$('keys-list'),scroll=kl?kl.scrollTop:0;
 document.querySelectorAll('[data-tab]').forEach(t=>t.classList.toggle('on',tab===t.dataset.tab));
 let html=tab==='boards'?boardsPanel():tab==='how'?howPanel():tab==='face'&&cfg?.hd?hdEditorUI():caIn()?tab==='keys'?caKeysUI():caFigureUI():foSoloUI()?foPanel():tab==='pose'&&foLiveUI()?foEditor():S.kind==='handLibrary'?haMenu():['handSource','handMotion','handProp'].includes(S.kind)?hfWorkOverview():S.kind==='hand'&&tab==='keys'?hfHandKeys():hfEditorOn()?hfUserForm():S.kind==='free'&&!S.shield&&S.p&&S.p.pair&&tab==='pose'?hfSportForm():S.kind==='motion'?moviePanel():tab==='keys'?keysPanel():['none','library'].includes(S.kind)?cfg?.hd?caWelcome():landing():S.kind==='free'&&!S.shield?freePanel():nativePanel();
 root.innerHTML=html;root.scrollTop=y;
 if($('keys-list')){$('keys-list').scrollTop=lastAction==='save'||lastAction==='caKey'&&caKeyNo===S.keys?.length-1||lastAction==='foKey'&&foSel===S.marks?.length-1||lastAction==='fingerKey'&&hfKeyIndex===S.marks?.length-1?1e6:scroll}
}
function switchTab(name){tab=name;view(true)}
function axis(inp,onchange=false){
 const key=inp.dataset.axis,v=Number(inp.value);
 if(!Number.isFinite(v)||inp.value==='')return;
 const control=$('range-'+key);if(!control)return;
 const val=Math.max(+control.min,Math.min(+control.max,v));
 $('num-'+key).value=val;control.value=val;
 if(key.startsWith('hd-')||key.startsWith('ca-')){caUpdateAxis(key,val,onchange);return}
 if(key.startsWith('fo-')){queue(foKey(key.slice(3),val),onchange);return}
 const k=segment==='body'?null:segment;
 queue({type:'axis',k,key,v:['lenA','lenB'].includes(key)?val/100:val},onchange)
}
let batch=null,frameId=0;
function queue(cmd,now=false){
 batch=cmd;
 if(now){if(frameId)clearTimeout(frameId);frameId=0;send(batch);batch=null}
 else if(!frameId)frameId=setTimeout(()=>{if(batch)send(batch);batch=null;frameId=0},48)
}
function update(m){
 if(!m.data)return;
 const fresh=S.id!==m.data.id;
 if(fresh){foOpen=false;foSel=-1;foDrag=null;hfEditReset();drag=null;range=null;idx=Number.isInteger(m.data.selectedKey)?m.data.selectedKey:-1;segment='body';advanced=false;if(m.data.kind==='motion')tab='keys';else if(m.data.id&&tab==='boards')tab='pose';else if(tab==='keys'&&m.data.kind!=='free')tab='pose'}
 if(m.data.footLeg&&m.data.feetLive?.[m.data.footLeg]&&!m.data.shield&&(fresh||m.seq===-1)){hfEdit=false;foOpen=true;segment=m.data.footLeg;tab='pose'}
 if(m.data.fingerArm&&m.data.handsLive?.[m.data.fingerArm]&&!m.data.p?.pair&&(fresh||m.seq===-1)){foOpen=false;hfEdit=true;segment=m.data.fingerArm;tab='pose'}
 caChanged(m,fresh);S=m.data;if(!range&&!hfEditingDrag)hfDraft=null;
 if(S.kind==='hand'&&hfKeyIndex>=S.marks.length)hfKeyIndex=S.marks.length-1;
 if(idx>=0&&S.keys&&idx>=S.keys.length)idx=S.keys.length-1;
 if(hdFinger||range&&/^(hd|ca)-/.test(range)){deferred=m;caRealtime();return}
 if(foDrag||range&&String(range).startsWith('fo-')){deferred=m;foRealtime();return}
 if(drag||range||hfEditingDrag){deferred=m;if($('map')&&(S.kind==='free'||caIn()&&S.hasBody))$('map').innerHTML=schematic();return}
 deferred=null;view(fresh);
 if(m.message)say(m.message);
 else if(S.warnings&&S.warnings.length)say(S.warnings[0],true);
 else if(caIn())say(S.shield?'Образец для копирования.':'Изменения сохранены в Figma.');
 else if(S.kind==='free')say(S.shield?'Образец для копирования.':'Изменения сохранены в выбранной фигуре.');
 else say(S.id?'Выбор на холсте обновлён.':'Выберите персонажа на холсте или создайте позу.')
}
function chooseForm(k,key,v){send({type:S.kind==='free'?'face':'dial',k,key,v})}
function mapAt(e){
 const svg=$('figure');if(!svg||!drag)return;
 const pt=new DOMPoint(e.clientX-drag.x,e.clientY-drag.y,0,0).matrixTransform(drag.matrix);
 if(caIn())return caPostBody('point',[Math.round(drag.base[0]+pt.x),Math.round(drag.base[1]+pt.y)],drag.k);
 return {type:'point',k:drag.k,x:Math.round(drag.base[0]+pt.x),y:Math.round(drag.base[1]+pt.y)}
}
document.addEventListener('pointerdown',e=>{
 if(caPinStart(e)||foDown(e)||hfPointer(e))return;
 const t=e.target;if(t.matches('[data-axis][type=range]'))range=t.dataset.axis;
 if(t.dataset.pin){
  e.preventDefault();const k=t.dataset.pin;drag={k,pid:e.pointerId,x:e.clientX,y:e.clientY,moved:false,base:(S.p[k].pin?S.p[k].aim:S.bones[k].line[2]).slice(),matrix:$('figure').getScreenCTM().inverse()};segment=drag.k;root.setPointerCapture(e.pointerId)
 }else if(t.dataset.seg){segment=t.dataset.seg;view(false)}
});
root.addEventListener('pointermove',e=>{
 if(caPinMove(e)||foMove(e)||hfMove(e))return;
 if(!drag||drag.pid!==e.pointerId)return;
 if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<2&&!drag.moved)return;
 drag.moved=true;const c=mapAt(e);if(c)queue(c)
});
function release(e){
 if(caPinMove(e,true)||foMove(e,true)||hfFinish(e))return;
 if(drag){const d=drag,pt=mapAt(e);drag=null;if(pt&&d.moved&&e.type!=='pointercancel')queue(pt,true);else view(false)}
 if(range){const c=$('range-'+range);range=null;if(c)axis(c,true)}
 if(deferred&&!waiting&&deferred.seq>=last)update(deferred)
}
document.addEventListener('pointerup',release);document.addEventListener('pointercancel',release);
document.addEventListener('input',e=>{const el=e.target;if(el.id==='caLine'){hdText=el.value;return}if(el.dataset.hf&&el.type==='range'){hfInput(el,false);return}if(el.matches('[data-axis][type=range]'))axis(el)});
document.addEventListener('change',e=>{
 const el=e.target,key=el.dataset.choice,ck=el.dataset.check,v=el.value,on=el.checked;
 if(el.dataset.hf){if(!range&&el.dataset.flushed!==el.value)hfInput(el,true);delete el.dataset.flushed;return}
 if(el.dataset.ck!==undefined){caKeyAct('timing',+el.dataset.ck,0,+v);return}
 if(/^(ca|hd)-/.test(ck||key||'')){caChoice(key,ck,v,on);return}
 if((ck||key||'').startsWith('fo-')){foChoice(key,ck,v,on);return}
 if((ck||key||'').startsWith('hf-')){hfFormChange(el,key,ck,v,on);return}
 if(el.dataset.axis){if(!range)axis(el,true);return}
 if(el.id==='fps'||el.id==='steps'){opts[el.id]=Math.max(+el.min,Math.min(+el.max,Math.round(Number(v)||8)));el.value=opts[el.id];$('duration').textContent=duration();return}
 if(['mode','way'].includes(key)){opts[key]=v;$('duration').textContent=duration();return}
 if(['clipcontacts','wires','transparent'].includes(ck)){opts[ck==='clipcontacts'?'contacts':ck]=on;return}
 if(ck){
  if(ck==='both')send({type:'both',on});
  else if(['markers','contacts'].includes(ck))send({type:'flag',key:ck,on});
  else if(ck==='dials')send({type:'dial',key:'axis',k:segment,v:on});
  else if(ck==='pin')send({type:'pin',k:segment,on,a:segment.endsWith('l')?1:0});
  else if(ck==='reverse')send({type:'pole',k:segment,on});
  return
 }
 if(!key)return;
 if(key==='view'){
  if(S.kind==='none'||S.kind==='library'){S.view=+v;return}
  if(S.kind==='free'&&+v===S.view)return;
  send({type:'turn',v:+v},true)
 }else if(key==='phase')send({type:'phase',v:+v});
 else if(key==='wa')send({type:'dial',key:'wa',v:+v});
 else if(key==='z')send({type:'layer',k:segment,v});
 else if(key==='anchor')send({type:'pin',k:segment,on:true,a:+v});
 else if(key.startsWith('dial'))send({type:'dial',k:segment,idx:+key.slice(4),v:+v});
 else if(key==='gesture'||key==='viewHand')chooseForm(segment,key==='gesture'?'Жест':'Ракурс',v);
 else if(key==='turnHead'||key==='emotion')chooseForm('head',key==='turnHead'?'Поворот':'Эмоция',v);
 else if(key==='bootDir'||key==='bootPhase')chooseForm(segment,key==='bootDir'?'Ракурс':'Фаза',v);
 else if(key==='watch')chooseForm('watch','Вид',v)
});
document.addEventListener('click',e=>{
 const el=e.target.closest('button');if(!el||el.disabled)return;
 if(el.id==='stop'){parent.postMessage({pluginMessage:{type:'cancel'}},'*');say('Останавливаю сборку. Ключи сохранятся.');return}
 if(el.id==='center'){send({type:'center'},true);return}
 if(el.id==='refresh'||el.dataset.action==='reload'){send({type:'refresh'},true);return}
 if(el.id==='how'){switchTab(tab==='how'?'pose':'how');return}
 if(el.dataset.tab){switchTab(el.dataset.tab);return}
 if(!el.dataset.action)return;
 const [action,arg]=el.dataset.action.split(':'),i=Number(arg);
 if(action.startsWith('ca')){caClick(action,arg,i);return}
 if(action.startsWith('fo')){foClick(action,arg,i);return}
 if(action.startsWith('hf')){hfAction(action,arg,i);return}
 if(action==='example'){tab='keys';send({type:'go',key:'example26'},true)}
 else if(action==='help'||action==='keys'||action==='pose')switchTab(action==='help'?'how':action);
 else if(action==='go'){if(arg.startsWith('ca')||arg.startsWith('hd')||arg.startsWith('fo')||arg.startsWith('hf')||arg.startsWith('ha')){hfEditReset();tab='pose'}else if(arg==='example26')tab='keys';else if(['squat26','show26','details26','clip26','run26','walk26','runQ','walkQ'].includes(arg))tab='pose';send({type:'go',key:arg},true)}
 else if(action==='sel'){foOpen=false;hfEdit=false;hfDraft=null;segment=arg;advanced=false;view(false)}
 else if(action==='addnew'){send({type:'new',v:S.view},true)}
 else if(action==='new'||action==='copy'){send({type:action,v:S.view},true)}
 else if(action==='advanced'){advanced=!advanced;view(false)}
 else if(action==='resetLimb')send({type:'reset-limb',k:segment});
 else if(action==='origin')send({type:'origin'});
 else if(action==='save'){idx=S.keys.length;send({type:'save'})}
 else if(action==='replace')send({type:'replace',idx});
 else if(action==='recall'){idx=i;send({type:'restore',idx})}
 else if(action==='drop'){idx=-1;send({type:'drop',idx:i})}
 else if(action==='up'||action==='down'){const dir=action==='up'?-1:1;idx=i+dir;send({type:'shift',idx:i,dir})}
 else if(action==='openCycle'){const v=Number($('cycleAngle').value);tab='keys';send({type:'openCycle',mov:arg,v},true)}
 else if(action==='motionCopy'){const i=Number($('startTake').value),v=Number($('directionTake').value);tab=arg==='all'?'keys':'pose';send({type:'motionCopy',all:arg==='all',i,v},true)}
 else if(action==='replay')send({type:'build',opts:{...opts,original:true}},true);
 else if(action==='build')send({type:'build',opts},true);
 else if(action==='source')send({type:'source'},true)
});
window.onmessage=e=>{
 const m=e.data.pluginMessage;if(!m)return;
 if(m.type==='hfArt'){hfReceive(m);return}
 if(m.type==='boot'){cfg=m.config;ready=true;return}
 if(m.type==='note'){say(m.note);return}
 if(m.seq===undefined||m.seq>=waiting||m.seq===-1&&m.type==='error'){waiting=0;busy(false)}
 if(m.type==='motionDownload'){uniDownload(m.clip);return}
 if(m.type==='done'){say(m.result.note);return}
 if(m.type==='error'){
  caNext='';hdFinger=null;hfDraft=null;busy(false);say(m.note,true);
  if(!cfg)root.innerHTML='<div class="stack"><h2>Проверьте макет Эмиля</h2><p>'+esc(m.note)+'</p><p>Откройте рабочий файл Эмиля и повторите загрузку. Менять позу для этого не нужно.</p>'+btn('Прочитать макет заново','reload','primary full','refresh')+'</div>';
  else view(false);return
 }
 if(m.type==='state'){
  if(m.seq!==-1&&m.seq<last&&m.data.id===S.id)return;
  update(m)
 }
};
send({type:'refresh'},true);
</script></body></html>