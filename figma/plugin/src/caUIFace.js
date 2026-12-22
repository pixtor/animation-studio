function caField(t,key,v,a=-100,b=100,unit='%'){return field(t,'ca-'+key,v,a,b,1,unit)}
function hdField(t,key,v,a=-100,b=100,unit='%'){return field(t,'hd-'+key,v,a,b,1,unit)}
function hdOpt(key,sel){return cfg.hd[key].map((t,i)=>[i,t])}
function hdControl(key,title,sel){return rowSel(title,'hd-'+key,hdOpt(key),sel)}
function hdLink(id,label){return cfg?.hd?.links?.[id]?btn(label,'go:'+id,'flat'):''}
function hdTakeUI(){
 let s='<div class="line"></div>'+heading('Движения и речь','В новой копии')+'<div class="navset ca-moves">'+cfg.hd.moves.filter(t=>t[0]!=='line').map(([id,t])=>btn(t,'caStory:'+id)).join('')+'</div>';
 s+='<label for="caLine">Короткая реплика</label><div class="row"><input autocomplete="off" type="text" class="ca-line" id="caLine" maxlength="64" value="'+esc(hdText)+'"/>'+btn('Разложить','caStory:line','flat','save')+'</div>';
 s+='<p>Буквы задают начальные формы рта и паузы. Поправьте произношение по ключам. Звук не добавляется.</p>';
 return s
}
function hdGiveUI(){
 const person=caChoose(),names=caPeopleUI().filter(a=>a.id!==person).map(p=>[p.id,p.title]);
 if(!names.length)return '';
 if(!names.some(a=>a[0]===caTarget))caTarget=names[0][0];
 return '<div class="ca-note stack sm"><h2>Передать мимику</h2><p>Создаст отдельную голову с теми же поворотами, выражениями и ключами.</p><div class="row">'+caPickUI('Кому передать мимику','target',names,caTarget)+btn('Перенести','caTo','flat','copy')+'</div></div>'
}
function hdEditorUI(){
 if(!S.headLive)return caWelcome(true);
 const live=S.headLive,info=caPerson(),q=live.q,body=S.kind==='free'||S.hasBody,readonly=S.shield||S.kind==='actorMotion',rear=!live.points.mouth;
 let s=heading(info.title+' · лицо',readonly?'Образец':body?'В позе':'Голова');
 const preview='<div id="caPortrait" class="ca-face">'+caVector(live,'editFace',hdPins&&!readonly)+'</div>';
 const dirs=caPickUI('Поворот головы','headTurn',hdOpt('turn'),q.turn),emotions=caPickUI('Эмоция','headMood',hdOpt('emo'),q.emo);
 if(readonly){
   s+='<div class="ca-pane">'+preview+'<div class="stack sm"><h2>'+esc(cfg.hd.turn[q.turn])+'</h2><p>'+esc(cfg.hd.emo[q.emo])+' · '+esc(cfg.hd.mouth[q.mouth])+'</p>'+btn('Рабочая копия',S.kind==='free'?'copy':'caCopy','primary','copy')+(body?btn('Отделить голову','caExtract','flat'):'')+'</div></div>';
   s+='<p>В копии можно двигать точки лица и редактировать ключи.</p>';
   if(S.kind==='actorMotion')s+=btn('К сцене','pose','flat','play');
   return '<div class="stack ca-cast">'+s+hdTakeUI()+(S.kind==='free'?'':hdGiveUI())+'</div>'
 }
 s+='<div class="ca-pane">'+preview+'<div class="stack sm ca-hero"><div><label for="ca-headTurn">Поворот головы</label>'+dirs+'</div><div><label for="ca-headMood">Эмоция</label>'+emotions+'</div>'+tick('Точки в панели','ca-pins',hdPins)+tick('Оси в Figma','hd-guide',q.guide)+'</div></div>';
 if(rear)s+='<div class="callout">Лицо скрыто поворотом. Выбранная мимика сохранится до разворота к зрителю.</div>';
 else if(hdPins)s+='<p class="ca-hint">'+({all:'Тяните за глаза, брови, рот и подбородок. Потяните нос в сторону для поворота, вверх или вниз для кивка.',eyes:'Бирюзовая точка направляет взгляд, оранжевая двигает веко.',brow:'Середина задаёт высоту брови, край меняет её наклон.',mouth:'Центр раскрывает и растягивает рот. Края меняют улыбку, нижняя точка двигает челюсть.'}[hdMode])+'</p>';
 s+='<div class="seg ca-nav">'+[['all','Голова'],['eyes','Глаза'],['brow','Брови'],['mouth','Рот']].map(([k,t])=>btn(t,'caMode:'+k,hdMode===k?'on':'')).join('')+'</div>';
 const side=(key,title,mate)=>hdField(title+' · пр.',key+'R',q[key+'R'])+hdField(title+' · лев.',key+'L',q[key+'L']);
 if(hdMode==='all'){
   s+=hdField('Наклон','roll',q.roll,body?-35:-38,body?35:38,'°')+hdField('Кивок','pitch',q.pitch)+hdField('Оба века','blink',(q.blinkR+q.blinkL)/2)+hdField('Челюсть','jaw',q.jaw,0)+hdField('Улыбка','smile',q.smile);
   if(info.id==='em')s+=tick('Капля пота','hd-sweat',q.sweat);
   s+='<div class="two">'+btn('Отразить','caMirror','flat','toggle')+btn('Убрать мимику','caClean','flat','redo')+'</div>'
 }else if(hdMode==='eyes'){
   const vals=[['↖',-84,-84],['↑',0,-93],['↗',84,-84],['←',-100,0],['•',0,0],['→',100,0],['↙',-84,84],['↓',0,95],['↘',84,84]];
   s+=hdControl('look','Глаза',q.look);
   s+='<div class="row between"><div class="ca-look">'+vals.map(([t,x,y],i)=>btn(t,'caEyes:'+i,q.gazeX===x&&q.gazeY===y?'on':'','',false,['Вверх влево','Вверх','Вверх вправо','Влево','Прямо','Вправо','Вниз влево','Вниз','Вниз вправо'][i])).join('')+'</div><div class="stack sm">'+tick('Двигать веки вместе','ca-pair',hdSides)+btn('Закрыть глаза','caLids:100','flat')+btn('Открыть глаза','caLids:0','flat')+'</div></div>';
   s+=hdField('Взгляд X','gazeX',q.gazeX)+hdField('Взгляд Y','gazeY',q.gazeY)+side('blink','Веко')+hdField('Зрачки','pupil',q.pupil,-65,80);
   if(info.id==='em')s+=hdField('Сведение','converge',q.converge,-80,80)
 }else if(hdMode==='brow'){
   s+=hdControl('brow','Брови',q.brow)+tick('Двигать обе брови точками','ca-pair',hdSides)+side('brow','Высота')+side('tilt','Наклон')+hdField('Изгиб','arch',q.arch)+hdField('Щёки','cheeks',q.cheeks)
 }else{
   s+=hdControl('mouth','Форма рта',q.mouth)+'<div class="navset ca-moves">'+['Покой','МБП','А','ИЭ','О','У','ФВ','ЛТД','ШЖЧ','СЗЦ'].map((t,i)=>btn(t,'caMouth:'+i,i===q.mouth?'active':'')).join('')+'</div>';
   s+=hdField('Челюсть','jaw',q.jaw,0)+hdField('Улыбка','smile',q.smile)+hdField('Асимметрия','smirk',q.smirk)+hdField('Ширина','wide',q.wide)+hdField('Щёки','cheeks',q.cheeks)+tick('Двигать уголки вместе','ca-pair',hdSides);
   if(info.id==='em')s+='<div class="two">'+tick('Зубы','hd-teeth',q.teeth)+tick('Язык','hd-tongue',q.tongue)+'</div>'
 }
 s+='<div class="two">'+btn('Сохранить ключ',S.kind==='free'?'save':'caSave','primary','save')+btn('Ключи · '+(S.keys||[]).length,'keys','flat','arrow')+'</div>';
 s+=hdTakeUI()+'<div class="line"></div><div class="two">'+(body?btn('Отделить голову','caExtract','flat','copy'):btn('На фигуру','caAttach','flat','arrow'))+btn('Дублировать',S.kind==='free'?'copy':'caCopy','flat','copy')+'</div>';
 if(S.kind==='free'&&S.hdOn)s+=btn('Вернуть исходный компонент лица','caNative','flat','redo');
 if(S.kind!=='free')s+=hdGiveUI();
 return '<div class="stack ca-cast">'+s+'</div>'
}