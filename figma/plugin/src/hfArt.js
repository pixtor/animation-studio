function hfDesign(t0){
 const h=hfSkeleton(t0),t=h.t,stack=[],body='Ладонь',B=h.avg,T=h.hand[4];
 if(t.flat&&haCanRest(t))return haFootprint(h);
 const emit=(g,n,d,f=HF_SKIN,s='',w=0)=>{if(d)stack.push({g,n,d,f,s,w,hook:d==='hook'||d==='item'})};
 const face=h.front?1:0,L=h.l,rc=h.c;
 const palm=h.reach?haPalm(h):hfPalm(h),fingers=h.hand.slice(0,4).sort((a,b)=> Math.abs(h.s)<.01 ?b.i-a.i:h.s*(a.i-b.i));
 for(const f of h.hand){
  f.O=haFingerShape(h,f);
  if(h.aperture&&f.i!==4&&f.B>.44){
    const curve=[];
    for(let i=0;i<3;i++){for(let u=0;u<4;u++){
     const a=f.screen[i],b=f.screen[i+1],q=u/4,v=mix2(a,b,q),cf=Math.sin(q*Math.PI)*[.9,1.9,1.35][i]*clamp2(f.B*1.25);
     const p=pointM(v,toUnit(h.aperture,v),cf),rad=mix1(f.w[i],f.w[i+1],q);
     curve.push(...HF_UNIT.map(k=>pointM(p,k,rad)))
    }}
    curve.push(...HF_UNIT.map(k=>pointM(f.screen[3],k,f.w[3])));
    f.O=hfSkim(hfThin(hfHull(curve),.30),.26)
  }
 f.D=hfSmooth(f.O);f.name=HF_NAMES[f.i];f.y=hfMax(f.O);
 }
 const black=HF_INK,skin=HF_SKIN,dark=HF_DARK;
 const object=near=>hfObject(h,(...a)=>{emit(...a);stack[stack.length-1].plate=near?'near':'far'},near);
 if(!h.front)object(false);
 const all=[palm.d].concat(h.hand.map(f=>f.D));
 if(h.aperture&&h.minGrip>.78)all.push(hfDisk(h.aperture,h.aperture[2]+3.2));
 for(let k=0;k<2;k++){
  const n=k?'Основа':'Контур',q=all.join(' ');
  emit(body,n,q,k?skin:black,k?'':black,k?0:3.1)
 }
 function finger(f,thumb=false){
  const O=f.O,G=f.name,b=f.B,U=thumb?0:h.front?hfRamp(.33,.62,b):0;
  
  const lip=O.map(p=>{const z=hfRamp(f.y-13,f.y,p[1]);return hfOff(p,-.36*z,-3.7*z)});
  emit(G,'Силуэт',f.D,skin);
  let j=O.findIndex(p=>p[1]<=f.y-12); if(j<0)j=0;const pts=O.map((p,i)=>(j+i)%O.length).filter(i=>O[i][1]>f.y-12);
  if(pts.length>2){const m=hfSmooth(pts.map(i=>O[i]),false)+' L '+hfSmooth(pts.reverse().map(i=>lip[i]),false).slice(2)+' Z';emit(G,'Светотень',m,dark)}
  const strength=p=>h.reach?(f.forced?(h.reach.palm&&h.reach.from?.28+.72*hfRamp(f.screen[0][1]-9,f.screen[0][1]+9,p[1]):1):thumb?hfRamp(22+17*h.reach.d,22+31*h.reach.d,p[1]):mix1(hfRamp(f.screen[0][1]-.3,f.screen[0][1]+Math.min(18,Math.max(7,(f.y-f.screen[0][1])*.61)),p[1]),1,U)) :thumb?hfRamp(39,53,p[1]):mix1(hfRamp(65,84,p[1]),1,U);
  const strip=hfStrip(O,p=>1.90*strength(p)*(!h.reach&&!h.front&&h.portrait&&!thumb?1-h.portrait:1)*(f.show===undefined?1:mix1(f.show,1,hfRamp(f.y-12,f.y-2,p[1]))));
  emit(G,'Контур пальца',strip,black)
 }
 if(h.reach){haDepth(h,palm,fingers,finger,emit,object);return {h,stack}}
 if(!h.front&&h.s>=-.999)finger(T,true);
 for(const f of fingers)finger(f);
 emit(body,'Запястье',palm.d);
 emit(body,'Край запястья',palm.edge,'',black,1.55);
 
 if(h.c<-.75&&h.s<.1&&!h.hip&&!h.touch&&!h.handle&&!h.portrait){
  const u=palm.l+.2,a=T.B;
  const x=[u+2.9,u+.25,u-.45,u+.4],y=[48+6*a,56+2*a,64,69.2+a*3.1];
  emit(body,'Основание большого пальца',hfRibbon(x.map((c,i)=>[c,y[i]]),[.03,1.52,2.1,1.9]),black)
 }
 if(!h.front&&h.portrait>.001)haPortraitFolds(h,emit);
 if(h.front&&B<.53)emit(body,'Линия ладони',hfRibbon([[74-18*rc,56.5],[74-10*rc,51.2],[74,48.6],[74+7.5*rc,48.8]],[0,2.1,1.9,.05].map(z=>z*(1-hfRamp(.22,.54,B)))),black);
 if(h.front)object(false);
 if(h.front)for(const f of fingers)if((!h.offer||f.B>.53)&&f.B>.34&&!(f.i===0&&(h.touch>.5||h.invite>.5))){
  const knee=f.screen[1][1],tip=f.screen[3][1],d=h.portrait>.68?1:t.prop===4||t.prop===5?hfRamp(19,1,tip-knee)*hfRamp(.32,.44,f.B):hfRamp(11,-1,tip-knee);
  if((f.y>70||h.portrait>.68)&&d>.005){
    const R=f.screen.slice(1).map(p=>p.slice()),w=f.w.slice(1);
    let z=hfTube(R,w);
    const y=hfMax(z);
    finger({...f,O:z,D:hfSmooth(z),y,show:d})
  }
 }
 if(h.front||h.s<-.999)finger(T,true);
 if(h.aperture&&h.minGrip>.76){
  const [x,y,r]=h.aperture,m=h.s<0?1:-1,z=r+5.7;
  const line=[[x-m*(r+8.9),y+3.1],[x-m*(z-.55),y+z*.70],[x-m*z*.55,y+z*1.06],[x+m*z*.19,y+z*1.12],[x+m*z*.83,y+z*.73]];
  emit('Проём хвата','Сгиб у костяшек',hfRibbon(line,[0,1.65,2.1,1.5,.1]),black);
  emit('Проём хвата','Внутренний край',hfDisk([x,y],r+1.6),'',black,2.55)
 }
 object(true);
 return {stack,h}
}
function hfPalm(h){
 const roots=h.hand.slice(0,4),al=roots.map(f=>[f.screen[0][0]-f.w[0],f.screen[0][1]]).sort((p,q)=>p[0]-q[0])[0],ar=roots.map(f=>[f.screen[0][0]+f.w[0],f.screen[0][1]]).sort((p,q)=>q[0]-p[0])[0],l=al[0],r=ar[0],s=h.l;
 const A='M 57 22 C 57 13.4 64.5 8 74 8 C 83.5 8 91 13.4 91 22';
 const x=(l+r)/2,b=Math.max(al[1],ar[1])+3.4,side=h.side;
 let pl=l,pr=r;
 if(h.portrait&&!h.front){pl=mix1(l,49+6*h.s,h.portrait);al[1]=mix1(al[1],69,h.portrait)}
 if(side){
  const u=h.s<0?Math.min(l,59-5.3*h.avg):l,v=h.s<0?r:Math.max(r,89+4.4*h.avg);
  pl=u;pr=v;
 }
 if(h.aperture){if(h.s<0)pl=Math.min(al[0],58);else pr=Math.max(ar[0],90)}
 const bent=h.hand[4].B;
 if(h.s<-.999)pl-=bent*.4;
 const upperR=side?Math.max(92,pr+1):r+Math.max(0,((h.c>0?1:0)*2.1));
 const upperL=side?Math.min(56,pl-1):l-Math.max(0,((h.c<0?1:0)*2.1));
 const right=' C '+[[91.1,35.6],[upperR,39.3],[pr,ar[1]]].map(hfX).join(' ');
 const left=' C '+[[upperL,39.3],[56.9,35.6],[57,22]].map(hfX).join(' ');
 const d=A+right+' C '+[[pr,ar[1]+5],[x+10,b],[x,b]].map(hfX).join(' ')+' C '+[[x-10,b],[pl,al[1]+5],[pl,al[1]]].map(hfX).join(' ')+left+' Z';
 const edge=A;
 return {d,l:pl,r:pr,edge}
}