'use strict';
const embedded=window.SLONYATA||null;
const urls=new Map();
const $=id=>document.getElementById(id);
const pad=n=>String(n).padStart(2,'0');
const selected=(a,b)=>a===b?' aria-current="page"':'';
function asset(path){
 if(!embedded)return path.startsWith('../locations/')?path.slice(3):'characters/'+path;
 if(!urls.has(path)){
   const entry=embedded[path];
   if(!entry)throw new Error('В сборке отсутствует '+path);
   const [mime,body]=entry;
   const data=atob(body);
   const bytes=new Uint8Array(data.length);
   for(let i=0;i<bytes.length;i++)bytes[i]=data.charCodeAt(i);
   urls.set(path,URL.createObjectURL(new Blob([bytes],{type:mime})));
 }
 return urls.get(path);
}
function downloadFile(key){
 const name=key.slice(key.lastIndexOf('/')+1);
 return (embedded&&embedded[key][0]==='image/webp')?name.replace(/\.png$/,'.webp'):name;
}
if(embedded){
 document.body.classList.add('embedded');$('portable').hidden=false;
}

const guideNames=['верх','глаза','подбородок','плечи','пояс','пол'];
const ids=Object.keys(cast);
let current, shot=0, lastHero=ids[0],lastMove='travel',lastSheet='turnaround';
function route(session){
 const {id,type,page,wrists,view}=session;
 if(page.combo)return '#'+id+'/'+Combo.url(page.variant,page.seatHands)+(session.gripReplay?'/grip':session.atBench?'/bench':'')+(session.faceZoom?'/face':'');
 const suffix=page.side?'/'+page.side:Angles.suffix(view);
 return '#'+id+'/'+type+suffix+(wrists?'/wrists':'');
}
const moveFor=(id,type)=>hasMotion(id,type)?type:roster[id].motions?.[0]||'travel';
const sheetFor=(id,type)=>Object.hasOwn(modelList(id),type)?type:'turnaround';
function showLooks(id,type,moving,places){
 const owner=roster[id].main||id;
 const variants=Object.keys(guests).filter(k=>guests[k].main===owner);
 const nav=$('looks');
 nav.hidden=places||!variants.length;
 nav.replaceChildren();
 if(nav.hidden)return;
 for(const key of [owner,...variants]){
   const a=document.createElement('a'),face=document.createElement('span');
   a.href='#'+key+'/'+(moving?moveFor(key,type):sheetFor(key,type));
   face.className='face';face.style.backgroundImage='url('+asset(key+'/expressions.png')+')';
   if(key===id)a.setAttribute('aria-current','page');
   a.append(face,roster[key].name);
   nav.append(a);
 }
}
function linkSheet(session){
 const {id,kind,view}=session;
 const file=session.page.gesture?id+'/hands.png':Angles.sheetName(id,kind,view);
 const image=asset(file);
 $('art').src=image;
 $('zoom').href=$('download').href=$('fullSheet').href=$('focusLink').href=$('saveMove').href=image;
 $('zoom').title='Увеличить выбранный рисунок';
 const filename=id+'-'+downloadFile(file), title='Скачать '+filename.split('.').pop().toUpperCase();
 for(const a of [$('download'),$('saveMove')]){a.download=filename;a.textContent=title}
 $('art').alt=roster[id].name+'. '+(Angles.supports(session)?Angles.label(view)+'. ':'')+session.reference.beats.map(b=>b[0]).join(', ')+'.';
}
function show(){
 const [who,view,third,last,detail]=location.hash.slice(1).split('/');
 Player.clear();
 const known=Object.hasOwn(roster,who);
 const id=known?who:lastHero, c=roster[id];
 const views=Object.keys(modelList(id));
 const places=who==='locations';
 const type=hasMotion(id,view)||views.includes(view)?view:known?'turnaround':moveFor(id,lastMove);
 const moving=hasMotion(id,type);
 const kind=Gestures.supports(id,type)?'fingers':moving?motionType(type):type;
 if($('runComparison').open)$('runComparison').close();
 if($('detail').open)$('detail').close();
 if($('locationView').open)$('locationView').close();
 if(!places){
   lastHero=id;
   if(moving)lastMove=type;else lastSheet=type;
 }
 document.documentElement.style.setProperty('--ink',places?'#a13a15':c.ink);
 $('routeMotion').href='#'+id+'/'+moveFor(id,lastMove);
 $('routeModel').href='#'+id+'/'+sheetFor(id,lastSheet);
 $('routeMotion').toggleAttribute('aria-current',!places&&moving);
 $('routeModel').toggleAttribute('aria-current',!places&&!moving);
 $('routePlaces').toggleAttribute('aria-current',places);
 $('cast').innerHTML=ids.map(k=>'<a href="#'+k+'/'+(places||moving?moveFor(k,places?lastMove:type):type)+'"'+selected(k,places?'':c.main||id)+'><span class="face" style="background-image:url('+asset(k+'/expressions.png')+')"></span>'+cast[k].name+'</a>').join('');
 showLooks(id,type,moving,places);
 $('model').hidden=places;$('locations').hidden=!places;
 if(places){Backgrounds.open(view);return}
 const n=views.indexOf(type);
 const page=moving?motionPage(id,type,third):modelSheet(id,type);
 const reference=page.gesture?modelSheet(id,'hands'):page.combo?null:page;
 const captions=reference?.beats.map(b=>b[0])||[],[width,height]=reference?.size||[1,1];
 const list=moving?movementList(id):modelList(id),label=list[kind];
 current={id,type,kind,page,label,moving,reference,view:'profile'};
 const pick=Angles.supports(current)&&Angles.views.includes(third);
 if(pick)current.view=third;
 if(page.gesture&&['left','right'].includes(third))page.side=third;
 const sub=pick||page.side?last:third;
 current.wrists=canZoomHands(id,page)&&sub==='wrists';
 const index=current.wrists?(pick?detail:last):sub;
 document.title=c.name+' · '+label+' · Слонята';
 $('sheet').innerHTML=Object.entries(list).map(([k,name])=>{
   const route=k==='walk'?'travel':k==='run'?'sprint':k;
   return '<a href="#'+id+'/'+(kind===k?type:route)+'"'+selected(kind,k)+'>'+name+'</a>';
 }).join('');
 $('model').toggleAttribute('data-motion',moving);
 $('model').toggleAttribute('data-guest',!!c.main);
 $('model').toggleAttribute('data-speech',kind==='speech');
 $('model').toggleAttribute('data-wide',moving&&page.ids.length>5);
 $('model').toggleAttribute('data-extra',moving&&Hands.enabled(id));
 $('model').toggleAttribute('data-gesture',!!page.gesture);
 $('model').toggleAttribute('data-combo',!!page.combo);
 $('animateHands').hidden=type!=='hands'||!Hands.enabled(id);
 $('animateHands').href='#'+id+'/fingers';
 $('places').innerHTML=acting[id].sets.map(([key,title])=>'<a href="#locations/'+key+'">'+title+'</a>').join('');
 $('name').textContent=c.name;
 const position=pad(n+1)+' / '+pad(views.length);
 $('number').textContent=c.main?'Второй план · '+(moving?label:position):
   moving?'Движения · '+label:'Лист '+position+' · '+label;
 $('intro').textContent=page.title;
 $('details').textContent=page.summary;
 $('art').width=width;
 $('art').height=height;
 if(reference)linkSheet(current);
 $('order').style.setProperty('--n',kind==='speech'?5:captions.length%4===0?4:3);
 $('order').toggleAttribute('data-faces',captions.length===6);
 $('order').innerHTML=captions.map((s,i)=>'<button data-idx="'+i+'"><b>'+pad(i+1)+'</b>'+s+'</button>').join('');
 $('switch').hidden=n!==0;
 $('guides').innerHTML=n===0?c.guides.map((y,i)=>'<i data-s="'+guideNames[i]+'" style="top:'+y*100/height+'%"></i>').join(''):'';
 $('guides').hidden=!$('ruler').checked;
 $('swatches').innerHTML=c.palette.map(item=>{
  const [name,hex]=item.split(' ');
  return '<button type="button" title="Скопировать #'+hex+'" data-color="#'+hex+'"><i style="background:#'+hex+'"></i>'+name+'<b>#'+hex+'</b></button>';
 }).join('');
 $('vehicle').hidden=!c.props;
 $('carName').textContent=c.vehicle||'';
 $('props').innerHTML=(c.props||[]).map(([source,cap])=>{
   const src=asset(id+'/'+source);
   return '<a target="_blank" rel="noopener" href="'+src+'"><span><img alt="" src="'+src+'"></span>'+cap+' ↗</a>';
 }).join('');
 $('note').href=asset(id+'/card.html');
 $('drawing').hidden=$('modelTools').hidden=$('sceneHint').hidden=moving;
 $('motionNotes').hidden=$('returnPlayer').hidden=!moving;
 $('motionFiles').hidden=$('toggleSheet').hidden=!moving||!reference;
 $('exports').hidden=!moving||!hasLayers(page);
 const zoom=reference&&Number.isInteger(+index)&&index>=1&&index<=captions.length;
 if(moving){
   const note={
    fingers:['Как держит кисть',page.spec?.tip],
    combo:['Проба без звука','Правая ладонь опирается на скамью за ногами. Сравни три положения левой руки на одном кадре. «↻ Сесть» начинает с подхода к скамье. «К реплике» ставит на паузу в начале фразы. «Хват» повторяет подъём вдвое медленнее.'],
    walk:page.pass?['На что смотреть','Включи «Опору». Пока вес на ноге, её пятка или носок остаются над одной меткой на полу. Когда вперёд идёт левая нога, ей навстречу движется правая рука.']:['Шаг на месте','Здесь камера следует за тазом. Сравни встречное движение рук и ног. В режиме «По сцене» удобно проверить стопы на неподвижном полу.'],
    run:[performanceNotes[id].style,performanceNotes[id].observe],
    sit:['При подъёме','Сначала подай плечи вперёд над стопами. Затем оторви таз от сиденья и разогни ноги.'],
    squat:['При подъёме','Сними предплечья с коленей. Кисти идут вперёд, пока таз поднимается. Выпрямись, оставляя пятки на полу.'],
    rests:['Опора','В разговоре вес на бедре, в расслабленной позе на тазе, при повороте часть веса переходит на ладонь.'],
    acting:['Пауза','Попробуй остановиться на второй позе. Продолжительность этой паузы меняет всю реакцию.'],
    blink:['Контроль','Проверь, что оба зрачка смотрят в одну точку. При моргании плечи и подбородок остаются на месте.'],
    speech:['Десять форм рта','Попробуй «Саша сушит шишки». На «с» уголки губ расходятся, на «ш» губы собираются и немного выступают вперёд.']
   }[kind];
   $('motionNotes').innerHTML='<strong>'+note[0]+'</strong>'+note[1];
   if(kind==='speech')$('motionNotes').append(speechGuide(page));
   if(page.combo){
     const options=location.hash.split('/').slice(2);
     page.seatHands=options.find(SeatHands.valid)||page.seatHands;
     current.gripReplay=options.includes('grip');
     current.atBench=!current.gripReplay&&options.includes('bench');
     current.faceZoom=options.includes('face');
   }
   const compare=page.run&&index==='compare';
   const four=Angles.supports(current)&&['views','shoulders'].includes(index)?index:false;
   current.compareGrip=page.gesture&&!!page.spec.reference&&index==='compare';
   Player.start(current,!zoom&&!compare&&!current.compareGrip&&!current.atBench,four);
   if(compare)RunComparison.open(current);
 }
 if(zoom)focusShot(index-1,false);
}

// В старых листах две соседние позы заходят за условную границу колонки.
// Ломаная проходит по свободному белому полю между ладонями и обувью.
function mask(id,type,index){
 if(type!=='poses')return '';
 if(id==='ilya'){
  if(index===1)return 'polygon(0 0,71% 0,71% 46%,61% 62%,61% 100%,0 100%)';
  if(index===2)return 'polygon(71% 0,100% 0,100% 100%,61% 100%,61% 62%,71% 46%)';
 }
 if(id==='andrey'){
  if(index===0)return 'polygon(0 0,24% 0,24% 34%,31% 45%,31% 100%,0 100%)';
  if(index===1)return 'polygon(24% 0,100% 0,100% 100%,31% 100%,31% 45%,24% 34%)';
 }
 return '';
}
$('compareRun').onclick=()=>RunComparison.open(current);
function focusShot(index,update=true){
 const {id,type,reference:page}=current;
 if(!page)return;
 const count=page.beats.length;
 Player.pause();
 shot=(index+count)%count;
 const [x,y,r,b]=page.boxes[shot], [width,height]=page.size;
 const [title,action]=page.beats[shot], img=$('panel');
 $('cut').style.setProperty('--ratio',(r-x)/(b-y));
 img.src=$('art').src;
 img.style.width=100*width/(r-x)+'%';
 img.style.height=100*height/(b-y)+'%';
 img.style.left=-100*x/(r-x)+'%';
 img.style.top=-100*y/(b-y)+'%';
 img.style.clipPath=mask(id,type,shot);
 img.alt=title;
 $('shotIndex').textContent=roster[id].name+' · '+current.label+' '+pad(shot+1)+' / '+pad(count);
 $('shotTitle').textContent=title;
 $('action').textContent=action;
 if(!$('detail').open)$('detail').showModal();
 if(update)history.replaceState(null,'',route(current)+'/'+(shot+1));
}
$('detail').addEventListener('close',()=>{
 if(current&&location.hash.startsWith(route(current)+'/')&&/\/\d+$/.test(location.hash)&&!$('detail').open)history.replaceState(null,'',route(current));
});
$('zoom').addEventListener('click',e=>{
 if(e.ctrlKey||e.shiftKey||e.metaKey||e.altKey)return;
 e.preventDefault();
 const b=$('zoom').getBoundingClientRect();
 const {boxes,size:[w,h]}=current.reference;
 const x=(e.clientX-b.left)*w/b.width, y=(e.clientY-b.top)*h/b.height;
 // Выбираем ближайшую рамку даже при нажатии на белый промежуток.
 const distance=boxes.map(([l,t,r,b])=>Math.hypot(Math.max(l-x,0,x-r),Math.max(t-y,0,y-b)));
 focusShot(e.detail?distance.indexOf(Math.min(...distance)):0);
});
$('order').addEventListener('click',e=>{
 const button=e.target.closest('button');
 if(button)focusShot(Number(button.dataset.idx));
});
$('back').onclick=()=>focusShot(shot-1);
$('forward').onclick=()=>focusShot(shot+1);
$('dismiss').onclick=()=>$('detail').close();
$('detail').addEventListener('click',e=>{if(e.target===$('detail'))$('detail').close()});
$('detail').addEventListener('keydown',e=>{
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
  e.preventDefault();
  focusShot(shot+(e.key==='ArrowLeft'?-1:1));
 }
});
let startX=null;
$('cut').addEventListener('pointerdown',e=>{startX=e.clientX;$('cut').setPointerCapture(e.pointerId)});
$('cut').addEventListener('pointerup',e=>{
 if(startX!==null&&Math.abs(startX-e.clientX)>40)focusShot(shot+(e.clientX<startX?1:-1));
 startX=null;
});
$('cut').addEventListener('pointercancel',()=>{startX=null});
$('ruler').addEventListener('change',()=>{$('guides').hidden=!$('ruler').checked});
$('swatches').addEventListener('click',async e=>{
 const b=e.target.closest('button');
 if(!b)return;
 const value=b.dataset.color, label=b.querySelector('b');
 try{
  await navigator.clipboard.writeText(value);
  label.textContent='Готово ✓';
  setTimeout(()=>{label.textContent=value},1100);
 }catch{
  const range=document.createRange();
  range.selectNodeContents(label);
  const sel=window.getSelection();
  sel.removeAllRanges();
  sel.addRange(range);
 }
});
addEventListener('hashchange',()=>{show();if(!$('detail').open)window.scrollTo(0,0)});
show();
