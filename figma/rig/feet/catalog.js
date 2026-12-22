// Обувь актёров. Библиотека работает с контурами в 240 × 240, голеностоп в (120,120).
// До вывода на сцену отражение выполняется один раз, отдельно для каждой анатомической стороны.
const UNI_F_STYLES=[
 {id:'native',name:'Своя пара'},
 {id:'run',name:'Эмиль · синие кроссовки',max:44,toe:17,roll:36},
 {id:'court',name:'Эмиль · кеды',max:54,toe:21,roll:43},
 {id:'il',name:'Илья · тёмные кеды',max:49,toe:19,roll:39},
 {id:'iv',name:'Иван · светлые кеды',max:45,toe:17,roll:36},
 {id:'an',name:'Андрей · белые кеды',max:51,toe:20,roll:41},
 {id:'tm',name:'Тимур · кеды с накладкой',max:46,toe:18,roll:38},
 {id:'tm-resort',name:'Тимур · низкие кеды хаки',max:46,toe:18,roll:38},
 {id:'vl',name:'Влад · белые кроссовки',max:43,toe:16,roll:35},
 {id:'aa',name:'Альфа-Андрей · кеды на толстой подошве',max:47,toe:18,roll:38},
 {id:'ak',name:'Аскар · зелёные кроссовки',max:46,toe:18,roll:38}
];
const UNI_F_SIDE=['rl','ll'];
const UNI_F_CACHE={skin:null,assets:new Map(),frames:new Map()};
function uniFAvailable(style){
 if(style.id==='ak')return typeof akShoe==='function'&&typeof akMeta==='function'
 return style.id!=='tm-resort'||typeof uniTimurKeds==='function'
}
function uniFDefault(actor,outfit){
 return actor==='em'?'run':actor==='tm'&&outfit==='resort'&&typeof uniTimurKeds==='function'?'tm-resort':actor
}
function uniFeetModels(actor,outfit){
 const ownId=uniFDefault(actor,outfit);
 const own=UNI_F_STYLES.find(a=>a.id===ownId&&a.id!=='native')||UNI_F_STYLES[1];
 return UNI_F_STYLES.filter(z=>uniFAvailable(z)&&(!actor||z.id!==(actor==='em'?'em':ownId))).map(z=>z.id==='native'?{...own,...z}:{...z})
}
function uniFeetLoad(skin){
 if(!skin||!skin['run/Профиль|Опора']||!skin['court/Профиль|Опора'])throw Error('Для стоп не загружены обе модели Эмиля.');
 UNI_F_CACHE.skin=skin;UNI_F_CACHE.assets.clear();UNI_F_CACHE.frames.clear()
}
function uniFSave(cache,token,data,limit){
 if(cache.size>=limit)cache.delete(cache.keys().next().value);
 cache.set(token,data);return data
}
function uniFNum(v,a,b){return clamp2(typeof v==='number'&&isFinite(v)?v:0,a,b)}
function uniFPhase(value){
 return Number.isInteger(value)?clamp2(value,0,7):Math.max(0,FO_PH.indexOf(value))
}
function uniFeetConfig(raw={}){
 raw=raw||{};
 const q={model:UNI_F_STYLES.some(v=>v.id===raw.model&&uniFAvailable(v))?raw.model:'native',
  rock:uniFNum(raw.rock,-100,100),flex:uniFNum(raw.flex,-18,54),tip:uniFNum(raw.tip,-14,21),guide:!!raw.guide};
 if(raw.phase!=null)q.phase=uniFPhase(raw.phase);
 if(typeof raw.dir==='string'&&Array.isArray(FO_AXIS[foView(raw.dir)]))q.dir=raw.dir;
 if(Number.isInteger(raw.view)&&raw.view>=0&&raw.view<8)q.view=raw.view;
 return q
}
function uniFRoute(actor,view,k,raw,opt={}){
 const q=uniFeetConfig(raw);
 const model=q.model==='native'?uniFDefault(actor,opt.outfit):q.model;
 const style=UNI_F_STYLES.find(a=>a.id===model);
 if(!style||style.id==='native')throw Error('Неизвестный владелец обуви.');
 const sr=opt.shoes&&opt.shoes[k]||{},slot=q.view??view;
 const far=slot>0&&slot<4?k==='rl':slot>4?k==='ll':false;
 let dir=q.dir||(!Number.isInteger(q.view)&&sr['Ракурс'])||foViewFor(slot,k);
 if(!Array.isArray(FO_AXIS[foView(dir)]))dir=foViewFor(slot,k);
 let phase=q.phase??uniFPhase(sr['Фаза']);
 if(q.rock){
  if(!foDriven(foView(dir)))dir=foViewFor(slot,k);
  phase=0
 }
 const mode=foView(dir);
 if(FO_AXIS[mode].length===1)phase=0;
 const depth=foDeep(mode),em=model==='run'||model==='court';
 const base=['Спереди','Три четверти','Профиль','Сзади ¾','Сзади'].indexOf(mode);
 const special=/Упор|На носке|На пятке/.test(mode);
 const which=base>=0?base:mode==='Сзади сбоку'||mode==='К пятке'?3:
  mode==='Сверху'||mode==='Снизу'?0:/^Ближе к анфасу|^Упор ¾/.test(mode)?1:2;
 const draw=which===0||which===4?which:slot>4?8-which:which;
 const moving=!!(opt.step||opt.soles);
 const pitch=opt.step?.pitch?.[k]||0,shown=opt.soles?.[k]||0;
 const lift=typeof shown==='boolean'?+shown*45:uniFNum(shown,0,100);
 const shade=typeof opt.footShade?.[k]==='boolean'?opt.footShade[k]:far;
 const open=model==='vl'&&which===1&&!far&&!opt.step&&!opt.lockStep&&!q.dir&&q.view==null&&!q.rock&&!q.flex&&!q.tip&&!phase;
 const view0=open?0:draw;
 const code=dir+'|'+FO_PH[phase];
 const key=[model,k,slot,view0,code,shade?1:0,moving?1:0,open?1:0,r(pitch),r(lift)].join('/');
 return {actor,k,q,model,style,em,slot,view:view0,dir,mode,code,phase,special,depth:open||depth,moving,far:shade,lift,pitch,key}
}
function uniFColor(paints,far){
 const p=paints&&paints[0];
 if(!p||!p.color||p.visible===false)return '';
 const hex=(v,n)=>Math.round(255*clamp2(v*(far?n:1))).toString(16).padStart(2,'0');
 return '#'+hex(p.color.r,.9)+hex(p.color.g,.9)+hex(p.color.b,.92)
}
function uniFEmil(t,source){
 const bank=UNI_F_CACHE.skin||(typeof foCache!=='undefined'&&foCache.skin);
 const vs=bank&&bank[t.model+'/'+source];
 if(!Array.isArray(vs))throw Error('Нет векторного рисунка '+t.model+' · '+source);
 const result=[];
 for(const a of vs){
  if(a.visible===false||a.o===0)continue;
  const fill=uniFColor(a.f,t.far),stroke=uniFColor(a.s,false);
  if(!fill&&!stroke)continue;
  for(const p of a.paths){
   result.push({name:a.name,fill,stroke,w:stroke?a.w||1:0,opacity:a.o??1,cap:a.cap||'ROUND',join:a.join||'ROUND',rule:p.rule||'NONZERO',v:p.s})
  }
 }
 return result
}
function uniFNative(t){
 const {k,model,view,far}=t;
 const direct=t.depth&&(t.phase||t.q.rock||t.mode==='Снизу');
 const reveal=direct?0:t.lift||((t.view>=3&&t.view<=5&&t.pitch<-5)?Math.min(100,-t.pitch*1.6):0);
 const pitch=direct?0:t.pitch||(reveal?-6-reveal*.48:0);
 const opt={soles:{[k]:reveal}};
 let layer;
 if(model==='il'||model==='tm'||model==='ak'||model==='tm-resort'){
  const V=ilView(view),S={...ilSide(V,k),far};
  layer=model==='ak'?akShoe(V,S,k,opt):model==='il'?ilShoe(V,S,k,opt):model==='tm-resort'?uniTimurKeds(V,S,k,opt):tmShoe(V,S,k,opt)
 }else if(model==='an'||model==='aa'){
  const V=anSelect(view);
  layer=(model==='an'?anShoe:aaShoe)(k,V,far,opt)[0]
 }else if(model==='iv')layer=ivShoe(view,k,far,pitch)[0];
 else layer=vlShoe(view,k,far&&t.moving,pitch)[0];
 const paths=layer.paths.map(p=>{const {d,...style}=p;return {...style,v:cPath(d,offset(0,0))}});
 const meta=model==='ak'?akMeta:({il:ilMeta,iv:ivMeta,an:anMeta,tm:tmMeta,'tm-resort':tmMeta,vl:vlMeta,aa:aaMeta})[model];
 const geom=meta(view).limbs[k];
 return {paths,contacts:geom.contacts}
}
function uniFAsset(t,source){
 const key=t.em?[t.model,source,t.far?1:0].join('/'):t.key+(t.q.rock?'/roll':'');
 const cache=UNI_F_CACHE.assets;
 if(cache.has(key))return cache.get(key);
 const a=t.em?{paths:uniFEmil(t,source)}:uniFNative(t);
 return uniFSave(cache,key,a,256)
}
