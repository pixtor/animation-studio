function hfDualSlots(type,extra=0){
 const d=hfQ(extra,24,0,-24);
 return hfPairSlots(type).map((p,i)=>[p[0]+(i?d:-d),p[1]])
}
function hfRailStart(g,u){
 let correction=0;
 for(const k of skHands){
  const lm=g.meta.limbs[k],[S,E,W]=lm.points,t=u[k];
  const wrist=sub2(t.aim,rot2(hfContactVector(lm,u,k,t.anchor),t.roll));
  const reach=dist2(S,E)+dist2(E,W)-.28;
  const h=Math.sqrt(Math.max(0,reach*reach-(wrist[0]-S[0])**2));
  correction=Math.max(correction,S[1]-wrist[1]-h)
 }
 return -correction
}
function hfDualState(g,u,type,level,show=false,gap=undefined){
 const D=HF_PAIRS[type],isRail=type==='rail',before=u.pair;
 check(D&&g.meta.view===0&&!skLightMask(g),'Оба хвата рассчитаны на свободную позу анфас.');
 const z=hfQ(level,100,0)/100;
 const v=before&&before.kind===type?before:null;gap=hfQ(gap,24,v?.gap||0,-24);const slots=hfDualSlots(type,gap);
 if(!u.fingers)u.fingers={};
 const start=before?before.start:{dy:u.dy,dx:u.dx,hip:u.hip,waist:u.waist,chest:u.chest,la:skCopyData(u.la),ra:skCopyData(u.ra),fingers:skCopyData(u.fingers)};
 u.dx=0;u.hip=0;u.waist=0;u.chest=0;
 u.dy=isRail?D.upper*z:0;
 const center=[427,isRail?D.y:mix1(D.y,D.upper,z)];
 u.pair={kind:type,level:z*100,show:!!show,center,start};if(gap)u.pair.gap=gap;
 for(const [i,k] of ['ra','la'].entries()){
  const s=i?1:-1;
  const t=v&&u.fingers[k]?hfClean(u.fingers[k]):hfBasePose('Гриф',1,i?'Левая':'Правая');
  t.v=1;t.prop=0;t.pin=!!show;t.side=i?'Левая':'Правая';u.fingers[k]=t;
  const target=add2(center,sub2(slots[i],[427,90]));
  const c=u[k]=skNeutral(0)[k];c.layer='over';c.pin=true;c.aim=target;c.anchor=2;
  c.roll=isRail?-s*180:0;c.pole=isRail?-s:s;c.reverse=false
 }
 if(isRail&&gap>0)u.dy+=hfRailStart(g,u)*(1-z);
 return u
}
function hfUnpair(g,u){
 if(!u.pair)return u;
 const start=u.pair.start;delete u.pair;
 if(start)Object.assign(u,skCopyData(start));
 if(u.fingers&&!Object.keys(u.fingers).length)delete u.fingers;return u
}
function hfDualBind(g,u,sol){
 const root=g.reg.chest,old=hfFind(root,'paired');
 if(!u.pair){if(old)old.remove();return}
 const q=u.pair,src=hfDual[q.kind];check(src&&!src.removed,'Не найден исходник снаряда.');
 let f=old;
 if(f&&f.getPluginData('hfOwner')!==src.id){f.remove();f=null}
 if(!f){f=hfMark(skAt(root,src,HF_PAIRS[q.kind].name+' · два хвата',0,0),'paired');f.setPluginData('hfOwner',src.id)}
 const palms=['ra','la'].map(k=>g.reg[k+'-support']||g.reg[k]);
 check(palms.every(n=>n.parent.id===root.id),'Сначала вынесите обе руки вперёд.');
 const high=q.kind==='rail'&&q.level>92;
 const wanted=high?root.children.indexOf(g.reg.nod):Math.min(...palms.map(n=>root.children.indexOf(n)));
 const at=root.children.indexOf(f);if(at!==wanted-1)root.insertChild(at<wanted?wanted-1:wanted,f);
 const mtx=spinM([427,90],0,q.center);
 f.relativeTransform=relMatrix(wrapInv(toParent(g.top,root)),mtx);
 const err=[],slots=hfDualSlots(q.kind,q.gap);
 for(const [i,k] of ['ra','la'].entries()){
  const n=g.reg[k+'-hand'],active=hfFind(n.parent,'live'),pt=inSpace(g.top,active,hfSocket(u.fingers[k],true)),mark=inSpace(g.top,f,slots[i]);
  err.push(dist2(pt,mark));
 }
 check(Math.max(...err)<.35,'Проверьте досягаемость грифа. Расхождение в макете '+err.map(x=>Math.round(x*10)/10).join(' / ')+' px.');
 return err
}
function hfPairChange(g,e,app){
 const u=skCopyData(g.state);
 if(e.which){hfDualState(g,u,e.which,e.value,e.show,e.gap)}
 else hfUnpair(g,u);
 skRunState(g,u,app);
 return e.which?HF_PAIRS[e.which].name+' · обе кисти на местах.':'Возвращена поза до упражнения.'
}
function hfMixPair(u,A,B,f){
 const a=A.u.pair,b=B.u.pair;
 if(!a&&!b)return;
 if(a&&b&&a.kind===b.kind){
   const v=u.pair;v.level=mix1(a.level,b.level,f);v.center=mix2(a.center,b.center,f);v.show=f<.5?a.show:b.show;if(a.gap||b.gap)v.gap=mix1(a.gap||0,b.gap||0,f);
 }else{
   const p=f<.5?A.u:B.u;
   for(const k of ['pair','fingers','ra','la','dy','dx','hip','chest','waist']){
    if(p[k]!==undefined)u[k]=skCopyData(p[k]);else delete u[k]
   }
 }
}