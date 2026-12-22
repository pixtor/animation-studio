function vlTrace(segments,back=false) {
  const segs=back?segments.slice().reverse().map(line=>line.slice().reverse()):segments;
  return segs.map(line=>(line.length===4?' C ':' L ')+line.slice(1).map(vlPt).join(' ')).join('');
}
// Две непрерывные кромки через сгиб, округлая внешняя и укороченная внутренняя.
function vlLimbEdges(t,r0,r1,r2,trouser) {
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
function vlLeg(view,k,sol,attach,far,opt) {
  const {a,sign}=vlAxis(view),t=sol.limbs[k];
  const r=a===2?77:a%2?55:53;
  const {a:axis,b,n,m,edges,bend}=vlLimbEdges(t,r,a===2?44:39.5,a===2?48:37.5,true);
  const [left,right]=edges,side=k==='rl'?'Правая':'Левая';
  const base=t.w;
  const seam=[left.B,pointM(mix2(left.B,right.B,.29),b,-15),pointM(mix2(left.B,right.B,.72),b,-3),right.B];
  const d='M '+vlPt(left.A)+vlTrace(left.segments)+vlTrace([seam])+vlTrace(right.segments,true)+
    ' C '+vlPt(pointM(right.A,axis,-r*1.4))+' '+vlPt(pointM(left.A,axis,-r*1.4))+' '+vlPt(left.A)+' Z';
  const leg=[vlPath('Джинсы',d,far&&opt.step?'#252A3B':vlBlack,vlInk,2.4)];
  const fold='M -39 -37 C -18 -49 -2 -39 13 -39 C -7 -37 -24 -41 -39 -37 Z M -28 -60 C -15 -63 -4 -49 22 -44 C 14 -42 -4 -47 -10 -51 C -19 -56 -22 -58 -28 -60 Z';
  const angle=ang(b)-90,dir=k==='rl'?1:-1;
  leg.push(vlFill('Складки штанины',vlMap(fold,v=>proj(vlTm(base,angle,dir*(a===2?1:.75),clamp2(dist2(t.w,t.e)/110,.48,1)),v))));
  if(bend>12){
    const c=vlTm(t.e,angle,(Math.sign(cross2(axis,b))||sign),1);
    leg.push(vlFill('Сгиб у колена',vlMap('M -31 2 C -10 6 -4 1 4 -9 C -3 4 -14 10 -31 2 Z',v=>proj(c,v)),'#191D2A'));
  }
  else if(a!==2){
    leg.push(vlFill('Складка колена',vlMap('M -18 3 C -9 5 9 5 18 3 C 10 7 -10 7 -18 3 Z',v=>proj(vlTm(t.e,angle),v)),'#171C27'));
  }
  const pitch=opt.step&&opt.step.pitch?opt.step.pitch[k]:0;
  const open=a===1&&!far&&!opt.step&&!opt.lockStep;
  const shoe=vlLayers(vlShoe(open?0:view,k,far&&!!opt.step,pitch),attach[k]);
  return shoe.concat(vlLayer('leg'+k,side+' штанина',leg));
}
function vlHips(view,sol) {
  const {a,sign}=vlAxis(view);
  const w=a===2?81:a%2?97:103;
  const m=relMatrix(sol.m[0],vlTm([427,566],0,sign*w/103,1));
  const path='M -102 -24 C -80 -41 -36 -38 3 -38 C 54 -38 82 -40 102 -19 L 102 8 C 99 54 67 62 6 62 C -57 62 -98 52 -102 8 Z';
  const pants=[vlFill('Пояс брюк',path,vlBlack)];
  if(a!==2){
    const seam=a===1?
      'M -38 48 C -26 58 -8 60 8 66 C -10 62 -30 59 -38 48 Z M -40 -4 C -37 18 -33 29 -21 38 C -36 32 -39 15 -40 -4 Z':
      'M -28 56 C -8 61 12 61 28 56 C 17 64 -17 65 -28 56 Z M -1 -4 L 0 49 C -3 39 -2 12 -1 -4 Z';
    pants.push(vlFill('Средний шов',seam,'#171B25'));
  }
  const belt='M -101 -29 C -60 -16 56 -16 101 -29 L 101 -15 C 62 9 -67 9 -101 -15 Z';
  const buckle='M -17 -16 C -11 -17 11 -17 17 -16 L 17 0 C 8 2 -8 2 -17 0 Z';
  const items=[vlPath('Ремень',belt,'#2A2829',vlInk,2.2)];
  if(a<2)items.push(vlPath('Пряжка',vlMap(buckle,p=>[p[0]-(a===1?32:0),p[1]]),'#807A76',vlInk,1.8));
  items.push(vlPath('Шлёвки','M -68 -19 L -61 -18 L -62 -1 L -69 -3 Z M 64 -18 L 71 -20 L 72 -5 L 65 -2 Z',vlBlack,vlInk,1.7));
  return [vlLayer('hips','Джинсы',vlXf(pants,m)),vlLayer('belt','Ремень',vlXf(items,m))];
}
function vlSleeve(view,k,t,L,far) {
  const len=dist2(t.s,t.e),stretch=clamp2(len/125,.45,1.2);
  const z=ang(L.a)-90,turn=normalizeDeg(ang(L.b)-ang(L.a));
  const tone=far&&vlAxis(view).a===2?'#C3D0DC':vlBlue,edge='#617481';
  const upper='M -40 103 C -48 88 -41 76 -41 58 C -40 24 -54 -14 -31 -38 C -13 -57 11 -58 30 -39 C 49 -20 46 21 41 59 C 43 75 54 86 43 106 C 12 100 -13 100 -40 103 Z';
  const wrinkles='M -30 91 C -15 82 10 86 25 94 C 7 87 -14 86 -30 91 Z M -43 73 C -37 60 -34 48 -34 37 C -32 48 -34 62 -43 73 Z';
  const soft=vlTm(t.s,z,1,stretch);
  const cuff='M -42 -18 C -48 -14 -47 -7 -43 -3 C -47 1 -47 13 -41 16 C -21 23 24 24 43 16 C 49 12 48 4 44 0 C 49 -8 46 -16 41 -18 C 18 -25 -22 -25 -42 -18 Z';
  const roll='M -42 -3 C -29 -9 1 -9 24 -4 C 1 -12 -32 -11 -42 -3 Z M 44 0 C 35 -5 28 -4 23 -4 C 34 -3 39 -1 44 0 Z';
  const lift=clamp2(Math.abs(turn)/100);
  const center=pointM(t.e,L.a,-2-21*lift);
  const mx=vlTm(center,z+.12*turn,1,1);
  const hem=vlXf([vlPath('Подвёрнутый рукав',cuff,tone,vlInk,2.35),vlFill('Сгиб ткани',roll,edge)],mx);
  const adjusted=vlMap(upper,([x,y])=>[x,y+(14-21*lift)*clamp2((y-55)/44)]);
  const forms=vlXf([vlPath('Рукав',adjusted,tone,vlInk,2.35),vlFill('Складки на локте',wrinkles,edge)],soft);
  return [vlLayer('sleeve'+k,k==='ra'?'Правый рукав':'Левый рукав',forms),vlLayer('cuff'+k,'Подворот',hem)];
}
// Касательная от края воротника к скруглённому плечу.
// Шов и кромка остаются непрерывными и при смене глубины руки.
function vlShoulder(view,sol,k,front) {
  const {a,sign}=vlAxis(view);
  if(a===2)return [];
  const t=sol.limbs[k],c=sol.m[2],side=(k==='ra'?-1:1)*(a>2?-1:1);
  const local=(x,y)=>proj(c,[427+side*x,y]);
  const norm=rot2([0,1],ang([c[0][0],c[1][0]]));
  const cross=rot2(norm,-90*side);
  const arm=toUnit(t.s,t.e),stretch=clamp2(dist2(t.s,t.e)/125,.45,1.2);
  const m=vlTm(t.s,ang(arm)-90,1,stretch);
  const quart=a===1||a===3,near=side*sign===(a>2?-1:1);
  const collar=a===0?[57,255]:a===1?(near?[69,253]:[49,255]):a===3?(near?[60,255]:[53,255]):[58,255];
  const pit=a===0?[101,361]:a===1?(near?[74,363]:[98,358]):a===3?(near?[99,366]:[103,355]):[103,361];
  const start=local(...collar);
  let edge=t.s,best=1e6;
  const knots=[[-41,58],[-40,24],[-54,-14],[-31,-38],[-13,-57],[11,-58],[30,-39],[49,-20],[46,21],[41,59]];
  function at(j,u){
    const v=1-u;
    return proj(m,[0,1].map(n=>v*v*v*knots[j][n]+3*u*v*v*knots[j+1][n]+3*u*u*v*knots[j+2][n]+u*u*u*knots[j+3][n]));
  }
  const inSeam=u=>side===-1?at(6,u):at(0,1-u);
  const end=front?inSeam(.69):local(...pit);
  for(let j=0;j<9;j+=3)for(let i=0;i<=15;i++){
    const P=at(j,i/15);
    const d=sub2(P,start),x=d[0]*cross[0]+d[1]*cross[1],y=d[0]*norm[0]+d[1]*norm[1];
    if(x>15&&y/x<best){best=y/x;edge=P;}
  }
  const seam=pointM(t.s,norm,18);
  const d='M '+vlPt(start)+' L '+vlPt(edge);
  const fill=d+' L '+vlPt(seam)+' L '+vlPt(pointM(end,norm,1))+' L '+vlPt(local(37,348))+' L '+vlPt(local(63,306))+' L '+vlPt(local(Math.max(collar[0]+4,65),277))+' Z';
  const open=clamp2(arm[0]*cross[0]+arm[1]*cross[1]);
  const from=front?inSeam(.47-.23*open):pointM(pointM(end,norm,-24),cross,quart&&near?-4:7);
  const crease=quart&&near?pointM(edge,norm,13):pointM(pointM(edge,norm,11),cross,-3);
  const tip=pointM(crease,norm,1);
  const under=front?inSeam(.58-.12*open):pointM(end,norm,-9);
  const turn=pointM(pointM(end,norm,front?-38:-51),cross,quart&&near?0:15);
  const mark='M '+vlPt(crease)+' C '+[turn,from,end].map(vlPt).join(' ')+' C '+[pointM(from,cross,-3),pointM(turn,cross,-2),tip].map(vlPt).join(' ')+' Z';
  const line='M '+vlPt(from)+' C '+[mix2(from,end,.3),under,end].map(vlPt).join(' ');
  return [vlFill('Кокетка',fill,vlBlue),vlLine('Плечо',d,2.25),vlFill('Плечевой шов',mark,'#62727E'),vlLine('Пройма',line,2)];
}
function vlArm(view,k,sol,attach,opt,far) {
  const t=sol.limbs[k],{a}=vlAxis(view),gesture=opt.hands&&opt.hands[k]||'free';
  const L=vlLimbEdges(t,30,32.5,20.2,false);
  const [left,right]=L.edges;
  const arm='M '+vlPt(left.A)+vlTrace(left.segments)+' L '+vlPt(right.B)+vlTrace(right.segments,true);
  const ink='M '+vlPt(left.A)+vlTrace(left.segments)+' M '+vlPt(right.A)+vlTrace(right.segments);
  const side=k==='ra'?'Правая':'Левая';
  const parts=[vlLayer('arm'+k,side+' рука',[vlFill('Предплечье',arm+' Z',vlSkin),vlLine('Контур руки',ink,2.4)])];
  const sleeve=vlSleeve(view,k,t,L,far);
  if(!far)sleeve[0].paths.push(...vlShoulder(view,sol,k,true));
  parts.push(...sleeve);
  const hand=vlLayers(vlHand(view,k,gesture,t.thetaEnd),attach[k],.84);
  // Стык сохраняется при независимом повороте запястья.
  const high=!far&&L.bend>77&&a!==2;
  const hinge=vlOval(t.w[0],t.w[1],20.1);
  if(Math.abs(normalizeDeg(t.thetaEnd-ang(L.b)+90))>3){
    const joint=vlLayer('wrist'+k,k==='ra'?'Правое запястье':'Левое запястье',[vlPath('Основание кисти',hinge,vlSkin,vlInk,2.4)]);
    if(high)parts.push(joint);else parts.unshift(joint);
  }
  if(high){
    parts.shift();
    const focus=clamp2((L.bend-77)/12);
    const start=pointM(t.e,L.a,4-5*focus);
    const A=pointM(start,L.m,-30),B=pointM(start,L.m,30);
    const u=dist2(t.w,start);
    const rise=pointM(start,L.b,-36),C=pointM(rise,L.m,29),D=pointM(rise,L.m,-29);
    const from=[left.B,pointM(left.B,L.b,-u*.35),pointM(A,L.b,.32*u),A];
    const to=[B,pointM(B,L.b,.32*u),pointM(right.B,L.b,-u*.35),right.B];
    const surface='M '+vlPt(left.B)+vlTrace([from,[A,D,C,B],to]);
    parts.push(vlLayer('arm'+k,side+' рука',[vlPath('Сгиб предплечья',surface,vlSkin,vlInk,2.4)]));
  }
  parts.push(...hand);
  if(k==='la')parts.push(vlWatch(view,t,gesture));
  if(far&&a===2)for(const layer of parts)for(const p of layer.paths)if(p.fill===vlSkin)p.fill='#DCA687';
  return parts;
}
function vlBody(view,solution,opt={}) {
  const {a,sign}=vlAxis(view),sol=solution,attach=vlAttachments(view,solution,opt);
  const near=sign===1?'l':'r',far=near==='r'?'l':'r';
  const farArm=far+'a',nearArm=near+'a',farLeg=far+'l',nearLeg=near+'l';
  const out=[],front=[];
  if(opt.seat)out.push(vlLayer('seat','Сиденье',[vlPath('Тумба','M 208 708 L 252 678 L 606 678 L 646 708 L 646 954 L 208 954 Z','#FAFAFA',vlInk,2),vlLine('Кромка','M 208 708 L 646 708',2)]));
  const h=opt.headView==null?view:opt.headView;
  const head=vlLayers(vlHead(h,opt.face||{mouth:16}),attach.face,1/.925).map(l=>Object.assign(l,{headPart:true}));
  const armLayer=(k,depth)=>{
    const arm=vlArm(view,k,sol,attach,opt,depth==='back');
    if(depth==='top')front.push(...arm);else out.push(...arm);
  };
  const layer=(k,auto)=>opt.layers&&opt.layers[k]&&opt.layers[k]!=='auto'?opt.layers[k]:auto;
  const resting=k=>Math.abs(sol.limbs[k].swing)<7&&Math.abs(sol.limbs[k].fold)<12;
  const zFar=layer(farArm,(a===0||a===4)&&!resting(farArm)?'front':'back');
  const zNear=layer(nearArm,a!==2&&resting(nearArm)?'back':'front');
  if(zFar==='back')armLayer(farArm,zFar);
  if(zNear==='back')armLayer(nearArm,zNear);
  out.push(...vlLeg(view,farLeg,sol,attach,a!==0&&a!==4,opt),...vlLeg(view,nearLeg,sol,attach,false,opt));
  const shirt=vlShirt(view,sol),surface=shirt.find(l=>l.key==='shirt');
  if(zNear==='back')surface.paths.push(...vlShoulder(view,sol,nearArm,false));
  if(zFar==='back')surface.paths.push(...vlShoulder(view,sol,farArm,false));
  out.push(...vlHips(view,sol),vlNeck(view,sol),...shirt);
  if(opt.hands&&opt.hands.ra==='pad'&&opt.hands.la==='pad')out.push(vlController(sol));
  if(zFar!=='back')armLayer(farArm,zFar);
  if(zNear!=='back')armLayer(nearArm,zNear);
  return out.concat(head,front);
}