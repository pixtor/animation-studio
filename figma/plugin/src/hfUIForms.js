function hfSelect(title,k,items,value,off=false){return '<label>'+esc(title)+choice('hf-'+k,items,value,title,off)+'</label>'}
function hfField(label,k,value,min,max,unit='°'){
 return field(label,'hf-'+k,value,min,max,1,unit).replaceAll('data-axis=','data-hf=')
}
function hfAverage(q){return Math.round(q.b.reduce((a,b)=>a+b,0)/5)}
function hfUserForm(){
 const active=hfCurrent(),q=hfWorking(),solo=S.kind==='hand',arm=solo?q.side:segment==='ra'?'Правая':'Левая';
 const prop=q.prop,available=HFR.hfAllowed(prop),model=solo?'Кисть Эмиля':arm+' кисть';
 const names=HFR.HA_GESTURES;
 let s=heading(model,active.live?'Скелет кисти':'Компонент');
 if(!solo)s+='<div class="row between">'+btn('К углам руки','hfBack','link mini','up')+btn('Ключи · '+S.keys.length,'keys','flat mini','save')+'</div>';
 if(solo)s+='<div class="two seg">'+['Правая','Левая'].map((a,i)=>btn(a+' рука','hfSide:'+i,q.side===a?'on':'' )).join('')+'</div>';
 s+='<div class="hf-box"><div class="hf-look"><div id="hf-svg" style="height:100%">'+hfHandPicture(q)+'</div>'+btn(hfClosed?'Целиком':'Крупно','hfZoom','hf-zoom')+'</div><div class="hf-fields stack">';
 s+=hfSelect('Предмет','prop',HFR.HF_PROP_NAMES.map((a,i)=>[i,a]),prop)+hfSelect('Жест','form',names.map(n=>[n,/^\d$/.test(n)?'Число '+n:n]),q.p)+hfSelect('Ракурс кисти','view',available.map(v=>[v,HFR.HF_VIEWS[v-1]]),q.v);
 s+='<div class="row between">'+tick('Суставы','hf-guides',q.guides)+tick('Точка хвата','hf-pin',q.pin)+'</div></div></div>';
 if(HFR.haCanRest(q))s+='<div class="row hf-sel between">'+tick('Опора на плоскость','hf-flat',!!q.flat)+'<p>Для отжиманий</p></div>';
 if(prop)s+='<div class="row between hf-sel"><p>'+esc(['','Узкий гриф','Строго сбоку диск закрывает пальцы','За ручку, большой палец сверху','Широкий хват вокруг корпуса','Ракурсы 04–06 показывают экран','Тонкий мундштук в ладони','Жетон между большим и указательным'][prop])+'</p>'+btn('Подогнать хват','hfFit','mini link','redo')+'</div>';
 if(prop&&!solo){
    const c=S.p[segment],on=c.pin&&c.anchor===2;
    s+='<div class="row hf-sel between">'+(S.view===0?btn('Поставить руку','hfArm','flat fill','arrow',false,'Применить готовое положение руки с этим предметом'):'')+btn(on?'Снять фиксацию':'Закрепить хват','hfFix',on?'selected fill':'flat fill',on?'redo':'center')+'</div>';
    if(S.warnings?.length)s+='<div class="flag">'+S.warnings.map(esc).join('<br>')+'</div>';
 }
 s+='<div class="stack sm">'+hfField('Сжать кисть','all',hfAverage(q),0,100,'%')+hfField('Разведение','spread',q.s,0,100,'%')+'</div>';
 s+='<div class="row between hf-sel"><h2>Пальцы</h2>'+btn('Фаланги','hfFold',hfFoldMode?'mini selected':'mini flat',hfFoldMode?'up':'down')+'</div>';
 s+='<div class="seg five">'+[4,0,1,2,3].map(i=>btn(['Указат.','Средний','Безым.','Мизинец','Большой'][i],'hfDigit:'+i,hfDigit===i?'on':'','',false,HFR.HF_NAMES[i])).join('')+'</div>';
 const title=HFR.HF_NAMES[hfDigit];
 s+='<div class="stack sm">'+hfField('Сгиб','bend',q.b[hfDigit],0,100,'%')+hfField('Отведение','wing',q.a[hfDigit],-24,24);
 if(hfFoldMode){
  const list=hfDigit===4?['Основание','Ближняя','Ногтевая']:['Ближняя','Средняя','Ногтевая'];
  s+='<div class="pale stack sm"><div class="row between"><h2>'+esc(title)+(hfDigit===3?'':' палец')+'</h2>'+btn('Сбросить палец','hfZero','link mini','redo')+'</div>'+list.map((n,j)=>hfField(n,'joint'+j,q.j[hfDigit][j],-54,54)).join('')+'</div>'
 }else s+='<p>Выберите палец на схеме и потяните вверх или вниз. Для точной настройки откройте «Фаланги».</p>';
 s+='</div>';
 if(solo)s+='<div class="row">'+btn('Копия','hfCopy','flat','copy')+btn('Сбросить','hfReset','flat','redo')+btn('Ключи · '+S.marks.length,'keys','primary fill','save')+'</div>';
 else s+='<div class="row">'+btn('К настройкам руки','hfBack','flat fill')+btn('Записать позу','hfSaveBody','primary fill','save')+'</div>';
 s+=btn(active.live?'Вернуть связанный вариант':'Настроить пальцы',active.live?'hfOff':'hfOn',active.live?'link mini':'primary');
 return '<div class="stack hf-main">'+s+'</div>'
}
function hfBodyArm(k){
 const a=S.handsLive[k],q=a.q;
 let s='<div class="hf-row stack sm"><div class="row"><h2>'+(a.live?esc(hfPill(q)):'Связанная кисть')+'</h2>'+btn('Пальцы и предмет','hfEdit','primary','arrow')+'</div>';
 if(a.live)s+='<div class="row between"><p>'+esc(q.p)+' · '+esc(HFR.HF_VIEWS[q.v-1])+'</p>'+btn('Вернуть вариант','hfOff','link mini')+'</div>';
 else s+='<p>Сожмите кисть, выберите предмет или согните отдельные фаланги.</p>';
 return s+'</div>'
}
function hfPairSelector(){
 return '<div class="row hf-row"><h2>В обе руки</h2>'+btn('Турник','hfPair:rail','flat')+btn('Штанга','hfPair:bar','flat')+'</div>'
}
function hfSportForm(){
 const p=S.p.pair,type=p.kind,b=type==='bar',name=b?'Штанга':'Турник';
 let s=heading(name,'Два хвата');
 s+='<div class="two seg">'+btn('Турник','hfPair:rail',b?'':'on')+btn('Штанга','hfPair:bar',b?'on':'')+'</div>';
 s+='<div class="control"><div class="scheme" id="hf-pair-map">'+schematic().replaceAll('data-pin=','data-hold=').replaceAll('data-seg=','data-part=')+'</div><div class="stack"><h2>'+(b?'Высота грифа':'Подтягивание')+'</h2><p>'+(b?'Кисти следуют за грифом. Обе руки сгибаются одновременно.':'Эмиль тянется к перекладине. Кисти остаются на опорах.')+'</p>'+tick('Точки хвата','hf-show',p.show)+tick('Скелет','markers',S.p.markers)+'</div></div>';
 s+=hfField('Подъём','level',p.level,0,100,'%');
 s+='<div class="three">'+[0,50,100].map((x,i)=>btn(['Внизу','Середина','Вверху'][i],'hfLevel:'+x,Math.round(p.level)===x?'selected':'flat')).join('')+'</div>';
 s+='<div class="row between"><h2>Ширина хвата</h2><small>Симметрично вдоль грифа</small></div><div class="three seg">'+[-24,0,24].map((x,i)=>btn(['Уже','По меткам','Шире'][i],'hfWidth:'+x,(p.gap||0)===x?'on':'' )).join('')+'</div>';
 s+='<div class="line"></div><h2>Лицо и голова</h2>';
 if(S.details.face)s+=rowSel('Поворот головы','turnHead',cfg.faces,S.details.face['Поворот'])+rowSel('Эмоция','emotion',cfg.emotions,S.details.face['Эмоция']);
 s+='<div class="row">'+btn('Копия','copy','flat','copy')+btn('Записать позу','hfSaveBody','flat fill','save')+btn('Ключи · '+S.keys.length,'keys','primary','play')+'</div>';
 s+='<div class="pale stack sm"><p>Выберите два положения ползунка и запишите каждое в ключи. Для свободной настройки рук снимите снаряд.</p>'+btn('Снять снаряд','hfPair:none','full','redo')+'</div>';
 return '<div class="stack">'+s+'</div>'
}