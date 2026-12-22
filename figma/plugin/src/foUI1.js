let foOpen=false,foDrag=null,foSel=-1;
const foOpts={steps:8,fps:24,mode:'ease',way:'back',wires:false,transparent:false};
function foSoloUI(){return ['foot','footMotion','footSource'].includes(S.kind)}
function foLiveUI(){return S.kind==='free'&&foOpen&&!S.shield&&(segment==='rl'||segment==='ll')&&S.feetLive&&S.feetLive[segment]}
function foStateArt(){return foSoloUI()?S.art:S.feetLive&&S.feetLive[segment]}
function foKey(k,v){
 if(S.kind==='free'){
  if(k==='angle')return {type:'axis',k:segment,key:'roll',v};
  return {type:'foot',k:segment,key:k,v}
 }
 return {type:'foChange',key:k,v}
}
function foSvg(a,edit){
 if(!a||!a.shapes)return '';
 const [x0,y0,x1,y1]=a.box,p=a.pins,z=a.land;
 const bot=a.q.floor?Math.max(y1,246):y1,top=a.q.floor?Math.min(y0,246):y0;
 const x=(x0+x1)/2,y=(top+bot)/2;
 const h=Math.max(138,(bot-top)+39),w=Math.max(232,x1-x0+36,h*1.95);
 const pos=d=>d.join(',');
 const sh=a.shapes.map(([path,f,s,r,o])=>'<path d="'+esc(path)+'" fill="'+f+'" stroke="'+s+'" stroke-width="'+r+'" opacity="'+o+'" stroke-linecap="round" stroke-linejoin="round"/>').join('');
 const poly=(pts,color,size)=>'<polyline points="'+pts.map(i=>pos(p[i])).join(' ')+'" fill="none" stroke="'+color+'" stroke-width="'+size+'" stroke-linejoin="round" stroke-linecap="round"/>';
 const dot=(i,key,title,fill,r)=>'<g '+(edit?'data-foot="'+key+'" class="fo-grab"':'')+'><title>'+esc(title)+'</title><circle cx="'+p[i][0]+'" cy="'+p[i][1]+'" r="'+r+'" fill="'+fill+'" stroke="#152945" stroke-width="1.75"/><circle cx="'+p[i][0]+'" cy="'+p[i][1]+'" r="10" fill="transparent"/></g>';
 const ground=a.q.floor?'<path d="M '+(x-w/2)+' 246 H '+(x+w/2)+'" stroke="#a2bccf" stroke-width="1.2"/>'+(a.q.anchor&&Math.abs(a.gap)<1.9?'<path d="M '+(z[0]-15)+' 246 h 30" stroke="#087e82" stroke-width="3" stroke-linecap="round"/>':''):'';
 return '<svg class="fo-scene" role="img" aria-label="Стопа, линия опоры и суставы" viewBox="'+[x-w/2,y-h/2,w,h].join(' ')+'">'+ground+'<g transform="matrix('+a.m.join(' ')+')">'+(a.q.bare?'':sh)+'</g>'+poly([1,0,2,4],'#10243f',5.5)+poly([1,0,2,4],'#5becd1',2.45)+poly([1,2],'#13334d',1.5)+dot(0,'angle','Голеностоп','#ffffff',4.6)+dot(1,'rock','Перекат','#5becd1',5.25)+dot(2,'flex','Сгиб у пальцев','#ffad45',5.05)+dot(4,'tip','Носок','#5becd1',4.5)+'</svg>'
}
function foOptions(){return (cfg.shoeOptions||[{id:'run',name:'Кроссовки'}]).map(t=>[t.id,t.name])}
function foShowFlex(q){
 const m=(cfg.shoeOptions||[]).find(m=>m.id===q.model)||{roll:36,max:44};
 return Math.max(-18,Math.min(m.max,q.flex+Math.max(0,q.rock)*.0095*m.roll))
}
function foHelpText(a){
 const q=a.q;return !q?'':q.phase!=='Опора'?'Сгиб добавляется к рисунку. Перекат вернёт фазу «Опора».':(/Упор|Сверху|Снизу|На носке|На пятке|К пятке/.test(q.dir)?'Для переката плагин возьмёт основной ракурс ноги.':'Потяните белую точку вбок для поворота. Пятку и носок тяните вверх или вниз. Оранжевая точка меняет сгиб.')
}
function foEditor(){
 const on=S.kind==='free',art=foStateArt();
 if(!art)return '<div class="stack">'+btn('К позе','foBack','flat','arrow')+'</div>';
 const q=art.q,k=segment,c=on?S.p[k]:null,ready=on||!S.guard,side=q.side==='ll'?'Левая':'Правая';
 let s=heading(on?side+' стопа':'Скелет стопы',on?cfg.dirs[S.view]:S.kind==='footSource'?'Компонент':ready?'Моя копия':'Образец');
 if(on){
  s+='<div class="row">'+btn('К ноге','foBack','flat','up')+'<div class="seg two fill">'+btn('Правая','foSide:rl',k==='rl'?'on':'')+btn('Левая','foSide:ll',k==='ll'?'on':'')+'</div></div>'
 }else if(ready){
  s+='<div class="row">'+choice('fo-side',[['rl','Правая'],['ll','Левая']],q.side,'Сторона')+choice('fo-view',cfg.dirs.map((t,i)=>[i,t]),q.view,'Поворот Эмиля')+'</div>'
 }
 s+='<div class="fo-screen" id="fo-viewer">'+foSvg(art,ready)+'</div>';
 if(!ready){
  s+='<div class="row between"><h2>'+esc((foOptions().find(x=>x[0]===q.model)||[])[1])+'</h2><span>'+esc(side+' · '+q.dir)+'</span></div><p>'+esc(q.phase)+' · '+angle(Math.round(foShowFlex(q)))+' у пальцев · '+Math.round(q.rock)+'% переката</p>';
  s+='<p>В копии можно менять обувь и сгиб, закреплять пятку или носок, записывать и проигрывать ключи.</p>'+btn('Рабочая копия'+(S.marks.length?' с ключами':''),'foCopy','primary full','copy')+btn('Новая стопа','foNew','flat','add')+listLink('Перекат · Play','foRoll');
  return '<div class="stack">'+s+'</div>'
 }
 const lim=(cfg.shoeOptions||[]).find(m=>m.id===q.model)||{max:44,toe:17,roll:36};
 const fx=foShowFlex(q);
 const pairs=foOptions();
 s+=pairs.length===2?'<div class="fo-models" role="group" aria-label="Обувь">'+pairs.map(([model,title])=>'<button type="button" class="fo-model'+(q.model===model?' on':'')+'" data-action="foPick:'+esc(model)+'" aria-pressed="'+(q.model===model)+'"><span class="fo-dot fo-'+esc(model)+'"></span>'+esc(title)+'</button>').join('')+'</div>':rowSel('Модель','fo-model',pairs,q.model);
 const num=on?S.keys.length:S.marks.length;
 s+='<div class="row">'+(on?btn('На обе ноги','foPair','flat fill'):'')+(num?btn(on?'Пара на все ключи':'Модель на все ключи','foAll','flat fill'):'')+'</div>';
 s+='<div class="row between"><h2>Сгиб '+Math.round(fx)+'°</h2>'+tick('Оси в Figma','fo-guide',q.guide)+btn('Выпрямить','foNeutral','link mini','redo')+'</div>';
 s+='<div class="fo-presets">'+[[2,'На пятке'],[1,'Вся стопа'],[3,'На носке']].map(([i,t])=>btn(t,'foPlant:'+i,((on?c.pin&&c.anchor===i:q.anchor===i)&&(i===1?Math.abs(q.rock)<1:i===3?q.rock>0:q.rock<0))?'sel':'')).join('')+'</div>';
 s+='<div class="stack sm">'+field('Перекат','fo-rock',q.rock,-100,100,1,'%')+field('У пальцев','fo-flex',Math.min(q.flex,lim.max),-18,lim.max)+field('Носок','fo-tip',Math.min(q.tip,lim.toe),-14,lim.toe)+field(on&&c.pin?'Угол в кадре':'Голеностоп','fo-angle',on?c.roll:q.angle,-180,180)+'</div>';
 if(!on)s+=field('Отрыв от пола','fo-up',q.up,0,105,1,'px')+tick('Только скелет в Figma','fo-bare',q.bare);
 s+='<p>'+esc(foHelpText(art))+'</p>';
 s+='<div class="line"></div><div class="row between"><h2>Опора</h2>'+(on?tick('Закрепить','pin',c.pin):tick('Показать пол','fo-floor',q.floor))+'</div>';
 if(!on||c.pin)s+=rowSel('Ось вращения',on?'anchor':'fo-anchor',[[0,'Голеностоп'],[1,'Вся подошва'],[2,'Пятка'],[3,'Носок']],on?c.anchor:q.anchor);
 if(on&&c.pin)s+=field('Цель по X','x',c.aim[0],-100,954,1,'px')+field('Цель по Y','y',c.aim[1],-100,1112,1,'px');
 if(S.warnings&&S.warnings.length)s+='<div class="flag">'+S.warnings.map(esc).join('<br>')+'</div>';
 const vars=cfg.footwear[q.dir]||[q.phase];
 s+='<div class="line"></div><div class="row between"><h2>Рисунок обуви</h2><span class="fo-meta">Сгиб до '+lim.max+'°</span></div>'+rowSel('Ракурс',on?'bootDir':'fo-dir',Object.keys(cfg.footwear),q.dir)+rowSel('Фаза шага',on?'bootPhase':'fo-phase',vars,q.phase,vars.length<2);

 s+=btn('Ключи · '+num,'keys','primary full','save');
 if(on)s+=btn('Открыть стопу отдельно','foSolo','flat full','copy')+btn('Вернуть форму кроссовка','foReset','link');
 else s+='<div class="row">'+btn('Исходная стопа','foInitial','flat fill','redo')+btn('Копия с ключами','foCopy','flat fill','copy')+'</div>';
 return '<div class="stack fo-panel">'+s+'</div>'
}