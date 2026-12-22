let hdStart=-1,hdIndex='em',hdMode='all',hdSides=true,hdPins=true,hdFinger=null,hdText='Где Илья?',caKeep=false,caKeyNo=-1,caNext='',caTarget='il';
let caOptions={mode:'hold',steps:0,fps:24,way:'once',wires:false,transparent:false};
const caIn=()=>['actor','actorMotion','actorSource'].includes(S.kind);
const caChoose=()=>S.headLive?.actor||S.actor||hdIndex;
const caPeopleUI=()=>cfg?.hd?.people||[];
const caPerson=(id=caChoose())=>caPeopleUI().find(q=>q.id===id)||{id:'em',title:'Эмиль'};
const caPickUI=(label,key,values,sel)=>choice('ca-'+key,values,sel,label);
function caVector(live,id,points=false,compact=false){
 if(!live||!live.paths)return '';
 const q=live.q,pins=live.points;
 // У Аскара пряди ниже опоры шеи, а при наклоне в профиль за рамку
 // уходит козырёк. Держим масштаб неизменным при перетаскивании точек.
 const px=live.actor==='ak'
   ? (compact?'0 0 220 268':'-80 -18 380 302')
   : (compact?'0 0 220 224':'-28 -18 276 264');
 const nodes=[],defs=[];
 let mask='';
 for(let i=0;i<live.paths.length;i++){
  const [d,b,l,w,opacity,clip,rule,cap,join,grad]=live.paths[i];let fill=b||'none';
  if(clip){mask=id+'m';defs.push('<clipPath id="'+mask+'"><path d="'+esc(d)+'"/></clipPath>');continue}
  if(grad?.colors?.length){
    const tag=id+'g'+i;
    defs.push('<linearGradient id="'+tag+'" x1="0" x2="0" y1="0" y2="100%">'+grad.colors.map((c,j)=>'<stop offset="'+(grad.stops?.[j]??j/(grad.colors.length-1))+'" stop-color="'+esc(c)+'"/>').join('')+'</linearGradient>');fill='url(#'+tag+')'
  }
  nodes.push('<path d="'+esc(d)+'" fill="'+esc(fill)+'" fill-rule="'+(rule==='EVENODD'?'evenodd':'nonzero')+'" stroke="'+esc(l||'none')+'" stroke-width="'+w+'" opacity="'+opacity+'" stroke-linecap="'+String(cap).toLowerCase()+'" stroke-linejoin="'+String(join).toLowerCase()+'"/>')
 }
 const art='<g '+(mask?'clip-path="url(#'+mask+')"':'')+'>'+nodes.join('')+'</g>';
 let over='';
 if(points){
   for(const set of live.links||[])over+='<polyline points="'+set.map(p=>p.join(',')).join(' ')+'" fill="none" stroke="#092843" stroke-width="2.7" opacity=".8"/><polyline points="'+set.map(p=>p.join(',')).join(' ')+'" fill="none" stroke="#71fff1" stroke-width="1.25"/>';
   const handles=hdMode==='eyes'?['eyeL','eyeR','lidL','lidR']:hdMode==='brow'?['browL','browR','tiltL','tiltR']:hdMode==='mouth'?['mouth','jaw','leftMouth','rightMouth']:['nose','crown','browL','browR','eyeL','eyeR','jaw','mouth','nape'];
   for(const k of handles){
    const a=pins[k];if(!a)continue;
    const bg=/^(jaw|brow|mouth|lid)/.test(k)?'#ffb04b':'#64efdc';
    const title=k==='crown'?'Наклон головы':k==='nose'||k==='nape'?'Поворот и кивок':k.startsWith('brow')?'Поднять бровь':k.startsWith('tilt')?'Наклон брови':k.startsWith('eye')?'Взгляд':k.startsWith('lid')?'Веко':k==='jaw'?'Челюсть':k==='mouth'?'Открытие и ширина':'Уголок рта';
    over+='<g data-hdpin="'+k+'" transform="translate('+a.join(' ')+')"><title>'+title+'</title><circle r="4.8" fill="'+bg+'" stroke="#162a41" stroke-width="1.8"/><circle r="10" fill="transparent"/></g>'
   }
 }
 return '<svg viewBox="'+px+'" aria-hidden="'+(compact?'true':'false')+'" xmlns="http://www.w3.org/2000/svg"><defs>'+defs.join('')+'</defs><g '+(compact?'':'id="caSkull"')+' transform="rotate('+(q.roll||0)+' 110 185)">'+art+over+'</g></svg>'
}
function caTiles(){
 const a=caPeopleUI();if(!a.length)return '';
 const heroes=a.filter(x=>x.id!=='aa'),who=caPerson(hdIndex);
 const list=heroes.map(t=>'<button type="button" class="ca-tile'+(hdIndex===t.id||hdIndex==='aa'&&t.id==='an'?' on':'')+'" data-action="caPick:'+t.id+'" aria-pressed="'+(hdIndex===t.id||hdIndex==='aa'&&t.id==='an')+'">'+caVector((hdIndex==='aa'&&t.id==='an'?who:t).preview,'pt'+t.id,false,true)+'<span>'+esc(t.title)+'</span></button>').join('');
 const toggle=who.id==='an'||who.id==='aa'?'<div class="seg two">'+btn('Андрей','caPick:an',hdIndex==='an'?'on':'')+btn('Альфа-Андрей','caPick:aa',hdIndex==='aa'?'on':'')+'</div>':'';
 return '<div class="ca-grid">'+list+'</div>'+toggle
}
function caStartTurn(){
 return cfg.hd.turn[hdStart]?hdStart:cfg.hd.fromBody?.[S.view]??2
}
function caWelcome(face=false){
 const id=hdIndex,a=caPerson(id);
 const start=face?btn('Создать голову','caHead','primary','add'):btn('Создать позу','caNew','primary','add');
 const nav=id==='em'?(face?'hdMap':'home'):'ca'+id+(face?'Face':'Home');
 let s=heading(face?'Голова и мимика':'Персонажи',a.title)+caTiles();
 s+='<div class="row">'+(face?caPickUI('Поворот головы','startingTurn',hdOpt('turn'),caStartTurn()):caPickUI('Ракурс','direction',cfg.dirs.map((v,i)=>[i,v]),S.view))+start+'</div>';
 s+='<div class="two">'+btn(face?'Создать фигуру':'Только голова',face?'caNew':'caHead','flat',face?'add':'toggle')+btn(face?'Устройство головы':'Открыть сборку','go:'+nav,'flat','arrow')+'</div>';
 if(!face)s+=caOpenCycleUI(id);
 if(!face&&(id==='em'||id==='tm'))s+=btn(id==='em'?'Эмиль · майка и зелёные брюки':'Тимур · на курорте','caUResort:'+id,'flat','add');
 if(id==='em'&&!face)s+=btn('Открыть исходную сборку Эмиля','caUOriginal','flat','add');
 s+='<div class="line"></div><p>Выберите готовую фигуру на холсте или создайте свою. Ключи и рабочие дубли сохраняются в макете.</p>';
 if(!face)s+='<div class="two">'+btn('Персонажи 01','go:caSheet1','flat')+btn('Персонажи 02','go:caSheet2','flat')+'</div>';
 if(id==='em'&&!face)s+='<h3>Эмиль</h3><div class="two">'+listLink('Сборка персонажа','home')+listLink('Бег и ходьба','anim26')+listLink('Скелет кисти','hfStart')+listLink('Стопа и обувь','foStart')+'</div>'+hfShortcuts();
 return '<div class="stack ca-cast">'+s+'</div>'
}
function caOpenCycleUI(id){
 return '<div class="two">'+btn('Ходьба · 8 фаз','caWalk:'+id,'flat','play')+btn('Бег · 8 фаз','caRun:'+id,'flat','play')+'</div>'
}
