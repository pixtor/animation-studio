// Шесть профилей на общих часах. «Шаг в шаг» временно уравнивает частоту
// только для сравнения. Ни позы в галерее, ни экспорт от этого не меняются.
'use strict';
const RunComparison=(()=>{
 const node=id=>document.getElementById(id);
 const dialog=node('runComparison'),grid=node('runGrid'),speed=node('runSpeed');
 const toggle=node('runToggle'),hint=node('runHint');
 const controls=['runOwn','runSync','runPrev','runNext','runZero','runToggle'];
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const shared=Gait.runTempo(Gait.models.emil);
 let cards=[],frame=0,last=0,job=0,active=false,sync=false,loadId=0;

 function draw(){
   for(const {id,ctx,profile,tempo} of cards){
     const step=sync?shared:tempo;
     const pose=Gait.sample(id,(frame%(2*step))/step,'run');
     const {width:w,height:h}=ctx.canvas;
     ctx.clearRect(0,0,w,h);
     ctx.save();
     ctx.translate(w*.54,h*.947);ctx.scale(h/992,h/992);
     ctx.translate(-pose.x,0);
     Gait.paint(ctx,pose,profile);
     ctx.restore();
   }
   node('runCount').textContent='Кадр '+(frame+1);
 }
 function tick(t){
   if(!active)return;
   const duration=1000/(30*Number(speed.value)),advance=Math.floor((t-last)/duration);
   if(advance>0){
     frame+=advance;last+=advance*duration;
     draw();
   }
   job=requestAnimationFrame(tick);
 }
 function play(on){
   cancelAnimationFrame(job);active=on&&dialog.open&&cards.length>0;
   toggle.textContent=active?'Пауза':'Пуск';
   if(active){last=performance.now();job=requestAnimationFrame(tick)}
 }
 function setMode(together){
   sync=together;frame=0;last=performance.now();
   node('runOwn').setAttribute('aria-pressed',String(!sync));
   node('runSync').setAttribute('aria-pressed',String(sync));
   hint.textContent=sync?'Шаг занимает '+shared+' кадров у всех. Сравни наклон, высоту пятки и мах рук.':
     'Рядом с именем — длительность шага. Нажми на героя, чтобы открыть цикл.';
   for(const c of cards)c.label.textContent=(sync?shared:c.tempo)+' кадров';
   draw();
 }
 function seek(to){
   play(false);frame=Math.max(0,to);draw();
 }
 async function open(session){
   const ticket=++loadId;
   Player.pause();play(false);
   grid.replaceChildren();cards=[];
   for(const id of controls)node(id).disabled=true;
   hint.textContent='Загружаю профили…';node('runCount').textContent='';
   if(!dialog.open)dialog.showModal();
   history.replaceState(null,'',route(session)+'/compare');
   try{
     const items=await Promise.all(Object.entries(cast).map(async([id,c])=>{
       const profile=await Sequence.image(id+'/sit.png');
       const link=document.createElement('a'),cv=document.createElement('canvas');
       link.href='#'+id+'/run';link.style.setProperty('--hero',c.ink);
       link.innerHTML='<b>'+c.name+'</b><small>'+performanceNotes[id].style+'</small><span></span>';
       link.title='Открыть цикл · '+c.name;
       cv.width=372;cv.height=472;cv.setAttribute('aria-hidden','true');
       link.prepend(cv);
       const ctx=cv.getContext('2d');ctx.imageSmoothingQuality='medium';
       return {id,ctx,link,profile,label:link.querySelector('span'),tempo:Gait.runTempo(Gait.models[id])};
     }));
     if(!dialog.open||ticket!==loadId)return;
     cards=items;grid.replaceChildren(...cards.map(c=>c.link));
     for(const id of controls)node(id).disabled=false;
     setMode(false);
     play(!reduced.matches&&!document.hidden);
   }catch(error){
     if(ticket!==loadId)return;
     hint.textContent='Не удалось загрузить профили персонажей.';
     console.error(error);
   }
 }
 toggle.onclick=()=>play(!active);
 node('runOwn').onclick=()=>setMode(false);
 node('runSync').onclick=()=>setMode(true);
 node('runZero').onclick=()=>seek(0);
 node('runPrev').onclick=()=>seek(frame-1);
 node('runNext').onclick=()=>seek(frame+1);
 speed.onchange=()=>{last=performance.now()};
 node('runClose').onclick=()=>dialog.close();
 dialog.addEventListener('keydown',e=>{
   if(e.target.matches('select')||e.ctrlKey||e.altKey||e.metaKey||!cards.length)return;
   if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
     e.preventDefault();seek(frame+(e.key==='ArrowRight'?1:-1));
   }else if(e.key==='Home'){e.preventDefault();seek(0)}
   else if(e.code==='Space'&&!e.target.matches('button:not(#runClose)')){
     e.preventDefault();play(!active);
   }
 });
 dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
 dialog.addEventListener('close',()=>{
   if(dialog.open)return;
   ++loadId;play(false);cards=[];grid.replaceChildren();
   if(location.hash.endsWith('/compare'))history.replaceState(null,'',location.hash.slice(0,-8));
 });
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&dialog.open)play(false)});
 return {open};
})();
