function hfWorkSection(hp,key,frame,h=6200){
 const known=hp.children.find(x=>skId(x)===key&&x.type==='SECTION');if(known)return known;
 const w=5020;
 let x=frame?Math.round(frame.x+frame.width+160):10400,y=frame?Math.round(frame.y):-6460;
 for(let j=0;j<800;j++){
  const list=hp.children.filter(n=>n.x<x+w+70&&n.x+n.width>x-70&&n.y<y+h+70&&n.y+n.height>y-70);
  if(!list.length)return skSection(hp,key,'Эмиль · Мои кисти'+(key==='hf26-local'?'':' · '+key.split('-').pop()),x,y,w,h,'#E5EDF5');
  x=Math.max(...list.map(s=>s.x+s.width+160))
 }
 throw Error('Нет места для раздела с копиями кистей.')
}
async function hfRoomSpace(app){
 const hp=app.hfTrial||await node(HF_HOME);check(hp,'Не найдена страница «Кисти».');
 const scene=hp.children.find(x=>skId(x)==='hf26-work');
 for(let s=0;s<50;s++){
  const room=app.hfTrial||hfWorkSection(hp,'hf26-local'+(s?'-'+(s+1):''),scene);
  for(let i=0;i<24;i++){
   const x=126+(i%4)*1200,y=136+Math.floor(i/4)*1000;
   if(!room.children.some(n=>n.x+n.width>x-40&&n.x<x+1130&&n.y+n.height>y-40&&n.y<y+917))return {room,x,y,no:s*24+i+1}
  }
  if(app.hfTrial)break
 }
 throw Error('Не нашёл свободное место в разделе «Мои кисти».')
}
function hfAutoAngle(q){return q&&q.prop>=3?hfPairAngle(q):0}
function hfStageScale(q){return [4.67,4.35,4.32,3.98,4.5,4.65,1.97,4.14][q.prop]||4.52}
function hfAlignSolo(f,a,prior){
 if(!prior||!prior.q)return;
 const q=hfClean(a.q),old=hfClean(prior.q),diff=old.prop!==q.prop||q.v!==old.v||q.side!==old.side||a.live!==prior.live;
 if(!diff||!old.prop&&!q.prop)return;
 const scale=f.width/148,M=f.relativeTransform,p=f.parent;
 const within=p&&p.type==='FRAME'&&p.parent&&skId(p.parent).startsWith('hf26-');
 const dest=hfTag(p)==='selfDesk';
 const b=prior.home||{scale,deg:ang([M[0][0],M[1][0]])-hfAutoAngle(old),pt:proj(M,mul2(haPivot(old,true),scale))};
 const base=hfClean(a.initial),reset=q.prop===base.prop&&q.side===base.side&&q.v===base.v&&a.live;
 const active=a.live?q:{...q,prop:0};
 let angle=b.deg+hfAutoAngle(active),dscale=b.scale;
 let target=b.pt;
 if((within||dest)&&!reset){
   const area=dest?1:Math.min(1,p.width/747,p.height/728);
   const cx=p.width/2,cy=dest?p.height*.5:p.height*.397;
   dscale=dest?hfStageScale(active):area*[3.37,3.35,3.24,2.52,3.39,3.61,1.35,2.95][active.prop];
   target=[cx+(active.prop===3?Math.sign(hfAutoAngle(active))*dscale*38:0),cy+(active.prop===6?8:0)]
 }else if(!within&&!dest)target=proj(M,mul2(haPivot(old,true),scale));
 a.home=b;
 if(Math.abs(dscale-scale)>.0005)f.rescale(dscale/scale);
 f.relativeTransform=spinM(mul2(haPivot(active,true),dscale),angle,target)
}
function hfPropState(n){
 const tag=hfTag(n),pair=tag.startsWith('double-')?tag.slice(7):'';
 if(pair){const slots=hfPairSlots(pair);return {pair,label:HF_PAIRS[pair].name,points:slots.map(round2)}}
 const m=hfSlot(n);check(m,'Не найдена точка контакта.');return {part:m.part,view:m.v,label:HF_PROP_NAMES[m.part],points:[round2(m.pt)],width:m.width,rot:r(m.rot),depth:m.depth}
}
async function hfWorkCopy(app,q,marks=[]){
 const {room,x,y,no}=await hfRoomSpace(app),t=hfClean(q);
 const host=hfMark(skRect(room,'Кисть · '+skNum(no)+' · '+t.p,x,y,1090,874,'paper'),'selfDesk');
 try{
  host.cornerRadius=24;
  const scale=hfStageScale(t),angle=hfAutoAngle(t),pt=[545+(t.prop===3?Math.sign(angle)*scale*38:0),437];
  const w=hfWidget(host,app,t,0,0,scale,'Кисть · '+skNum(no)+' · '+t.p,marks);
  w.relativeTransform=spinM(mul2(haPivot(t,true),scale),angle,pt);
  return {data:skPanelState({kind:'hand',node:w}),select:w,message:'Копия в разделе «Мои кисти». Меняйте пальцы и записывайте ключи.'}
 }catch(e){if(!host.removed)host.remove();throw e}
}
async function hfFromClip(app,f,e){
 const sel=f.node;
 if(e.type==='source'&&f.kind==='handMotion'){
  const rec=skGetMeta(sel,'hfMotion'),n=rec&&rec.src?await node(rec.src):null;
  check(n&&!n.removed,'Не найден исходный пример.');
  return {select:n,data:skPanelState(skPanelFocus(n)),message:'Открыт исходный пример.'}
 }
 if(e.type==='hfCopy'){
   if(f.kind==='hand'){const a=skGetMeta(sel,'handLab');return await hfWorkCopy(app,a.q,a.marks)}
   if(f.kind==='handSource'){const a=haModel(sel);check(a&&a.q,'Выберите вариант кисти.');return await hfWorkCopy(app,e.side?{...a.q,side:e.side}:a.q)}
   if(f.kind==='handProp'){
    const a=hfPropState(sel);
    if(!a.pair)return await hfWorkCopy(app,hfHeldChoice(a.part,a.view,e.side||'Левая'));
    const n=await node(a.pair==='rail'?PAGES.hfExRail:PAGES.hfExBar);
    const g=await skPanelCopy(app,skPanelFocus(n),{type:'copy',v:0});
    return {data:skPanelState({kind:'free',node:g.top},g),select:g.top,message:'Копия с двумя хватами готова.'}
   }
   if(f.kind==='handMotion'){
     const rec=skGetMeta(sel,'hfMotion'),m=rec&&rec.marks;
     if(m&&m[0])return await hfWorkCopy(app,m[0],m)
   }
 }
 throw Error('Для редактирования откройте исходник или сделайте копию.')
}