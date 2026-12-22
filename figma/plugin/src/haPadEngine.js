const HA_PALMS={
 2:[
 [[61,44],[57,57],[54,72],[51,82]],
 [[68,49],[65,69],[62.5,85],[60,99]],
 [[75,50],[74.9,68],[73.7,83],[71.7,95]],
 [[82,48],[82,61],[81.9,69.8],[81.5,74.9]],
 [[62,19],[53,29],[48,44],[44,56]]
 ],
 3:[
 [[67,55],[64,75],[61.5,95],[58,110]],
 [[59.3,54],[56.7,79],[53.5,98],[51,112]],
 [[54,51],[51.8,72],[50.7,88],[50,99]],
 [[64.2,47],[62,63],[60.1,74],[58.5,85]],
 [[56,16],[53,25],[52.4,34],[51.5,43]]
 ],
 7:[
 [[81,54],[86,76],[89,97],[91,110]],
 [[87,55],[91.3,80],[94.8,99],[97.4,112]],
 [[93,51],[96,74],[97,88],[98.4,101]],
 [[97,47],[98,60],[98.5,70],[99,78]],
 [[84,19],[79,31],[79,46],[79.5,57]]
 ],
 8:[
 [[81,48],[83,67],[86,84],[88,98.8]],
 [[86.5,50],[92,73],[96,90],[98,102.4]],
 [[92,47],[98,63],[102,75],[105.2,84]],
 [[97.5,38],[101,45],[104.2,52],[107,60]],
 [[78,32],[77,48],[74.4,64],[74.5,77]]
 ]
};
function haCanRest(t){return !!(t&&!t.prop&&t.p==='Ладонь'&&HA_PALMS[t.v])}
function haFloor(t){
 const a=hfClean(t);
 if(haCanRest(a))a.flat=true;
 return a
}
function haPadTouch(t,reflect){
 const o={2:[64.5,53],3:[47,70],7:[101,70],8:[87,55]}[t.v];
 if(!o)return HF_PIN.slice();
 return [reflect&&t.side==='Правая'?148-o[0]:o[0],o[1]]
}
function haFootprint(h){
 const t=h.t,template=HA_PALMS[t.v],link=[],side=t.v===3||t.v===7,sign=t.v>5?1:-1;
 for(const f of h.hand){
  const i=f.i,base=template[i],P=[base[0].slice()],B=f.B;
  const delta=[0,0,0];
  const splay=[-5,0,5,11,-14][i]*(t.s-6)/94;
  const swing=side?.28:.65;
  let shift=0;
  for(let k=1;k<=3;k++){
    const move=t.j[i][k-1];
    const da=(k===1?(t.a[i]*swing+splay*(side?.25:1)):0)-sign*move*(side?.23:.39);
    shift+=da;
    delta[k-1]=da;
    const turn=(.87+.13*Math.cos(B*1.50))*clamp2(1-B*[0,.035,.23,.49][k]-.001*Math.max(0,move),.35,1);
    const bone=rot2(mul2(sub2(base[k],base[k-1]),turn),shift);
    const push=sign*(side?-1:1)*(.35+k*.34)*B;
    const point=add2(P[k-1],bone);point[0]+=push;P.push(point)
  }
  for(let j=0;j<4;j++)link.push([base[j],sub2(P[j],base[j]),i,j]);
  f.screen=P.map(p=>[p[0],p[1],0]);f.angs=delta;f.name=HF_NAMES[i];
 }
 function sample(x,y){
  if(y<18)return [x,y];
  let X=0,Y=0,U=0;
  for(const [a,d,i,j] of link){
    const R=(x-a[0])*(x-a[0])+(y-a[1])*(y-a[1]),w=1/((R+12)*(R+12));
    U+=w;X+=d[0]*w;Y+=d[1]*w
  }
  const lock=hfRamp(18,42,y);
  const u=side&&t.v===3&&x<=47.1||side&&t.v===7&&x>=100.8?0:1;
  return [x+lock*u*X/U,y+lock*Y/U]
 }
 const path=d=>d.replace(/(-?[0-9.]+) (-?[0-9.]+)/g,(_,x,y)=>sample(+x,+y).map(hfF).join(' '));
 const stack=HA_PAD[t.v].map(([n,d,f,s,w],i)=>({g:i<2||n==='Контур'?'Ладонь':'Сгибы на опоре',n,d:path(d),f,s,w,hook:false}));
 return {h,stack}
}