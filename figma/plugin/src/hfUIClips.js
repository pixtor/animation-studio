function hfWorkOverview(){
 if(S.kind==='handMotion'){
  const c=S.clip||{},sport=c.mode==='sport',title={gestures:'Жесты в движении',fold:'Пальцы в движении',hold:'Хват в движении',sport:'Турник и штанга',custom:'Анимация кисти'}[c.mode]||'Движение кисти';
  const subtitle=c.count&&c.hz?(c.count/c.hz).toLocaleString('ru-RU',{maximumFractionDigits:2})+' с · '+c.hz+' кадр/с':'Play';
  let s=heading(title,subtitle)+'<div class="pale stack"><h2>Запустите Play в Figma</h2><p>Для редактирования откройте исходную позу. Ключи и рабочие пальцы хранятся в ней. Новый дубль собирается отдельно.</p></div>';
  if(c.mode==='gestures')s+=btn('Все три движения','go:haControls','primary','arrow')+haMotionJump();
  else if(sport)s+='<div class="two">'+btn('Поза на турнике','go:hfExRail','primary','arrow')+btn('Поза со штангой','go:hfExBar','primary','arrow')+'</div>';
  else if(c.mode==='hold')s+=btn('Открыть хваты','go:hfSet','primary','arrow');
  else s+=btn('К исходной кисти','source','primary','arrow');
  if(c.keys)s+=btn(c.mode==='gestures'?'Копия щепоти с пятью ключами':'Копия с сохранёнными ключами','hfCopy','flat','copy');
  return '<div class="stack">'+s+hfMotionLinks()+'</div>'
 }
 const m=S.kind==='handProp'?S.prop:null;
 if(m){
   let s=heading(m.label,m.pair?'Два хвата':'Предмет · '+fmt(m.view));
   if(!m.pair)s+='<div class="hf-show" id="hf-prop">'+hfPropThumbnail(m)+'</div>';
   s+='<div class="pale stack sm">'+m.points.map(([x,y],i)=>'<div class="row between"><h2>'+(m.pair?i?'Левая рука':'Правая рука':'Точка хвата')+'</h2><span class="tag">X '+Math.round(x)+' · Y '+Math.round(y)+'</span></div>').join('')+'<p>'+(m.pair?'Стороны указаны относительно Эмиля. Обе кисти привязаны к одному снаряду в анфас.':'Угол слоя «Точка хвата» задаёт ось предмета. Выберите руку для редактируемой копии.')+'</p></div>';
   if(m.pair)s+=btn('Копия Эмиля со снарядом','hfCopy','primary','copy')+btn('Смотреть движение','go:hfSport','flat','play');
   else s+='<div class="two">'+btn('В правую руку','hfCopy:Правая','primary','copy')+btn('В левую руку','hfCopy:Левая','primary','copy')+'</div>';
   return '<div class="stack">'+s+btn('Все хваты','go:hfSet','flat')+'</div>'
 }
 const q=S.model&&S.model.q;
 return '<div class="stack">'+heading(q?(q.flat?'Опора на ладони':q.p):'Кисть Эмиля','Компонент')+(q?'<div class="hf-show">'+hfHandPicture(q,false)+'</div><h2>'+esc(HFR.HF_VIEWS[q.v-1])+'</h2>':'')+'<p>В копии можно выбрать руку, изменить каждый палец, добавить предмет и собрать анимацию. Компонент останется в библиотеке.</p>'+'<div class="two">'+btn('В правую руку','hfCopy:Правая','primary','copy')+btn('В левую руку','hfCopy:Левая','primary','copy')+'</div>'+btn('Кисти для поз','go:hands','flat','arrow')+btn('Открыть пальцы','go:hfStart','flat','arrow')+'</div>'
}
function hfMotionLinks(){
 return '<div class="line"></div><h3>Примеры в Figma</h3>'+btn('Жесты · Play','go:haTurn','flat','play')+btn('Сжатие кулака · Play','go:hfFold','flat','play')+btn('Хват предметов · Play','go:hfHold','flat','play')+btn('Турник и штанга · Play','go:hfSport','flat','play')
}
function hfHandKeys(){
 const L=S.marks.length;
 let s=heading('Ключи кисти',L+' / 12')+'<p>Измените пальцы во вкладке «Поза» и запишите ключ. Между ключами рассчитываются сгибы. При наклоне ладони и тыла запястье остаётся на месте. Смена предмета или стороны происходит в середине перехода.</p>';
 s+='<div class="row">'+btn('Добавить ключ','hfSave','primary fill','add',L>=12||!S.solo.live)+btn(hfKeyIndex>=0?'Обновить '+fmt(hfKeyIndex+1):'Обновить','hfReplace','flat','save',hfKeyIndex<0||!S.solo.live)+'</div>';
 if(!S.solo.live)s+=btn('Включить скелет кисти','hfOn','flat');
 if(L){
  s+='<div class="keys" id="keys-list">'+S.marks.map((a,i)=>'<div class="key '+(hfKeyIndex===i?'on':'')+'"><button class="recall" data-action="hfRecall:'+i+'"><span class="num">'+fmt(i+1)+'</span><i>'+esc(hfPill(a))+' · '+hfAverage(a)+'% · '+(a.side==='Правая'?'пр.':'лев.')+'</i></button>'+btn('','hfUp:'+i,'icon','up',i===0,'Передвинуть выше')+btn('','hfDown:'+i,'icon','down',i===L-1,'Передвинуть ниже')+btn('','hfDrop:'+i,'icon danger','drop',false,'Убрать этот ключ')+'</div>').join('')+'</div>'
 }else s+='<div class="pale">Для движения добавьте два или больше ключей.</div>';
 s+='<div class="line"></div><h2>Переход</h2><div class="two"><label>Шагов<input type="number" min="2" max="30" id="steps" value="'+opts.steps+'"></label><label><span style="white-space:nowrap">Кадров/с</span><input type="number" min="6" max="60" id="fps" value="'+opts.fps+'"></label></div>';
 s+=rowSel('Движение','mode',[['ease','Плавно'],['linear','Равномерно'],['hold','Без промежуточных']],opts.mode)+rowSel('Порядок','way',[['back','Туда и обратно'],['loop','К первому ключу'],['one','До последней позы']],opts.way);
 s+='<div class="row between">'+tick('Суставы','wires',opts.wires)+tick('Хват','clipcontacts',opts.contacts)+tick('Прозрачный фон','transparent',opts.transparent)+'</div>';
 s+='<p id="duration">'+duration()+'</p>'+btn('Собрать анимацию в Figma','hfBuild','primary full','play',L<2);
 
 s+=btn('К настройке пальцев','pose','link');
 return '<div class="stack">'+s+'</div>'
}
function hfShortcuts(){
 return '<div class="hf-card"><div class="hf-art">'+hfHandPicture(HFR.hfBasePose('5',5,'Левая'),false)+'</div><div class="stack sm fill"><h2>Кисти и предметы</h2><div class="row">'+btn('Пальцы','go:hfStart','flat fill')+btn('Хваты','go:hfSet','flat fill')+btn('Штанга','go:hfExBar','primary fill')+'</div></div></div>'
}