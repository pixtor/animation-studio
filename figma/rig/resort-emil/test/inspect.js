for(const v of (params[0]||'0,1,2,3,4').split(',').map(Number)){
 const {d}=sample(select(v),true);
 console.log('VIEW',v);
 for(const l of d.parts.filter(l=>/^(?:high|low|spinal|pendant|neck-cloth|undershirt|belt|la-watch|ll-(?:upper|lower|seam)|la-(?:upper|lower|cap))$/.test(l.key))){
  const p=l.paths[0];if(!p)continue;
  const b=hdBounds(cPath(p.d,offset(0,0)));
  console.log(l.key,[b.l,b.t,b.r,b.b].map(r).join(','),p.d.slice(0,180))
 }
}
