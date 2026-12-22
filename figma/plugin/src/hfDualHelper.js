function hfSelectDigit(f,a,g){
 if(!f||!a||f.shield||f.kind!=='free'||skLightMask(g)||g.state.pair)return '';
 for(const k of skHands){
  const n=g.reg[k+'-hand'];if(!n||!n.parent||n.parent.type!=='FRAME')continue;
  for(let p=a;p&&p.id!==f.node.id&&p.type!=='PAGE';p=p.parent){
   if(p.id===n.id||p.parent&&p.parent.id===n.parent.id&&hfTag(p)==='live')return k
  }
 }
 return ''
}
function hfPairLabel(g,w){
 if(w.u.pair)return HF_PAIRS[w.u.pair.kind].name+' '+Math.round(w.u.pair.level)+'%';
 const t=w.u.fingers;if(!t)return '';
 for(const k of skHands){if(t[k]&&t[k].prop)return HF_PROP_NAMES[t[k].prop]+' · '+(k==='ra'?'пр.':'лев.')}
 const base=t.ra||t.la;
 return base&&base.p||''
}
function hfShapeKey(t){
 const main=hfProps[t.prop+'_'+t.v];
 if(!main||main.removed)return JSON.stringify(t);
 const slot=hfSlot(main);return JSON.stringify([t,slot&&slot.pt,slot&&slot.rot])
}