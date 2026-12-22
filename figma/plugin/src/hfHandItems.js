const HF_PROP_NAMES=['Без предмета','Гриф','Гантель','Кружка','Бутылка','Телефон','Трубка кальяна','Жетон'],HF_FORMS=['Ладонь','Гриф','Гриф','За ручку','Хват','Телефон','Гриф','Щепоть'];
function hfAllowed(k){
 if(!k||k===1||k===2||k===7)return Array.from({length:HF_VIEWS.length},(_,i)=>i+1);
 if(k===3)return [1,2,4,5];
 if(k===4||k===5||k===6)return [1,2,4,5,6,8];
 return [1,2,3,4,5,6,7,8]
}
function hfDorsal(t){return [1,2,8,9,10,11,12,15,16].includes(t.v)}
function hfNormal(t){if(t.prop===7)return 0;return hfDorsal(t)?90:-90}
function hfHeldChoice(type,v,side,keep={}){
 const q=hfBasePose(HF_FORMS[type],v,side);q.prop=type;q.guides=!!keep.guides;q.pin=!!keep.pin;
 if(type===6)q.b=[88,93,94,96,88];return hfClean(q)
}
function hfSpecialPose(h){
 const t=h.t,obj=t.prop,phone=obj===5,bottle=obj===4,mug=obj===3||t.p==='За ручку',pipe=obj===6;
 if(!phone&&!bottle&&!mug&&!pipe)return;
 const pl=h.front,pm=h.c>0?1:-1;
 if(h.side)return;
 for(const f of h.hand){
  const i=f.i,S=f.screen,b=f.B;
  const fixed=HF_GEST[HF_FORMS[obj]]||HF_GEST[t.p]||HF_GEST['Ладонь'];
  const w=Math.min(1,hfRamp(0,.96,b/Math.max(.43,fixed[i]*.01)));
  if(i<4){
   if(phone||bottle){
    const d=phone?103:98.4;
    const tX=([95.6,80.8,65.6,51.25][i]-74)*(pl?.974:.993)*pm+74+h.s*4;
    const fwd=phone?[11.1,14.4,12.7,7.8]:[15,18,16,11.3];
    for(let k=1;k<4;k++){
     let rot=(t.a[i]||0)*(k*.27),adj=0;
     for(let q=0;q<k;q++)adj+=t.j[i][q]*(k-q)*.105;
     const x=tX+rot+pm*([0,.4,.6,-1][k]+(h.s*1.1*(k-2)));
     const y=d+[0,-7.3,-4,-fwd[i]+1.5][k]-adj;
     S[k][0]=mix1(S[k][0],x,w*.95);
     S[k][1]=mix1(S[k][1],y,w);
    }
   }else if(mug||pipe){
    for(let k=1;k<4;k++){
     S[k][1]-=w*(i*1.1+[0,1.2,1.1,1.3][k]);
     if(mug)S[k][0]-=w*pm*(k===1?.4:1.55)
    }
   }
   continue
  }
  if(phone&&pl){
   const ps=[[87,39],[94,48],[88,62],[76.5,73.4]].map((p,k)=>[p[0]+h.s*(k+1)*1.76,p[1]]);
   for(let j=1;j<=3;j++){const a=t.j[4][j-1]-(j===1?t.a[4]:0);
    for(let k=j;k<=3;k++)ps[k]=add2(ps[j-1],rot2(sub2(ps[k],ps[j-1]),a))}
   for(let k=0;k<4;k++){S[k][0]=mix1(S[k][0],ps[k][0],w);S[k][1]=mix1(S[k][1],ps[k][1],w)}
   continue
  }
  const pad=phone?[[4,2],[5,0],[12,-13],[9,-24]]:bottle?[[3,2],[6,-1],[9,-8],[4,-9]]:mug?[[2,2],[2,4],[12,4],[13,1.7]]:[[4,2],[1,1],[1.4,.4],[0,-3]];
  for(let k=0;k<4;k++){
   S[k][0]+=pm*w*pad[k][0];S[k][1]+=w*pad[k][1];
   if(mug&&h.c<0){
    S[k][0]+=w*[0,1.3,1.5,8][k]+w*(-h.s)*[0,6,9,10][k];
    S[k][1]+=w*[0,-.8,-1.8,-2][k]
   }
  }
 }
}
function hfPairAngle(t){if(t.prop===7)return 0;return hfNormal(t)*(t.side==='Левая'?1:-1)}