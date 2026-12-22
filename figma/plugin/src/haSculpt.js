const HA_STYLES=['На поясе','Щепоть','Окей','Предлагает','Манит','За ручку','Телефон','Позвони'];
function haReadMix(q,t){
 if(Array.isArray(t.style)&&t.style.length===HA_STYLES.length)q.style=t.style.map(x=>hfQ(x,1));
 if(t.between&&typeof t.between==='object'){
  const v=hfQ(t.between.v,18,t.v,1),p=hfQ(t.between.p,1);
  if(p>0&&p<1&&Number.isInteger(v))q.between={v,p};
 }
}
function haAmount(q,k){return q.style?q.style[k]:Number(q.p===HA_STYLES[k])}
function haMix(c,a,b,f){
 if(f<=0||f>=1)return;
 if(a.p!==b.p||a.style||b.style)c.style=HA_STYLES.map((n,k)=>mix1(haAmount(a,k),haAmount(b,k),f));
 if(a.v!==b.v&&!a.prop&&!b.prop&&a.side===b.side&&haGroup(a.v)===haGroup(b.v)&&Math.max(a.v,b.v)>8)c.between={v:f<.5?b.v:a.v,p:f<.5?f:1-f}
}
function haPropView(v,k){
 const a=hfAllowed(k);
 const other=[1,2,4,4,5,6,6,8,1,1,2,8,4,6,1,1,5,5][v-1];
 if(a.includes(other))return other;
 return haGroup(v)===0?1:5
}
function haGroup(v){return [1,2,8,9,10,11,12,15,16].includes(v)?0:[4,5,6,13,14,17,18].includes(v)?1:v}
function haYaw(v){return [180,-143,-90,-37,0,37,90,143,180,180,-164,164,-16,16,-172,172,-8,8][v-1]}
function haAim(f,q,raw,weight,factor=1){
 const j=q.j[f.i],M=q.v===3?-1:q.v===7?1:haGroup(q.v)?1:-1;
 const P=raw.map(p=>p.slice());
 for(let a=1;a<4;a++){
  const theta=M*((a===1?-q.a[f.i]:0)+j[a-1]*factor);
  for(let b=a;b<=3;b++)P[b]=add2(P[a-1],rot2(sub2(P[b],P[a-1]),theta))
 }
 for(let a=0;a<4;a++){
  const v=f.screen[a],u=P[a];
  v[0]=mix1(v[0],u[0],weight);v[1]=mix1(v[1],u[1],weight);
  if(raw[a].length>2)v[2]=mix1(v[2],raw[a][2],weight)
 }
}
function haOppose(h,ok,w){
 const t=h.t,pr=h.side,r=h.front,v=t.v;
 const near=v===3||v===2||v===4,dir=v===3?-1:v===7?1:r?1:-1;
 const front=r||v===3;
 const model=HF_GEST[ok?'Окей':'Щепоть'];
 const skew=h.l*(near?-1:1),l=h.l;
 const index=h.hand[0],thumb=h.hand[4];
 const weight=(f)=>w*(1-hfRamp(.095,.52,Math.abs(f.B-model[f.i]*.01)));
 const turn=ok?.88:.81,pt=(x,y,z)=>[74+dir*x,y,z*(r?1:-1)];
 const shift=ok?(pr?-6:skew*6.6):(pr?-10:skew*12.7);
 const d=ok?(pr?.99:1-.062*l):(pr?1.14:1+.16*l);
 const ip=ok?[pt(18.5+shift*.5,65,1),pt(18.5+shift,86,6),pt(20+15.5*d+shift,98,12),pt(21+29*d+shift,92.8,12)]:
  [pt(20+shift*.4,64,1),pt(18+shift*.68,84,9),pt(20+shift*.78,97,16),pt(26+shift,104,23)];
 const tp=ok?[pt(12,40,2),pt(35+shift*.6,53,10),pt(21+32*d+shift,65,15),pt(21+33*d+shift,84.8,17)]:
  [pt(12,40,2),pt(28+shift*.46,59,15),pt(37+shift*.74,80,24),pt(35+shift,99,29)];
 if(!ok&&v===4){
  for(let k=1;k<4;k++){
   ip[k][0]-=k*2.7;tp[k][0]-=k*3.1
  }
 }
 if(!ok&&v===7){for(let k=1;k<=3;k++){ip[k][0]+=k*4.8;tp[k][0]+=k*4.1}}
 for(const f of [index,thumb]){
   const W=weight(f),delta=f.B-model[f.i]*.01;
   const scale=f.i===4?1:-1;
   let a=f.i===4?tp:ip;
   let z=dir*(t.s-model[5])*.092,sz=dir*delta*42;
   for(let i=1;i<4;i++){a[i][0]+=(z*scale-sz)*i/3;a[i][1]-=delta*i*10}
   haAim(f,t,a,W,turn);f.contact=W;
   f.w=f.w.map((a,j)=>a*(1-W*(f.i===4?[0,.04,.05,.05]:[0,.01,0,0])[j]))
 }
 if(ok){
   for(const f of h.hand.slice(1,4)){
     const a=f.i,angle=[0,-10,-14,-13][a]*dir*w*hfRamp(0,40,t.s);
     for(const p of f.screen.slice(1)){
       const q=add2(f.screen[0],rot2(sub2(p,f.screen[0]),-angle));
       p[0]=q[0];p[1]=q[1]
     }
   }
 }
 h.touch=Math.max(h.touch||0,Math.min(index.contact,thumb.contact));
 if(ok)h.circle=h.touch;else h.pinch=h.touch
}
function haHip(h,w){
 const t=h.t,sg=h.c>0?1:-1;
 for(const f of h.hand){
  const i=f.i,m=HF_GEST['На поясе'][i]*.01,side=h.side;
  const rate=w*(1-hfRamp(.11,.72,Math.abs(m-f.B)));
  for(let k=0;k<4;k++){
    const p=f.screen[k];
    if(i===4){
      const size=[13,19,17,12][k];
      const q=hfProject(h,[size, [40.5,53,60,67][k],[3,9,15,19][k]]);
      p[0]=mix1(p[0],q[0]+t.a[4]*k*.18+t.j[4].slice(0,k).reduce((a,b)=>a+b,0)*.11,rate);
      p[1]=mix1(p[1],q[1]+(m-f.B)*k*10,rate);
      continue
    }
    const a=rate*(1-h.l*.68);
    const x=(7.1+[0,1.6,2.1,1.3][i])+[0,9.5,14.4,15.3][k];
    const y=[0,-2.5,-4.8,-6.8][k]+(i-1)*1.5;
    p[0]+=a*sg*x;
    p[1]+=a*y;
    if(side)p[0]+=rate*h.s*[0,.4,4.6,9.3][k]
  }
 }
 h.hip=w
}
function haOffer(h,w){
 const t=h.t;
 for(const f of h.hand){
  const i=f.i,rate=w*(1-hfRamp(.08,.58,Math.abs(HF_GEST['Предлагает'][i]*.01-f.B)));
  for(let k=1;k<4;k++){
    const p=f.screen[k];
    if(i===4){
       p[0]+=h.s*[0,1.5,6,8][k]*rate;p[1]-=[0,1,4,8][k]*rate;continue
    }
    p[0]+=h.s*[0,-1.2,0,h.side?4.7:-9][k]*rate;
    p[1]-=[0,.6,1.7,1.6][k]*rate;
    p[2]+=h.c*[0,-1,1,4][k]*rate
  }
 }
 h.offer=w
}
function haBeckon(h,w){
 const t=h.t,f=h.hand[0],v=t.v;
 const rate=w*(1-hfRamp(.09,.45,Math.abs(.42-f.B)));
 if(rate<.001)return;
 const s=h.s,dx=s<0?-1:1;
 if(Math.abs(s)<.35){
  for(let k=1;k<=3;k++){f.screen[k][1]+=rate*[0,4.2,5.3,1.4][k];f.screen[k][0]+=dx*rate*[0,-.8,0,-1][k]}
 }else{
   const root=f.screen[0],L=18.3*Math.abs(s)+2;
   const a=[[root[0],root[1]],[root[0]+dx*3,92.4],[root[0]+dx*L,100.3],[root[0]+dx*(L+9.4),84.8]];
   haAim(f,t,a,rate,.83)
 }
 h.invite=rate
}
function haSculpt(h){
 const t=h.t,A=HA_STYLES.map((k,i)=>haAmount(t,i));
 if(t.p==='Лайк'||t.p==='Позвони'){
   const f=h.hand[4],m=1-hfRamp(.07,.55,f.B);
   if(h.side||h.l>.58){
    for(let k=1;k<=3;k++){
      const p=f.screen[k];
      const adjust=Math.max(0,Math.abs(h.s)-.45)*m;
      p[0]+=h.s*(k*(h.side?9:4))*adjust;
      p[1]+=(h.side?k*2.35:0)*m
    }
   }
 }
 if(A[0])haHip(h,A[0]);
 if(A[1]&&A[2])haShareTips(h,A[1],A[2]);
 else if(A[1])haOppose(h,false,A[1]);
 else if(A[2])haOppose(h,true,A[2]);
 if(A[3]){haOffer(h,A[3]);haTray(h,A[3])}
 if(A[4])haBeckon(h,A[4]);
 if(A[5]&&!h.side&&!t.prop){haHandle(h,A[5])}
 if(A[5]&&h.side){const p=h.t.p;h.t.p='Гриф';hfProfileGrip(h);h.t.p=p}
 if(A[6])haPortrait(h,t,A[6]);
 if(A[7])haCall(h,A[7]);
 if(t.v>8||t.between)haLens(h);
 for(const f of h.hand)for(const p of f.screen){
   const z=p[0]-74,a=Math.abs(z);
   if(a>55)p[0]=74+Math.sign(z)*(55+7.5*Math.tanh((a-55)/7.5))
 }
 for(const f of h.hand)f.depth=f.screen.reduce((a,p)=>a+p[2],0)/4
}
function haHandle(h,w){
 const f=h.hand[4],t=h.t;
 const rate=w*(1-hfRamp(.07,.55,Math.abs(.76-f.B)));
 if(!h.front){
    const s=h.s;
    const a= s<0?[[63,40],[44,47.4],[29,60.2],[25,77.4]]:[[62,42],[45,55],[39,73],[38+10*s,87-8*s]];
    haAim(f,t,a,rate,.72);h.handle=rate
 }
}
