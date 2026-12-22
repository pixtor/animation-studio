function haShareTips(h,pinch,ring){
 const total=pinch+ring,u=ring/total,a=HF_GEST['Щепоть'],b=HF_GEST['Окей'];
 const trial=(ok)=>{
   const m=ok?b:a,t={...h.t,s:m[5]+h.t.s-mix1(a[5],b[5],u)};
   const hand=h.hand.map((f,i)=>({...f,w:f.w.slice(),screen:f.screen.map(z=>z.slice()),B:f.B+(m[i]-mix1(a[i],b[i],u))*.01}));
   const q={...h,t,hand};haOppose(q,ok,total);return q
 };
 const P=trial(false),O=trial(true);
 for(const f of h.hand){
   const pa=P.hand[f.i],pb=O.hand[f.i];
   f.w=f.w.map((x,i)=>mix1(pa.w[i],pb.w[i],u));
   f.screen=f.screen.map((v,i)=>v.map((x,k)=>mix1(pa.screen[i][k],pb.screen[i][k],u)));
   if(f.i===0||f.i===4)f.contact=mix1(pa.contact,pb.contact,u)
 }
 h.touch=mix1(P.touch,O.touch,u);h.pinch=(1-u)*h.touch;h.circle=u*h.touch
}