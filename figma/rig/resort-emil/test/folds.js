for(const v of [0,1,2,3,4,5,6,7]){
 let row=[];
 for(const [i,p]of uniEmLoop('run',v).entries()){
 const {d}=sample(p,true),l=d.parts.find(z=>z.key==='ll-seam');
 row.push([r(d.sol.limbs.ll.fold),l.paths.map(p=>p.name).length,l.paths[1]?cPath(l.paths[1].d,offset(0,0)).map(s=>s.s.length).join('/'):'-']);
 if(v===2&&i===4)console.log(l.paths.slice(0,2).map(p=>p.d.slice(0,550)));
 }
 console.log(v,row.map(s=>s.join(':')).join(' '))
}
