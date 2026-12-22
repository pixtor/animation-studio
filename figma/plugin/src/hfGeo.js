function hfX(p){return hfF(p[0])+' '+hfF(p[1])}
function hfOff(p,x,y){return [p[0]+x,p[1]+y]}
function hfDisk(p,r){
 const [x,y]=p,b=.55228475*r;
 // cPath reads an explicit command for each cubic segment of the wrist.
 const point=(dx,dy)=>hfX([x+dx,y+dy])
 return ['M',point(-r,0),
   'C',point(-r,-b),point(-b,-r),point(0,-r),
   'C',point(b,-r),point(r,-b),point(r,0),
   'C',point(r,b),point(b,r),point(0,r),
   'C',point(-b,r),point(-r,b),point(-r,0),'Z'].join(' ')
}
function hfLine(pts,close=true){return 'M '+pts.map(hfX).join(' L ')+(close?' Z':'')}
function hfSmooth(ps,close=true,k=.9){
 const n=ps.length;
 if(n<3)return hfLine(ps,close);
 const at=i=>ps[close?(i+n)%n:clamp2(i,0,n-1)],tv=i=>unit(add2(toUnit(at(i-1),at(i)),toUnit(at(i),at(i+1))));
 let d='M '+hfX(ps[0]);
 for(let i=0;i<n-(close?0:1);i++){
  const p=at(i),q=at(i+1),dir=toUnit(p,q),t=tv(i),u=tv(i+1),L=vlen(sub2(p,q))*k/3;
  const a=pointM(p,t,L*(dp(t,dir)>0?1:0)),b=pointM(q,u,-L*(dp(u,dir)>0?1:0));
  d+=' C '+[a,b,q].map(hfX).join(' ')
 }
 return d+(close?' Z':'')
}
function hfRDP(ps,e=.22){
 if(ps.length<=2)return ps;
 const p=ps[0],q=ps[ps.length-1],axis=toUnit(p,q);
 let ix=-1,d=e;
 for(let i=1;i<ps.length-1;i++){const m=Math.abs(cross2(axis,sub2(ps[i],p)));if(m>d){ix=i;d=m}}
 return ix<0?[p,q]:hfRDP(ps.slice(0,ix+1),e).slice(0,-1).concat(hfRDP(ps.slice(ix),e))
}
function hfThin(ps,e=.23){
 if(ps.length<6)return ps;
 let idx=1,w=0;
 for(let i=1;i<ps.length;i++){const d=vlen(sub2(ps[0],ps[i]));if(d>w){w=d;idx=i}}
 return hfRDP(ps.slice(0,idx+1),e).slice(0,-1).concat(hfRDP(ps.slice(idx).concat([ps[0]]),e).slice(0,-1))
}
function hfSkim(ps,m=.2){
 const n=ps.length;
 return ps.map((p,i)=>{const a=ps[(i+n-1)%n],b=ps[(i+1)%n],u=toUnit(p,a),v=toUnit(p,b),d=Math.min(5.1,vlen(sub2(p,a)),vlen(sub2(p,b)));return pointM(p,add2(u,v),m*d*.5)})
}
function hfStrip(ps,width){
 const n=ps.length,L=[],R=[];
 for(let i=0;i<n;i++){
  const a=ps[(i+n-1)%n],p=ps[i],b=ps[(i+1)%n],v=left2(unit(add2(toUnit(a,p),toUnit(p,b)))),w=width(p,i)*.5;
  L.push(pointM(p,v,w));R.push(pointM(p,v,-w))
 }
 return hfSmooth(L)+' '+hfSmooth(R.reverse())
}
function hfRibbon(ps,ws,close=false){
 let l=[],r=[],n=ps.length;
 for(let i=0;i<n;i++){const t=ps[i],a=ps[close?(i+n-1)%n:Math.max(i-1,0)],b=ps[close?(i+1)%n:Math.min(i+1,n-1)],z=left2(unit(add2(toUnit(a,t),toUnit(t,b))));
 l.push(pointM(t,z,ws[i]*.5));r.push(pointM(t,z,-ws[i]*.5))}
 return hfSmooth(l,false)+' L '+hfSmooth(r.reverse(),false).slice(2)+' Z'
}
function hfHull(ps){
 const s=ps.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
 function row(a){const out=[];for(const p of a){while(out.length>=2&&cross2(sub2(out[out.length-1],out[out.length-2]),sub2(p,out[out.length-1]))<=1e-7)out.pop();out.push(p)}return out.slice(0,-1)}
 return row(s).concat(row(s.reverse()))
}
function hfJoin(A,B){
 const edges=[];
 function take(a,b,main){
 const N=b.length;
 for(let i=0;i<a.length;i++){
  const p=a[i],q=a[(i+1)%a.length],t=sub2(q,p);
  let u=0,v=1;
  for(let k=0;k<N;k++){
   const j=b[k],w=sub2(b[(k+1)%N],j),r=cross2(w,t),d=cross2(w,sub2(j,p));
   if(Math.abs(r)<1e-6){if(d>(main?-1e-6:1e-6)){u=2;break}}
   else if(r>0)u=Math.max(d/r,u);else v=Math.min(d/r,v);
   if(u>=v)break
  }
  if(u>=v)edges.push([p,q]);
  else {if(u>.00001)edges.push([p,mix2(p,q,u)]);if(v<.99999)edges.push([mix2(p,q,v),q])}
 }}
 take(A,B,true);take(B,A,false);
 let chain=[edges[0][0]],tail=edges.shift()[1];
 while(edges.length&&vlen(sub2(tail,chain[0]))>.0001){
  let j=-1,m=1e6;
  for(let i=0;i<edges.length;i++){
   const u=edges[i][0],D=Math.abs(tail[0]-u[0])+Math.abs(tail[1]-u[1]);if(D<m){j=i;m=D;if(D<1e-6)break}}
  if(m>1.5)return hfHull(A.concat(B));
  if(vlen(sub2(chain[chain.length-1],tail))>.005)chain.push(tail);tail=edges.splice(j,1)[0][1]
 }
 return chain.length>3?chain:hfHull(A.concat(B))
}
const HF_UNIT=Array.from({length:28},(_,i)=>[Math.cos(i*Math.PI/14),Math.sin(i*Math.PI/14)]);
function hfTube(P,W,wide=0){
 const D=P.map((p,k)=>HF_UNIT.map(u=>pointM(p,u,W[k]+wide)));
 if(D.length===1)return D[0];
 function cap(i){return hfHull(D[i].concat(D[i+1]))}
 let ring=cap(0);
 if(D.length===3)ring=hfJoin(ring,cap(1));
 if(D.length===4){
  const u=toUnit(P[0],P[1]),v=toUnit(P[1],P[2]),w=toUnit(P[2],P[3]);
  if(dp(u,v)>=dp(v,w))ring=hfJoin(hfHull(D[0].concat(D[1],D[2])),cap(2));
  else ring=hfJoin(cap(0),hfHull(D[1].concat(D[2],D[3])));
 }
 let raw=hfThin(ring,.28);
 return hfSkim(hfSkim(raw,.43),.27)
}
function hfShade(P,S,L=3.5){return P.map((p,i)=>[p[0]+S*1.1,p[1]-L])}
function hfMax(p,axis=1){return Math.max(...p.map(a=>a[axis]))}
function hfMin(p,axis=1){return Math.min(...p.map(a=>a[axis]))}
