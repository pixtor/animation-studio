function hfSocket(t,reflect=false){
 if(t.prop>7&&typeof uniPropSocket==='function')return uniPropSocket(t,reflect);
 if(t.flat&&haCanRest(t))return haPadTouch(t,reflect);
 if(t.prop===7||t.p==='Щепоть'){
  const pos=haTokenPoint(hfSkeleton(t));if(reflect&&t.side==='Правая')pos[0]=148-pos[0];return pos
 }
 const u=t.v===3?-11:t.v===7?11:0;
 const y=(t.prop===1||t.prop===2||t.p==='Гриф')?haBarY(t):[65,65,65,65,71,74,63][t.prop]||65;
 return [74+(reflect&&t.side==='Правая'?-u:u),y]
}
const HF_NAMES=['Указательный','Средний','Безымянный','Мизинец','Большой'],HF_VIEWS=["01 · Тыльная сторона","02 · Тыл ¾ · большой палец","03 · Профиль · большой палец","04 · Ладонь ¾ · большой палец","05 · Ладонь","06 · Ладонь ¾ · мизинец","07 · Профиль · мизинец","08 · Тыл ¾ · мизинец","09 · К нам","10 · От нас","11 · К нам ¾ · тыл","12 · От нас ¾ · тыл","13 · К нам ¾ · ладонь","14 · От нас ¾ · ладонь","15 · Чуть к нам · тыл","16 · Чуть от нас · тыл","17 · Чуть к нам · ладонь","18 · Чуть от нас · ладонь"],HF_SKIN='#A76540',HF_INK='#110D0D',HF_DARK='#905336',HF_DEEP='#79452F',HF_PIN=[74,22];
const HF_GEST={
 'Ладонь':[0,0,0,0,0,6],
 'Свободная кисть':[24,27,30,31,34,8],
 'Полукулак':[51,55,57,58,57,2],
 'Кулак':[96,99,100,98,100,0],
 'За ручку':[79,87,91,93,76,0],
 'Телефон':[52,56,58,60,45,2],
 'Гриф':[80,83,84,86,79,0],
 'Хват':[64,68,70,72,72,2],
 '5':[0,0,0,0,0,88],
 'Лайк':[96,99,100,99,0,100],
 '1':[0,99,100,98,95,5],
 '2':[0,0,98,96,98,56],
 '3':[0,0,2,99,96,43],
 '4':[0,0,1,1,95,30],
 'Позвони':[98,100,99,1,0,88],
 'Манит':[42,98,100,97,96,7],
 'На поясе':[11,13,16,19,80,40],
 'Щепоть':[31,84,89,93,42,6],
 'Окей':[41,3,7,10,26,93],
 'Предлагает':[28,33,35,39,13,12]
};
const HA_GESTURES=["Ладонь","Свободная кисть","Полукулак","Кулак","Лайк","Гриф","Хват","За ручку","Телефон","На поясе","Щепоть","Окей","Предлагает","Манит","Позвони","1","2","3","4","5"];
function hfF(a){return Math.round(a*100)/100}
function hfN(x,d=0){return typeof x==='number'&&isFinite(x)?x:d}
function hfQ(x,max=100,d=0,min=0){return clamp2(hfN(x,d),min,max)}
function hfRamp(a,b,t){const p=clamp2((t-a)/(b-a));return p*p*(3-2*p)}
function hfBasePose(p='Свободная кисть',v=5,side='Левая'){
 const raw=HF_GEST[p]||HF_GEST['Свободная кисть'];return {p:HF_GEST[p]?p:'Свободная кисть',v,side,b:raw.slice(0,5),s:raw[5],a:[0,0,0,0,p==='Лайк'?18:p==='Позвони'?9:0],j:Array.from({length:5},()=>[0,0,0]),guides:false,prop:0}
}
function hfClean(t={}){
 const q=hfBasePose(t.p,Math.round(hfQ(t.v,HF_VIEWS.length,5,1)),t.side==='Правая'?'Правая':'Левая');
 q.s=hfQ(t.s,100,q.s);q.b=q.b.map((x,i)=>hfQ(t.b&&t.b[i],100,x));q.a=q.a.map((x,i)=>hfQ(t.a&&t.a[i],24,x,-24));q.j=q.j.map((row,i)=>row.map((x,k)=>hfQ(t.j&&t.j[i]&&t.j[i][k],54,0,-54)));
 haReadMix(q,t);q.pin=!!t.pin;q.guides=!!t.guides;q.prop=Math.round(hfQ(t.prop,7));if(q.prop&&!hfAllowed(q.prop).includes(q.v))q.v=haPropView(q.v,q.prop);if(t.flat&&haCanRest(q))q.flat=true;return q
}
function hfBlend(A,B,f){
 const a=hfClean(A),b=hfClean(B),c=hfClean(f<.5?a:b);
 c.b=a.b.map((x,i)=>mix1(x,b.b[i],f));c.a=a.a.map((x,i)=>mix1(x,b.a[i],f));c.j=a.j.map((z,i)=>z.map((x,k)=>mix1(x,b.j[i][k],f)));c.s=mix1(a.s,b.s,f);haMix(c,a,b,f);
 return c
}
function hfCurve(keys,t){
 let i=1;while(i<keys.length-1&&keys[i][0]<t)i++;
 const a=keys[i-1],b=keys[i],f=clamp2((t-a[0])/(b[0]-a[0]));
 return a.slice(1).map((u,k)=>mix1(u,b[k+1],f))
}
function hfProject(h,p){return [74+p[0]*h.c+p[2]*h.s,p[1],p[2]*h.c-p[0]*h.s]}
function hfCorr(c,s,i,k){
 return c>0?(s<0?[[0,2,7,5],[-3,0,6,3],[-4,0,6,3],[-5,1,5,3]]:[[-2,-1,-5,-3],[-3,-3,-5,-5],[-4,-4,-5,-5],[-4,-3,-5,-5]])[i][k]:(s<0?[-6,1,5,6]:[6,-1,-5,-6])[k]
}
function hfSkeleton(t0){
 const t=hfClean(t0),yaw=haYawPose(t)*DEG,c=Math.cos(yaw),s=Math.sin(yaw);
 const h={t,c,s,l:Math.abs(s),front:c>0.01,side:Math.abs(c)<.01,hand:[],yaw};
 const bases=[[21.55,65,0],[6.7,66.8,.4],[-8.75,65.3,1.3],[-22.4,61.6,3.8]];
 const lens=[[22.25,15,12],[25.4,18,14.4],[24.3,16.3,11.8],[19.4,13.4,10.6]];
 for(let i=0;i<4;i++){
  const B=t.b[i]*.01,j=t.j[i],A=hfCurve([[0,0,0,0],[.28,13,35,15],[.55,31,69,35],[.82,47,83,46],[1,55,90,54]],B);
  const angs=A.map((z,k)=>hfQ(z+j[k],[87,112,86][k],0,[-9,0,-12][k]));
  let base=bases[i].slice(),ps=[base],ph=0;
  base[0]+=([.6,.25,-.2,-.8][i]*B);
  let lateral=([2,0,-.8,-1][i]+t.s*.01*[18,3,-12,-29][i])*(1-.98*B)+t.a[i]+[2,2,3,5][i]*Math.sin(B*3.14);
  lateral*=DEG;
  for(let k=0;k<3;k++){
   ph+=angs[k]*DEG;
   const L=lens[i][k],x=ps[k][0]+L*Math.cos(ph)*Math.sin(lateral),y=ps[k][1]+L*Math.cos(ph)*Math.cos(lateral),z=ps[k][2]+L*Math.sin(ph);
   ps.push([x,y,z])
  }
  const screen=ps.map((m,k)=>{
   const p=m.slice(),F=hfRamp(.26,.97,B),D=hfRamp(.2,1,h.l);
   const shift=([5.2,1.3,-1.7,-6.7][i]-bases[i][2])*(1-.65*B);
   p[2]+=D*shift-D*F*(13+2*B);
   p[1]+=F*[.3,1.0,2.4,9][k]+D*B*[0,1.5,1.5,1][k];
   if(k>0)p[2]-=Math.max(0,p[2]-base[2])*(.07*B+.04*D);
   let v=hfProject(h,p);
   if(h.side){
    const shift=[[2,14,9,6],[-4,5,4,0],[-8,-5,-4,-1],[-13,-14,-9,-10]][i][k];
    v[0]-=s*shift*F;
    v[1]+=[[0,-2.8,.4,-1],[0,-3.3,1,.6],[0,-2.1,1,1],[0,-.7,.3,1]][i][k]*F
   }else if(h.l>.2){
    const V=hfRamp(.18,.95,B),a=hfCorr(h.c,h.s,i,k);
    v[0]+=a*V
   }
   return v
  }),R=[8.15,8.48,7.86,7.06][i],w=[R+.56,R+.09+.92*B,R-.27+.67*B,R-1.15+.68*B];
  h.hand.push({i,ps,screen,w,B,angs,depth:screen.reduce((x,k)=>x+k[2],0)/4});
 }
 const i=4,B=t.b[i]*.01,j=t.j[i],S=t.s*.01;
 const P=[[12.3,40.5,1.8],hfCurve([[0,26,52,7],[.32,25.9,53,10],[.55,25,54.3,14],[.8,25.7,51,17],[1,24.3,50.7,19]],B),hfCurve([[0,38.2,65,14],[.32,30.2,71.5,17],[.55,22,70,25],[.8,17.1,56.5,30],[1,15,55,31]],B),hfCurve([[0,48.6,78,21],[.32,30.8,87.6,23],[.55,13.2,81,31],[.8,7.2,65.1,39],[1,-.8,58.4,36]],B)];
 for(let k=1;k<=3;k++){
  const root=P[k-1],a=(j[k-1]-(k===1?(S*23*(1-B)+t.a[i]):0));
  for(let o=k;o<=3;o++){const v=add2(root,rot2(sub2(P[o],root),a));P[o][0]=v[0];P[o][1]=v[1]}
 }
 const screen=P.map((p,k)=>{const a=p.slice();if(h.c<-.1&&!h.side){a[0]+=B*[0,1.2,9,12][k];a[1]+=B*[0,4.6,6.1,3.8][k]}a[2]-=h.l*B*[0,3.8,11,16.3][k];a[1]+=h.l*B*[0,.4,2.3,3][k];if(h.side){a[2]+=B*[6.7,1,-1.7,-.3][k];a[1]-=B*[0,3.6,.7,.5][k]}return hfProject(h,a)}),w=[11.8,10.9+.3*B,8.35+B,7.2+2*B];
 h.hand.push({i,B,w,screen,ps:P,depth:screen[2][2],angs:j.slice()});h.avg=h.hand.slice(0,4).reduce((a,r)=>a+r.B,0)/4;
 hfProfileGrip(h);hfSpecialPose(h);haSculpt(h);return h
}