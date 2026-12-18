// Эмиль. Контур ткани и лампасы в координатах двух соседних костей.
'use strict';
const EmilSuit=(()=>{
  // В постановочных сценах и при подходе к стулу свой рисунок опоры.
  const active=q=>q.id==='emil'&&!q.combo&&!q.bend&&!q.approach;
  const ink='#0b0c17',orange='#ff8010',rib='#20243e';
  const add=(a,b,t=1)=>[a[0]+b[0]*t,a[1]+b[1]*t];
  const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
  const len=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]);
  const unit=(a,b)=>{const d=len(a,b)||1;return [(b[0]-a[0])/d,(b[1]-a[1])/d]};
  const normal=d=>[d[1],-d[0]];
  const clamp=x=>Math.max(0,Math.min(x,1));
  const xy=p=>p[0]+' '+p[1];
  function draw(g,d,fill,edge=ink,width=2.55){
    const p=typeof d==='string'?new Path2D(d):d;
    if(fill){g.fillStyle=fill;g.fill(p)}
    if(edge){g.strokeStyle=edge;g.lineWidth=width;g.stroke(p)}
    return p;
  }
  function shade(g,a,b,...colors){
    const grad=g.createLinearGradient(a[0],a[1],b[0],b[1]);
    colors.forEach((v,i)=>grad.addColorStop(i/(colors.length-1),v));
    return grad;
  }
  // Две стороны строятся от плеча или бедра к манжете. Вторую проходим
  // в обратную сторону, чтобы у согнутого сустава не было поперечного шва.
  function trace(p,points,reverse=false){
    const rows=reverse?points.slice().reverse():points;
    for(let i=1;i<rows.length;i+=3)p.bezierCurveTo(...rows[i],...rows[i+1],...rows[i+2]);
  }
  function outline(g,left,right,fill,k,open=false){
    const p=new Path2D();
    p.moveTo(...left[0]);trace(p,left);p.lineTo(...right.at(-1));trace(p,right,true);
    if(!open){p.closePath();draw(g,p,fill,ink,2.55*k)}
    return p;
  }
  function fold(g,a,b,c,k=1){
    const p=new Path2D(),n=normal(unit(a,c));
    p.moveTo(...a);p.quadraticCurveTo(...b,...c);
    p.quadraticCurveTo(...add(b,n,4.2*k),...a);
    draw(g,p,ink,null);
  }

  // Эквидистанта к кривой Безье. Смещение поперёк касательной удерживает
  // ширину просвета даже там, где бедро почти горизонтально.
  function rail(a,b,c,d,offset){
    const row=new Path2D();
    for(let i=0;i<=20;i++){
      const t=i/20,ab=mix(a,b,t),bc=mix(b,c,t),cd=mix(c,d,t);
      const p=mix(ab,bc,t),q=mix(bc,cd,t);
      const point=add(mix(p,q,t),normal(unit(p,q)),offset);
      if(i)row.lineTo(...point);else row.moveTo(...point);
    }
    return row;
  }
  function cloth(a,b,c,stop){
    const u=unit(a,b),v=unit(b,c),n=normal(u),m=normal(v);
    const k=b[2]||1,ka=a[2]||1,kc=c[2]||1;
    const end=add(c,v,-Math.min(stop*kc,len(b,c)*.45));
    const upper=len(a,b),lower=len(b,end);
    const angle=Math.atan2(u[0]*v[1]-u[1]*v[0],u[0]*v[0]+u[1]*v[1]);
    const sign=Math.sign(angle),bend=Math.abs(angle),t=Math.tan(bend*.5);
    const top=(f,x)=>add(mix(a,b,f),n,x*(ka+(k-ka)*f));
    const low=(f,x)=>add(mix(b,end,f),m,x*(k+(kc-k)*f));
    // На внутреннем сгибе собирается ткань. Снаружи линия огибает сустав.
    function corner(x){
      const inner=sign*x<0, radius=Math.abs(x)*k;
      const cut=inner?Math.min(radius*t,.73*upper,.73*lower):0;
      const inset=Math.min((inner?8:9)*k,.19*upper,.19*lower);
      const handle=Math.min(radius*1.32,4/3*radius*Math.tan(bend/4));
      const p=add(b,n,x*k),q=add(b,m,x*k);
      const start=add(p,u,-cut-inset),finish=add(q,v,cut+inset);
      const ctrl=inner?mix(add(p,u,-cut),add(q,v,cut),.5):null;
      return [start,ctrl||add(p,u,handle),ctrl||add(q,v,-handle),finish];
    }
    // Концентрические дуги сохраняют промежутки между полосами на повороте.
    function stripe(g,lead,x,tail,w,radius=1){
      const cut=Math.min(.57*upper,.61*lower,k*(22+14*t)*radius);
      const handle=(cut+sign*x*k*t)*4/(3*(1+Math.sqrt(1+t*t)));
      const p=add(add(b,n,x*k),u,-cut),q=add(add(b,m,x*k),v,cut);
      const start=lead(p),path=start instanceof Path2D?start:new Path2D();
      if(Array.isArray(start)){path.moveTo(...start[0]);trace(path,start)}
      path.bezierCurveTo(...add(p,u,handle),...add(q,v,-handle),...q);
      trace(path,[q,...tail(q)]);
      draw(g,path,null,orange,w*k);
    }
    function finish(corner,radius,taper,side){
      const point=corner[3],w=side*taper;
      const mid=add(mix(point,end,.48),m,w*.55*k);
      const at=(f,x)=>add(mix(point,end,f),m,x*w*kc);
      const last=low(1,w*.86);
      if(lower<84*k)return [mix(point,mid,.72),low(.91,w*1.02),last];
      const gather=at(.78,.765);
      return [add(mix(point,mid,.71),m,side*radius*k*.12),at(.57,.60),gather,
        at(.85,.90),at(.92,1.09),last];
    }
    return {k,ka,kc,u,v,n,m,bend,sign,upper,lower,top,low,end,corner,stripe,finish};
  }

  // Профиль и три четверти. Носок и пятка остаются в точках переката.
  function trainer(g,f,profile,far,knee){
    const {toe,heel,ankle}=f,k=ankle[2]||1;
    const axis=unit(toe,heel),n=normal(axis),length=len(toe,heel)/k;
    const dx=ankle[0]-toe[0],dy=ankle[1]-toe[1];
    const x=(dx*axis[0]+dy*axis[1])/k,h=(dx*n[0]+dy*n[1])/k;
    const w=profile?1:.82;
    g.save();g.translate(toe[0],toe[1]);g.rotate(Math.atan2(axis[1],axis[0]));g.scale(k,k);
    const blue=shade(g,[0,-67],[0,-9],...(far?['#2e66a4','#306bad','#2b5b97']:['#387dca','#387cc2','#316db3']));
    const rubber=far?'#2d4166':'#3c5783',seam='#11203d';
    const l=-11,r=length+7,tip=x-24*w;
    // Светлый край носка виден между резинкой брюк и задником.
    const leg=unit(knee,ankle);
    const vx=leg[0]*axis[0]+leg[1]*axis[1],vy=leg[1]*axis[0]-leg[0]*axis[1];
    const sock=s=>[x-31*vx+s*21*vy,-h-31*vy-s*21*vx];
    draw(g,`M${xy(sock(-1))} L${xy(sock(1))} Q${x+24} ${-h-7} ${x+19} ${-h+11} h-40Z`,'#e7e5df');
    draw(g,`M${l} -17 Q-10 -34 9 -36 C25 -38 ${tip-17} ${-h-6} ${tip-10} ${-h-22}
      Q${tip-6} ${-h-38} ${tip+10} ${-h-34} Q${tip+23} ${-h-32} ${tip+21} ${-h-16}
      Q${x+4} ${-h-2} ${x+20} ${-h-15}
      C${r-7} ${-h-29} ${r-2} ${-h-16} ${r-2} -29 Q${r+1} -17 ${r} -11
      L${r-9} -7 L13 -5 Q-11 -3 ${l} -17Z`,blue);
    draw(g,`M${r-4} ${-h-9} Q${r-26} ${-h-8} ${r-37} -18 Q${r-24} -15 ${r-2} -22`,'#2d65a5',seam,1.8);
    draw(g,`M${x-32} -14 Q${x-20} -38 ${x} -40 Q${x+10} -39 ${x+3} -34 Q${x-10} -28 ${x-12} -17`,'#275794',seam,1.9);
    draw(g,`M-5 -29 Q4 -24 ${tip-29} -26 Q${tip-9} -28 ${tip-7} -13`,null,seam,1.8);
    draw(g,`M${l} -21 Q-4 -14 15 -14 Q${x-43} -11 ${x-22} -18
      Q${x-8} -24 ${x+8} -20 Q${r-10} -16 ${r-2} -22
      Q${r+4} -5 ${r-6} -2 Q${r-25} 2 ${x+9} -3 Q${x-7} -9 ${x-15} -4
      Q${x-22} 1 11 0 Q-16 0 ${l} -21Z`,rubber);
    draw(g,`M${x-17} -9 Q${x-7} -16 ${x+10} -10 Q${r-12} -5 ${r-2} -11
      Q${r} -1 ${r-18} -2 Q${x+17} -1 ${x+6} -5 Q${x-5} -9 ${x-17} -6Z`,'#222e4c',null);
    draw(g,'M3 -15 Q2 -8 6 -2',null,seam,1.8);
    for(let i=0;i<4;i++){
      const u=i/3,X=12+(tip-18)*u,Y=-37-(h+21-37)*u;
      const lace=`M${X} ${Y} q6 -5 16 4 q7 7 0 8 q-5 0 -15 -6 q-4 -3 -1 -6Z`;
      draw(g,lace,far?'#274976':'#345785',seam,1.85);
    }
    g.restore();
  }
  // Линия от воротника до запястья. В ракурсе со спины предплечье
  // при выносе вперёд заходит за корпус, локоть остаётся на виду.
  function sleeve(g,j,view,at,band,collar=0){
    const {shoulder:a,elbow:b,wrist:c,near}=j;
    const profile=view==='profile',diag=view==='quarter',rear=view==='back';
    const far=(profile||diag)&&!near, side=profile?1:j.side*(rear?-1:1);
    const {k,ka,kc,u,v,n,m,top,low,bend,sign,upper,lower,corner,stripe,finish}=cloth(a,b,c,23);
    const fabric=shade(g,a,c,...(far?['#21243d','#1b2036']:['#262a46','#232742','#21243e']));
    const cuff=x=>add(add(c,[Math.sin(band),-Math.cos(band)],24*kc),[Math.cos(band),Math.sin(band)],x*kc);
    const r=31,spacing=profile?10.7:diag&&near?10:7.6;
    const offset=profile?0:diag&&near?8:16;
    const shoulder=(i,p)=>{
      const edge=i===null,d=edge?34:offset+i*spacing;
      if(profile&&far)return [at(116,264),top(.23,36),add(p,u,-28*k),p];
      const start=profile?at(edge?157:128+d,edge?236:240-d*.21):at(collar+side*48,-269);
      if(!edge&&!profile){
        const swing=diag&&near?clamp((j.forward-.12)*1.25):0;
        const center=at(collar+side*(rear?34:42-6*swing),rear?-275:-254-10*swing);
        const tip=add(p,n,-side*i*spacing*k);
        const f=clamp((tip[1]-center[1])/(112*k));
        const lead=at(collar+side*(rear?83:89-25*swing),rear?-250:-248+12*f+4*swing);
        const end=add(tip,u,-Math.min(.72*len(tip,center),upper*.73));
        end[1]=Math.max(lead[1]-5*k,end[1]);
        return rail(center,lead,end,tip,side*i*spacing*k);
      }
      const bulge=top(.35,side*(d+(edge?3:2)));
      const control=add(bulge,u,-Math.min(.28*upper,.46*len(start,bulge)));
      control[1]=Math.max(start[1]-2*ka,control[1]);
      const lead=mix(start,control,.57);
      lead[1]+=profile?2*ka:Math.min(4*ka,(control[1]-start[1])*.16);
      const reach=Math.min(.35*len(bulge,p),.16*upper);
      return [start,lead,control,bulge,add(bulge,u,reach),add(add(p,u,-reach),n,side*1.6*k),p];
    };
    const inner=p=>{
      const from=profile?at(far?75:91,far?268:282):top(.12,-side*29);
      const control=profile&&near?at(91,309):top(.29,-side*34);
      const last=add(p,u,-Math.min(.35*len(from,p),.18*upper));
      return [from,control,add(last,n,-side*3*k),p];
    };
    const covered=rear&&bend>1.46;
    const frontFold=diag&&far&&bend>.99||view==='front'&&bend>2.25;
    const edge=s=>{
      const joint=corner(s*r);
      const lead=s===side?shoulder(null,joint[0]):inner(joint[0]);
      const hem=finish(joint,r,27,s);
      const point=cuff(s*22);
      if(lower<64*k&&sign*s<0){
        hem[0]=mix(joint[3],point,.37);
        hem[1]=add(mix(joint[3],point,.68),m,s*2*k);
      }
      hem[hem.length-1]=point;
      return [...lead,...joint.slice(1),...hem];
    };
    const wrap=()=>{
      const left=top(1,-side*r),right=top(1,side*r);
      const p=new Path2D(),start=shoulder(null,right);
      p.moveTo(...start[0]);trace(p,start);
      p.bezierCurveTo(...add(right,u,40*k),...add(left,u,40*k),...left);
      trace(p,inner(left),true);
      return p;
    };
    // Плечо образует с полочкой единый силуэт. Оставляем открытым
    // верх оката и продлеваем заливку под стойку без чёрной перемычки.
    if(!profile&&!far&&(!diag||j.forward<.48)){
      const arm=top(.57,-side*29),chest=at(side*80,-139);
      const join=new Path2D();
      join.moveTo(...arm);
      join.quadraticCurveTo(...at(side*87,-185),...chest);
      draw(g,join,null,ink,2.45*k);
      join.lineTo(...at(side*67,-206));join.lineTo(...at(collar+side*41,-252));
      join.lineTo(...top(.28,-side*4));
      draw(g,join,fabric,null);
    }
    const contour=covered||frontFold?wrap():outline(g,edge(side),edge(-side),fabric,k,true);
    const seam=new Path2D(contour);
    if(profile&&near)contour.bezierCurveTo(...at(89,256),...at(103,240),...at(157,236));
    else if(!profile)contour.lineTo(...at(collar+side*(rear?9:30),rear?-276:-245));
    draw(g,contour,fabric,null);
    g.save();g.clip(contour);
    if(!(profile&&far)){
      g.lineCap='butt';
      for(let i=-1;i<=1;i++){
        const d=side*(offset+i*spacing),w=profile?7.3:diag&&near?6.85:5.35;
        if(covered||frontFold){
          const last=top(.95,d),p=shoulder(i,last);
          p.quadraticCurveTo(...add(last,u,32*k),...top(1.34,d*.54));
          draw(g,p,null,orange,w*k);
        }else{
          stripe(g,p=>shoulder(i,p),d,q=>{
            const x=d*(profile||diag&&near?.93:.79),bottom=cuff(x);
            const bulge=add(mix(q,bottom,.64),m,side*Math.min(3*k,lower*.045));
            return [mix(q,bulge,.56),bulge,bottom];
          },w,profile||far?1:Math.max(.38,1-bend*.29));
        }
      }
    }
    const inside=profile?sign||side:side,elbow=corner(-inside*r)[2];
    if(!covered&&!frontFold){
      fold(g,add(elbow,u,-7*k),add(elbow,n,inside*10*k),add(add(elbow,n,inside*24*k),u,3*k),k);
      if(bend>.98)fold(g,add(elbow,v,9*k),add(elbow,m,inside*9*k),add(add(elbow,m,inside*18*k),v,15*k),k*.86);
    }
    g.restore();
    draw(g,seam,null,ink,2.55*k);
    if(profile&&near){
      const collarEdge=new Path2D();
      collarEdge.moveTo(...at(80,264));collarEdge.quadraticCurveTo(...at(110,237),...at(157,236));
      draw(g,collarEdge,null,ink,2.1*k);
    }
    // В глубине кадра видна внутренняя сторона согнутого предплечья.
    if(frontFold){
      const p=new Path2D(),left=cuff(-22),right=cuff(22);
      p.moveTo(...left);
      p.bezierCurveTo(...add(left,v,-lower*.28),...low(.47,-32),...low(0,-29));
      p.bezierCurveTo(...add(low(0,-29),v,-34*k),...add(low(0,29),v,-34*k),...low(0,29));
      p.bezierCurveTo(...low(.41,32),...add(right,v,-lower*.32),...right);p.closePath();
      draw(g,p,fabric,ink,2.5*k);
      fold(g,low(.31,-side*28),low(.23,-side*14),low(.38,-side*5),k);
    }
  }

  function leg(g,hip,j,view,waist){
    const profile=view==='profile',diag=view==='quarter',rear=view==='back';
    const side=profile?1:j.side*(rear?-1:1),far=(profile||diag)&&!j.near;
    const a=profile?hip:j.root,b=j.leg,c=j.f.ankle;
    const {k,kc,u,v,n,m,bend,sign,top,low,end,corner,stripe,finish}=cloth(a,b,c,profile||diag?38:29);
    const r=profile?42:diag?40:38,taper=profile?39:diag?36:35;
    const color=shade(g,a,c,...(far?['#1e2139','#1e223b','#1b1f36']:['#242843','#222640','#21243d']));
    const start=x=>profile?waist(111+x,479):waist(x+side*(diag?32:39),-8);
    const edge=s=>{
      const joint=corner(s*r),p=start(s*(profile?51:diag?41:39));
      const outer=top(.41,s*(profile?53:diag?49:46));
      const first=add(p,[s,1],(profile?13:5)*k);
      first[1]=Math.min(outer[1],p[1]+47*k);
      const thigh=add(mix(outer,joint[0],.46),n,s*3*k);
      return [p,first,thigh,...joint,...finish(joint,r,taper,s)];
    };
    const contour=outline(g,edge(-1),edge(1),color,k);
    g.save();g.clip(contour);
    if(!far){
      const offset=profile?0:diag?8:side*25, gap=profile?11:diag?10:6;
      for(let i=-1;i<=1;i++){
        const d=offset+gap*i;
        stripe(g,p=>{
          const from=start(profile?8:diag?7:side*27);
          const tip=add(p,n,-gap*i*k);
          return rail(from,add(from,[0,1],39*k),add(tip,u,-len(from,tip)*.36),tip,gap*i*k);
        },d,q=>{
          const x=d*(profile||diag?.94:.88);
          const bottom=low(1.02,x);
          const middle=mix(q,bottom,.73);
          return [mix(q,middle,.50),add(middle,v,-10*k),middle,
            add(middle,v,12*k),add(add(bottom,v,-9*k),m,2.4*k),bottom];
        },profile?7.4:diag?6.9:4.4);
      }
    }
    const inside=profile||diag?sign||-side:side;
    const joint=corner(-inside*r);
    const crease=profile||diag?joint[2]:top(.98,-side*r);
    fold(g,add(crease,u,-9*k),add(crease,n,inside*10*k),add(add(crease,n,inside*23*k),u,3*k),k);
    if(bend>.6)fold(g,add(crease,v,8*k),add(crease,m,inside*10*k),add(add(crease,v,17*k),m,inside*18*k),k*.78);
    g.restore();
    g.save();g.translate(...end);g.rotate(-Math.atan2(v[0],v[1]));g.scale(kc*taper/38,kc);
    draw(g,'M-31 -4 Q-4 -1 31 -4 L29 13 Q29 18 21 18 Q2 21 -25 18 Q-30 18 -30 11Z',rib);
    g.restore();
  }
  
  // При перекате меняется длина видимого подъёма. Задняя часть язычка
  // заходит на резинку штанов, а тёмная подошва остаётся на уровне стопы.
  function front(g,toe,heel){
    const roll=clamp((toe-44)/56),x=11-5*roll;
    const floor=Math.max(heel,toe),sole=toe-15,top=-33+9*roll;
    const seam='#121c36',l=x-39,r=x+42;
    const blue=shade(g,[0,top],[0,sole],'#397dc4','#3270b9','#387dc5');
    draw(g,`M-27 -12 Q-20 -17 -7 -12 Q6 -10 23 -16
      C34 -17 31 ${sole-35} ${r-7} ${sole-22}
      Q${r+5} ${sole-9} ${r-1} ${sole+6} L${l+4} ${sole+7}
      Q${l-4} ${sole-12} ${l+2} ${sole-25} Q-30 -8 -27 -12Z`,blue);
    draw(g,`M26 -7 Q28 ${sole-26} ${r-8} ${sole-14}
      Q${r-18} ${sole-15} ${r-22} ${sole-6} L20 ${sole-18}Z`,'#2a61a0',seam,1.8);
    draw(g,`M-17 ${top+12} C-17 ${top-4} 16 ${top-6} 18 ${top+10}
      Q20 -7 ${x+24} ${sole-18} L${x-25} ${sole-14}Z`,blue,seam,2.4);
    draw(g,`M${l+1} ${sole-5} C${l+4} ${sole-30} ${x-2} ${sole-25} ${x+11} ${sole-20}
      Q${r-9} ${sole-18} ${r} ${sole-4} L${r-2} ${sole+4} Q${x} ${sole+10} ${l} ${sole+4}Z`,'#367bc4',seam,2.1);
    for(let i=0;i<4;i++){
      const t=i/3,y=top+17+(sole-35-top)*t,b=15+i*1.6;
      g.save();g.translate(x*t*.73,y);
      draw(g,`M${-b} 2 Q${-b-4} -4 ${-b+1} -5 Q-2 -10 ${b-3} -5
        C${b+6} -2 ${b+3} 5 ${b-2} 4 Q0 0 ${-b+5} 4 Q${-b} 5 ${-b} 2Z`,'#355584',seam,1.95);
      g.restore();
    }
    draw(g,`M${l} ${sole-4} Q${l+3} ${sole+2} ${x-16} ${sole}
      C${x-11} ${sole-8} ${x+10} ${sole-7} ${x+13} ${sole}
      Q${r-7} ${sole+2} ${r} ${sole-4}
      Q${r+6} ${toe-1} ${r-11} ${toe-1}
      Q${x} ${toe+1} ${l+9} ${toe-1} Q${l-5} ${toe-2} ${l} ${sole-4}Z`,'#394e76');
    draw(g,`M${x-13} ${toe-2} q2 -8 12 -7 q14 -1 16 7Z`,'#263653',null);
    if(floor>toe+1)draw(g,`M${l+5} ${toe-3} Q${x} ${toe+1} ${r-5} ${toe-3}
      Q${r-8} ${floor} ${x+8} ${floor} Q${l+9} ${floor+1} ${l+5} ${toe-3}Z`,'#222e4c');
  }
  function heel(g,y){
    const blue=shade(g,[0,-21],[0,y],'#2d62a3','#397dc6');
    draw(g,`M-26 -21 Q-2 -12 25 -21 C29 -19 29 ${y-40} 35 ${y-28}
      Q47 ${y-9} 30 ${y-6} L-30 ${y-6}
      Q-36 ${y-5} -32 ${y-28} Q-33 -13 -26 -21Z`,blue);
    draw(g,`M-27 -19 Q-4 -9 26 -20 L27 -7 Q0 4 -29 -7Z`,'#244a7c','#142344',2.2);
    draw(g,`M-31 ${y-12} C-30 ${y-40} 17 ${y-41} 25 ${y-16}
      L27 ${y-9}Z`,'#3474b9','#122344',2.1);
    draw(g,`M-32 ${y-16} Q-9 ${y-20} 25 ${y-16}
      Q33 ${y-16} 38 ${y-21} Q44 ${y-4} 30 ${y-3} L14 ${y-2}
      Q10 ${y+1} -26 ${y-1} Q-37 ${y-2} -32 ${y-16}Z`,'#3b537b');
    draw(g,`M-22 ${y-2} q3 -6 15 -5 Q8 ${y-7} 11 ${y-2}Z`,'#202e49',null);
  }
  // Когда пятка поднимается за бедром, видна передняя плоскость колена.
  function bentKnee(g,j,side,at){
    const {leg:b,root:a}=j,k=b[2],u=unit(a,b),n=normal(u);
    const start=x=>at(side*39+x,-8);
    const atKnee=(x,y)=>add(add(b,n,x*k),u,y*k);
    const p=new Path2D();
    p.moveTo(...start(-39));
    p.bezierCurveTo(...add(start(-39),[-8*k,54*k]),...atKnee(-38,-55),...atKnee(-39,0));
    p.bezierCurveTo(...atKnee(-39,45),...atKnee(39,45),...atKnee(39,0));
    p.bezierCurveTo(...atKnee(38,-55),...add(start(39),[8*k,54*k]),...start(39));
    draw(g,p,shade(g,a,b,'#242843','#212540'));
    g.save();g.clip(p);
    for(let i=-1;i<=1;i++){
      const x=side*(26+i*6);
      const stripe=new Path2D();
      stripe.moveTo(...start(x));
      stripe.bezierCurveTo(...add(start(x),[side*3*k,57*k]),...atKnee(x,-32),...atKnee(x,-6));
      stripe.quadraticCurveTo(...atKnee(x,22),...atKnee(x*.53,46));
      draw(g,stripe,null,orange,4.4*k);
    }
    g.restore();draw(g,p,null);
    fold(g,atKnee(-side*37,-13),atKnee(-side*22,-5),atKnee(-side*6,-10),k);
  }
  function seam(g,hip,joints,rear){
    const k=hip[2],shift=(joints[1].leg[0]-hip[0])/k-(rear?-40:40);
    g.save();g.translate(hip[0],hip[1]);g.scale(k,k);
    const x=shift*.26+(rear?2:-2);
    draw(g,`M-26 -15 H26 V43 Q${x+6} 58 ${x} 55 Q-13 54 -26 50Z`,
      shade(g,[0,0],[0,95],'#242843','#232742'),null);
    if(rear)fold(g,[-27,55],[x,52],[26,55],1.3);
    else fold(g,[x-24,49],[x,54],[x+10,59],1.35);
    g.restore();
  }
  // Рисуем по одной позе, чтобы не держать в памяти весь лист в 4×.
  // Два уменьшения вдвое сохраняют тонкий контур и просветы лампасов.
  function sheet(canvas,mode,paint){
    const w=mode==='run'?740:556,h=992;
    canvas.width=w*4;canvas.height=h*2;
    const output=canvas.getContext('2d');
    const buffer=scale=>{
      const c=document.createElement('canvas');
      c.width=w*scale;c.height=h*scale;
      const ctx=c.getContext('2d');ctx.imageSmoothingQuality='high';
      return ctx;
    };
    const full=buffer(4),half=buffer(2);
    output.imageSmoothingQuality='high';
    full.scale(4,4);
    for(let i=0;i<8;i++){
      full.fillStyle='white';full.fillRect(0,0,w,h);
      full.save();full.translate(w*.5,942);paint(full,i);full.restore();
      half.drawImage(full.canvas,0,0,w*2,h*2);
      output.drawImage(half.canvas,i%4*w,i<4?0:h,w,h);
    }
  }
  return {active,sheet,leg,trainer,shade,fold,sleeve,bentKnee,seam,front,heel};
})();