for(const id of roles){
 const p=caLoop(id,'walk',2);
 const detail=p.map((t,i)=>{
  const k='ll',c=t.u[k],z=skKinematics(caMeta(id,2),t.u).limbs[k];
  return [c.pin?c.anchor:'-',Math.round(z.thetaEnd),Math.round(z.w[1]),t.opt.soles?.ll??t.opt.step?.pitch?.ll??'-'].join('/');
 });
 const c=caDress(p[0]);
 console.log(id,detail.join(' '),c.parts.filter(g=>/shoe/i.test(g.key)).map(g=>g.key),Object.keys(p[0].opt));
 console.log('  step',JSON.stringify(p[0].opt.step));
 const native=caBlank(id,1);
 console.log('  origin',c.meta.limbs.ll.contacts,caFloor(caDress(native)));
}
