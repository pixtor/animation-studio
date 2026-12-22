function haPortrait(h,t,w){
 if(w<.001||t.prop)return;
 if(h.side){haEdgePhone(h,t,w);return}
 const face=h.front;
 if(!face){const [pitch]=t.between?mix2(haOptic(t.v),haOptic(t.between.v),t.between.p):haOptic(t.v);w*=1-.76*hfRamp(12,56,pitch)}
 const probe=face?
 [
 [[77,79],[50,93],[47,96],[57,93]],
 [[69,73],[46,79],[43,82],[57,78]],
 [[62,61],[44,64],[42,66],[55,64]],
 [[56,49],[42,51],[42,50],[53,50]],
 [[86,39],[100,52],[98,67],[89,74]]
 ]:[
 [[64,83],[96.5,89],[86,98],[70.7,103]],
 [[71.4,70],[99,79],[99,84],[83,90]],
 [[79,59],[101,65],[103,75],[91,76]],
 [[87,50],[100,54],[101,61],[94,62]],
 [[61,40],[50,49],[42,60],[37.5,74]]
 ];
 for(const f of h.hand){
  const i=f.i,base=HF_GEST['Телефон'][i]*.01,delta=f.B-base;
  const rate=w*(1-hfRamp(.095,.54,Math.abs(delta)));
  const xCompression=1-h.l*.22;
  const angle=h.s*9;
  const pos=probe[i].map(([x,y],j)=>{
   const d=(i===4?1:-1)*delta;
   const shift=j*(i===4?-1:1)*.056*t.s;
   return [74+(x-74)*xCompression+angle+shift+d*j*15,y-delta*j*9.5+angle*(i-2)*.072]
  });
  haAim(f,t,pos,rate,.85);
  if(i<4)f.w=f.w.map((x,j)=>x*(1+rate*([.043,.036,.05,.1][j])));
 }
 h.portrait=w*(1-hfRamp(.095,.5,Math.abs(h.avg-.565)))
}
function haCall(h,w){
 const t=h.t;
 if(w<.001||h.side||t.prop)return;
 const sign=h.c>0?1:-1;
 for(const i of [3,4]){
   const f=h.hand[i],weight=w*(1-hfRamp(.09,.49,f.B));
   const a=(i===4?[[12,40],[29,50.7],[42,64],[53.5,79]]:[[-22.4,61.6],[-34,74],[-46,83],[-53.5,91]]);
   const P=a.map(([x,y],k)=>[74+sign*(x*(1-h.l*.38)+k*(t.s-88)*(i===3?-1:1)*.102)+h.s*k*4.2,y-k*f.B*9.3]);
   haAim(f,t,P,weight,1)
 }
}
function haTray(h,w){
 if(!h.side||!w)return;
 const t=h.t,dir=h.s;
 const targets=[
  [[79,65],[79.6,87],[84,101],[90,113]],
  [[74,67],[73.6,92],[77,109],[84.7,122]],
  [[69,65],[68.5,89],[72.4,105],[81.3,116.8]],
  [[62,61],[62.5,80],[66.1,94],[73.5,104]],
  [[74,42],[86,50],[94.7,62.2],[101,73]]
 ];
 for(const f of h.hand){
   const i=f.i,d=f.B-HF_GEST['Предлагает'][i]*.01,rate=w*(1-hfRamp(.095,.6,Math.abs(d)));
   const a=targets[i].map(([x,y],k)=>[74+(x-74)*dir+dir*d*k*13+(1.4-i)*k*(t.s-12)*.024,y-d*k*6]);
   haAim(f,t,a,rate,.92)
 }
}
function haEdgePhone(h,t,w){
 const dir=h.s;
 const fwd=[
  [[77,77],[85,95],[93,103],[99,98]],
  [[78,71],[87,84],[97,88],[101,83]],
  [[76,61],[85,70],[95,75],[100,70]],
  [[75,52],[87,57],[94,60],[96,57]],
  [[75,42],[87,54],[96,73],[94,88]]
 ];
 for(const f of h.hand){
   const i=f.i,d=f.B-HF_GEST['Телефон'][i]*.01,rate=w*(1-hfRamp(.095,.58,Math.abs(d)));
   const a=fwd[i].map(([x,y],k)=>[74+(x-74)*dir+dir*d*k*11+(1.4-i)*k*(t.s-2)*.025,y-d*k*6]);
   haAim(f,t,a,rate,.85)
 }
}
function haPortraitFolds(h,emit){
 const m=h.portrait;
 for(let j=0;j<3;j++){
   const a=h.hand[j].screen,b=h.hand[j+1].screen,x=Math.min(a[1][0],b[1][0])+4.55,y=(a[1][1]+b[1][1])*.5;
   const d=(j===0?21:17)*(1-h.l*.22);
   const p=[[x,y],[x-d*.16,y-1.6],[x-d*.55,y-3.1],[x-d*.88,y-4.1],[x-d,y-4.3]];
   emit(HF_NAMES[j],'Сгиб у пальца',hfRibbon(p,[1.5,2.1,1.9,1.15,.03].map(v=>v*m)),HF_INK)
 }
}