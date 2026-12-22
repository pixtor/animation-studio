// Веко меняет границу белка. Зрачок отсечён по этой границе и остаётся под веком.
function hdLidOpen(a,b,v){
 const sh=a[0].s,wide=b[0].s;
 if(sh.length!==3||wide.length!==4||!sh.every(c=>c.length===4))return v<.5?a:b;
 const normal=cSplit(sh[0],.5).concat(sh.slice(1));
 const s=normal.map((c,i)=>c.map((p,j)=>mix2(p,wide[i][j],v)));
 return [{a:s[0][0],s,z:true}]
}
function hdEyePart(pack,space,eye){
 const {j,q,flip,fn}=space,real=hdRealSide(eye,flip),blink=q['blink'+real]/100;
 const sName=real==='R'?'Правый глаз':'Левый глаз';
 const id='eye'+real;
 const get=i=>hdGet(j,1,i).filter(t=>hdSide(t.name)===eye);
 const soft=[1,2,10,12,15].includes(q.look)?0:q.look;
 const base=get(soft),white=base.find(z=>z.name.includes('Белок')),dot0=get(0).find(z=>z.name.includes('Зрачок'));
 if(!white||!dot0)return;
 const rect=hdBounds(white.v),center=[rect.x,dot0.mid[1]],rx=rect.w*.5,cy=center[1],cx=center[0];
 const lift=q.cheeks*.01,style=q.look===15?15:q.look===10?10:2;
 const expand=Math.max(-blink,0),close=Math.max(blink,0);
 const lid=(x)=>cy+(style===15?-4:style===10?-.5:4)+(style===2?-2:4)*Math.pow((x-cx)/rx,2);
 const narrow=a=>{
  const [x,y]=a,u=Math.min(1,Math.pow((x-cx)/rx,2));
  const top=hdStep(cy-y,-2,7),down=Math.max(q.gazeY,0)*.01;
  const squeeze=top*down*3.1+(1-top)*-3.1*lift;
  const amt=close*(1+(1-close)*.36*top);
  return [x,mix1(y+squeeze,lid(x),amt)]
 };
 const coord=p=>fn(p,'Глаз');
 const left=coord([rect.l,cy]),right=coord([rect.r,cy]);
 const mark={center:coord(center),inner:eye==='R'?right:left,outer:eye==='R'?left:right};
 pack.points[id]=mark.center;
 pack.points['rim'+real]=mark.outer;
 if(close>=.91){
  for(const z of get(style))pack.add(id,sName,z,hdMap(z.v,coord));
  pack.points['lid'+real]=coord([cx,lid(cx)-1]);return
 }
 let v=white.v;
 if(expand>.001){v=hdLidOpen(v,get(12).find(z=>z.name.includes('Белок')).v,expand)}
 else if(close>0||lift||q.gazeY>0)v=hdMap(v,narrow);
 const st=hdBounds(v),realV=hdMap(v,coord);
 mark.top=coord([st.x,st.t]);pack.points['lid'+real]=mark.top;
 if(expand<.93&&close<.8)for(const z of base)if(!/Белок|Зрачок/.test(z.name)){
    const face=v=>{const [x,y]=v;return coord([x,y+(st.t-rect.t)*hdStep(y,cy-16,cy-7)*(1-hdStep(y,cy-1,cy+6))])};
    pack.add(id,sName,z,hdMap(z.v,face),(1-hdStep(expand,.1,.93))*(1-hdStep(close,.42,.8)))
 }
 pack.add(id,sName,{...white,w:white.w+.16*expand},realV);
 const pup=hdBounds(dot0.v),size=(1+q.pupil*.006)*(1-.095*expand),rad=clamp2(pup.w*.5*size,1.3,rx*.52),radY=clamp2(pup.h*.5*size,1.4,5.1);
 const xAim=clamp2((q.gazeX*(flip?-1:1)+q.converge*(eye==='R'?1:-1)*.52)/100,-1,1);
 const yAim=q.gazeY*.01;
 const centerX=clamp2(pup.x,rect.l+rad+.72,rect.r-rad-.72);
 let px=mix1(centerX,xAim<0?rect.l+rad+.68:rect.r-rad-.68,Math.abs(xAim));
 // Сохранение формы глаз в глубину. Наклон взгляда ограничен дугой века.
 const side=Math.abs(px-cx)/rx;
 const py=cy+yAim*(yAim>0?8.3+2*expand:5.7+6*expand)*(1-side*side*.31)+lift*-.3;
 const px0=coord([px,py]),dot=hdMaskDots(hdMap(hdDotV(px,py,rad,radY),coord),realV,.78);
 if(dot.length&&hdBounds(dot).h>.16&&hdBounds(dot).w>.2)pack.add(id,sName,dot0,dot);
 pack.points['gaze'+real]=px0
}
function hdBrows(pack,space){
 const {j,q,fn,flip}=space;
 for(const z of hdGet(j,2,q.brow)){
  if(!/Бровь/.test(z.name)){
   const a=clamp2(1-.014*(q.browL+q.browR));
   pack.add('bridge','Переносица',z,hdMap(z.v,p=>fn(p)),a);continue
  }
  const eye=hdSide(z.name),real=hdRealSide(eye,flip),r0=hdBounds(z.v),s=eye==='R'?1:-1;
  const rise=q['brow'+real]*.135,angle=q['tilt'+real]*.01,cur=q.arch*.01;
  const spring=p=>{
    const f=(p[0]-r0.x)/(r0.w*.5);
    return [p[0]-s*Math.max(0,angle)*1.4,p[1]-rise+angle*s*f*7.8-cur*(1-f*f)*6]
  };
  const relief=hdMap(z.v,spring),e=pack.points['lid'+real],bottom=hdBounds(relief).b;
  const lim=e?Math.max(0,fn([r0.x,bottom])[1]-e[1]+1.65):0;
  const spaceAt=p=>fn([p[0],p[1]-lim],'Бровь'),br=hdMap(relief,spaceAt);
  pack.add('brow'+real,real==='R'?'Правая бровь':'Левая бровь',z,br);
  const mid=spaceAt(spring([r0.x,r0.y]));
  pack.points['brow'+real]=mid;
  pack.points['tilt'+real]=spaceAt(spring([r0.x+s*r0.w*.414,r0.y]))
 }
}
