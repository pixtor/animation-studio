function cPath(data,m){
 const tok=data.match(/[a-zA-Z]|[-+]?(?:\d*\.\d+|\d+\.?)(?:[eE][-+]?\d+)?/g)||[];let i=0,sub=null,pt=null;
 function next(){return proj(m,[Number(tok[i++]),Number(tok[i++])])}
 const paths=[];while(i<tok.length){const op=tok[i++];let q;
 switch(op){
 case 'M':pt=next();sub={a:pt,z:false,s:[]};paths.push(sub);break;
 case 'L':q=next();sub.s.push([pt,q]);pt=q;break;
 case 'C':{const b=next(),c=next();q=next();sub.s.push([pt,b,c,q]);pt=q;break}
 case 'Q':{const b=next();q=next();sub.s.push([pt,mix2(pt,b,2/3),mix2(q,b,2/3),q]);pt=q;break}
 case 'Z':case 'z':if(!near2(pt,sub.a))sub.s.push([pt,sub.a]);pt=sub.a;sub.z=true;break;
 default:throw Error('Неподдерживаемая команда '+op+' '+data.slice(0,32));
 }}
 return paths
}
function cSplit(c,t){
 if(c.length===2){const m=mix2(c[0],c[1],t);return [[c[0],m],[m,c[1]]]}
 const a=mix2(c[0],c[1],t),b=mix2(c[1],c[2],t),d=mix2(c[2],c[3],t),e=mix2(a,b,t),f=mix2(b,d,t),g=mix2(e,f,t);return [[c[0],a,e,g],[g,f,d,c[3]]]
}
function cRoots(h){
 if(Math.max.apply(null,h)<1e-7||Math.min.apply(null,h)>-1e-7)return [];
 if(h.length===2)return [h[0]/(h[0]-h[1])];
 const a=h[3]-3*h[2]+3*h[1]-h[0],b=3*(h[2]-2*h[1]+h[0]),c=3*(h[1]-h[0]),d=h[0];
 function f(t){return ((a*t+b)*t+c)*t+d}
 const lim=[0,1];function cap(t){if(t>1e-8&&t<1-1e-8)lim.push(t)}
 if(Math.abs(a)<1e-9){if(Math.abs(b)>1e-9)cap(-c/(2*b))}else{
 const disc=b*b-3*a*c;if(disc>0){const rt=Math.sqrt(disc);cap((-b+rt)/(3*a));cap((-b-rt)/(3*a))}}
 lim.sort((x,y)=>x-y);let res=[];
 for(let i=1;i<lim.length;i++){let lo=lim[i-1],hi=lim[i],fl=f(lo),fh=f(hi);
 if(Math.abs(fl)<1e-7&&lo>1e-8)res.push(lo);
 if(fl*fh>=0)continue;
 for(let j=0;j<25;j++){const v=(lo+hi)*.5;if(f(v)*fl>0)lo=v;else hi=v}
 res.push((lo+hi)*.5)}
 return res.filter((v,j)=>v>1e-7&&v<.9999999&&(!j||v-res[j-1]>.0000001))
}
function cHalf(c,h){const g=c.map(t=>dp(t,h.u)-h.k);
 if(g.every(v=>v<=1e-7))return [c];if(g.every(v=>v>1e-7))return [];
 const roots=cRoots(g),kept=[];let rest=c,t0=0;
 for(const t of roots.concat([1])){if(t-t0<1e-8)continue;const a=t<1?cSplit(rest,(t-t0)/(1-t0)):[rest,null],q=a[0];
 const mid=q.length===2?centroid2(q[0],q[1]):mul2(add2(add2(q[0],q[3]),mul2(add2(q[1],q[2]),3)),.125);
 if(dp(mid,h.u)<=h.k+1e-7)kept.push(q);rest=a[1];t0=t}
 return kept
}
function cClip(subs,planes,closed,pad=0){
 let out=subs.map(sub=>{const s=sub.s.slice(),b=s.length?s[s.length-1]:null;if(b&&closed&&!sub.z&&!near2(sub.a,b[b.length-1]))s.push([b[b.length-1],sub.a]);return {a:sub.a,s,z:closed||sub.z}});
 for(const pl of planes){
 const h={u:pl.u,k:pl.k+pad},next=[];
 for(const a of out){
   const lines=[];let cut=false;
   for(const c of a.s){const parts=cHalf(c,h);if(parts.length!==1||parts[0]!==c)cut=true;for(const seg of parts)lines.push(seg)}
   if(!lines.length)continue;if(!cut){next.push(a);continue}
   let q=null,tail=null;const chunks=[];for(const c of lines){
     if(!q||!near2(tail,c[0],.00012)){
      if(q&&closed)q.s.push([tail,c[0]]);else{q={a:c[0],s:[],z:closed};chunks.push(q)}
     }
     q.s.push(c);tail=c[c.length-1]
   }
   if(closed&&!near2(tail,q.a))q.s.push([tail,q.a]);
   if(!closed&&a.z&&chunks.length>1&&near2(tail,chunks[0].a,.001)){
    const last=chunks.pop();chunks[0]={a:last.a,s:last.s.concat(chunks[0].s),z:false};
   }
   for(const t of chunks)next.push(t);
 }
 out=next;
 }
 return out;
}
function cData(paths,shift=[0,0]){
 const pt=q=>r(q[0]+shift[0])+' '+r(q[1]+shift[1]);
 let list=[];for(const sub of paths){if(!sub.s.length)continue;
 let a='M '+pt(sub.a);for(const q of sub.s){if(q.length===2)a+=' L '+pt(q[1]);else a+=' C '+pt(q[1])+' '+pt(q[2])+' '+pt(q[3])}
 if(sub.z)a+=' Z';list.push(a)}return list.join(' ')
}
function cBounds(paths){let min=[1e6,1e6],max=[-1e6,-1e6],len=0;for(const sub of paths)for(const c of sub.s){for(const v of c)for(let k=0;k<2;k++){min[k]=Math.min(min[k],v[k]);max[k]=Math.max(max[k],v[k])}len+=dist2(c[0],c[c.length-1])}return [min,max,len]}
function cPlane(pt,u,amount=0,reverse=false){return {u:reverse?mul2(u,-1):u,k:(dp(pt,u)+amount)*(reverse?-1:1)}}