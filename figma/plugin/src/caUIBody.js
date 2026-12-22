function caFigureUI(){
 const person=caPerson(),id=person.id;
 if(S.kind==='actorMotion'){
   const clip=S.clip;
   return '<div class="stack ca-cast">'+heading(person.title+' · движение','Play')+'<h2>'+esc(S.title)+'</h2><p>'+clip.n+' фаз · '+clip.seconds.toLocaleString('ru-RU')+' с · '+clip.hz+' кадр/с</p><p>Запустите Play в Figma. Для правок откройте копию с исходными ключами.</p>'+btn('Копия с ключами · '+S.keys.length,'caCopyAll','primary','copy')+(clip.src?btn('К исходной позе','caSource','flat','arrow'):'')+uniTransferUI()+hdGiveUI()+'</div>'
 }
 if(!S.hasBody)return hdEditorUI();
 const k=segment,p=S.p,body=k==='body',leg=k.endsWith('l');
 let s=heading(person.title+' · поза',S.shield?'Образец':'Скелет');
 if(S.shield){
   s+='<div class="ca-pane"><div class="ca-face">'+caVector(S.headLive,'srcHead')+'</div><div class="stack sm"><h2>'+esc(S.label||S.title)+'</h2><p>'+esc(cfg.dirs[S.view])+'</p><p>Создайте копию для изменения позы и сохранения ключей.</p></div></div>';
   s+=btn('Рабочая копия','caCopy','primary','copy')+'<div class="two">'+btn('Только голова','caExtract','flat')+btn('Новая фигура','caNew','flat','add')+'</div>'+caOpenCycleUI(id);
   return '<div class="stack ca-cast">'+s+uniMovementUI()+uniTransferUI()+hdTakeUI()+'</div>'
 }
 s+='<div class="row">'+caPickUI('Ракурс корпуса','view',cfg.dirs.map((v,i)=>[i,v]),S.view)+btn('Копия','caCopy','flat','copy')+btn('Новая','caNew','flat','add')+'</div>';
 s+=rowSel('Готовая поза','ca-pose',[['','Выбрать позу'],...person.poses.map(t=>[t[0],t[1]])],'');
 s+=segments();
 s+='<div class="control"><div class="scheme" id="map" title="Перетащите кисть или стопу">'+schematic()+'</div><div class="stack sm">';
 if(body){
   s+=btn('Голова и мимика','caFace','primary','arrow')+tick('Показать скелет','ca-markers',p.markers)+tick('Сохранять углы','ca-keep',caKeep)+'<p class="ca-hint">Углы можно перенести при повороте. Потяните за кисть или стопу на схеме, чтобы закрепить её.</p>'
 }else{
   const c=p[k],b=S.bones[k],level=leg?S.opt.forwardLeg?S.opt.forwardLeg===k?'front':'back':'auto':S.opt.layers?.[k]||'auto';
   s+='<h2>'+esc(cfg.parts[k])+'</h2>';
   if(!leg&&!S.unified.pair&&Object.keys(person.gestures).length)s+=caPickUI('По позе','hand',Object.entries(person.gestures),S.opt.hands[k]);
   s+=caPickUI('Слой','layer',[['auto','Слой по позе'],['front',leg?'Перед тазом':'Перед корпусом'],['back','Дальний слой']],level);
   s+=tick(leg?'Закрепить стопу':'Закрепить кисть','ca-pin',b.locked);
   if(b.locked)s+=tick('Обратный сгиб','ca-pole',c.reverse);
   s+=btn('Сбросить углы','caReset','mini','redo')
 }
 s+='</div></div>';
 if(body){
   s+=uniSuitUI();
   s+=caField('Таз по X','dx',p.dx,-390,390,'px')+caField('Таз по Y','dy',p.dy,-380,380,'px')+caField('Поворот таза','hip',p.hip,-90,90,'°')+caField('Поясница','waist',p.waist,-39,39,'°')+caField('Грудь','chest',p.chest,-24,24,'°')+caField('Шея','neck',p.neck,-23,23,'°')+caField('Голова','head',p.head,-35,35,'°');
 }else{
   const c=p[k],j=S.bones[k];
   if(c.pin)s+=caField('Опора по X','x',c.aim[0],-400,1260,'px')+caField('Опора по Y','y',c.aim[1],-300,1450,'px');
   else s+=caField(leg?'Бедро':'Плечо','swing',j.swing,-180,180,'°')+caField(leg?'Колено':'Локоть','fold',j.fold,-155,155,'°');
   s+=caField(leg?'Щиколотка':'Кисть','roll',j.roll,-180,180,'°');
   if(leg&&[3,4,5].includes(S.view)&&['il','tm','kr','an','aa','ak'].includes(id))s+=caField('Подошва','sole',S.opt.soles?.[k]||0,0,100);
   if(!c.pin)s+=btn(advanced?'Скрыть проекцию':'Проекция в глубину','advanced','flat')+(advanced?caField('Выше сгиба','lenA',(c.lenA||1)*100,30)+caField('Ниже сгиба','lenB',(c.lenB||1)*100,30):'')
 }
 if(!body)s+=leg?uniShoeUI(k):uniHandUI(k);
 if(S.warnings.length)s+='<div class="callout">'+esc(S.warnings[0])+'</div>';
 s+='<div class="two">'+btn('Сохранить ключ','caSave','primary','save')+btn('Ключи · '+S.keys.length,'keys','flat','arrow')+'</div>';
 s+='<div class="line"></div><h3>Открыть в отдельной копии</h3>'+caOpenCycleUI(id)+uniMovementUI()+uniTransferUI();
 s+='<div class="two">'+btn('Исходная поза','caInitial','flat','redo')+btn('Отделить голову','caExtract','flat')+'</div>';
 return '<div class="stack ca-cast">'+s+'</div>'
}
function caKeysUI(){
 const who=caPerson(),keys=S.keys||[],n=keys.length,idx=caKeyNo;
 if(S.shield||S.kind==='actorMotion')return '<div class="stack">'+heading(who.title+' · ключи',n+' шт.')+'<p>Для редактирования создайте рабочую копию. Сохраняются мимика и поворот головы.</p>'+btn(n?'Копия с ключами':'Рабочая копия','caCopyAll','primary','copy')+uniTransferUI()+'</div>';
 let s=heading(who.title+' · ключи',n+' / 48');
 s+='<div class="two">'+btn('Добавить ключ','caSave','primary','add',n>=48)+btn(idx<0?'Обновить':'Обновить '+fmt(idx+1),'caReplace','flat','save',idx<0)+'</div>';
 if(n){
  s+='<div class="ca-keys" id="keys-list">'+keys.map((z,i)=>{
   const text=fmt(i+1)+' · '+(S.hasBody?z.title:z.mouth)+' · '+z.dir;
   return '<div class="ca-key'+(i===idx?' on':'')+'">'+btn(text,'caRecall:'+i,'','',false,text)+'<input type="number" aria-label="Длина ключа '+fmt(i+1)+' в кадрах" min="1" max="96" data-ck="'+i+'" value="'+z.len+'"/><span>к.</span>'+btn('','caUp:'+i,'icon','up',i===0,'Передвинуть вверх')+btn('','caDown:'+i,'icon','down',i===n-1,'Передвинуть вниз')+btn('','caDrop:'+i,'icon','drop',false,'Удалить ключ')+'</div>'
  }).join('')+'</div><p>Нажмите на ключ, измените позу или лицо и сохраните через «Обновить». Число справа задаёт длительность.</p>'
 }else s+='<p>Сохраните первое положение. Измените позу или мимику и добавьте второй ключ.</p>';
 s+='<div class="two">'+btn(S.hasBody?'Поза':'Мимика',S.hasBody?'pose':'caFace','flat','arrow')+btn('Движения и речь','caPresets','flat','play')+'</div>';
 s+='<div class="line"></div>'+rowSel('Переход','ca-mode',[['hold','По ключам'],['ease','Плавно'],['linear','Равномерно']],caOptions.mode);
 s+=rowSel('Порядок','ca-way',[['once','До последней позы'],['loop','К первому ключу'],['back','Туда и обратно']],caOptions.way);
 s+=rowSel('Кадры в сек.','ca-fps',[8,12,16,20,24,25,30,48,60],caOptions.fps);
 s+='<div class="two">'+tick('Скелет в дубле','ca-wires',caOptions.wires)+tick('Без фона','ca-transparent',caOptions.transparent)+'</div>';
 const list=caOptions.way==='back'?keys.concat(keys.slice(1,-1).reverse()):keys;
 const count=list.reduce((n,a)=>n+a.len,0);
 s+='<p>'+count+' кадр. · '+(count/caOptions.fps).toLocaleString('ru-RU',{maximumFractionDigits:2})+' с</p>';
 s+=btn('Собрать анимацию в Figma','caBuild','primary full','play',n<2);
 return '<div class="stack ca-cast">'+s+uniTransferUI()+'</div>'
}
function caBoards(){
 if(!cfg?.hd?.links)return '';
 const people=caPeopleUI();
 let s=uniPages()+'<h3>Персонажи</h3><div class="two">'+hdLink('caSheet1','Эмиль · Илья · Иван')+hdLink('caSheet2','Андрей · Тимер · Кореш · Влад · Аскар')+'</div>';
 s+='<div class="navset">'+people.map(a=>a.id==='em'?listLink('Эмиль','home'):hdLink('ca'+a.id+'Home',a.title)).join('')+'</div><h3>Эмиль · голова и мимика</h3>';
 s+='<div class="navset">'+[['hdMap','Скелет головы'],['hdModel','Голова для правки'],['hdAngles','12 ракурсов'],['hdFeel','Эмоции'],['hdEyes','Глаза и брови'],['hdTalk','Речь'],['hdBlend','Сочетания'],['hdLive','Лицо в движении'],['hdCall','На оклик · Play'],['hdLine','Реплика · Play'],['hdLaugh','Смех · Play'],['hdBlink','Моргание · Play'],['hdWink','Подмигивание · Play'],['hdNod','Кивок · Play']].map(t=>hdLink(...t)).join('')+'</div>';
 if(people.length>1)s+='<h3>Повороты и движения</h3><div class="stack sm">'+people.slice(1).map(a=>'<div class="ca-note stack sm"><div class="ca-title">'+esc(a.title)+'</div><div class="navset">'+[['Base','Копия позы'],['Body','Повороты'],['Poses','Позы'],['Model','Голова'],['Face','Лицо'],['Talk','Речь · Play'],['Walk','Шаг · Play'],['Run','Бег · Play']].map(([k,t])=>{const key='ca'+a.id+k;return cfg.hd.links[key]?btn(t,'go:'+key,'flat','',false,a.title+' · '+t):''}).join('')+'</div></div>').join('')+'</div>';
 return s+'<div class="line"></div>'
}