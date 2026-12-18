// Неподвижная сцена и персонаж рисуются на разных холстах.
// Для кадров разной ширины масштаб сохраняется по всему упражнению.
'use strict';
const Player=(()=>{
 const $=id=>document.getElementById(id);
 const board=$('board'), sky=$('ground'), stage=$('stage'), strip=$('strip');
 const back=sky.getContext('2d'), ctx=stage.getContext('2d');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const memo=new Map();
 let state=null,frame=0,override=null,job=0,playing=false,cycle=true,last=0;
 let cycleBeforeCombo=true,speedBeforeGrip=null;
 let image,profile,turnaround,landscape,ready=false,worldId=0,touch=null,expandedFocus;
 const load=async path=>{
   const url=asset(path);
   if(memo.has(url))return memo.get(url);
   const img=new Image();
   img.src=url;
   const pending=img.decode().then(()=>img);
   memo.set(url,pending);
   if(memo.size>12)memo.delete(memo.keys().next().value);
   return pending;
 };
 const mark=(node,on)=>node.toggleAttribute('aria-current',on);
 const wordFrames=n=>(n%100>=11&&n%100<=14)?'кадров':n%10===1?'кадр':(n%10>=2&&n%10<=4)?'кадра':'кадров';
 const cycleScale=p=>p.bend?.45:.75;
 const f2=n=>String(n).padStart(2,'0');
 function button(){
   $('angleToggle').textContent=playing?'Пауза':'Пуск';
   $('playIcon').setAttribute('d',playing?'M4 3h4v14H4zM12 3h4v14h-4z':'M5 3v14l12-7z');
   $('play').title=(playing?'Пауза':'Воспроизвести')+' (пробел)';
   $('play').setAttribute('aria-label',playing?'Пауза':'Воспроизвести');
 }
 function pause(){
   playing=false;
   cancelAnimationFrame(job);button();
 }
 function tick(t){
   if(!playing||!state||!ready)return;
   const step=1000/(30*Number($('speed').value));
   const advance=Math.floor((t-last)/step);
   if(advance>0){
     last+=step*advance;
     const count=state.page.total;
     if(!cycle&&frame+advance>=count){pause();seek(count-1);return}
     const start=state.gripReplay?state.page.gripStart:0;
     const next=frame+advance;
     seek(next<count?next:start+(next-count)%(count-start));
   }
   job=requestAnimationFrame(tick);
 }
 function play(){
   if(!state||!ready||$('player').hidden||document.hidden)return;
   if(playing)return;
   if(override!==null||frame===state.page.total-1)seek(state.gripReplay?state.page.gripStart:0);
   playing=true;button();last=performance.now();job=requestAnimationFrame(tick);
 }
 function toggle(){if(playing)pause();else play()}
 function measure(){
   const scene=Stage.layout(state,stage.width,stage.height,landscape,$('world').value);
   if(state.faceZoom)scene.detail=true;
   else if(scene.combo){
     // Место для фразы оставляем на всей длине пробы. Иначе при
     // появлении текста камера и пол подпрыгивали бы вместе с ним.
     const pixel=Math.min(devicePixelRatio||1,2.4);
     const spare=scene.h/2-454*scene.scale;
     const reserve=Math.max(0,40*pixel-spare)*1.12;
     if(reserve>0)return {...Combo.layout(scene.w,scene.h-reserve,scene.variant),h:scene.h};
   }
   return scene;
 }
 function drawSet(){
   if(!state||!ready)return;
   Stage.background(back,state,measure(),landscape,$('world').value,$('bones').checked);
 }

 function drawCel(g,p,i){
   const [x,y,right,b]=p.bounds[i],w=right-x,h=b-y;
   const [sw,sh]=p.size;
   const cx=p.anchor?p.anchor[i]:(x+right)/2;
   const cy=p.anchor||p.kind==='rests'?b:y;
   const margin=6;
   const l=Math.max(0,x-margin),t=Math.max(0,y-margin);
   const rw=Math.min(sw,right+margin)-l,rh=Math.min(sh,b+margin)-t;
   g.drawImage(image,l,t,rw,rh,l-cx,t-cy,rw,rh);
 }
 function figure(g,p,f,ghost=false){
   const scene=measure(),{id}=state;
   g.save();
   if(ghost)g.globalAlpha=.16;
   if(hasLayers(p)){
     const shade=!ghost&&p.gait&&(landscape&&p.pass?'#281f212e':'#53484211');
     Stage.paint(g,Stage.pose(id,p,f),image,scene,!ghost&&$('bones').checked,shade);
   }else{
     g.translate(scene.ox,scene.oy);g.scale(scene.scale,scene.scale);
     let i=override??p.poseAt(f);
     if(ghost){
       let j=f;
       while(j>0&&p.poseAt(j)===i)j--;
       i=p.poseAt(j);
       g.globalCompositeOperation='multiply';
     }
     drawCel(g,p,i);
   }
   g.restore();
 }
 function highlight(i){
   const p=state.page;
   const phase=strip.querySelector('[data-pose="'+i+'"]');
   const old=strip.querySelector('[aria-current]');
   if(old!==phase){if(old)mark(old,false);if(phase)mark(phase,true)}
 }
 function draw(){
   if(!ready||!state||!stage.width||!stage.height||$('player').hidden)return;
   const p=state.page;
   ctx.clearRect(0,0,stage.width,stage.height);ctx.imageSmoothingQuality='high';
   const ghost=$('ghost').checked&&!$('ghostLabel').hidden;
   if(ghost&&(p.gait||p.bend))figure(ctx,p,p.pass||p.bend?Math.max(0,frame-3):(frame+p.total-3)%p.total,true);
   if(state.wrists)Gestures.inspect(ctx,Stage.pose(state.id,p,frame)[0],state.view,$('bones').checked,measure().cam);
   else figure(ctx,p,frame);
   if(ghost&&!p.gait&&!p.bend)figure(ctx,p,frame,true);
   let i=override??p.poseAt(frame),title=p.beats[i][0];
   if(p.take){
     const letter=speech.highlight(override===null?frame:-1);
     if(letter&&!title.includes(letter))title=letter+' → '+title;
   }
   if(p.kind==='blink'&&state.type==='look'&&i===0)title='Прямо';
   if(p.combo){
     const act=Combo.performance(frame,p.variant,p.seatHands);
     $('speechCue').hidden=!act.words;
     $('speechCue').textContent=act.words;
     $('currentExpression').textContent=act.mood;
     $('currentLips').textContent=act.words?'Губы · '+act.label:
       act.shut>.28?'Стиснул зубы':act.puff>.44?'Выдох':act.smile>.62?'Улыбка':'Пауза';
     if(p.variant==='bend'&&p.seatHands==='brace'&&frame>=188&&frame<242)title='Упор';
     if(frame>=p.contact-2&&frame<=p.lift)title='Хват';
     if(p.variant==='squat'&&frame>=151&&frame<178)title='Сидит';
     if(p.variant!=='seated'&&frame>=p.total-10)title='С сумкой';
   }
   if(p.pass){
     const u=Stage.runFrame(p,frame);
     if(!p.run&&u<0){title=u===-1?'Стойка':'Первый шаг';i=null}
     if(!p.run&&u>3){title=u===4?'Остановился':'Торможение';i=null}
     if(p.run&&!['front','back'].includes(state.view)&&frame<p.tempo){title='Вбегает';i=null}
     if(p.run&&!['front','back'].includes(state.view)&&frame>=p.total-p.tempo){title='Выбегает';i=null}
   }
   if((p.kind==='sit'||p.kind==='squat')&&frame>=p.keys[3]&&i<3){
     title=['Стоит','Выпрямление','Подъём'][i];
   }
   if(p.approach&&frame<p.lead){title='Подход';i=null}
   highlight(i);
   $('playingNote').textContent=title;
   $('frame').value=override===null?f2(frame+1)+' / '+f2(p.total):'Поза '+(override+1);
   $('time').value=frame;
   $('time').setAttribute('aria-valuetext',title+' · кадр '+(frame+1)+' из '+p.total);
   drawViews(title);
 }

 function size(){
   if(!ready||!state||$('player').hidden)return;
   const pixel=Math.min(devicePixelRatio||1,2.4);
   const portrait=board.hasAttribute('data-phone');
   const h=portrait?Math.min(board.clientWidth*16/9,board.clientHeight):board.clientHeight;
   // Для пробежки держим ширину кадра в пределах траектории даже на широком мониторе.
   const w=portrait?h*9/16:state.page.pass&&state.page.run?Math.min(board.clientWidth,h*16/9):board.clientWidth;
   for(const node of [sky,stage]){
     node.style.width=w+'px';node.style.height=h+'px';
     node.style.left=(board.clientWidth-w)*.5+'px';node.style.top=(board.clientHeight-h)*.5+'px';
   }
   const width=Math.round(w*pixel),height=Math.round(h*pixel);
   if(width===0||height===0)return;
   if(width!==stage.width||height!==stage.height){
     for(const g of [sky,stage]){g.width=width;g.height=height}
   }
   drawSet();draw();
 }
 function seek(to){
   if(!state)return;
   frame=Math.max(0,Math.min(state.page.total-1,Math.round(to)));
   if(state.atBench&&frame!==state.page.seatKey){
     state.atBench=false;
     viewSettings();history.replaceState(null,'',route(state));
   }
   if(state.gripReplay&&frame<state.page.gripStart)gripMode(false);
   override=null;draw();
 }
 function step(delta){
   if(!state)return;
   pause();
   const n=state.page.total;seek((frame+delta+n)%n);
 }
 function jump(index){
   if(!state)return;
   pause();const p=state.page,k=p.keys[index];
   if(k<0){override=p.ids[index];draw()}
   else seek(k);
 }
 function jumpNext(delta){
   const p=state.page;
   jump(adjacentKey(p,frame,delta,override));
 }
 function thumbnails(){
   const {id,page:p}=state;
   strip.style.setProperty('--keys',p.ids.length);
   const marks=[];
   for(const [at,i] of p.ids.entries()){
     const title=p.beats[i][0],button=document.createElement('button'),c=document.createElement('canvas');
     button.dataset.pose=i;
     button.title=title+' — '+p.beats[i][1];
     button.setAttribute('aria-label',title);
     button.onclick=()=>jump(at);
     if(!p.combo&&!p.gesture)button.ondblclick=()=>focusShot(i);
     button.append(c);
     c.width=p.combo?124:p.gesture?184:p.gait?(p.run?158:118):p.anchor?130:p.kind==='rests'?143:218;c.height=192;
     const g=c.getContext('2d');
     g.imageSmoothingQuality='high';
     if(p.combo||p.gesture){
       const scene=Stage.layout(state,c.width,c.height,null);
       Stage.paint(g,Stage.pose(id,p,p.keys[at]),image,scene);
     }else if(p.bend){
       const s=Gait.lower(id,p.lowerAt(p.keys[i]),p.kind);
       g.scale(.19,.19);g.translate(c.width/.38+6,956);
       Gait.paint(g,s,image);
     }else if(p.gait){
       const s=Gait.keyPose(id,p.run?'run':'walk',i);
       g.scale(.19,.19);g.translate(c.width/.38,956);
       Angles.draw(g,s,state.view,image);
     }else{
       g.drawImage(image,...thumbnailRect(p,i,c.width,c.height));
     }
     const label=document.createElement('span');label.textContent=title;button.append(label);
     const n=document.createElement('small');n.textContent=p.kind==='speech'?(i?title.replaceAll(' · ',''):'—'):f2(at+1);button.append(n);
     strip.append(button);
     if(p.keys[at]>=0)marks.push('<i style="left:'+(100*p.keys[at]/(p.total-1))+'%"></i>');
   }
   $('ticks').innerHTML=marks.join('');
 }

 function setSheet(on){
   if(!state||(on&&!state.reference))return;
   if(on){pause();expand(false)}
   $('player').hidden=on;$('drawing').hidden=!on;$('modelTools').hidden=!on;
   $('sceneHint').hidden=!on;
   if(!on)size();
 }
 function expand(force){
   const el=$('player'),set=force??!el.classList.contains('expanded');
   if(set===el.classList.contains('expanded'))return;
   el.classList.toggle('expanded',set);
   $('enlarge').title=set?'Свернуть (Esc)':'Увеличить просмотр';
   $('enlarge').setAttribute('aria-label',$('enlarge').title);
   $('enlarge').querySelector('path').setAttribute('d',set?'M8 3v5H3m14 0h-5V3M3 12h5v5m4 0v-5h5':'M3 8V3h5m4 0h5v5M3 12v5h5m4 0h5v-5');
   for(const node of document.querySelectorAll('header,.bar,main>.side,.tools,footer'))node.inert=set;
   if(set){expandedFocus=document.activeElement;board.focus({preventScroll:true})}
   else expandedFocus?.focus?.({preventScroll:true});
   size();
 }
 async function setWorld(){
   const req=++worldId;
   const file=$('world').value;
   if(!file||!state.page.pass){landscape=null;size();return}
   const im=await load('../locations/'+file+'.png');
   if(req!==worldId||!state)return;
   landscape=im;size();
 }
 // У четырёх ячеек одни часы, один номер кадра и одна поза.
 const camera=$('camera'),dialog=$('angleDialog');
 const cells=new Map();
 for(const v of Angles.views){
   const b=document.createElement('button'),c=document.createElement('canvas'),n=document.createElement('span');
   b.type='button';b.dataset.view=v;n.textContent=Angles.label(v);
   b.title='Открыть на этом кадре · '+n.textContent;
   c.width=466;c.height=620;c.setAttribute('aria-hidden','true');
   b.append(c,n);$('angleGrid').append(b);cells.set(v,c.getContext('2d'));
 }
 const artFor=view=>Angles.active(view)?turnaround:profile;
 // Сверка в одном масштабе. Сверху — неподвижный фрагмент turnaround,
 // снизу — живая поза в системе координат корпуса. Подъём плеча остаётся
 // виден, вертикальное перемещение при отталкивании на сравнение не влияет.
 const modelX={front:225,quarter:610,profile:979,back:1346};
 function paired(g,q,v){
   const {width:w,height:h}=g.canvas,half=h*.5,k=(half-3)/414;
   const rw=332;
   g.drawImage(turnaround,modelX[v]-rw*.5,0,rw,414,(w-rw*k)*.5,0,rw*k,half-3);
   g.fillStyle='#deded6';g.fillRect(0,half-3,w,3);
   g.fillStyle='#f7f6f1';g.fillRect(0,half,w,half);
   g.save();g.beginPath();g.rect(0,half,w,half);g.clip();
   const adjust=v==='profile'?55:v==='quarter'?37:0;
   g.translate(w*.5+(q.run?adjust:0)*k,half+3+(520-q.y)*k);
   g.scale(k,k);Angles.draw(g,q,v,artFor(v),$('bones').checked);g.restore();
 }
 let inspect=false;
 function setInspection(value){
   inspect=value;
   const suffix=inspect?'/shoulders':'/views';
   $('angleMatch').setAttribute('aria-pressed',String(inspect));
   $('angleHint').textContent=inspect?'Сверху модель, снизу движение.':'Нажми на ракурс, чтобы открыть его крупно.';
   for(const a of $('angleModes').children){
     const kind=a.hash.split('/')[1];
     mark(a,kind===state.page.kind);
     a.href='#emil/'+kind+Angles.suffix(state.view)+suffix;
   }
   history.replaceState(null,'',route(state)+suffix);
 }
 function drawViews(title){
   if(!dialog.open)return;
   const {page:p,id}=state,[q]=Stage.pose(id,p,frame);
   for(const [v,g] of cells){
     const {width:w,height:h}=g.canvas;
     g.clearRect(0,0,w,h);g.imageSmoothingQuality='high';
     if(inspect){paired(g,q,v);continue}
     g.fillStyle='#f6f5f0';g.fillRect(0,h*.93,w,h*.07);
     g.save();g.translate(w*.5+(v==='quarter'?12:v==='profile'?10:0),h*.93);
     g.scale(h/1035,h/1035);
     Angles.draw(g,q,v,artFor(v),$('bones').checked);g.restore();
   }
   $('anglePhase').textContent=title;
   $('angleCount').value=$('frame').value;
   $('angleTime').value=frame;
   $('angleTime').setAttribute('aria-valuetext',$('time').getAttribute('aria-valuetext'));
 }
 function allAngles(match=false){
   if(!ready||!state||!Angles.supports(state))return;
   const {page:p}=state;
   setInspection(match);
   $('angleSpeed').value=$('speed').value;$('angleBones').checked=$('bones').checked;
   $('angleTime').max=p.total-1;
   $('angleTitle').textContent=cast[state.id].name+' · четыре ракурса';
   if(!dialog.open)dialog.showModal();
   button();draw();
 }
 function viewSettings(){
   const {page:p,id,type,view}=state;
   const suffix=p.side?'/'+p.side:Angles.suffix(view)+(state.wrists?'/wrists':'');
   $('wristZoom').hidden=!canZoomHands(id,p);
   $('wristZoom').setAttribute('aria-pressed',String(state.wrists));
   $('bonesText').textContent=p.gesture||state.wrists?'Пальцы':'Опора';
   $('ghostLabel').hidden=state.wrists||(!p.gait&&!p.anchor);
   $('seatActions').hidden=!p.combo;
   if(p.combo)for(const b of $('seatStyles').children)b.setAttribute('aria-pressed',String(b.dataset.seat===p.seatHands));
   $('handSide').hidden=!p.gesture;
   $('compareGrip').hidden=!(p.gesture&&p.spec.reference);
   if(p.gesture)$('handSide').value=p.side||p.spec.hand;
   $('routeMotion').href=route(state);
   const active=p.combo?Combo.url(p.variant):type;
   const option=p.combo?(state.gripReplay?'/grip':state.atBench?'/bench':'')+(state.faceZoom?'/face':''):suffix;
   $('faceZoom').setAttribute('aria-pressed',String(!!state.faceZoom));
   $('takes').innerHTML=p.choices.map(([k,label])=>'<a href="#'+id+'/'+k+option+'"'+selected(k,active)+'>'+label+'</a>').join('');
   if(Angles.supports(state)){
     for(const b of camera.querySelectorAll('[data-view]'))b.setAttribute('aria-pressed',String(b.dataset.view===view));
     for(const a of $('sheet').children){
       const mode=a.hash.split('/')[1];
       if(['walk','run','sprint','travel'].includes(mode))a.href='#'+id+'/'+mode+suffix;
     }
   }
   const name=state.wrists?'Кисти крупно. '+Angles.label(view)+'. ':
     p.combo?(state.faceZoom?'Предпросмотр лица. Экспорт в полный рост. ':'Ракурс ¾. ')+'Левая рука · '+SeatHands.styles[p.seatHands]+'. ':p.gesture?(p.side||p.spec.hand)==='left'?'Левая рука. ':'Правая рука. ':
     Angles.supports(state)?Angles.label(view)+'. ':'';
   $('stage').setAttribute('aria-label',roster[id].name+'. '+p.title+'. '+name+p.summary);
   $('exportCycle').textContent=p.combo?'8 поз PNG ↓':p.gesture?'Жест PNG ↓':'Цикл PNG ↓';
   if(p.gesture||p.combo){
     $('exportNote').textContent=name+(p.combo?'Восемь ключевых поз на одном листе, по четыре в ряд.':
       'Весь жест на прозрачном фоне, '+p.total+' '+wordFrames(p.total)+' по шесть в ряд.');
     $('cycleHelp').textContent=p.combo?'Поза PNG сохраняет текущий кадр 9∶16. В ZIP вся связка и разметка мимики без надписей плеера.':
       'Точки на кисти и линии видны только в плеере. Цветные точки отмечают запястье, пальцы и место захвата.';
     $('layerHelp').textContent=(p.combo?'Камера следует за Эмилем. Скамейка и сумка на слое с героем. ':'')+
       'В motion.json есть положение запястья, кончики пальцев и степень сгиба каждого пальца.';
     return;
   }
   const count=p.bend?p.total-p.lead:2*p.tempo;
   $('exportNote').textContent=(state.wrists?'В PNG и ZIP сохраняется вся фигура. ':name)+'Фон прозрачный. '+(p.bend?'Спуск и подъём':'Два шага')+' · '+count+' '+wordFrames(count)+' при 30 к/с, по шесть в ряд.';
   if(p.gait){
     const [dx,dy]=Angles.delta(view,2*p.stride*cycleScale(p));
     const fmt=d=>Number(d.toFixed(3)).toLocaleString('ru-RU');
     const direction=Angles.active(view)?'по X на '+fmt(dx)+' и по Y на '+fmt(dy):'влево на '+fmt(-dx);
     $('cycleHelp').textContent='Один шаг занимает '+p.tempo+' '+wordFrames(p.tempo)+'. Для листа «Цикл PNG» сдвинь героя '+direction+' пикс. за два шага. При смене масштаба измени и расстояние. Оранжевый цвет в «Опоре» отмечает левую сторону героя, синий — правую.';
   }else if(p.bend){
     $('cycleHelp').textContent='У листа «Цикл PNG» все кадры привязаны к стопам. Совмести нижние края ячеек. Чтобы сохранить ещё и шаги, выбери «С подходом» и скачай ZIP.';
   }
   $('layerHelp').textContent=p.gait&&!p.pass?
     (Angles.active(view)?'В motion.json сдвиг за кадр записан по X в offsetPerFrame и по Y в offsetYPerFrame. Положительные значения направлены вправо и вниз.':'Для движения по своему фону сдвигай слой по горизонтали на offsetPerFrame за кадр. Для готового прохода выбери «По сцене».'):
     'Движение уже записано в кадрах. Совмести верхние левые углы слоёв и оставь одинаковый масштаб.';
 }
 $('wristZoom').onclick=()=>{
   if(!ready||!canZoomHands(state.id,state.page))return;
   state.wrists=!state.wrists;
   viewSettings();size();
   history.replaceState(null,'',route(state));
 };
 // На листе показана одна сторона каждой кисти. И в окне сравнения,
 // и при переходе из него используем именно эту руку, с часами слева.
 const gripDialog=$('gripDialog');
 let compared=null;
 async function compareGrip(){
   const session=state;
   if(!session?.page.spec?.reference||!ready||gripDialog.open)return;
   pause();
   const {id,type,page:{spec}}=session;
   const {match:[f,x,y,width],center,scale}=GripArt.table[type];
   const q=Gestures.sample(id,type,f,spec.hand);
   let img;
   try{img=await load(id+'/hands.png')}
   catch(err){
     if(state===session)$('playingNote').textContent='Не удалось открыть лист кистей';
     return;
   }
   if(state!==session||document.querySelector('dialog[open]'))return;
   const surface=name=>{
     const node=$(name);
     node.width=node.height=width*2;
     const c=node.getContext('2d');
     c.scale(2,2);c.translate(-x,-y);
     c.imageSmoothingQuality='high';
     return c;
   };
   surface('gripModel').drawImage(img,0,0);
   // Та же отрисовка, что в плеере. Совмещаем точку хвата с листом.
   Gestures.draw(surface('gripShot'),q,{ox:center[0]-q.anchor[0]/scale,
     oy:center[1]-q.anchor[1]/scale,scale:1/scale});
   $('gripTitle').textContent=spec.name;
   $('gripCounter').textContent='Кадр '+(f+1);
   $('gripSide').textContent=spec.hand==='left'?'Левая рука':'Правая рука';
   $('gripJump').textContent='К кадру '+(f+1);
   compared=session;
   gripDialog.showModal();
   history.replaceState(null,'',route(session)+'/compare');
 }
 $('compareGrip').onclick=compareGrip;
 $('gripClose').onclick=()=>gripDialog.close();
 gripDialog.onclick=e=>{if(e.target===gripDialog)gripDialog.close()};
 gripDialog.onclose=()=>{
   if(compared&&state===compared&&location.hash===route(state)+'/compare')
     history.replaceState(null,'',route(state));
   compared=null;
 };
 $('gripJump').onclick=()=>{
   if(!compared||state!==compared)return;
   const {type,page:{spec}}=state;
   gripDialog.close();
   $('handSide').value=spec.hand;
   $('handSide').onchange();
   seek(GripArt.table[type].match[0]);
   board.focus({preventScroll:true});
   board.scrollIntoView({block:'center'});
 };
 $('handSide').onchange=()=>{
   if(!state?.page.gesture)return;
   stopExport();
   state.page.side=$('handSide').value;
   viewSettings();sequenceLabel();
   if(ready){strip.replaceChildren();thumbnails();draw()}
   history.replaceState(null,'',route(state));
 };
 function choose(v){
   if(!ready||!Angles.supports(state)||!Angles.views.includes(v))return;
   if(dialog.open)dialog.close();
   if(state.view!==v){
     stopExport();
     state.view=v;image=artFor(v);
     viewSettings();linkSheet(state);sequenceLabel();
     strip.replaceChildren();thumbnails();size();
     last=performance.now();
   }
   history.replaceState(null,'',route(state));
 }
 for(const root of [camera,$('angleGrid')])root.addEventListener('click',e=>{
   const b=e.target.closest('button[data-view]');if(b)choose(b.dataset.view);
 });
 $('allAngles').onclick=()=>allAngles();
 $('angleMatch').onclick=()=>{setInspection(!inspect);draw()};
 $('angleClose').onclick=()=>dialog.close();
 $('angleSpeed').innerHTML=$('speed').innerHTML;
 $('angleSpeed').onchange=e=>{$('speed').value=e.target.value;last=performance.now()};
 $('angleBones').onchange=e=>{$('bones').checked=e.target.checked;size()};
 $('angleTime').oninput=e=>{pause();seek(+e.target.value)};
 $('angleNext').onclick=()=>step(1);
 $('anglePrev').onclick=()=>step(-1);
 $('angleToggle').onclick=toggle;
 dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
 dialog.addEventListener('close',()=>{
   if(!dialog.open&&state&&location.hash===route(state)+(inspect?'/shoulders':'/views'))history.replaceState(null,'',route(state));
 });
 dialog.addEventListener('keydown',e=>{
   if(e.target.matches('select,input')||e.ctrlKey||e.altKey||e.metaKey||!ready)return;
   if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
     e.preventDefault();step(e.key==='ArrowLeft'?-1:1);
   }else if(e.key==='Home'||e.key==='End'){
     e.preventDefault();pause();seek(e.key==='Home'?0:state.page.total-1);
   }else if(e.code==='Space'&&!e.target.matches('button:not(#angleClose)')){e.preventDefault();toggle()}
 });
 function clear(){
   if(gripDialog.open)gripDialog.close();
   if(dialog.open)dialog.close();
   stopExport();pause();expand(false);++worldId;
   if(state?.page.combo){setCycle(cycleBeforeCombo);restoreSpeed()}
   state=null;frame=0;override=null;image=profile=turnaround=landscape=null;ready=false;
   strip.replaceChildren();$('player').hidden=true;
 }
 const speech=speechPanel($,()=>{
   if(!ready||state?.page.kind!=='speech')return;
   pause();
   speech.mount(state);
   $('time').max=state.page.total-1;
   viewSettings();
   strip.replaceChildren();thumbnails();
   seek(0);
   board.focus({preventScroll:true});
   if($('transport').getBoundingClientRect().bottom>innerHeight||board.getBoundingClientRect().top<0)
     $('speechForm').scrollIntoView({block:'start'});
   play();
 },at=>{pause();seek(at)});
 async function start(session,autoplay,four=false){
   speech.mount(session);
   $('speechPlay').disabled=$('speechReset').disabled=true;
   const {id,type,page:p}=session;
   state=session;state.view??='profile';
   if(p.combo){cycleBeforeCombo=cycle;setCycle(false)}
   camera.hidden=!Angles.supports(session);$('allAngles').disabled=true;
   setSheet(false);
   $('play').disabled=true;
   $('world').hidden=!p.pass;
   $('comboReplay').hidden=$('faceInfo').hidden=!p.combo;
   $('speechCue').hidden=true;
   $('restartCombo').disabled=$('replayGrip').disabled=true;
   $('compareRun').hidden=!p.run;
   $('phone').hidden=!hasLayers(p);
   $('exportSequence').disabled=$('exportPose').disabled=$('exportCycle').disabled=true;
   $('exports').hidden=!hasLayers(p);
   viewSettings();applyPhone();
   $('takes').hidden=p.choices.length===0;
   $('bonesLabel').hidden=!hasLayers(p);
   $('ghostLabel').title=p.gait||p.bend?'Показать положение тремя кадрами раньше':'Показать предыдущую позу';
   $('board').toggleAttribute('data-pass',!!p.pass);
   $('board').toggleAttribute('data-cels',!!p.anchor&&!p.bend);
   $('time').max=p.total-1;
   $('motionHint').textContent=p.combo?'¾ · '+(p.total/30).toLocaleString('ru-RU',{maximumFractionDigits:2})+' с · 30 к/с · проба без звука':p.kind==='speech'?'Без звука · 30 к/с':p.kind==='rests'?'Выбери позу для сравнения':'30 к/с · стрелки по кадрам · пробел для паузы';
   $('playingNote').textContent='Загрузка…';
   try{
     const [model,angles]=await Promise.all([
       p.gesture?null:load(Angles.sheetName(id,p.combo?'turnaround':p.gait||p.bend?'sit':p.kind)),
       Angles.supports(session)?load(id+'/turnaround.png'):null,
       setWorld()
     ]);
     if(state!==session)return;
     profile=model;turnaround=angles;image=artFor(state.view);ready=true;
     $('allAngles').disabled=false;
     thumbnails();size();$('play').disabled=false;
     if(p.kind==='speech')$('speechPlay').disabled=$('speechReset').disabled=false;
     $('exportSequence').disabled=$('exportPose').disabled=$('exportCycle').disabled=false;
     if(p.combo){
       $('restartCombo').disabled=$('replayGrip').disabled=false;
       if(session.atBench){gripMode(false);seek(p.seatKey)}
       else setReplay(session.gripReplay,false);
     }
     if(session.compareGrip)compareGrip();
     if(four)allAngles(four==='shoulders');
     if(autoplay&&!reduced.matches&&p.kind!=='rests'&&(!document.querySelector('dialog[open]')||dialog.open))play();
   }catch(error){
     if(state!==session)return;
     $('playingNote').textContent='Не удалось открыть рисунок';
     console.error(error);
   }
 }
 function restoreSpeed(){
   if(speedBeforeGrip!==null)$('speed').value=speedBeforeGrip;
   speedBeforeGrip=null;
 }
 function gripMode(grip){
   state.gripReplay=grip;
   if(grip){
     speedBeforeGrip??=$('speed').value;
     $('speed').value='.5';
   }else restoreSpeed();
   $('replayGrip').setAttribute('aria-pressed',String(grip));
   $('restartCombo').setAttribute('aria-pressed',String(!grip));
   viewSettings();
   history.replaceState(null,'',route(state));
 }
 function setReplay(grip,autoplay){
   if(!state?.page.combo||!ready)return;
   pause();state.atBench=false;gripMode(grip);
   seek(grip?state.page.gripStart:0);
   if(autoplay)play();
 }
 // Замена позы на скамье сохраняет фазу движения. Из другой части
 // связки переходим к кадру, где у всех трёх вариантов разный силуэт.
 function previewSeat(style){
   if(!state?.page.combo||!ready)return;
   pause();
   const p=state.page;
   const replay=!style;
   const inSeat=frame>=130&&frame<p.cuts[p.variant==='seated'?3:4];
   const same=p.seatHands===style;
   if(!replay&&!same){stopExport();p.seatHands=style}
   state.faceZoom=false;
   state.atBench=!replay&&(!inSeat||same||frame===p.seatKey);
   gripMode(false);
   if(!replay&&!same){strip.replaceChildren();thumbnails();sequenceLabel()}
   seek(replay?115:inSeat&&!same?frame:p.seatKey);
   size();
   if(replay)play();
 }
 $('seatStyles').onclick=e=>{
   const style=e.target.closest('button[data-seat]')?.dataset.seat;
   if(SeatHands.valid(style))previewSeat(style);
 };
 $('replaySeat').onclick=()=>previewSeat();
 $('faceZoom').onclick=()=>{
   if(!state?.page.combo||!ready)return;
   state.faceZoom=!state.faceZoom;
   viewSettings();size();
   history.replaceState(null,'',route(state));
 };
 $('nextSpeech').onclick=()=>{
   if(!state?.page.combo||!ready)return;
   const {variant}=state.page;
   const cues=EmilFace.words[variant].map(([f,,score])=>f+(score?0:9));
   pause();seek(cues.find(n=>n>frame)??cues[0]);
 };
 $('restartCombo').onclick=()=>setReplay(false,true);
 $('replayGrip').onclick=()=>setReplay(true,true);
 $('play').onclick=toggle;
 $('prev').onclick=()=>step(-1);
 $('next').onclick=()=>step(1);
 $('speed').onchange=()=>{
   if(state?.gripReplay&&$('speed').value!=='.5'){speedBeforeGrip=null;gripMode(false)}
   last=performance.now();
 };
 $('repeat').onclick=()=>setCycle(!cycle);
 function setCycle(on){
   cycle=on;$('repeat').setAttribute('aria-pressed',String(cycle));
   $('repeat').title='Повтор '+(cycle?'включён':'выключен');
 }
 $('time').oninput=e=>{pause();seek(+e.target.value)};
 $('world').onchange=()=>{
   stopExport();
   const value=$('world').value;
   if(value)$('phone').setAttribute('aria-pressed',String(value!=='arena/sunset'));
   applyPhone();setWorld().catch(console.error);
 };
 $('bones').onchange=size;
 $('ghost').onchange=draw;
 $('toggleSheet').onclick=()=>setSheet(true);
 $('showSheet').onclick=()=>setSheet(true);
 $('returnPlayer').onclick=()=>setSheet(false);
 $('enlarge').onclick=()=>expand();
 board.addEventListener('pointerdown',e=>{
   if(e.target.closest('button')||e.button!==0||!ready)return;
   touch=[e.clientX,e.clientY,frame];
   board.setPointerCapture(e.pointerId);
 });
 board.addEventListener('pointermove',e=>{
   if(!state||!touch)return;
   const dx=e.clientX-touch[0];
   if(Math.abs(dx)>7){pause();seek(touch[2]+dx/board.clientWidth*state.page.total)}
 });
 board.addEventListener('pointerup',e=>{
   if(touch&&Math.abs(touch[0]-e.clientX)<7&&Math.abs(touch[1]-e.clientY)<7)toggle();
   touch=null;
 });
 board.addEventListener('pointercancel',()=>{touch=null});
 document.addEventListener('keydown',e=>{
   if(!state||!ready||$('player').hidden||document.querySelector('dialog[open]')||e.ctrlKey||e.altKey||e.metaKey)return;
   if(e.key==='Escape'){expand(false);return}
   if(e.target.matches('select,input'))return;
   if(e.code==='Space'&&!e.target.closest('button')){e.preventDefault();toggle()}
   if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
     e.preventDefault();const delta=e.key==='ArrowLeft'?-1:1;
     if(e.shiftKey)jumpNext(delta);else step(delta);
   }
   if(e.key==='Home'||e.key==='End'){e.preventDefault();pause();seek(e.key==='Home'?0:state.page.total-1)}
 });
 new ResizeObserver(size).observe(board);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});

 // Для file:// браузер запрещает сохранять холст с подгруженной локальной
 // картинкой. Профиль декодируется прямо из встроенной копии model sheet.
 // На длинной связке в лист попадают только ключевые позы.
 // Отсечение по ячейке не даёт скамейке и рукаву залезать в соседний кадр.
 async function atlas(session,at,full){
   const {id,page:p,type}=session;
   const frames=!full?[at]:p.combo?p.keys:Array.from({length:p.total},(_,i)=>i);
   const count=frames.length,cols=!full?1:p.combo?4:6,rows=Math.ceil(count/cols);
   const [w,h]=p.combo?(full?[360,640]:[1080,1920]):full?[384,384]:[1280,1280];
   const image=p.combo?await Sequence.image(id+'/turnaround.png'):null;
   const paper=document.createElement('canvas');
   paper.width=w*cols;paper.height=h*rows;
   const g=paper.getContext('2d'),scene=Stage.layout(session,w,h,null);
   g.imageSmoothingQuality='high';
   for(const [i,t] of frames.entries()){
     g.save();g.translate(w*(i%cols),h*Math.floor(i/cols));
     g.beginPath();g.rect(0,0,w,h);g.clip();
     Stage.paint(g,Stage.pose(id,p,t),image,scene);
     g.restore();
   }
   const blob=await new Promise(r=>paper.toBlob(r,'image/png'));
   paper.width=paper.height=1;
   if(!blob)throw new Error('PNG');
   const side=p.gesture?p.side||p.spec.hand:p.variant+'_'+p.seatHands+'_quarter';
   const label=!full?'pose_'+f2(at+1):(p.combo?'keys':count+'f')+'_'+cols+'x'+rows+'_'+w+'x'+h;
   return {blob,name:[id,type,side,label].join('_')+'.png',count,w,h,cols,rows};
 }
 async function sprites(full){
   if(!ready||!hasLayers(state.page))return;
   pause();
   const {id,page:p}=state;
   if(p.gesture||p.combo)return atlas(state,frame,full);
   const at=frame,view=state.view;
   const img=await Sequence.image(Angles.model(id,view));
   const count=full?(p.bend?p.total-p.lead:2*p.tempo):1;
   const cols=full?6:1,rows=Math.ceil(count/cols);
   const scale=full?cycleScale(p):1;
   const w=Math.round((p.bend?700:p.run?740:556)*scale), h=Math.round(992*scale);
   const paper=document.createElement('canvas');
   paper.width=w*cols;paper.height=h*rows;
   const g=paper.getContext('2d');
   g.imageSmoothingQuality='high';
   for(let i=0;i<count;i++){
     const v=!full||p.bend?Stage.pose(id,p,full?p.lead+i:at)[0]:Gait.sample(id,i/p.tempo,p.run?'run':'walk');
     g.save();g.translate(w*(i%cols+.5),h*Math.floor(i/cols));g.scale(scale,scale);
     // В походке центр следует за тазом. У посадки и приседа он закреплён
     // под стопами, иначе в цикле ноги поедут вместе с корпусом.
     const fixed=p.bend&&(full||at>=p.lead);
     g.translate(0,942);
     if(fixed)Gait.paint(g,v,img);else Angles.draw(g,v,view,img);
     g.restore();
   }
   const blob=await new Promise(r=>paper.toBlob(r,'image/png'));
   if(!blob)throw new Error('PNG');
   const name=full?count+'f_'+cols+'x'+rows+'_'+w+'x'+h+'_30fps':'pose_'+f2(at+1);
   return {blob,name:id+'_'+p.kind+'_'+(Angles.active(view)?view+'_':'')+name+'.png',count,w,h,cols,rows};
 }
 async function exportPNG(full){
   const el=full?$('exportCycle'):$('exportPose');
   const note=$('exportNote');
   const session=state,view=session.view,side=session.page.side;
   el.disabled=true;note.textContent='Готовлю PNG…';
   try{
     const data=await sprites(full);
     if(!data||session!==state||session.view!==view||side!==session.page.side)return;
     download(data);
     note.textContent=full?data.count+' '+wordFrames(data.count)+' · '+data.cols+' × '+data.rows+' ячеек по '+data.w+' × '+data.h+' px. Читай по строкам слева направо.':'Одна поза на прозрачном фоне · '+data.w+' × '+data.h+' px.';
   }catch(error){
     if(session===state)note.textContent='Не удалось сохранить PNG. Попробуй автономную галерею.';
     console.error(error)
   }finally{if(session===state)el.disabled=false}
 }
 $('exportCycle').onclick=()=>exportPNG(true);

 function download(data){
   const link=document.createElement('a');
   link.href=URL.createObjectURL(data.blob);link.download=data.name;link.click();
   setTimeout(()=>URL.revokeObjectURL(link.href),30000);
 }
 let controller=null;
 function stopExport(){
   controller?.abort();controller=null;
   $('sequenceProgress').hidden=true;
   $('exportSequence').textContent='Сцена по слоям · ZIP ↓';
 }
 function sequenceLabel(){
   if(!state||controller)return;
   const {page:p}=state;
   const shape=board.hasAttribute('data-phone')?'1080 × 1920':'1920 × 1080';
   $('sequenceNote').textContent='Фон отдельно и '+p.total+' '+wordFrames(p.total)+' с прозрачностью · '+shape+' · 30 к/с.';
 }
 $('exportSequence').onclick=async()=>{
   if(controller){stopExport();sequenceLabel();return}
   if(!ready||!state)return;
   pause();
   const job=new AbortController(),btn=$('exportSequence'),bar=$('sequenceProgress'),label=$('sequenceNote');
   const {page:p}=state;
   controller=job;bar.max=p.total;bar.value=0;bar.hidden=false;
   btn.textContent='Отменить сборку';label.textContent='Готовлю слои…';
   try{
     const data=await Sequence.make(state,{
       world:$('world').value,portrait:board.hasAttribute('data-phone'),signal:job.signal,
       progress:(f,n)=>{
         if(job!==controller)return;
         bar.value=f;
         if(f===1||f%10===0||f===n)label.textContent='Готовлю кадр '+f+' из '+n;
       }
     });
     if(job!==controller)return;
     download(data);
     label.textContent='Архив готов. В нём фон, '+data.count+' '+wordFrames(data.count)+' и разметка движения.';
   }catch(e){
     if(!job.signal.aborted){
       label.textContent='Не удалось собрать архив. Попробуй открыть автономный HTML в браузере.';
       console.error(e);
     }
   }finally{if(controller===job)stopExport()}
 };
 $('exportPose').onclick=()=>exportPNG(false);
 $('phone').onclick=()=>{
   stopExport();
   $('phone').setAttribute('aria-pressed',String($('phone').getAttribute('aria-pressed')!=='true'));
   applyPhone();
 };
 function applyPhone(){
   const on=state&&hasLayers(state.page)&&$('phone').getAttribute('aria-pressed')==='true';
   board.toggleAttribute('data-phone',on);
   $('phone').title=on?'На всю ширину':'Примерить кадр для телефона';
   sequenceLabel();
   size();
 }
 return {clear,start,pause,setSheet,sprites};
})();
