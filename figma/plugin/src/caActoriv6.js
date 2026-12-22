function ivTrace(segments,back=false) {
  const segs=back?segments.slice().reverse().map(line=>line.slice().reverse()):segments;
  return segs.map(line=>(line.length===4?' C ':' L ')+line.slice(1).map(ivPt).join(' ')).join('');
}
// Две непрерывные кромки через сгиб, округлая внешняя и укороченная внутренняя.
function ivLimbEdges(t,r0,r1,r2,trouser) {
  const {s,e,w}=t,a=toUnit(s,e),b=toUnit(e,w),n=rot2(a,-90),m=rot2(b,-90);
  const u=dist2(s,e),v=dist2(w,e),theta=normalizeDeg(ang(b)-ang(a)),bend=Math.abs(theta);
  const edges=[];
  for(const z of [-1,1]) {
    const outer=theta*z>=0,ra=r0*z,rb=r1*z,rc=r2*z;
    const cuff=trouser?clamp2(normalizeDeg(t.thetaEnd-ang(b)+90),-37,37)*.5:0;
    const A=pointM(s,n,ra),B=pointM(w,rot2(m,cuff),rc);
    const n0=pointM(e,n,rb),n1=pointM(e,m,rb);
    const away=outer?0:Math.min(Math.tan(Math.min(77,bend/2)*Math.PI/180)*r1,Math.min(u,v)*.67);
    const d=outer?0:Math.min(16,(u-away)*.42,(v-away)*.4);
    const P=pointM(n0,a,-(away+d)),Q=pointM(n1,b,away+d),h=u-away-d,l=v-away-d;
    const segments=[[A,pointM(A,a,h*.32),pointM(P,a,-h*.34),P]];
    if(outer) {
      const curve=4/3*Math.tan(bend*Math.PI/720)*r1;
      if(bend>.01)segments.push([P,pointM(P,a,curve),pointM(Q,b,-curve),Q]);
    }else segments.push([P,pointM(P,a,d*.75),pointM(Q,b,-d*.75),Q]);
    if(trouser) {
      const y=clamp2(l/100,.18,1);
      const H=pointM(pointM(B,m,z*4),b,-47*y),J=pointM(pointM(B,m,-z*2),b,-26*y);
      const K=pointM(B,b,-12*y);
      segments.push([Q,pointM(Q,b,l*.45),pointM(H,b,-12*y),H],
        [H,pointM(pointM(H,m,2*z),b,7*y),pointM(J,b,-4*y),J],
        [J,pointM(J,m,2*z),pointM(K,m,z*2),K],
        [K,pointM(K,b,6*y),pointM(B,m,2*z),B]);
    }else segments.push([Q,pointM(pointM(Q,b,l*.38),m,z*1.5),pointM(B,b,-l*.32),B]);
    edges.push({A,B,segments});
  }
  return {a,b,n,m,edges,bend};
}
function ivLeg(view,k,sol,attach,far,opt) {
  const {a,sign}=ivAxis(view),t=sol.limbs[k];
  const r=a===2?72:a%2?54:49.5;
  const {a:axis,b,n,m,edges,bend}=ivLimbEdges(t,r,a===2?67:51,a===2?68:54,true);
  const [left,right]=edges,side=k==='rl'?'Правая':'Левая';
  const base=t.w;
  const seam=[left.B,pointM(mix2(left.B,right.B,.29),b,-15),pointM(mix2(left.B,right.B,.72),b,-3),right.B];
  const d='M '+ivPt(left.A)+ivTrace(left.segments)+ivTrace([seam])+ivTrace(right.segments,true)+
    ' C '+ivPt(pointM(right.A,axis,-r*1.4))+' '+ivPt(pointM(left.A,axis,-r*1.4))+' '+ivPt(left.A)+' Z';
  const leg=[ivPath('Широкие брюки',d,far?'#211F20':ivBlack,ivInk,4.1)];
  const fold='M -39 -37 C -18 -49 -2 -39 13 -39 C -7 -37 -24 -41 -39 -37 Z M -28 -60 C -15 -63 -4 -49 22 -44 C 14 -42 -4 -47 -10 -51 C -19 -56 -22 -58 -28 -60 Z';
  const angle=ang(b)-90,dir=k==='rl'?1:-1;
  leg.push(ivFill('Складки штанины',ivMap(fold,v=>proj(ivTm(base,angle,dir*Math.min(1.2,r/50),clamp2(dist2(t.w,t.e)/110,.48,1)),v))));
  if(bend>12){
    const c=ivTm(t.e,angle,(Math.sign(cross2(axis,b))||sign),1);
    leg.push(ivFill('Сгиб у колена',ivMap('M -31 2 C -10 6 -4 1 4 -9 C -3 4 -14 10 -31 2 Z',v=>proj(c,v)),'#191718'));
  }
  const pitch=opt.step&&opt.step.pitch?opt.step.pitch[k]:0;
  const shoe=ivLayers(ivShoe(view,k,far,pitch),attach[k]);
  return shoe.concat(ivLayer('leg'+k,side+' штанина',leg));
}
function ivHips(view,sol) {
  const {a,sign}=ivAxis(view);
  const w=a===2?71:a%2?88:95;
  const m=relMatrix(sol.m[0],ivTm([427,610],0,sign*w/98,1));
  const path='M -98 -27 C -98 -62 -59 -69 0 -69 C 64 -69 98 -63 98 -27 L 98 0 C 98 46 62 56 10 54 C 6 54 -3 54 -7 54 C -52 55 -98 44 -98 -1 Z';
  const pants=[ivFill('Пояс',path,ivBlack)];
  if(a!==2){
    const sx=(a===1?-6:a===3?6:1);
    let seam='M '+(sx-18)+' 47 C '+(sx-7)+' 51 '+(sx+9)+' 53 '+(sx+23)+' 47 C '+(sx+16)+' 53 '+(sx-4)+' 56 '+(sx-18)+' 47 Z';
    pants.push(ivFill('Средний шов',seam));
  }
  return ivLayer('hips','Брюки · пояс',ivXf(pants,m));
}
function ivArm(view,k,sol,attach,opt,far) {
  const t=sol.limbs[k],{a}=ivAxis(view),gesture=opt.hands&&opt.hands[k]||'free';
  const L=ivLimbEdges(t,a===2?34:33,a===2?31:29,20.2,false);
  const [left,right]=L.edges;
  const arm='M '+ivPt(left.A)+ivTrace(left.segments)+' L '+ivPt(right.B)+ivTrace(right.segments,true);
  const ink='M '+ivPt(left.A)+ivTrace(left.segments)+' M '+ivPt(right.A)+ivTrace(right.segments);
  const side=k==='ra'?'Правая':'Левая';
  const parts=[ivLayer('arm'+k,side+' рука',[ivFill('Предплечье',arm+' Z',ivSkin),ivLine('Контур руки',ink,4)])];
  const cusp=dist2(t.s,t.e),stretch=clamp2(cusp/123,.6,1.08)*(far&&a===2?.86:1);
  const sleeve='M -39 87 C -41 60 -43 23 -39 -2 C -34 -44 -7 -51 14 -45 C 38 -39 42 -17 42 13 C 43 40 43 64 42 87 C 21 94 -16 94 -39 87 Z';
  const angle=ang(L.a)-90;
  const m=ivTm(t.s,angle,a===2?1.08:1,stretch);
  parts.push(ivLayer('sleeve'+k,k==='ra'?'Правый рукав':'Левый рукав',ivXf([ivPath('Рукав',sleeve,ivBlue,ivInk,3.8)],m)));
  const hand=ivLayers(ivHand(view,k,gesture,t.thetaEnd),attach[k],.84);
  // Стык сохраняется при независимом повороте запястья.
  const hinge=ivOval(t.w[0],t.w[1],20.1);
  if(Math.abs(normalizeDeg(t.thetaEnd-ang(L.b)+90))>3){
    parts.unshift(ivLayer('wrist'+k,k==='ra'?'Правое запястье':'Левое запястье',[ivPath('Основание кисти',hinge,ivSkin,ivInk,3.8)]));
  }
  parts.push(...hand);
  if(k==='ra')parts.push(ivChain(t));
  return parts;
}
function ivBody(view,solution,opt={}) {
  const {a,sign}=ivAxis(view),sol=solution,attach=ivAttachments(view,solution,opt);
  const near=sign===1?'l':'r',far=near==='r'?'l':'r';
  const farArm=far+'a',nearArm=near+'a',farLeg=far+'l',nearLeg=near+'l';
  const out=[],front=[];
  const h=opt.headView==null?view:opt.headView;
  const head=ivLayers(ivHead(h,opt.face||{}),attach.face,1.6).map(l=>Object.assign(l,{headPart:true}));
  const armLayer=(k,depth)=>{
    const arm=ivArm(view,k,sol,attach,opt,depth==='back');
    if(depth==='top')front.push(...arm);else out.push(...arm);
  };
  const layer=(k,auto)=>opt.layers&&opt.layers[k]&&opt.layers[k]!=='auto'?opt.layers[k]:auto;
  const resting=k=>Math.abs(sol.limbs[k].swing)<7&&Math.abs(sol.limbs[k].fold)<12;
  const zFar=layer(farArm,(a===0||a===4)&&!resting(farArm)?'front':'back');
  const zNear=layer(nearArm,a!==2&&resting(nearArm)?'back':'front');
  if(zFar==='back')armLayer(farArm,zFar);
  if(zNear==='back')armLayer(nearArm,zNear);
  out.push(...ivLeg(view,farLeg,sol,attach,a!==0&&a!==4,opt),...ivLeg(view,nearLeg,sol,attach,false,opt));
  out.push(ivHips(view,sol),ivNeck(sol),...ivShirt(view,sol,opt));
  if(zFar!=='back')armLayer(farArm,zFar);
  if(zNear!=='back')armLayer(nearArm,zNear);
  return out.concat(head,front);
}