function uniHandLayer(k,part){
 if(part.handPart)return part.handPart===k;
 return part.key==='hand'+k||['Hand','Mobile','MobileBase','Thumb','Cup','Fingers','Steam'].some(x=>part.key===k+x)
}
function uniHandWatch(rec,d,st,original){
 const {id,k,t}=st;
 if(id==='em'||k!=='la'||id==='iv')return original;
 const v=t.v,under=!hfDorsal(t),arc=v===2||v===8||v===11||v===12;
 const mirror=[7,8,12,16].includes(v)?-1:1;
 const arm=d.sol.limbs[k];
 const V={back:under,oblique:arc,edge:!under&&!arc},A={screen:mirror,left:true};
 const b={w:arm.w,b:toUnit(arm.e,arm.w)};
 if(id==='ak')return akDial(V,A,k,b,under?'open':'free');
 if(id==='tm')return original // tmrDial уже учитывает ракурс кисти
 if(id==='kr')return tmDial(V,A,k,b,under?'open':'free');
 if(id==='il'){
   const watch=ilWatch(V,A,k,b,under?'open':'free');
   if(under)watch.paths=watch.paths.filter(p=>p.name!=='Циферблат'&&p.name!=='Свет на стекле');
   return watch
 }
 let next;
 if(id==='vl')next=vlWatch(under?4:arc?1:2,arm,uniHandName(rec,k));
 if(id==='an'||id==='aa'){
   const local=anWatch({mode:under?3:arc?0:1},k,under,{hands:{la:under?'open':'free'}});
   next=anPlace([local],anAt(arm.w,ang(b.b)-90,[0,0]))[0]
 }
 if(!next)return original;
 if(mirror<0){
   const axis=spinM([0,0],ang(b.b)-90,b.w);
   const reflection=relMatrix(relMatrix(axis,[[-1,0,0],[0,1,0]]),wrapInv(axis));
   return {...next,paths:next.paths.map(p=>uniHandPath(p,reflection))}
 }
 return next
}
function uniHandBridge(st,arm){
 const {id,k,wrist,c}=st;
 if(st.custom||st.t.flat||!['il','tm','kr','ak','an','aa'].includes(id))return null;
 const theta=Math.abs(normalizeDeg(ang(sub2(arm.w,arm.e))-90-arm.thetaEnd));
 if(theta<(id==='il'?78:id==='tm'||id==='kr'||id==='ak'?22:14))return null;
 // Небольшой округлый сустав за кистью. При сгибе внутреннюю часть
 // перекрывает предплечье, внешнюю защищает обводка со стороны мизинца.
 const r=c.wrist-.2;
 const path={name:'Край запястья',d:hfDisk(wrist,r),fill:c.skin,stroke:c.ink,w:c.line};
 return {key:k+'WristJoin',name:'Сгиб запястья',paths:[path]}
}
function uniHandInfo(st){
 const {t,mat,m,wrist,socket,fingers}=st;
 return {q:t,mat,art:m,wrist,socket,fingers,custom:st.custom||'',prop:t.prop}
}
// Порядок исходных слоёв важен. У Эмиля манжета и часы называются
// la-cuff и la-watch, у остальных актёров используются имена laCuff и laWatch.
function uniHandAccessory(k,key){
 return key===k+'Cuff'||key===k+'-cuff'||
   (k==='la'?['watch','laWatch','la-watch'].includes(key):key==='chain')
}
function uniHands(rec,dress,assets){
 if(!rec?.u||!dress?.parts||dress.handsReady)return dress;
 const parts=[],pins={...dress.pins},mat={...dress.mat},states={},hands={};
 for(const k of skHands){
  const raw=dress.parts.filter(p=>uniHandLayer(k,p));
  if(!raw.length||!mat[k])continue;
  const st=uniHandFrame(rec,dress,k,raw);
  states[k]=st;
  st.layers=uniHandCustom(rec,dress,st)||uniHandNative(st,assets);
  st.wire=uniHandWire(st);
  st.bridge=uniHandBridge(st,dress.sol.limbs[k]);
  hands[k]=uniHandInfo(st);
  mat[k]=st.mat;
  pins[k+'Hand']=pins['hand'+k]=st.wrist;
  pins[k+'Grip']=st.socket;
  for(const f of st.fingers)for(const [i,p]of f.points.entries())pins[k+'Digit'+f.index+'J'+i]=p;
  for(const item of st.layers)pins[item.key]=item.propPart?st.socket:st.wrist
 }
 const placed={};
 for(const src of dress.parts){
  for(const side of skHands){
   const st=states[side];
   if(!st?.bridge)continue;
   if(src.key===side+'B'||src.key===side+'Sleeve'&&['an','aa'].includes(st.id))parts.push(st.bridge)
  }
  const k=skHands.find(side=>states[side]&&uniHandLayer(side,src));
  if(k){
    if(!placed[k]){
      parts.push(...states[k].layers);
      placed[k]=true
    }
    continue
  }
  if(states.la&&(src.key==='watch'||src.key==='laWatch')){
    parts.push(uniHandWatch(rec,dress,states.la,src));continue
  }
  if(src.key==='gamepad'&&(!hands.ra?.custom||!hands.la?.custom))continue;
  parts.push(src)
 }
 // При выносе вперёд верх предмета проходит перед подбородком вместе с кистью.
 for(const k of skHands){
   if((!hands[k]?.prop||hands[k].prop<3||hands[k].prop===7)||dress.u[k]?.layer==='far'||[3,4,5].includes(rec.view))continue;
   const front=[];
   for(let j=parts.length-1;j>=0;j--){
     const part=parts[j];
     if(part.handPart===k||uniHandAccessory(k,part.key))
       front.unshift(...parts.splice(j,1))
   }
   parts.push(...front)
 }
 const pair=dress.u.pair&&hands.ra&&hands.la?uniPairArt(dress,hands,assets):null;
 if(pair){
   // Обе ладони перед общим грифом. Ремешок, цепочка и низ рукава поверх запястья.
   const palms=[];
   for(let j=parts.length-1;j>=0;j--){
     const part=parts[j];
     if(part.handPart||skHands.some(k=>uniHandAccessory(k,part.key)))
       palms.unshift(...parts.splice(j,1))
   }
   parts.push(pair.part,...palms);
   pins.handPair=pair.center;mat.handPair=pair.mat
 }
 for(const k of skHands)if(states[k]?.wire)parts.push(states[k].wire);
 const first=parts.findIndex(p=>p.headPart);
 let last=first;
 if(first>=0)while(parts[last+1]?.headPart)last++;
 return {...dress,mat,pins,parts,first,last,hands,pair,handsReady:true}
}
