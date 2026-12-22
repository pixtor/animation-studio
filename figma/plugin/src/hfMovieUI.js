function schematic(){
 const joints=S.bones,body=S.body,xy=p=>p[0]+','+p[1],point=(p,r,fill,border,key='',w=7)=>'<circle cx="'+p[0]+'" cy="'+p[1]+'" r="'+r+'" fill="'+fill+'" stroke="'+border+'" stroke-width="'+w+'" '+key+'/>',stroke=(pts,col,w,k='body',d='')=>'<polyline data-seg="'+k+'" points="'+pts.map(xy).join(' ')+'" fill="none" stroke="'+col+'" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round" '+d+'/>';
 const keys=Object.keys(joints);
 const ends=Object.fromEntries(keys.map(k=>[k,joints[k].locked?S.p[k].aim:joints[k].line[2]]));
 const drags=Object.fromEntries(keys.map(k=>[k,ends[k].slice()]));
 for(const [a,b] of [['ra','la'],['rl','ll']]){
  const p=ends[a],q=ends[b];if(Math.hypot(p[0]-q[0],p[1]-q[1])<110){
   const mx=(p[0]+q[0])*.5,sign=p[0]===q[0]?(S.view>=4?1:-1):Math.sign(p[0]-q[0]);drags[a][0]=mx+64*sign;drags[b][0]=mx-64*sign
  }
 }
 const all=[...Object.values(body),...keys.flatMap(k=>joints[k].line),...keys.map(k=>joints[k].end)];
 const x0=Math.min(65,...all.map(p=>p[0]-59)),y0=Math.min(9,body.head[1]-185,...all.map(p=>p[1]-58));
 const x1=Math.max(789,...all.map(p=>p[0]+59)),y1=Math.max(1014,...all.map(p=>p[1]+58));
 let h='<svg id="figure" viewBox="'+[x0,y0,x1-x0,y1-y0].join(' ')+'" aria-label="Схема суставов">';
 const ink='#213554',head=body.head,alpha=(S.p.hip+S.p.waist+S.p.chest+S.p.neck+S.p.head)*Math.PI/180,cp=[head[0]+Math.sin(alpha)*64,head[1]-Math.cos(alpha)*64],bcol=segment==='body'?'#143b62':'#6d819b';
 h+=stroke([joints.rl.line[0],joints.ll.line[0]],bcol,27)+stroke([body.hip,body.waist,body.chest,body.neck,body.head],bcol,23)+stroke([joints.ra.line[0],body.chest,joints.la.line[0]],bcol,27)+point(cp,73,'#fcfdfd',bcol,'data-seg="body"',12);
 const facing=[0,-.7,-1,-.7,0,.7,1,.7][S.view];if(S.view<3||S.view>5)h+=point([cp[0]+facing*53,cp[1]-8],12,bcol,bcol,'data-seg="body"',1);
 for(const p of [body.hip,body.waist,body.chest,body.neck])h+=point(p,18,'#fff',ink,'data-seg="body"');
 keys.sort((a,b)=>(a===segment?1:b===segment?-1:0));
 for(const k of keys){
  const bone=joints[k],pts=bone.line,sel=segment===k,col=k[0]==='l'?'#fb983a':'#08a49d';
  h+=stroke(pts,sel?ink:'#71829c',sel?38:29,k)+stroke(pts,col,sel?23:14,k);
  for(const p of pts.slice(0,2))h+=point(p,sel?23:18,col,ink,'data-seg="'+k+'"');
 }
 for(const k of keys){
  const bone=joints[k],locked=bone.locked,target=drags[k],color=k[0]==='l'?'#ff9b3c':'#04aaa1';
  if(Math.abs(target[0]-ends[k][0])>.1)h+=stroke([ends[k],target],ink,7,k,'stroke-dasharray="11 12"');
  if(locked){
   h+=stroke([bone.line[2],ends[k]],bone.error>.46?'#cf3150':'#657a94',8,k);
   h+=point(target,43,'none',bone.error>.46?'#cf3150':ink,'',6)
  }
  h+=point(target,27,color,ink,'data-pin="'+k+'"');
  if(locked)h+=point(target,11,'#ffffff','#ffffff','data-pin="'+k+'"',1);
  h+=point(target,49,'transparent','transparent','data-pin="'+k+'" role="button" aria-label="'+esc(cfg.parts[k])+'"',0)
 }
 return h+'</svg>'
}
function freePanel(){
 const k=segment,p=S.p,body=k==='body',leg=k.endsWith('l'),arm=k.endsWith('a');
 let s=heading('Поза Эмиля','Скелет')+btn('Общая сборка · копия с ключами','caUOwn','flat','copy')+uniExportUI();
 s+='<div class="row">'+choices()+btn('Копия','copy','flat','copy',false,'Скопировать позу с ключами')+btn('Новая','addnew','flat','add')+'</div>';
 if(S.headLive)s+=btn('Голова и мимика','caFace','ca-pick full','arrow');s+=segments();
 s+='<div class="control"><div class="scheme" id="map" title="Перетащите кисть или стопу">'+schematic()+'</div><div class="stack sm">';
 if(body){
  s+='<h2>Положение тела</h2>'+tick('Закрепить обе стопы','both',p.rl.pin&&p.ll.pin)+'<div class="row between">'+tick('Скелет','markers',p.markers)+tick('Опоры','contacts',p.contacts)+'</div><p>Потяните кисть или стопу на схеме. Чтобы присесть, закрепите стопы и опустите таз.</p>';
 }else{
  const c=p[k],b=S.bones[k],anchorLabels=leg?['Щиколотка','Подошва','Пятка','Носок']:['Запястье','Ладонь','Хват','Пальцы'];
  s+='<div class="row between"><h2>'+esc(cfg.parts[k])+'</h2>'+btn('Сброс','resetLimb','mini','redo')+'</div>';
  if(leg&&S.feetLive&&S.feetLive[k])s+=btn('Стопа и обувь','foOpen','primary full','arrow');
  s+=tick(leg?'Закрепить стопу':'Закрепить кисть','pin',c.pin);
  if(c.pin)s+=choice('anchor',anchorLabels.map((a,i)=>[i,a]),c.anchor,'Точка опоры')+tick('Обратный сгиб','reverse',c.reverse);
  else s+='<p>Потяните за '+(leg?'стопу':'кисть')+' на схеме или задайте угол каждого сустава ниже.</p>';
  s+=choice('z',[['auto','Слой по позе'],['near',leg?'Ближняя нога':'Перед курткой'],['far',leg?'Дальняя нога':'За корпусом'],...(leg?[]:[['over','Перед лицом']])],c.layer,'Порядок слоёв');
  if(leg&&[1,3,5,7].includes(S.view)&&(!c.layer||c.layer==='auto'))s+='<p>В ¾ при подъёме колена ближнее бедро проходит перед тазом. Дальняя нога остаётся сзади.</p>'
 }
 s+='</div></div><div class="stack sm">';
 if(body){
  if(!S.rope&&S.view===0&&S.handsLive&&S.handsLive.ra&&S.handsLive.la)s+=hfPairSelector();
  s+=field('Таз по X','dx',p.dx,-330,330,1,'px')+field('Таз по Y','dy',p.dy,-260,300,1,'px')+field('Поворот таза','hip',p.hip,-105,105)+field('Поясница','waist',p.waist,-39,39)+field('Грудь','chest',p.chest,-24,24)+field('Шея','neck',p.neck,-23,23)+field('Кивок','head',p.head,-35,35);
  if(S.rope)s+=field('Скакалка','ropeDeg',p.ropeDeg||0,-360,360);
  if(S.details.face)s+=rowSel('Поворот головы','turnHead',cfg.faces,S.details.face['Поворот'])+rowSel('Эмоция','emotion',cfg.emotions,S.details.face['Эмоция']);
 }else{
  const c=p[k],b=S.bones[k],names=cfg.axes[k];
  if(c.pin)s+=field('Цель по X','x',c.aim[0],-100,954,1,'px')+field('Цель по Y','y',c.aim[1],-100,1112,1,'px')+'<p>'+esc(names[0])+' '+angle(Math.round(b.swing))+' &nbsp;·&nbsp; '+esc(names[1])+' '+angle(Math.round(b.fold))+' &nbsp;·&nbsp; автоматически</p>';
  else s+=field(names[0],'swing',c.swing,-155,155)+field(names[1],'fold',c.fold,-155,155);
  s+=field(names[2]+(c.pin?' от оси кадра':''),'roll',c.roll,c.pin?-180:-105,c.pin?180:105);
  if(arm){
   const q=S.details.hands[k];
   const hand=!S.rope&&S.handsLive&&S.handsLive[k];if(hand)s+=hfBodyArm(k);
   if(q&&!(hand&&hand.live))s+=rowSel('Жест','gesture',cfg.gestures,q['Жест'],S.rope)+rowSel('Кисть','viewHand',cfg.projections,q['Ракурс']);
   if(k==='la'&&S.details.watch)s+=rowSel('Часы','watch',cfg.watches,S.details.watch)
  }
  if(leg&&S.details.shoes&&S.details.shoes[k]){
   const boot=S.details.shoes[k],options=cfg.footwear,variants=options[boot['Ракурс']]||[boot['Фаза']];
   s+=rowSel('Вид обуви','bootDir',Object.keys(options),boot['Ракурс'])+rowSel('Фаза шага','bootPhase',variants,boot['Фаза'],variants.length<2);
   if(variants.length===1)s+='<p>У этого вида обуви одна фаза. Для шага выберите основной ракурс.</p>';
  }
  if(!c.pin){
   s+='<div class="row between">'+btn(advanced?'Скрыть проекцию':'Длина в проекции','advanced','link mini',advanced?'up':'down')+tick('Оси','markers',p.markers)+'</div>';
   if(advanced)s+=field(leg?'Бедро':'Плечо','lenA',(c.lenA||1)*100,35,100,1,'%')+field(leg?'Голень':'Предплечье','lenB',(c.lenB||1)*100,leg&&S.view===0&&Math.abs(c.fold)>105?25:35,100,1,'%')+'<p>Для движения к зрителю уменьшите длину в проекции. Размер кисти и кроссовка сохранится.</p>';
  }else s+='<div class="row between">'+tick('Скелет','markers',p.markers)+tick('Опоры','contacts',p.contacts)+'</div>'
 }
 s+='</div>';
 if(S.warnings.length)s+='<div class="flag">'+S.warnings.map(esc).join('<br>')+'</div>';
 s+='<div class="row">'+btn('Исходная поза','origin','flat','redo')+btn('Ключи · '+S.keys.length,'keys','primary fill','save')+'</div>';
 return '<div class="stack">'+s+'</div>'
}
function keysPanel(){
 if(S.kind!=='free'||S.shield)return '<div class="stack">'+heading('Ключевые позы','Motion')+'<p>Сначала выделите скелет в «Моих позах» или создайте рабочую копию текущей фигуры. На ней можно последовательно запоминать позы.</p>'+(S.kind!=='none'&&S.kind!=='library'?btn('Рабочая копия','copy','primary','copy'):btn('Выбрать позу','pose','primary','arrow'))+btn('Приседание · открыть два ключа','example','full','save')+listLink('Посмотреть пример · Play','show26')+'</div>';
 const L=S.keys.length;
 let s=heading('Ключевые позы',L+' / '+cfg.dirs[S.view]);
 s+=S.take&&L?'<p>Выберите ключ, измените суставы на вкладке «Поза» и вернитесь сюда. Нажмите «Обновить», чтобы сохранить правки в выбранном ключе.</p>':'<p>Запомните позу, измените её на вкладке «Поза» и добавьте следующий ключ. Между ключами рассчитываются положения суставов.</p>';
 s+='<div class="row">'+btn('Добавить ключ','save','primary fill','add')+btn(idx>=0?'Обновить '+fmt(idx+1):'Обновить','replace','flat','save',idx<0)+'</div>';
 if(L){
  s+='<div class="keys" id="keys-list">'+S.keys.map((a,i)=>'<div class="key '+(idx===i?'on':'')+'"><button class="recall" data-action="recall:'+i+'"><span class="num">'+fmt(i+1)+'</span><i>'+esc(a.grip||a.f||'Эмиль')+(a.grip?' &nbsp;·&nbsp; '+esc(a.f||'поза'):' &nbsp;·&nbsp; Y '+Math.round(a.y)+' &nbsp;·&nbsp; '+angle(Math.round(a.a)))+'</i></button>'+btn('','up:'+i,'icon','up',i===0,'Передвинуть выше')+btn('','down:'+i,'icon','down',i===L-1,'Передвинуть ниже')+btn('','drop:'+i,'icon danger','drop',false,'Убрать этот ключ')+'</div>').join('')+'</div>'
 }else s+='<div class="pale">Добавьте первую позу. Для движения нужны хотя бы две.</div>';
 if(S.faceTimes)s+='<div class="pale stack sm"><h2>Ключи лица и речи</h2><p>Паузы и длительность форм рта заданы в 24 кадр/с.</p>'+btn('Собрать в ритме речи','caHDPlay','primary full','play')+'</div>';
 if(S.take&&S.take.n===L)s+='<div class="pale stack sm"><h2>'+esc(S.take.title)+' · исходный ритм</h2><p>'+S.take.end+' кадр. · '+(S.take.end/S.take.hz).toLocaleString('ru-RU')+' с · 30 кадр/с</p>'+btn('Собрать с исходным ритмом','replay','primary full','play')+'</div>';
 s+='<div class="line"></div><h2>Переход</h2><div class="two"><label>Шагов<input type="number" min="2" max="30" id="steps" value="'+opts.steps+'"></label><label><span style="white-space:nowrap">Кадров/с</span><input type="number" min="6" max="60" id="fps" value="'+opts.fps+'"></label></div>';
 s+=rowSel('Движение','mode',[['ease','Плавно'],['linear','Равномерно'],['hold','Без промежуточных']],opts.mode)+rowSel('Порядок','way',[['back','Туда и обратно'],['loop','К первому ключу'],['one','До последней позы']],opts.way);
 s+='<div class="row between">'+tick('Скелет','wires',opts.wires)+tick('Опоры','clipcontacts',opts.contacts)+tick('Прозрачный фон','transparent',opts.transparent)+'</div>';
 s+='<p id="duration">'+duration()+'</p>'+btn('Собрать анимацию в Figma','build','primary full','play',L<2);
 return '<div class="stack">'+s+'</div>'
}
function duration(){
 const n=S.kind==='hand'?S.marks.length:S.keys?S.keys.length:0;if(n<2)return 'Сохраняется в выбранной фигуре.';
 const t=opts.steps*(opts.way==='loop'?n:n-1)*(opts.way==='back'?2:1)+(opts.way==='one'?1:0);return t+' кадр. · '+(t/opts.fps).toLocaleString('ru-RU',{maximumFractionDigits:2})+' с · отдельная рамка с Play'
}
function moviePanel(){
 const duration=S.fps?String(Math.round(S.frames/S.fps*100)/100).replace('.',',')+' с':'Motion';
 let target=S.src?btn('К исходной позе','source','primary','arrow'):'';
 if(S.cycle){
  const n=S.cycle.n;
  target='<div class="stack"><h2>Открыть в «Моих позах»</h2>'+rowSel('Ракурс','directionTake',cfg.dirs.map((v,i)=>[i,v]),S.cycle.initial)+rowSel('Первая поза на экране','startTake',Array.from({length:n},(_,i)=>[i,'Фаза '+fmt(i+1)]),0)+btn('Весь цикл · '+n+' ключей','motionCopy:all','primary full','copy')+btn('Только выбранная поза','motionCopy:one','flat full','arrow')+'<p>В копии можно менять суставы и выражение лица. У цикла сохраняется исходный ритм.</p></div>'
 }
 return '<div class="stack">'+heading('Анимация',duration)+'<div class="pale stack"><h2>'+esc(S.title)+'</h2><p>Кадров — '+S.frames+'. Для просмотра нажмите Play в Figma.</p></div>'+target+'<div class="line"></div>'+btn('Все анимации','go:anim26','flat')+btn('Сборка персонажа','go:home','flat')+'</div>'
}