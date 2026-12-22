function haFingerShape(h,f){
 const P=f.screen,W=f.w;
 const round=(h.circle>.74&&(f.i===4||f.i===0))||(h.invite>.8&&f.i===0&&h.l>.35);
 if(!round||P.slice(1).some((p,k)=>vlen(sub2(p,P[k]))<9))return hfTube(P,W);
 const pts=[],ws=[];
 for(let j=0;j<3;j++){
  const a=P[j],b=P[j+1];
  const d=mul2(sub2(b,P[Math.max(j-1,0)]),j===0?.85:.5),e=mul2(sub2(P[Math.min(j+2,3)],a),j===2?.85:.5);
  for(let n=0;n<6;n++){
    const t=n/6,u=1-t;
    const p=mix2(a,b,t*t*(3-2*t));
    pts.push(add2(p,add2(mul2(d,t*u*u),mul2(e,-t*t*u))));ws.push(W[j]*u+W[j+1]*t)
  }
 }
 pts.push(P[3].slice(0,2));ws.push(W[3]);
 const left=[],right=[],v=[];
 for(let j=0;j<pts.length;j++){
  const m=pts[j],delta=toUnit(pts[Math.max(0,j-1)],pts[Math.min(pts.length-1,j+1)]);
  const n=left2(delta);v.push(n);left.push(pointM(m,n,ws[j]));right.push(pointM(m,n,-ws[j]))
 }
 function cap(j,rev){return Array.from({length:11},(_,k)=>pointM(pts[j],rot2(v[j],(k+1)*15+(rev?180:0)),ws[j]))}
 const loop=right.concat(cap(pts.length-1,true),left.reverse(),cap(0,false));
 const simplified=hfThin(loop,.26);
 return hfSkim(simplified,.24)
}
function haYawPose(t){
 const a=haYaw(t.v),m=t.between;
 return m?keepAngle(a,haYaw(m.v),m.p):a
}
function haOptic(v){return [[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[66,0],[-60,0],[43,-12],[-43,11],[43,-11],[-43,11],[20,-5],[-20,5],[20,-5],[-20,5]][v-1]}
function haLens(h){
 const t=h.t,m=t.between,raw=haOptic(t.v);
 const [pitch,roll]=m?mix2(raw,haOptic(m.v),m.p):raw;
 if(Math.abs(pitch)<.02)return;
 const theta=pitch*DEG,C=Math.cos(theta),S=Math.sin(theta),R=Math.abs(S),strength=hfRamp(0,66,Math.abs(pitch));
 const from=theta<0,palm=h.front,hand=h.hand,pl=palm?1:-1;
 const d=1-(from?.666:.758)*(1-C),wrist=HF_PIN;
 const size=1+(from?-.116:.104)*R;
 const rel=(p,r=1,k=1)=>{
   const u=p[0]-74,v=p[1]-22,z=p[2]||0;
   const face=1+R*(from?-.12:.105)*clamp2(v/74)*r;
   const dx=u*face;
   const dy=v*d-z*S*.78*r;
   const sway=roll*clamp2((v/72),0,1.56);
   const oy=roll*.164*u/32;
   return [74+dx+sway,22+dy-oy,v*S+z*C]
 };
 h.reach={pitch,roll,from,palm,S,R,strength,d,size,rel};
 const link=sub2(hand[4].screen[3],hand[0].screen[3]);
 for(const f of hand){
   const b=f.B,i=f.i,thumb=i===4,fwd=palm?1:-1;
   const special=(h.circle||0)*(i===0||thumb?1:0);
   const contact=(h.pinch||0)*(i===0||thumb?1:0);
   const open=hfRamp(.72,.18,b);
   const folded=hfRamp(.33,.9,b);
   const weight=1-.41*special-.45*contact;
   f.screen=f.screen.map((p,k)=>{
     const q=rel(p,weight,k);
     const knuckle=hfRamp(0,1.8,k);
     if(!thumb){
       q[1]+=R*(from?-1:1)*open*(k/3)*1.6;
       if(folded&&from&&!palm){
         q[1]+=folded*R*[0,12.4,16,19][k];
         q[0]=mix1(q[0],74+roll*.53,folded*R*[0,.04,.22,.46][k])
       }
       if(folded&&palm&&from)q[1]-=folded*R*[0,1.8,7.3,18.3][k];
       if(folded&&palm&&!from)q[1]+=folded*R*[0,10,12,12][k];
       if(folded&&!palm&&!from){
         q[1]+=folded*R*[0,.4,1.5,2.1][k];
         q[0]=mix1(q[0],rel(f.screen[1],1)[0],folded*R*[0,0,.81,.97][k])
       }
       if(palm&&!from&&b>.08&&b<.58&&!special&&!contact){
        const half=hfRamp(.08,.27,b)*hfRamp(.58,.42,b);
        q[1]+=R*half*[0,1.4,5.1,10][k];
        q[0]=mix1(q[0],rel(f.screen[0],1)[0],half*R*[0,0,.17,.48][k])
       }
       if(!from&&h.s<0)q[0]-=R*knuckle*.7;
       if(h.hip)q[0]-=R*(k/3)*pl*4.4*h.hip;
       if(!from&&!palm&&i===0&&(t.p==='1'||t.p==='2'||t.p==='Манит'))q[1]+=R*R*open*(k/3)*7.3;
       if(from)q[1]+=R*R*open*(k/3)*2.8;
     }else{
       q[1]+=folded*R*[0,1.6,4.4,6.1][k]*(from===palm?.12:1)*(1-special);
       if(from&&!palm){
        q[0]+=R*folded*[0,4.6,5.5,4.3][k];q[1]+=R*folded*[0,9,10,9][k]
       }
       if(!from&&palm)q[1]+=R*folded*[0,5.1,11,17.4][k];
       if(from&&palm){q[1]-=R*folded*[0,1,3.8,9.1][k];q[0]-=R*folded*[0,1,7.7,14][k]}
     }
     if(special){
       const anchored=(p[1]-65)*.38*(1-C);
       q[1]+=special*anchored;
     }
     if(contact)q[1]+=(p[1]-70)*.14*contact*(1-C);
     const span=Math.abs(q[0]-74);
     if(span>58)q[0]=74+Math.sign(q[0]-74)*(58+8*Math.tanh((span-58)/8));
     return q
   });
   f.w=f.w.map((x,k)=>x*(1+R*(from?-.101:.107)*[.43,.86,.92,1][k]));
 } 
 if(h.touch){
   const a=hand[0].screen,b=hand[4].screen;
   const gap=sub2(b[3],a[3]),target=mul2(rot2(link,-roll*.56),size);
   const shift=mul2(sub2(target,gap),h.touch);
   for(let k=1;k<=3;k++){
     const w=[0,.03,.30,1][k];
     for(let j=0;j<2;j++){
       a[k][j]-=.48*shift[j]*w;b[k][j]+=.52*shift[j]*w
     }
   }
 }
}
function haPalm(h){
 const R=h.reach,pt=h.hand.slice(0,4);
 const left=pt.slice().sort((a,b)=>a.screen[0][0]-b.screen[0][0])[0],right=pt.slice().sort((a,b)=>b.screen[0][0]-a.screen[0][0])[0];
 const a=left.screen[0],b=right.screen[0];
 const l=a[0]-left.w[0]-.23,r=b[0]+right.w[0]+.23;
 const x=(l+r)/2,y=hfMax(pt.map(f=>f.screen[0]))+3.45;
 const A='M 57 22 C 57 13.4 64.5 8 74 8 C 83.5 8 91 13.4 91 22';
 const u=R.rel([56,35,0]),v=R.rel([92,35,0]);
 const d=A+' C '+[v,[r+.2,22+(b[1]-22)*.53],[r,b[1]]].map(hfX).join(' ')+
  ' C '+[[r,b[1]+6],[x+10,y],[x,y]].map(hfX).join(' ')+
  ' C '+[[x-10,y],[l,a[1]+6],[l,a[1]]].map(hfX).join(' ')+
  ' C '+[[l-.2,22+(a[1]-22)*.53],u,[57,22]].map(hfX).join(' ')+' Z';
 return {d,l,r,edge:A}
}
function haDepth(h,palm,fingers,finger,emit,object){
 const R=h.reach,body='Ладонь',T=h.hand[4],B=h.avg,black=HF_INK,skin=HF_SKIN;
 const away=R.from,palmSide=h.front,punch=!palmSide&&!away;
 if(!palmSide)finger(T,true);
 const digits=fingers.slice().sort((a,b)=>Math.abs(a.depth-b.depth)>.55?a.depth-b.depth:b.i-a.i);
 for(const f of digits)finger(f);
 emit(body,'Запястье',palm.d);emit(body,'Край запястья',palm.edge,'',black,1.55);
 if(!h.front&&!h.hip&&!h.touch&&T.B>.25&&h.c<-.68){
   const p=T.screen[1],q=h.hand[0].screen[0],center=[q[0]-8.5,q[1]];
   const strength=1-hfRamp(40,65,R.pitch);
   if(strength>.03)emit(body,'Сбоку у большого пальца',hfRibbon([hfOff(center,2.3,-13),hfOff(center,.2,-6),hfOff(center,.25,.3),hfOff(center,1.1,5.2)],[0,1.52,1.86,.16].map(u=>u*strength)),black)
 }
 if(palmSide&&B<.52){
   const a=[[-18,56.5],[-10,51.2],[0,48.6],[7,48.8]].map(([x,y])=>R.rel([74+x,y,1]));
   emit(body,'Линия ладони',hfRibbon(a,[0,2.1,1.9,.05].map(z=>z*(1-hfRamp(.22,.54,B)))),black)
 }
 if(palmSide)object(false);
 for(const f of digits){
   if(f.i===0&&(h.touch>.5||h.invite>.5))continue;
   if(punch){
    const show=hfRamp(7,32,R.pitch)*hfRamp(.39,.66,f.B);
    if(show>.02){
      finger({...f,forced:true,show})
    }
   }else if(palmSide&&f.B>.36&&!h.offer){
    const show=hfRamp(12,-2,f.screen[3][1]-f.screen[1][1])*hfRamp(.32,.54,f.B);
    if(show>.015){
     const pts=f.screen.slice(1),wt=f.w.slice(1);const z=hfTube(pts,wt);
     finger({...f,forced:true,O:z,D:hfSmooth(z),y:hfMax(z),show})
    }
   }
 }
 if(palmSide)finger(T,true);
 if(!away&&R.pitch>27){
   const z=hfRamp(27,65,R.pitch);
   for(const f of digits){
      const o=f.screen[3],sh=hfRamp(.58,.14,f.B)*z;
      if(sh<.03||h.touch&&f.i===0)continue;
      if(o[1]<f.y-12)continue;
      const ar=hfRibbon([hfOff(o,-4.1,-3.7),hfOff(o,-1.7,-4.5),hfOff(o,1.2,-4.4),hfOff(o,4.5,-3.4)],[0,1.2,1.05,0].map(v=>v*sh));
      emit(f.name,'Сгиб у кончика',ar,black)
   }
 }
 if(away&&!palmSide&&Math.abs(R.pitch)>30){
   const p=R.rel([74,46,0]),k=hfRamp(30,60,-R.pitch);
   emit(body,'Складка у запястья',hfRibbon([hfOff(p,-12,1),hfOff(p,-3,-1.4),hfOff(p,3,-1.1),hfOff(p,10,.5)],[0,1.5,1.3,0].map(v=>v*k)),black)
 }
 object(true)
}