function skPairShoes(z){
 const map={};
 for(const n of z.shoes.children){
  const pair=n.variantProperties||{};
  const view=pair['Ракурс'],phase=pair['Фаза'];
  if(view&&phase){if(!map[view])map[view]=[];if(!map[view].includes(phase))map[view].push(phase)}
 }
 const all=skPanelList(z.shoes,'Фаза');
 for(const key of Object.keys(map))map[key].sort((a,b)=>all.indexOf(a)-all.indexOf(b));
 return map
}
function skFootLook(g){
 const d={};for(const k of skFeet){d[k]=comp(g.reg[k+'-shoe'])}
 return d
}
function skFitBoot(g,k,target){
 const n=g.reg[k+'-shoe'],m=g.meta.limbs[k];
 if(!n||!target)return false;
 const now=comp(n),need=target['Ракурс'],phase=target['Фаза'];
 if(!now||!need||!phase)return false;
 if(now['Ракурс']!==need||now['Фаза']!==phase){
  if(foShoeModel(n)!=='run')foWear(n,'run',foPair(target));
  n.setProperties({'Ракурс':need,'Фаза':phase});
  if(n.getPluginData('footShade26')==='yes')foApplyShade(n,'run',foPair(target));
  check(comp(n)['Ракурс']===need&&comp(n)['Фаза']===phase,'Выберите существующую фазу кроссовка')
 }
 const key=n.name+'/'+JSON.stringify(comp(n));
 if(key===m.pinView)return false;
 const angle=skKinematics(g.meta,skGetMeta(g.top,'state')||g.state).limbs[k].thetaEnd;
 if(!m.resetBoot)m.resetBoot=skCopyData(m.shoeAxis||now);
 if(foShoeModel(n)!=='run')foWear(n,'run',foPair(target));
 m.contacts=skShoeSupports(g.top,n,m,angle);
 if(foCache.sets.run){
   const z=foMemo(foPair(target),'run'),a=foBasis(n);
   m.contacts[2]=round2(foProject(z.h,a));m.contacts[3]=round2(foProject(z.t,a));
 }
 m.shoeAxis=comp(n);
 return true
}
function skPutShoes(g,art){
 let changed=false;
 for(const k of skFeet){
  const m=g.meta.limbs[k],pair=art.shoes?art.shoes[k]:m.resetBoot||m.shoeAxis;
  if(skFitBoot(g,k,pair))changed=true
 }
 if(changed)skSetMeta(g.top,'body',g.meta)
}
function skShoeTurn(base,prev,available){
 if(!base.shoes||!prev.shoes)return;
 for(const k of skFeet){
  const q=base.shoes[k],p=prev.shoes[k];if(!q||!p)continue;
  const phase=p['Фаза'],other=q['Ракурс']==='К пятке'?'Сзади ¾':q['Ракурс'];
  if(phase&&phase!=='Опора'&&available[other]&&available[other].includes(phase)){
   q['Ракурс']=other;q['Фаза']=phase
  }
 }
}