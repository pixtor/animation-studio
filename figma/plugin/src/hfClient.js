'use strict';
const $=id=>document.getElementById(id),root=$('box'),statusEl=$('msg');
const esc=x=>String(x==null?'':x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ico={
 center:'M3 9V3h6 M15 3h6v6 M21 15v6h-6 M9 21H3v-6 M7 12h10 M12 7v10',refresh:'M20 6v5h-5 M4 18v-5h5 M19 10A7.5 7.5 0 0 0 6 6 M5 14a7.5 7.5 0 0 0 13 4',
 help:'M12 17v.2 M9 9a3 3 0 1 1 5 2c-1.6 1-2 1.4-2 3 M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0',
 add:'M12 5v14 M5 12h14',copy:'M7 15H4V4h11v3 M9 9h11v11H9z',
 arrow:'M4 12h15m-6-6 6 6-6 6',up:'M5 15l7-7 7 7',down:'M5 9l7 7 7-7',drop:'M6 6l12 12M6 18 18 6',
 play:'M7 4v16l13-8z',save:'M12 4 20 12 12 20 4 12z',toggle:'M4 8h15l-4-4 M20 16H5l4 4',redo:'M5 5v6h6 M5 11a7 7 0 1 1 2 6'
};
const icon=(k,s=15)=>'<svg aria-hidden="true" width="'+s+'" height="'+s+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+ico[k]+'"/></svg>';
$('refresh').innerHTML=icon('refresh',17);$('center').innerHTML=icon('center',17);$('how').innerHTML=icon('help',17);
let cfg=null,S={kind:'none',view:1,id:''},tab='pose',segment='body',last=0,waiting=0,idx=-1,ready=false,drag=null,range=null,deferred=null,lastAction='',hope='',advanced=false;
const fmt=x=>String(x<10?'0'+x:x),angle=x=>(x>0?'+':'')+x+'°';
let opts={steps:12,fps:24,mode:'ease',way:'back',wires:false,contacts:false,transparent:false};
function say(m,warn=false){statusEl.textContent=m||'Выберите фигуру на холсте.';statusEl.parentElement.classList.toggle('error',warn)}
function busy(on,cancel=false){document.body.classList.toggle('busy',!!on);$('stop').hidden=!cancel}
function send(cmd,block=false){
 if(!cmd)return;
 const seq=++last;lastAction=cmd.type;
 if(block){waiting=seq;const building=cmd.type==='build'||cmd.type==='fingerBuild'||cmd.type==='foBuild'||cmd.type==='caBuild';busy(true,building);say(building?'Создаю кадры в Figma…':'Обновляю позу…')}
 parent.postMessage({pluginMessage:Object.assign({id:S.id,seq},cmd)},'*');
}
const btn=(label,action,style='',i='',disabled=false,title='')=>'<button type="button" class="'+style+'" data-action="'+action+'"'+(disabled?' disabled':'')+(title?' aria-label="'+esc(title)+'" title="'+esc(title)+'"':'')+'>'+(i?icon(i):'')+esc(label)+'</button>';
const option=(v,label,sel)=>'<option value="'+esc(v)+'"'+(String(v)===String(sel)?' selected':'')+'>'+esc(label)+'</option>';
function choice(key,values,sel,label,disabled=false){return '<select id="'+key+'" aria-label="'+esc(label)+'" data-choice="'+key+'"'+(disabled?' disabled':'')+'>'+values.map(o=>option(Array.isArray(o)?o[0]:o,Array.isArray(o)?o[1]:o,sel)).join('')+'</select>'}
function rowSel(title,key,values,sel,disabled=false){return '<div class="lineitem"><label for="'+key+'">'+esc(title)+'</label>'+choice(key,values,sel,title,disabled)+'</div>'}
function tick(label,key,on,disabled=false){return '<label class="check"><input type="checkbox" data-check="'+key+'" '+(on?'checked ':'')+(disabled?'disabled':'')+'>'+esc(label)+'</label>'}
function field(name,k,value,min,max,step=1,unit='°',disabled=false){
 let v=Math.round(value*10)/10;
 const ex=disabled?' disabled':'',vari=' min="'+Math.min(min,Math.floor(v))+'" max="'+Math.max(max,Math.ceil(v))+'" step="'+step+'" value="'+v+'" data-axis="'+k+'"'+ex;
 return '<div class="field"><label for="num-'+k+'">'+esc(name)+'</label><input aria-label="'+esc(name)+'" type="range" id="range-'+k+'"'+vari+'><input id="num-'+k+'" aria-label="'+esc(name)+' числом" type="number"'+vari+'><small>'+unit+'</small></div>'
}
function heading(t,tag){return '<div class="row between"><h1 class="title" title="'+esc(t)+'">'+esc(t)+'</h1><span class="tag">'+esc(tag)+'</span></div>'}
function segments(){return '<div class="seg five">'+[['body','Корпус'],['ra','Пр. рука'],['la','Лев. рука'],['rl','Пр. нога'],['ll','Лев. нога']].map(([k,t])=>btn(t,'sel:'+k,segment===k?'on':'','',false,cfg.parts[k]||'Корпус и голова')).join('')+'</div>'}
function choices(allow=true){return choice('view',cfg.dirs.map((v,i)=>[i,v]),S.view,'Ракурс',!allow)}
function listLink(name,key){return btn(name,'go:'+key,'flat')}
function landing(){let text=S.kind==='library'?'Выбран исходный компонент. Скопируйте экземпляр из «Свободной позы» или создайте фигуру ниже.':'Выберите Эмиля целиком или вложенную часть его скелета. Для новой позы выберите ракурс ниже.';
return '<div class="stack">'+heading('Поза Эмиля','8 ракурсов')+'<div class="hero"><svg width="73" height="118" viewBox="0 0 80 128" aria-hidden="true"><g fill="none" stroke="#1b2b48" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"><path d="M37 33v35m-13-31 13-4 14 4M26 70l11-2 13 2M24 37 15 56 6 43M51 37 62 55 74 40M26 70 14 94 17 117H6M50 70l12 20-11 24 11 2"/><circle cx="37" cy="16" r="11" fill="#fff"/><g stroke-width="3" fill="#41c9c4"><circle cx="24" cy="37" r="4.3"/><circle cx="15" cy="56" r="4.3"/><circle cx="26" cy="70" r="4.3"/><circle cx="14" cy="94" r="4.3"/></g><g stroke-width="3" fill="#ffb14d"><circle cx="51" cy="37" r="4.3"/><circle cx="62" cy="55" r="4.3"/><circle cx="50" cy="70" r="4.3"/><circle cx="62" cy="90" r="4.3"/></g></g></svg><div class="stack sm"><h2>С чего начать</h2><p>'+text+'</p></div></div><div class="row">'+choices()+btn('Создать позу','new','primary','add')+'</div><div class="line"></div>'+hfShortcuts()+'<h2>Стопа и обувь</h2><div class="two">'+btn('Новая стопа','foNew','flat','add')+listLink('Скелет стопы','foStart')+listLink('Перекат · Play','foRoll')+listLink('Обувь в движении','foMotion')+'</div><h2>Примеры в макете</h2><div class="two">'+listLink('Свободная поза','rig')+listLink('Рабочие скелеты','figures')+listLink('Позы и развороты','allposes')+listLink('Скакалка · Play','show26')+listLink('Бег в ¾ · Play','runQ')+listLink('Ходьба в ¾ · Play','walkQ')+'</div>'+btn('Приседание · открыть два ключа','example','full','save')+'<div class="callout">Чтобы изменить готовую позу, выделите её на холсте и нажмите «Рабочая копия». Исходный компонент сохранится.</div>'+btn('Как собрать движение','help','link','arrow')+'</div>'
}
function nativePanel(){
 const isNative=['native','wrapped'].includes(S.kind),isRope=S.kind==='rope'||S.kind==='gait',shield=S.shield;
 let s=heading(isNative?'Свободная поза':isRope?S.mov:shield?'Образец скелета':'Готовая поза',S.kind==='free'?'Копирование':S.master?'Исходник':'Экземпляр');
 if(isNative||isRope)s+='<div class="two">'+choices()+(isNative?choice('wa',[-12,0,12].map(a=>[a,'Наклон '+angle(a)]),S.wa,'Наклон'):choice('phase',Array.from({length:S.count||18},(_,i)=>[i+1,'Фаза '+fmt(i+1)]),S.phase,'Фаза'))+'</div>';
 if(isNative){
  s+=segments();
  if(segment==='body'){
   if(S.details.face)s+=rowSel('Поворот головы','turnHead',cfg.faces,S.details.face['Поворот'])+rowSel('Эмоция','emotion',cfg.emotions,S.details.face['Эмоция']);
   s+='<p>Выберите руку или ногу. Углы отсчитываются от её начального положения. Стороны указаны относительно Эмиля.</p>';
  }else{
   const k=segment,h=S.details.hands[k],a=cfg.axes[k];
   s+='<div class="row between"><h2>'+esc(cfg.parts[k])+'</h2>'+tick('Оси','dials',S.dials[k])+'</div><div class="three">'+a.map((t,i)=>'<div class="stack sm"><small>'+esc(t)+'</small>'+choice('dial'+i,cfg.opts[k][S.view][i].map(v=>[v,angle(v)]),S.limbs[k][i],t)+'</div>').join('')+'</div>';
   if(h)s+=rowSel('Жест','gesture',cfg.gestures,h['Жест'])+rowSel('Кисть','viewHand',cfg.projections,h['Ракурс']);
  }
  s+='<div class="inset"><p>Для смены направления с сохранением углов используйте ракурс в этой панели. Если угол недоступен, подберётся ближайший.</p></div>';
 }else{
  s+='<h2>'+esc(S.label||S.title)+'</h2><p>'+(S.master?'Скелет уже собран. Создайте рабочую копию, чтобы настроить суставы, сохранив исходную позу.':shield?'В рабочих образцах сохраняется исходное положение суставов.':'Смену варианта можно делать в панели Design. На копии доступны произвольные углы и точки опоры.')+'</p>';
 }
 s+='<div class="line"></div>'+btn('Рабочая копия','copy','primary full','copy')+'<p>В копии можно тянуть кисть или стопу на схеме, закрепить опоры, настроить спину и сохранить ключи для анимации.</p>';
 if(S.kind==='preset')s+='<div class="pale stack"><h2>Готовое движение</h2>'+rowSel('Ракурс цикла','cycleAngle',cfg.dirs.map((v,i)=>[i,v]),S.view)+'<div class="two">'+btn('Бег · 8 ключей','openCycle:run','flat','play')+btn('Ходьба · 8 ключей','openCycle:walk','flat','play')+'</div><p>Цикл откроется в «Моих позах» отдельной копией.</p></div>';
 return '<div class="stack">'+s+'</div>'
}