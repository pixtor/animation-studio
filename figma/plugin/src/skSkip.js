const skSkipCycle=[
 [0,1,0,1],[1,.93,0,.98],[2,.75,0,.92],[3,.437,0,.84],[4,0,.04,.68],[5,0,.42,.34],[6,0,.79,.07],[7,0,.969,0],[8,0,1,0],[9,0,.926,0],[10,0,.757,0],[11,0,.592,.02],[12,0,.37,.14],[13,0,.14,.4],[14,0,.01,.77],[15,.437,0,.89],[16,.75,0,.95],[17,.93,0,1]
];
function skSkip(g,v,j,handles,wires=true){
 const [f,air,bend,heel]=skSkipCycle[j],turn=f*20+14;
 const u=skRopePosture(g,v,turn,air,bend,heel);
 if(air>0)for(const k of skFeet)skReleaseProjected(g.meta,u,k);
 u.ra.reverse=false;u.la.reverse=false;
 if(v<3||v>5)skLetFace(g,'На старте',j>13||j<8?'Прямо':'Вниз');
 const sol=skRotateParts(g,u);
 const ends=skAnchorKnobs(g,handles,turn);
 const cab=skCordRender(g,ends,turn);
 const feet=[];
 for(const k of skFeet){const limb=g.meta.limbs[k],c=sol.limbs[k];const base=add2(c.w,rot2(skFloorPoint(limb,c.thetaEnd),c.thetaEnd));feet.push(round2(base))}
 if(wires)skGuideUpdate(g,sol);
 skSetMeta(g.top,'prop',{id:'rope',phase:j,turn:turn});
 const dims=[cab.bottom,cab.A,cab.B].map(round2);
 return {j,turn,sol,air,bend,ends,cab,feet,dims};
}
function skGetBounds(v){return 1560}
function skBodyOrigin(v){return 780}
function skSkipWrap(box,v,xShift=0){
 const w=skGetBounds(v),x0=skBodyOrigin(v);box.resizeWithoutConstraints(w,1266);return {x:x0-427+xShift,y:229}
}