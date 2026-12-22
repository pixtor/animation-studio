function skCapShape(limb,j,o,angle,fn){
 const view=limb.design['Ракурс'];
 const direct=({'Анфас':1,'Три четверти':1,'Сзади ¾':-1,'Сзади':-1})[view]||0;
 const a=angle*direct;
 if(!direct||limb.leg||limb.role['Сгиб']!=='Опущена'||a>-22)return fn;
 const alpha=a<0?skFade(-a,20,69):skFade(a,46,87);
 if(alpha<.0001)return fn;
 const S=q=>add2(o,rot2(sub2(q,o),-angle));
 const end=q=>q[q.length-1];
 const line=(p,q)=>[p,q];
 function sew(curves,rev=false){
  const seg=rev?curves.slice().reverse().map(c=>c.slice().reverse()):curves;
  const start=seg[0][0],finish=end(end(seg)),direction=unit(sub2(finish,end(seg)[end(seg).length-2]));
  const A=S(start),B=finish;
  const length=dist2(A,B),collar=rot2(unit([direct,.32]),-angle);
  const x=direct*(B[0]-o[0]);
  const turn=skFade(a,88,155);
  const fit=a<0?length*(.38+.06*skFade(-a,92,155)):50+x*.59-24*turn;
  const back=a<0?length*(.33+.122*skFade(-a,81,143)):38+x*.85+turn*6;
  const curve=[A,pointM(A,collar,fit),pointM(B,direction,-back),B];
  const span=seg.map(c=>dist2(c[0],end(c))),whole=span.reduce((w,s)=>w+s,0);
  let length0=0;
  let out=[];
  if(alpha>.999)out.push(curve);
  else for(const [i,c] of seg.entries()){
   const L=length0;length0+=span[i];const den=Math.max(span[i],.001);
   const v=toUnit(c[0],end(c));const along=p=>clamp2(dp(sub2(p,c[0]),v)/den);
   cvWarp(c,p=>mix2(fn(p),cvEval(curve,(L+along(p)*span[i])/whole),alpha),out,0,.033)
  }
  return rev?out.reverse().map(c=>c.slice().reverse()):out
 }
 function pit(c){
  const u=c[0],root=add2(o,rot2([-21*direct,24],-angle));
  const inner=mix2(fn(end(c)),root,alpha);
  const old=toUnit(u,c[1]);
  const near=pointM(u,old,Math.max(4,dist2(inner,u)*.40));
  const shoulder=pointM(inner,rot2([direct,-.05],-angle),Math.max(2,dist2(inner,u)*.34));
  const left=mix2(fn(c[1]),near,alpha),right=mix2(fn(c[c.length-2]),shoulder,alpha);
  return [u,left,right,inner]
 }
 function arm(raw){
  const stripe=/Лампас/.test(raw.name),shape=/Крой рукава|Контур ткани/.test(raw.name),outline=raw.name==='Силуэт рукава';
  if(!stripe&&!shape&&!outline)return false;
  function fit(path,i){
   const s=path.s,z=path.z;const part=s.findIndex(c=>c.length===2);
   if(stripe){
    if(part<1||s.length<part+3||end(s).length!==2)return null;
    const one=sew(s.slice(0,part)),two=sew(s.slice(part+1,-1),true);
    return {a:one[0][0],s:one.concat([line(end(end(one)),two[0][0])],two,[line(end(end(two)),one[0][0])]),z}
   }
   if(outline&&i>0){
    const R=pit(s[0]);return {a:R[0],s:[R],z}
   }
   if(shape||outline){
    const first=sew(shape?s.slice(0,part):s);
    if(shape){
     const u=s[part][1],q=end(end(first));
     first.push(line(q,u));
     const rest=s[part+1];
     const tail=pit(rest),innerB=end(tail);
     first.push(tail);
     const keep=add2(o,rot2([-38*direct,-4],-angle));
     const b=mix2(fn(end(s[part+2])),keep,alpha);
     first.push(line(innerB,b));
     for(const c of s.slice(part+3)){
      const v=end(c);
      first.push(line(end(end(first)),c===end(s)?first[0][0]:mix2(fn(v),S(v),alpha)))
     }
    }
    return {a:first[0][0],s:first,z}
   }
   return null
  }
  const paths=raw.paths.map(p=>({rule:p.rule,sub:p.sub.map(fit)}));
  if(paths.some(p=>p.sub.some(z=>!z)))return false;raw.paths=paths;return true
 }
 fn.sleeve=arm;return fn
}
function skShapeOver(m,j,o,a,fn){
 if(m.leg||m.role['Сгиб']!=='Опущена')return fn;
 const view=m.design['Ракурс'];
 if(view==='Три четверти'&&a>26){
  const t=skFade(a,26,70),u=skFade(a,118,162);
  fn.sleeve=raw=>{
   if(!/Крой рукава|Контур ткани/.test(raw.name))return false;
   for(const path of raw.paths)for(const sub of path.sub){
    const s=sub.s,out=[];const cut=s.findIndex(c=>c.length===2);
    if(cut<0||s.length<cut+4)return false;
    for(const c of s.slice(0,cut+2))cvWarp(c,fn,out);
    const fixed=q=>add2(o,rot2(q,-a));
    const last=out[out.length-1],p=last[last.length-1];
    const through=mix2(fn(s[cut+2][1]),fixed([-15+u*10,-6]),t);
    const low=mix2(fn(s[cut+3][1]),fixed([-39,-15]),t);
    const high=fixed([-45,-40]);
    out.push([p,through],[through,low],[low,high],[high,out[0][0]]);
    sub.a=out[0][0];sub.s=out
   }
   return true
  };
  return fn
 }
 if(view==='Профиль'&&Math.abs(a)>22){
  const ca=Math.abs(a),front=skFade(ca,58,139);
  const x = p=>{
   const d=sub2(p,o),q=dp(d,j.u),e=dp(d,left2(j.u))*(a>0?1:-1);
   const from=-40+8*front;
   const amp=skFade(e,-8,24);
   const end=j.sep-4;
   const t=skFade(q,from-6*amp,end);
   const alpha=(t-1)*a;
   const v=rot2(d,alpha);
   return add2(o,v)
  };
  const blend=p=>mix2(fn(p),x(p),skFade(ca,22,72));
  return skProfileEdge(o,a,blend)
 }
 return skCapShape(m,j,o,a,fn)
}
function skProfileEdge(o,a,base){
 const sign=a<0?-1:1,ca=Math.abs(a),factor=skFade(ca,90,121);
 if(factor<.0005)return base;
 const steer=unit([.068*sign,1]),normal=[steer[1]*sign,-steer[0]*sign],omega=Math.max(.15,(ca-3.89)*DEG);
 const look=(p,name)=>{
  const lane=Number(name.slice(-1))-2;if(!Number.isFinite(lane))return base(p);
  const x=lane*10.65,y=-50-1.68*lane;
  const from=[-1+x,y];
  const d=sub2(p,o);
  const endY=16-.072*x;
  if(d[1]>=endY)return p;
  const rx=19+sign*x;
  const leg=10;
  const b=[3.881+x,endY],corner=rot2(pointM(b,steer,-leg),a),center=pointM(corner,rot2(normal,a),-rx);
  const first=add2(center,[rx*sign,0]);
  const arm=dist2(first,from),curve=rx*omega;
  const travel=clamp2((d[1]-y)/(endY-y))*(arm+curve+leg);
  let loc;
  if(travel<=arm){
    const arc=[from,add2(from,[1.5,arm*.39]),add2(first,[0,-arm*.39]),first];
    loc=cvEval(arc,travel/arm)
  }else if(travel<=arm+curve){
    const theta=(travel-arm)/rx;
    loc=add2(center,[sign*rx*Math.cos(theta),rx*Math.sin(theta)])
  }else{
    const t=clamp2((travel-arm-curve)/leg);
    const fix=mul2(sub2(d,b),t*t*.87);
    loc=rot2(mix2(pointM(b,steer,-leg),b,t),a);
    if(t>.02){const correction=[fix[0]-fix[1]*steer[0]/steer[1],0];loc=add2(loc,rot2(correction,a))}
  }
  return mix2(base(p),add2(o,rot2(loc,-a)),factor)
 };
 base.stripe=look;return base
}