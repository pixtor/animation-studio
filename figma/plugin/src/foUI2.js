function foMotionPanel(){
 let s=heading(S.caption||'Стопа','Play')+'<div class="pale stack"><h2>'+esc(S.end)+' кадр. · '+Math.round(S.end*100/S.hz)/100+' с</h2><p>Запустите Play в Figma. В рабочей копии можно выбрать другую обувь и собрать новый дубль.</p></div>';
 if(S.has||S.emil)s+=btn(S.emil?'Эмиль с ключами':'Копия с ключами','foCopy','primary full','copy');
 if(S.src)s+=btn('Открыть исходник','source','flat','arrow');
 return '<div class="stack">'+s+listLink('Стопы · обзор','foRoom')+'</div>'
}
function foKeys(){
 const a=S.marks||[],idx0=foSel>=0&&foSel<a.length?foSel:-1;
 if(S.guard)return foEditor();
 let s=heading('Ключи стопы',a.length+' поз.')+btn('Вернуться к стопе','pose','link mini','up');
 s+='<div class="row">'+btn('Добавить ключ','foAdd','primary fill','add')+btn(idx0>=0?'Обновить '+fmt(idx0+1):'Обновить','foReplace','flat','save',idx0<0)+'</div>';
 if(a.length)s+='<div class="keys" id="keys-list">'+a.map((q,i)=>'<div class="key '+(idx0===i?'on':'')+'"><button class="recall" data-action="foRecall:'+i+'"><span class="num">'+fmt(i+1)+'</span><i>'+esc(q.rock?q.rock+'% · '+q.dir:q.phase+' · '+q.dir)+' · '+angle(Math.round(foShowFlex(q)))+'</i></button>'+btn('','foUp:'+i,'icon','up',i===0,'Передвинуть выше')+btn('','foDown:'+i,'icon','down',i===a.length-1,'Передвинуть ниже')+btn('','foDrop:'+i,'icon danger','drop',false,'Удалить ключ')+'</div>').join('')+'</div>';
 if(a.length<2)s+='<p>Запомните позу, измените сгиб в разделе «Поза» и добавьте ещё один ключ.</p>';
 s+='<div class="line"></div><h2>Переход</h2>'+rowSel('Движение','fo-mode',[['ease','Плавно'],['linear','Равномерно'],['hold','По ключам']],foOpts.mode)+rowSel('Порядок','fo-way',[['back','Туда и обратно'],['loop','К первому ключу'],['one','К последнему ключу']],foOpts.way);
 s+=rowSel('Шагов','fo-steps',[2,3,4,5,6,7,8,10,12,15,20,24,30],foOpts.steps)+rowSel('Кадров/с','fo-fps',[6,8,10,12,16,20,24,25,30,48,50,60],foOpts.fps);
 s+='<div class="row">'+tick('Скелет','fo-wires',foOpts.wires)+tick('Прозрачный фон','fo-transparent',foOpts.transparent)+'</div>';
 if(a.length>1){
   const f=foOpts.way==='loop'?a.length*foOpts.steps:foOpts.way==='back'?2*(a.length-1)*foOpts.steps:(a.length-1)*foOpts.steps+1;
   s+='<p>'+f+' кадр. · '+(Math.round(100*f/foOpts.fps)/100).toLocaleString('ru-RU')+' с. Плавно меняются угол, высота, перекат и сгиб. Смена ракурса и модели идёт по ключу.</p>'
 }
 s+=btn('Собрать анимацию','foBuild','primary full','play',a.length<2);
 return '<div class="stack">'+s+'</div>'
}
function foPanel(){return S.kind==='footMotion'?foMotionPanel():S.kind==='foot'&&tab==='keys'?foKeys():foEditor()}
function foClick(action,arg,i){
 if(action==='foOpen'||action==='foSide'){foOpen=true;if(arg)segment=arg;hfEdit=false;tab='pose';view(true);return}
 if(action==='foBack'){foOpen=false;view(true);return}
 if(action==='foCopy'||action==='foNew'||action==='foSolo'){
   foSel=-1;tab='pose';send({type:action,k:segment},true);return
 }
 if(action==='foPick'){if(foStateArt()?.q?.model!==arg)send(foKey('model',arg),true);return}
 if(action==='foPlant'){send(foKey('plant',i));return}
 if(action==='foPair'||action==='foAll'){send(foKey(action==='foPair'?'pairModel':'allModel',foStateArt().q.model),true);return}
 if(action==='foInitial'||action==='foReset'||action==='foNeutral'){
   send(foKey(action==='foInitial'?'initial':action==='foReset'?'reset':'neutral'));return
 }
 if(action==='foBuild'){send({type:'foBuild',opts:foOpts},true);return}
 const cmd={foRecall:'restore',foReplace:'replace',foAdd:'save',foUp:'shift',foDown:'shift',foDrop:'drop'}[action];
 if(cmd){
  const k=cmd==='replace'?foSel:i,dir=action==='foDown'?1:-1;
  foSel=cmd==='shift'?k+dir:cmd==='drop'?-1:cmd==='save'?S.marks.length:k;
  if(cmd==='restore')tab='pose';
  send({type:'foKey',action:cmd,idx:k,dir})
 }
}
function foChoice(key,ck,v,on){
 const k=(ck||key).slice(3);
 if(Object.prototype.hasOwnProperty.call(foOpts,k)){
   foOpts[k]=ck?on:k==='steps'||k==='fps'?+v:v;view(false);return
 }
 send(foKey(k,ck?on:k==='view'||k==='anchor'?+v:v))
}
function foDown(e){
 const h=e.target.closest&&e.target.closest('[data-foot]');
 if(!h)return false;
 const k=h.dataset.foot,v=$('num-fo-'+k);if(!v)return false;
 foDrag={id:e.pointerId,x:e.clientX,y:e.clientY,k,v:Number(v.value),min:Number(v.min),max:Number(v.max)};
 root.setPointerCapture(e.pointerId);e.preventDefault();return true
}
function foMove(e,end=false){
 if(!foDrag||foDrag.id!==e.pointerId)return false;
 const d=foDrag,k='fo-'+d.k,dy=d.y-e.clientY,dx=e.clientX-d.x,delta=d.k==='angle'?dx*.8:dy*(d.k==='rock'?1.5:d.k==='tip'?.35:.65);
 const v=Math.max(d.min,Math.min(d.max,Math.round(d.v+delta)));
 if($('num-'+k))$('num-'+k).value=v;if($('range-'+k))$('range-'+k).value=v;
 if(end)foDrag=null;
 if(e.type!=='pointercancel')queue(foKey(d.k,v),end);else view(false);
 return true
}
function foRealtime(){
 const art=foStateArt(),n=$('fo-viewer');if(art&&n)n.innerHTML=foSvg(art,true)
}