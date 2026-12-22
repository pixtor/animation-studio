// Сгиб у основания пальцев и сгиб мыска используют те же дуги, что и у Эмиля.
// Для каждой новой пары опорные точки, длина плюсны и высота свода свои.
function uniFReflect(p,sign){
 return sign<0?[240-p[0],p[1]]:p
}
function uniFTrack(t,theta){
 const side=t.view>4?-1:1;
 if(!t.moving||t.depth||t.phase||t.special||t.q.rock||t.q.flex||t.q.tip)return 0;
 // Здесь уже учтён наклон ноги из цикла. Повторно вращать пятку нельзя.
 return Math.round(clamp2((-theta*side-3)*.65,0,24)*10)/10
}
function uniFValues(t,extra){
 const s=t.style,q=t.q;
 const turn=q.rock*(q.rock<0?.2:s.roll*.01);
 const flex=clamp2(q.flex+extra+.95*Math.max(0,turn),-18,s.max);
 const tip=clamp2(q.tip+Math.max(0,turn-20)*.15,-14,s.toe);
 return {turn,flex,tip}
}
function uniFSide(t,a,extra){
 const [A,C,H,T]=a.contacts;
 const sign=Math.sign(H[0]-T[0])||1,flip=p=>uniFReflect(p,sign);
 const heel=flip(add2(FO_A,H)),toe=flip(add2(FO_A,T)),d=toUnit(heel,toe),n=mul2(left2(d),-1);
 const length=dist2(heel,toe),l=clamp2(length*.34+5,30,57);
 const b=pointM(pointM(toe,d,-l*.7),n,-clamp2(C[1]*.31,13,19));
 const o={b,l,heel,toe,d,n},v=t.mode,pr=uniFValues(t,extra);
 const projection=v==='Три четверти'||v==='Сзади ¾'?.85:1;
 let phase=0;
 if(t.phase||t.special){
  const axis=foBones(v,t.phase),base=foBones(foView(foViewFor(t.view,t.k)),0);
  phase=normalizeDeg(ang(axis.d)-ang(base.d));
  if(t.special){
   phase=v==='На пятке'?16:v==='На носке'?-38:-69;
   if(v!=='На пятке')pr.flex+=v==='На носке'?25:39
  }
 }
 const deform=foLateral(o,{...pr,v:t.special?'Профиль':v});
 function map(p){
  const z=deform(p);
  return flip(phase?add2(FO_A,rot2(sub2(z,FO_A),phase)):z)
 }
 const fn=p=>map(flip(p));
 return {fn,still:!phase&&!pr.turn&&!pr.flex&&!pr.tip,
  H:map(heel),B:map(b),D:map(pointM(b,d,l*.61)),E:map(pointM(b,d,l*.91)),T:map(toe)}
}
function uniFUnderside(t,a,z){
 if(z.show<.035)return [];
 const c=hdBounds(a.paths[0].v),rear=t.mode==='Сзади';
 const cx=c.x+(120-c.x)*z.show*.6,rx=c.w*(rear?.455:.416);
 const base=z.floor-1.3,h=z.exposed+Math.min(14,(z.floor-107)*.24);
 const ink=a.paths.find(p=>p.stroke)?.stroke||'#201C21';
 const skin=t.model==='il'?'#AC9E94':t.far?'#C3BEC0':'#E3E1DD';
 const thread=t.model==='il'?'#796960':'#8F8989';
 const rim=a.paths.find(p=>p.fill&&/Подошва|Рант/.test(p.name))?.fill||a.paths[0].fill;
 const shape=rear?
  'M -38 4 C -30 -1 30 -1 38 4 C 41 16 37 19 41 30 C 47 43 39 56 1 56 C -35 56 -48 49 -42 35 C -37 23 -43 23 -38 4 Z':
  'M -42 5 C -34 -2 31 -2 42 6 Q 44 17 38 28 C 32 38 32 43 29 49 C 25 58 -17 59 -25 52 C -33 46 -28 39 -36 32 Q -46 23 -42 5 Z';
 const lines=rear?'M -28 23 Q 0 19 26 23 M -31 32 Q 1 28 31 32 M -29 41 Q 3 48 28 41':
  'M -30 19 Q -2 14 30 19 M -23 28 Q 0 34 22 28 M -16 42 Q 0 46 16 42';
 const local=(d,f=1)=>cPath(d,[[foReflect(t.view,t.k)*f*rx/42,0,cx],[0,h*f/56,base-h+(1-f)*h*.5]]);
 const out=[{name:'Рант снизу',v:local(shape),fill:rim,stroke:ink,w:2.5},
  {name:'Низ подошвы',v:local(shape,.86),fill:skin,stroke:thread,w:1.35}];
 if(z.exposed>12)out.push({name:'Рельеф протектора',v:local(lines),fill:'',stroke:thread,w:1.55});
 return out
}
function uniFDeep(t,a){
 const {turn,flex,tip}=uniFValues(t,0),mode=t.mode;
 const rear=mode==='Сзади',flat=mode==='Снизу'||mode==='Сверху',v=flat||rear?mode:'Спереди';
 const phase=t.phase,p=foBones(v,phase),base=foBones(v,0);
 const peak=Math.max(base.heel[1],base.toe[1]);
 const neutral=a.contacts[1][1]+120,delta=Math.max(p.heel[1],p.toe[1])-peak;
 const positive=Math.max(0,turn),negative=Math.max(0,-turn);
 const arch=Math.sin(flex*DEG),end=Math.sin(tip*DEG);
 const forward=phase>0&&phase<6,up=phase>=6;
 const lift=(rear?.98:1.43)*positive+(rear?.53:.31)*negative;
 const pull=(rear?11:15)*arch+5.9*end;
 const dy=flat?219-neutral-pull:delta+lift-pull;
 const heelOffset=rear?positive*1.65:Math.max(0,19+1.79*positive-2.2*negative);
 const toeOffset=rear?Math.max(0,5-1.82*positive+1.73*negative):Math.max(0,2.2*negative-18);
 const floor=neutral+dy;
 const show=flat?(mode==='Снизу'?1:0):rear?(forward?[0,.23,.54,.79,.9,1][phase]:clamp2(positive/43)):up?(phase===6?.54:.22):clamp2(negative/28);
 const exposed=show<.035?0:Math.min(floor-123,show*(floor-109)*(rear?.69:.64));
 const b=hdBounds(a.paths[0].v),lo=flat?b.t:Math.max(b.t,101);
 const axis=flat?b.x:120,scale=flat?(floor-75)/Math.max(1,neutral-b.t):1;
 const fn=([x,y])=>{
  const w=foSmooth(y,lo,neutral),bottom=foSmooth(y,neutral-24,neutral);
  const x1=axis+(x-axis)*(1+arch*.024*w-.047*show*bottom);
  if(flat)return [x1,75+(y-b.t)*scale];
  return [x1,y+(dy-exposed)*w+end*2.7*(w-bottom)]
 };
 const h0=a.contacts[2][0],t0=a.contacts[3][0],cross=phase?clamp2((phase<=5?phase:8-phase)/3):clamp2(Math.abs(turn)/40);
 const hx=120+mix1(h0,0,cross*.65),tx=120+mix1(t0,0,cross*.67);
 const hgap=phase?Math.max(0,p.toe[1]-p.heel[1]):heelOffset;
 const tgap=phase?Math.max(0,p.heel[1]-p.toe[1]):toeOffset;
 const H=[hx,flat?81:floor-hgap],T=[tx,flat?floor:floor-tgap];
 const B=[mix1(hx,tx,.57),flat?170:mix1(FO_A[1],T[1],rear?.71:.55)-arch*3];
 return {fn,still:!flat&&!phase&&!turn&&!flex&&!tip,H,T,B,D:mix2(B,T,.42),E:mix2(B,T,.76),floor,show,exposed}
}
function uniFPlan(t,extra){
 if(t.em){
  const plan=foPlan({...t.q,model:t.model,flex:t.q.flex+extra},t.code),asset=uniFAsset(t,plan.source);
  const side=foReflect(t.slot,t.k),map=p=>uniFReflect(p,side);
  const {H,B,T,D,E}=plan;
  return {asset,fn:(p,tag)=>map(plan.fn(p,tag)),still:side===1&&!plan.pr.turn&&!plan.pr.flex&&!plan.pr.tip,
    H:map(H),B:map(B),T:map(T),D:map(D),E:map(E)}
 }
 const asset=uniFAsset(t,t.code),plan=t.depth?uniFDeep(t,asset):uniFSide(t,asset,extra);
 return {...plan,asset}
}
function uniFDraw(t,extra){
 const token=[t.key,t.q.rock,t.q.flex,t.q.tip,extra].join('/');
 const cache=UNI_F_CACHE.frames;
 if(cache.has(token))return cache.get(token);
 const plan=uniFPlan(t,extra),coords=plan.show>0?uniFUnderside(t,plan.asset,plan):[];
 for(const a of t.mode==='Снизу'&&!t.em?[]:plan.asset.paths){
  const v=plan.still?a.v:foWarpCurve(a.v,p=>plan.fn(p,a.name));
  coords.push({...a,v})
 }
 const paths=[],probes=[];
 for(const a of coords){
  const {v,...style}=a,d=cData(v);
  if(!d)continue;
  const rim=style.stroke?(style.w||0)/2:0;
  paths.push({...style,d});
  // Та же сетка, что в caFloor. Учитываем реальный кант и толщину контура.
  for(const z of v)for(const p of hdPoints(z,10))probes.push([p[0]-120,p[1]-120,rim])
 }
 const bones={A:FO_A.slice(),H:plan.H,B:plan.B,D:plan.D,E:plan.E,T:plan.T};
 const layer={key:t.k+'Shoe',name:(t.k==='ll'?'Левая':'Правая')+' стопа · '+t.style.name,shoePart:t.k,paths};
 return uniFSave(cache,token,{layer,bones,probes},160)
}
function uniFSole(frame,angle,anchor=0){
 const {bones:b,probes}=frame;
 const ca=Math.cos(angle*DEG),sa=Math.sin(angle*DEG);
 let low=-1e7,edge=0;
 for(const p of probes){
  const y=sa*p[0]+ca*p[1]+p[2];
  if(y>low){low=y;edge=ca*p[0]-sa*p[1]}
 }
 const local=p=>sub2(p,FO_A);
 const heel=local(b.H),toe=local(b.T),center=mix2(heel,toe,.47);
 const ground=p=>rot2([ca*p[0]-sa*p[1],low],-angle);
 const pts=[[0,0],ground(center),heel,toe];
 if(anchor===2||anchor===3)pts[anchor]=ground(pts[anchor]);
 return {low,edge,pts:pts.map(round2)}
}
function uniFeetFoot(actor,view,k,raw={},opt={},angle=0,anchor=0){
 if(!UNI_F_SIDE.includes(k))throw Error('Для стопы укажите rl или ll.');
 const route=uniFRoute(actor,view,k,raw,opt);
 const extra=uniFTrack(route,angle),art=uniFDraw(route,extra),contact=uniFSole(art,angle,anchor);
 const {model,code,q}=route;
 return {model,code,q,layer:art.layer,bones:art.bones,...contact}
}
