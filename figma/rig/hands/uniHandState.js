// Состояние совместимо с hfClean. Сторона принадлежит кости, её нельзя
// случайно перенести вместе с жестом, сохранённым на второй руке.
const UH_SKIN={
 em:{size:1,   wrist:17,   line:1.55,ink:'#110D0D',skin:'#A76540',dark:'#905336'},
 il:{size:.95, wrist:16,   line:2,   ink:'#120E0C',skin:'#F2AC8B',dark:'#D68A69',far:'#D89879',farDark:'#BC7A5B'},
 iv:{size:1.06,wrist:20.2, line:3.25,ink:'#100B09',skin:'#6C4533',dark:'#583828'},
 an:{size:1.02,wrist:20.5, line:2.96,ink:'#120E10',skin:'#FAC29F',dark:'#E2A27F',far:'#DFA785',farDark:'#C18B6A'},
 tm:{size:.95, wrist:16,   line:2,   ink:'#100D0C',skin:'#FFBEA8',dark:'#ECA089',far:'#EDAA93',farDark:'#D08C75'},
 vl:{size:1.06,wrist:20.2, line:2.25,ink:'#171312',skin:'#FABB98',dark:'#E09F7D',far:'#DCA687',farDark:'#BD8464'},
 aa:{size:1.07,wrist:21,   line:2.96,ink:'#120E10',skin:'#FFBF95',dark:'#E8A37E',far:'#E4A97F',farDark:'#C48A62'},
 ak:{size:.95, wrist:16,   line:2.2, ink:'#120F11',skin:'#FFC298',dark:'#DC976F',far:'#E8AA80',farDark:'#CF8258'}
};
UH_SKIN.kr=UH_SKIN.tm
const UH_ACT={
 free:'Свободная кисть',fist:'Кулак',run:'Кулак',open:'5',one:'1',offer:'Предлагает',
 phone:'Телефон',text:'Телефон',grip:'Гриф',watch:'Полукулак',spread:'5',listen:'5',quiet:'1',
 cross:'На поясе',wheel:'Гриф',cup:'За ручку',type:'Свободная кисть',strap:'Гриф',coffee:'Хват',
 bottle:'Хват',pad:'Хват',receipt:'Гриф',wallet:'Хват',key:'Гриф',tool:'Гриф',cloth:'Хват'
};
function uniHandSide(k){
 check(skHands.includes(k),'Выберите кисть правой или левой руки.');
 return k==='ra'?'Правая':'Левая'
}
function uniHandAssetBank(bank){
 return bank||(typeof UNI_HAND_ASSETS!=='undefined'?UNI_HAND_ASSETS:null)
}
function uniHandName(rec,k){
 const h=rec.opt?.hands?.[k];
 return typeof h==='string'?h:'free'
}
function uniHandView(rec,k,g){
 const view=rec.view??rec.u?.view??0,m=view>4?8-view:view;
 const near=(k==='la')===(view<4);
 const arm=rec.u?.[k]||{};
 if(g==='open'||g==='offer'||g==='listen')return 5;
 if(g==='spread'||g==='phone'||g==='text'||g==='quiet'||g==='pad'||g==='strap'||g==='cross')return 1;
 if(g==='cup'||g==='tool'||g==='watch'||g==='bottle'||g==='key'||g==='type')return 2;
 if(g==='one')return 1;
 if(g==='grip'||g==='wheel'||g==='receipt'||g==='wallet'||g==='coffee'||g==='cloth')return 1;
 if(g==='run'||g==='fist'){
  if(m===0)return (arm.lenB||1)<.64?9:15;
  if(m===4)return (arm.lenB||1)<.64?10:16;
 }
 return m===0?1:m===4?5:m===2?(near?1:5):near?(m===3?8:2):6
}
function uniHandBase(rec,k){
 const side=uniHandSide(k),source=rec.opt?.hands?.[k],ref=source&&typeof source==='object'?source:rec.details?.hands?.[k];
 if(ref?.p)return hfClean({...ref,side});
 if(ref?.['Жест']&&HA_GESTURES.includes(ref['Жест'])){
   const v=parseInt(ref['Ракурс'],10);
   return hfClean({p:ref['Жест'],v,side,flat:ref.hfPad})
 }
 const g=uniHandName(rec,k),p=HA_GESTURES.includes(g)?g:UH_ACT[g]||'Свободная кисть';
 const v=uniHandView(rec,k,g),q=hfBasePose(p,v,side);
 if(g==='type'){q.b=[29,41,38,34,32];q.s=24}
 if(g==='quiet'){q.a[0]=4;q.b[4]=87}
 if(g==='cross'){q.b=[24,27,32,34,73];q.s=24}
 if(g==='listen'){q.b=[12,10,9,13,9];q.s=34}
 if(g==='run'){q.b=[80,86,91,92,81]}
 if(g==='spread')q.s=79;
 if(g==='grip'&&['an','aa'].includes(rec.actor)&&rec.opt?.items?.[k]!==false)q.prop=1;
 return hfClean(q)
}
function uniHandPose(rec,k){
 const own=rec.u?.fingers?.[k];
 if(!own)return uniHandBase(rec,k);
 return uniPropClean({...own,side:uniHandSide(k)})
}
function uniHandsKey(rec){
 const d=skCopyData(rec.details||{});
 if(!d.face)d.face={};if(!d.shoes)d.shoes={};
 d.hands={};const fingers={};
 for(const k of skHands){
  const t=uniHandPose(rec,k);
  fingers[k]=t;
  d.hands[k]={'Жест':t.p,'Ракурс':HF_VIEWS[t.v-1],'Рука':t.side,hfPad:!!t.flat}
 }
 return caKey({...rec.u,fingers},d)
}
// У Эмиля исходная ориентация крепления может отличаться от вертикали.
// Остальные актёры строят матрицу крепления из thetaEnd без добавочной оси.
function uniHandMeta(id,m){
 const skin=UH_SKIN[id];
 if(!skin||!m?.limbs)return m;
 const limbs={...m.limbs};
 for(const k of skHands){
  const lm=limbs[k];
  if(!lm||lm.uniHand?.id===id)continue;
  const vec=lm.contacts?.[1],s=id==='em'&&vec?vlen(vec)/36:0;
  const native=s>.35&&s<1.8;
  const size=native?s:skin.size;
  const y=native?unit(vec):[0,1],x=[y[1],-y[0]];
  const contacts=[[0,0],...[36,43,80].map(l=>mul2(y,l*size))];
  limbs[k]={...lm,contacts,uniHand:{id,size,x,y}}
 }
 return {...m,limbs}
}
function uniHandContact(lm,u,k,anchor){
 const t=u.fingers?.[k],cfg=lm.uniHand;
 if(anchor===2&&u.gripOffsets?.[k])return u.gripOffsets[k].slice();
 if(anchor!==2||!t||!cfg)return lm.contacts?.[anchor]||[0,0];
 const p=hfSocket(uniPropClean({...t,side:uniHandSide(k)}),true);
 return mul2(add2(mul2(cfg.x,p[0]-74),mul2(cfg.y,p[1]-22)),cfg.size)
}
function uniHandFront(rec,k){
 rec.opt.layers={...rec.opt.layers,[k]:'front'};
 rec.opt.front={...rec.opt.front,[k]:true};
 rec.opt.behind={...rec.opt.behind,[k]:false};
 rec.u[k].layer='over'
}
function uniHandsPrepare(rec,meta){
 if(!rec?.u)return rec;
 const u={...rec.u},opt={...rec.opt},out={...rec,u,opt};
 if(u.fingers)u.fingers={...u.fingers};
 for(const k of skHands){
   const b=u[k];if(!b)continue;
   if(u.pair){
     u[k]={...b};uniHandFront(out,k)
   }
   if(u.fingers?.[k]||b.pin&&b.anchor===2){
     if(!u.fingers)u.fingers={};
     u.fingers[k]=uniHandPose(rec,k);
     if(u.fingers[k].prop||u.fingers[k].p!=='Кулак'){
       if(opt.pockets&&rec.actor!=='ak')delete opt.pockets;
       if(opt.pocket===k)delete opt.pocket
     }
   }
 }
 // У худи один общий карман. Вторая кисть может оставаться внутри.
 if(rec.actor==='ak'&&opt.pockets&&!akTuckedHands(rec.view,u,opt).length)delete opt.pockets;
 if(u.pair){
   opt.hands={ra:'grip',la:'grip'};
   for(const name of ['prop','seat','pockets','pocket','steam'])delete opt[name]
 }
 return uniHandSyncAnchors(out)
}
function uniHandSyncAnchors(out){
 const u=out.u;
 if(u.ra.pin&&u.ra.anchor===2||u.la.pin&&u.la.anchor===2){
   const offsets=uniHandOffsets(out);
   if(Object.keys(offsets).length)u.gripOffsets=offsets;else delete u.gripOffsets
 }else if(u.gripOffsets)delete u.gripOffsets;
 return out
}
function uniHandPatch(before,patch,k){
 const side=uniHandSide(k);
 if(typeof patch==='string')patch={p:patch};
 const q={...before,side};
 const v=patch.v??q.v,change=patch.p!==undefined&&patch.p!==q.p;
 if(change)check(HA_GESTURES.includes(patch.p),'Неизвестный жест кисти.');
 const item=patch.prop===undefined?(change?0:q.prop):Math.round(hfQ(patch.prop,uniPropNames().length-1));
 const base=item&&item!==q.prop?uniPropStart(item,v,side,q):
    change?{...hfBasePose(patch.p,v,side),guides:q.guides,pin:q.pin}:q;
 const merged={...base,...patch,v,prop:item,side};
 for(const name of ['a','b'])if(patch[name])merged[name]=base[name].map((x,i)=>patch[name][i]??x);
 if(patch.j)merged.j=base.j.map((row,i)=>row.map((x,j)=>patch.j[i]?.[j]??x));
 return uniPropClean(merged)
}
function uniSetHand(rec,k,patch){
 uniHandSide(k);
 check(rec.u?.[k],'Выберите персонажа целиком.');
 const undo=patch==null,custom=typeof patch==='string'&&!HA_GESTURES.includes(patch);
 let next=skCopyData(rec);
 const u=next.u;
 if(u.pair){
   check(!undo&&!custom,'Сначала отпустите снаряд.');
   const t=uniHandPatch(uniHandPose(next,k),patch,k);
   check(t.v===1&&t.p==='Гриф'&&!t.prop,'Во время упражнения меняйте сгибы пальцев, сохраняя хват грифа.')
 }
 if(!next.opt)next.opt={};
 if(undo||custom){
   if(u.fingers){delete u.fingers[k];if(!Object.keys(u.fingers).length)delete u.fingers}
   delete u[k].hfPreset;
   if(!custom)return uniHandSyncAnchors(next);
   const actor=caRole(next.actor);
   check(Object.prototype.hasOwnProperty.call(UH_ACT,patch)&&(!actor.gestures||actor.gestures()[patch]),'Для этого персонажа нет такого жеста.');
   if(actor.setgesture)return uniHandSyncAnchors(actor.setgesture(next,k,patch));
   next.opt.hands={...next.opt.hands,[k]:patch};return uniHandSyncAnchors(next)
 }
 const q=uniHandPatch(uniHandPose(next,k),patch,k);
 u.fingers={...u.fingers,[k]:q};
 if(next.actor==='em'&&k==='la'&&next.details&&(!next.u.pair)&&(q.v!==uniHandPose(rec,k).v||q.prop)){
  const dial=['Прямо','Три четверти','Узкий край','Ремешок','Ремешок','Ремешок','Узкий край','Обратные ¾'];
  next.details.watch=q.prop===9?'Прямо':dial[q.v-1]||(hfDorsal(q)?'Три четверти':'Ремешок')
 }
 return uniHandSyncAnchors(next)
}
function uniPinGrip(rec,k,point,meta=null){
 uniHandSide(k);
 check(rec.u?.[k]&&!rec.u.pair,'Снимите снаряд перед изменением отдельной руки.');
 const out=skCopyData(rec),u=out.u;
 const m=uniHandMeta(rec.actor,meta||caMeta(rec.actor,rec.view));
 if(point===false||point===null){
  if(u[k].pin)skUnpin(m,u,k);
  delete u[k].gripLimit;
  return uniHandSyncAnchors(out)
 }
 check(point===undefined||Array.isArray(point)&&point.length===2&&point.every(Number.isFinite),'Нужны координаты хвата.');
 u.fingers={...u.fingers,[k]:uniHandPose(out,k)};
 const offsets=uniHandOffsets(out);
 if(Object.keys(offsets).length)u.gripOffsets=offsets;
 const a=skKinematics(m,u).limbs[k],bend=Math.abs(normalizeDeg(ang(sub2(a.w,a.e))-ang(sub2(a.e,a.s))));
 if(bend>153)u[k].gripLimit=Math.min(179.99,bend+.01);
 skPinTo(m,u,k,2,point);
 return out
}
function uniGripPose(rec,k,prop,assets){
 prop=Number(prop);
 if(prop>7&&prop<uniPropNames().length)return uniPropPose(rec,k,prop);
 const code=['','weight','weight','cup','bottle','phone','mouth','token'][prop],d=HF_ACTIONS[code];
 check(rec.view===0&&d&&!rec.u?.pair,'Выберите персонажа анфас и свободную руку.');
 const out=uniSetHand(rec,k,hfHeldChoice(prop,d.v,uniHandSide(k),uniHandPose(rec,k)));
 const u=out.u,t=u.fingers[k];
 if(u[k].pin)return out;
 const [swing,fold,roll]=d.pose.map(z=>k===d.k?z:-z);
 const align=prop>=3&&prop!==7;
 const end=align?normalizeDeg(hfPairAngle(t)-swing-fold-u.hip-u.waist-u.chest):roll;
 u[k]={...skNeutral(0)[k],swing,fold,roll:end,hfPreset:code};uniHandFront(out,k);
 if(prop===6&&rec.actor!=='em')uniHandMouth(out,k,assets);
 return out
}
// Рука с мундштуком подводит конец трубки к губам. Угол и положение
// записываются как обычные параметры, поэтому последующая правка свободна.
function uniHandMouth(rec,k,assets){
 const actor=caRole(rec.actor),v=rec.view,u=rec.u,t=u.fingers[k];
 const part=uniHandAssetBank(assets)?.props?.['6_'+t.v];
 if(!actor.pins||!actor.attachments||!part?.slot)return;
 const q=hdFrom(rec.q),opt={...rec.opt,u,face:caExpression(q),headView:HD_V[q.turn]};
 const p=actor.pins(opt.headView,opt.face)?.mouth;
 if(!p)return;
 const m=uniHandMeta(rec.actor,caMeta(rec.actor,v)),sol=skKinematics(m,u),links=actor.attachments(v,sol,opt);
 const mouth=proj(links.face,p),bone=m.limbs[k];
 const top=[86.2,12],local=rot2(sub2(top,part.slot.pt),-hfNormal(t)-part.slot.rot);
 const delta=mul2(sub2(add2(hfSocket(t),local),HF_PIN),bone.uniHand.size);
 const sign=k==='la'?1:-1;
 let best=null,cost=Infinity;
 for(const angle of [12,16,20,8,4,0,-6,-12,24,28,32]){
   const turn=hfPairAngle(t)+sign*angle;
   const target=sub2(mouth,rot2([sign*delta[0],delta[1]],turn));
   const test=skTwoBone(...bone.points,sol.limbs[k].s,target,sign,153);
   if(test.drift>.04)continue;
   const bend=Math.abs(normalizeDeg(turn-ang(sub2(target,test.elbow))+90));
   const score=bend*.38+Math.abs(angle-14)*1.25;
   if(score<cost){best={turn,target,elbow:test.elbow};cost=score}
 }
 if(!best)return;
 const c=skSpaceAngles(m,[best.elbow,best.target],k,u);
 c.roll=normalizeDeg(best.turn-u.hip-u.waist-u.chest-c.swing-c.fold)
}
// Разовая коррекция готовых циклов. Пользовательские углы не ограничиваются.
function uniHandMotion(rec,name){
 if(!rec?.u||name!=='run'||rec.actor==='em')return rec;
 const m=caMeta(rec.actor,rec.view),sol=skKinematics(m,rec.u);
 let out=rec;
 for(const k of skHands){
   const b=rec.u[k];
   if(b.pin||rec.u.fingers?.[k]||!['run','fist'].includes(uniHandName(rec,k)))continue;
   const t=sol.limbs[k];
   const bend=normalizeDeg(t.thetaEnd-ang(sub2(t.w,t.e))+90);
   // При виде строго со спины у старого цикла Ильи уже отражённая
   // кисть дополнительно развёрнута. Восстанавливаем ось от локтя к запястью.
   const target=rec.actor==='il'&&rec.view===4?0:
    Math.abs(bend)>12?Math.sign(bend)*(12+14*(1-Math.exp(-(Math.abs(bend)-12)/17))):bend;
   if(Math.abs(bend-target)<.001)continue;
   if(out===rec)out={...rec,u:{...rec.u}};
   out.u[k]={...b,roll:normalizeDeg(b.roll+target-bend)}
 }
 return out
}
