// Общий гриф остаётся одним векторным объектом. Каждая кисть держит собственное
// гнездо. Высота старта определяется меньшей досягаемостью из двух рук.
function uniPairSlots(kind,gap=0,assets){
 const q=HF_PAIRS[kind],bank=uniHandAssetBank(assets),pair=bank?.pair?.[kind];
 const raw=pair?.slots||[[427-q.span,90],[427+q.span,90]];
 const z=hfQ(gap,24,0,-24);
 return raw.map(([x,y],i)=>[x+(i?z:-z),y])
}
function uniSetPair(rec,type,level=0,show=false,gap,assets=null,meta=null){
 check(rec.u?.ra&&rec.u?.la,'Нужна полная сборка персонажа.');
 const next=skCopyData(rec),u=next.u,before=u.pair;
 if(!type){
   if(before)hfUnpair(null,u);
   return uniHandSyncAnchors(next)
 }
 const def=HF_PAIRS[type],rail=type==='rail';
 check(rec.view===0&&def&&(rail||type==='bar'),'Снаряд для двух рук доступен в положении анфас.');
 const m=uniHandMeta(rec.actor,meta||caMeta(rec.actor,0));
 const z=hfQ(level)/100,same=before?.kind===type;
 const spread=hfQ(gap,24,same?before?.gap||0:0,-24);
 const slots=uniPairSlots(type,spread,assets);
 const start=before?.start||{dx:u.dx,dy:u.dy,hip:u.hip,waist:u.waist,chest:u.chest,
   ra:skCopyData(u.ra),la:skCopyData(u.la),fingers:skCopyData(u.fingers||{})};
 u.hip=u.chest=u.waist=u.dx=u.dy=0;
 const center=[427,def.y],top=[],length=[];
 delete u.gripOffsets;
 u.fingers=u.fingers||{};
 for(const [i,k] of skHands.entries()){
   const t=same&&u.fingers[k]?hfClean(u.fingers[k]):hfBasePose('Гриф',1,uniHandSide(k));
   Object.assign(t,{p:'Гриф',v:1,prop:0,pin:!!show,side:uniHandSide(k)});
   u.fingers[k]=hfClean(t);
   const bone=m.limbs[k],[S,E,W]=bone.points,reach=dist2(S,E)+dist2(E,W);
   const side=i?1:-1,c=u[k]=skNeutral(0)[k];
   const offset=ang(bone.uniHand.y)-90;
   Object.assign(c,{pin:true,anchor:2,layer:'over',pole:rail?-side:side,roll:(rail?-180*side:0)-offset});
   const grab=rot2(uniHandContact(bone,u,k,2),c.roll);
   const delta=sub2(sub2(slots[i],[427,90]),grab);
   const dx=center[0]+delta[0]-S[0];
   check(Math.abs(dx)<reach-1,'Уменьшите расстояние между руками.');
   const maxHeight=Math.sqrt((reach-1.6)**2-dx**2);
   top.push(rail?center[1]+delta[1]+maxHeight-S[1]:S[1]+maxHeight-delta[1]);
   length.push(reach)
 }
 const low=Math.min(...top);
 if(rail){
   // На старте обе руки почти распрямлены. Перекладина неподвижна на всей дуге.
   const upper=center[1]-m.body.head[1]-10;
   u.dy=mix1(low,Math.min(low,upper),z)
 }else center[1]=low-z*Math.min(...length)*.46;
 for(const [i,k] of skHands.entries())u[k].aim=add2(center,sub2(slots[i],[427,90]));
 u.pair={kind:type,level:z*100,show:!!show,center,start};
 if(spread)u.pair.gap=spread;
 return next
}
function uniPairArt(dress,hands,assets){
 const pair=dress.u.pair;
 if(!pair)return null;
 const {kind,center,gap}=pair,bank=uniHandAssetBank(assets),data=bank?.pair?.[kind];
 check(data?.paths?.length&&HF_PAIRS[kind],'Нет векторного снаряда. Проверьте hand-assets.json.');
 const mat=spinM([427,90],0,center);
 const targets=uniPairSlots(kind,gap,assets).map(p=>proj(mat,p));
 const errors=skHands.map((k,i)=>dist2(hands[k].socket,targets[i]));
 const paths=data.paths.map(path=>uniHandPath(path,mat));
 if(pair.show)for(const p of targets){
   paths.push({name:'Опора грифа',d:hfDisk(p,8.5),stroke:'#0D3852',w:2.6,fill:'#FFB34B'})
 }
 const part={key:'handPair',name:HF_PAIRS[kind].name+' · два хвата',paths,pairPart:kind};
 const bounds=kind==='rail'?[0,Math.floor(center[1]-dress.meta.body.head[1]-28),854,1012]:[0,0,854,1012];
 const scale=1012/(bounds[3]-bounds[1]),camera=[[scale,0,427*(1-scale)],[0,scale,-bounds[1]*scale]];
 return {kind,part,mat,center,targets,errors,bounds,camera}
}
