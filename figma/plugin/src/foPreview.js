const foPanels={};
function foRgb(s){
 const t=s&&s[0];if(!t||!t.color)return 'none';
 return '#'+[t.color.r,t.color.g,t.color.b].map(x=>('0'+Math.round(x*255).toString(16)).slice(-2)).join('')
}
function foIcon(raw){
 const q=foSoloDefaults(raw),id=JSON.stringify(q);if(foPanels[id])return foPanels[id];
 const a=foStageMatrix(q),vs=foSkin(q.model,a.plan.source),shapes=[];
 const bounds=[1e6,1e6,-1e6,-1e6];
 function place(pt){
  const [x,y]=a.loc(pt);
  bounds[0]=Math.min(bounds[0],x);bounds[1]=Math.min(bounds[1],y);
  bounds[2]=Math.max(bounds[2],x);bounds[3]=Math.max(bounds[3],y)
 }
 for(const v of vs)if(v.visible){
   const parts=[];
   for(const p of v.paths){
     const paths=foWarpCurve(p.s,t=>a.plan.fn(t,v.name));
     for(const z of paths)for(const c of z.s)for(const t of c)place(t);
     parts.push(cData(paths))
   }
   shapes.push([parts.join(' '),foRgb(v.f),foRgb(v.s),v.w,v.o])
 }
 const [a0,b,c,d]=bounds;
 const r0={pins:a.pins,q,land:a.marker,shapes,box:[a0,b,c,d].map(r),gap:a.gap,m:[a.m[0][0],a.m[1][0],a.m[0][1],a.m[1][1],a.m[0][2],a.m[1][2]].map(r)};
 const keys=Object.keys(foPanels);if(keys.length>16)delete foPanels[keys[0]];
 foPanels[id]=r0;
 return r0
}
function foFigurePreviews(g){
 const data={},s=skKinematics(g.meta,g.state);
 for(const k of skFeet){
  const src=g.reg[k+'-shoe'];if(!src)continue;
  const pair=comp(src),v=g.meta.view;
  if(!pair||!foCache.map['run/'+foPair(pair)])continue;
  const f=g.state.feet&&g.state.feet[k]||{},limb=g.state[k],angle=s.limbs[k].thetaEnd;
  const raw={...f,view:v,side:k,dir:pair['Ракурс'],phase:pair['Фаза'],angle,anchor:limb.pin?limb.anchor:0,follow:!!limb.foFollow,floor:limb.pin};
  data[k]=foIcon(raw)
 }
 return data
}