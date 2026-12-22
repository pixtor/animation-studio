const CA_MAIN='0:1',CA_TWO='21:19638',CA_FRAME=[320,284],CA_ROOT=[160,212],CA_FORM=[854,1012];
function caPageKey(id){return ['em','il','iv'].includes(id)?CA_MAIN:CA_TWO}
function caMeta(id,v){
 if(id==='em')return uniHandMeta(id,uniEmMeta(v))
 const m=caRole(id).meta(v);
 for(const k of skLimbs){
  const n=m.limbs[k];
  if(!n.role)n.role={'Ракурс':skDirs8[v]};
  if(!n.reflection)n.reflection=(v>4?-1:1);
  if(!n.contacts)n.contacts=[[0,0]];
 }
 return uniHandMeta(id,m)
}
function caKey(u,p){return skCopyData({u,details:p||{face:{},hands:{},shoes:{}}})}
function caFrom(id,w,speed=5){
 const v=w.view??w.u?.view??1;
 const u=skCopyData(w.u||skNeutral(v)),opt=skCopyData(w.opt||{});
 u.view=v;
 const val=opt.face||{};
 const q=hdPreset(HD_V.indexOf(opt.headView??v),0,{...val,roll:u.head||0});
 if(val.mouth!==undefined){
  const list=[0,1,2,3,4,5,6,7,8,9,12,17,15,11,10,14,16,4];
  q.mouth=list[val.mouth]||0;q.jaw=val.jaw??HD_JAW[q.mouth];q.voice=!!q.mouth
 }
 delete opt.face;delete opt.headView;
 opt.hands={ra:'free',la:'free',...opt.hands};
 return {actor:id,...(id==='tm'?{outfit:'resort'}:{}),u,view:v,opt,q:hdFrom(w.q||q),label:w.name||w.label||skDirs8[v],len:w.len||speed}
}
function caBlank(id,v=1){if(id==='em')return uniEmRec(v);return caFrom(id,{view:v,u:skNeutral(v)})}
function caPose(id,index){
 if(id==='em'){const p=uniEmPresets(),z=typeof index==='number'?p[index]:p.find(a=>a.id===index);check(z,'Нет такой позы');return z.pose}
 const roles=caRole(id).presets(),w=typeof index==='number'?roles[index]:roles.find(p=>p.id===index);
 check(w,'Нет такой позы');return caFrom(id,w)
}
function caLoop(id,name,view){
 check(name==='walk'||name==='run','Укажите бег или ходьбу.');
 if(id==='em')return uniCastCycle(id,name,view)
 const entries=caRole(id).cycle(name,view);
 check(Array.isArray(entries)&&entries.length===8,'Движение должно состоять из восьми фаз');
 return uniCastCycle(id,name,view,entries)
}
function caHead(id,q,len=4){return {actor:id,...(id==='tm'?{outfit:'resort'}:{}),q:hdFrom(q),len}}
// Until the split, unmarked portraits and classic records represented the hoodie.
function caSavedActor(rec){
 return rec?.actor==='tm'&&rec.outfit!=='resort'?{...rec,actor:'kr'}:rec
}
function caWithQ(rec,q){
 const s=skCopyData(rec);s.q=hdFrom(q);
 if(s.u)s.u.head=s.q.roll;
 return s
}
function caStory(rec,kind,text=''){return hdStory(rec.q,kind,text).map(x=>({...caWithQ(rec,x.q),len:x.len}))}
function caGait(rec,view,keep=true){
 const p=caBlank(rec.actor,view);
 if(!keep){
   const relative=normalizeDeg(HD_Y[rec.q.turn]-HD_Y[HD_V.indexOf(rec.view)]);
   const front=HD_Y[HD_V.indexOf(view)];
   p.q=hdFrom({...rec.q,turn:hdToYaw(front+relative),roll:0});p.u.markers=rec.u.markers;
   return p
 }
 const t=skCopyData(rec);
 const before=caMeta(rec.actor,t.view),after=caMeta(t.actor,view);
 for(const k of skLimbs){
  const u=t.u[k];if(u.pin)skUnpin(before,t.u,k);
  const a=before.limbs[k],b=after.limbs[k];
  const f=(t.view>4)!==(view>4)?-1:1;
  u.swing*=f;u.fold=clamp2(u.fold*f+b.turnAngle,-151,151)-b.turnAngle;u.roll*=f;
 }
 for(const k of ['hip','waist','chest','neck','head'])if((t.view>4)!==(view>4))t.u[k]*=-1;
 const d=normalizeDeg(HD_Y[rec.q.turn]-HD_Y[HD_V.indexOf(rec.view)]);
 t.q.turn=hdToYaw(HD_Y[HD_V.indexOf(view)]+d);t.q.roll=t.u.head;
 t.u.view=t.view=view;t.label=skDirs8[view];
 return rec.actor==='ak'&&rec.opt?.pockets?akPocketView(rec,t):t
}
function caMix(from,to,t,mode){
 if(t<=0||mode==='hold'&&t<1)return skCopyData(from);
 if(t>=1)return skCopyData(to);
 check(from.actor===to.actor&&!!from.u===!!to.u,'Смешивайте позы одной сборки.');
 const f=mode==='linear'?t:hdEase(t);
 const w=skCopyData(f<.5?from:to);w.q=hdMix(from.q,to.q,f);
 if(from.u){
  if(from.view===to.view)w.u=skMixPose(caMeta(w.actor,w.view),uniHandsKey(from),uniHandsKey(to),f,'linear').u;
  else{
   const a=from.view,b=to.view,d=((b-a+12)%8)-4;
   // При двух полуоборотах выбираем ту же дугу, что hdMix. Номера
   // ракурсов растут в сторону убывания угла головы, по 45° за шаг.
   const yaw=normalizeDeg(HD_Y[to.q.turn]-HD_Y[from.q.turn]);
   const steps=d===-4&&Math.abs(yaw)===180?-yaw/45:d;
   const v=(Math.round(a+f*steps)+8)%8;
   const A=a===v?from:caGait(from,v),B=b===v?to:caGait(to,v);w.view=v;
   if(w.actor==='ak'&&w.opt?.pockets)w.opt.layers={...(f<.5?A:B).opt.layers};
   w.u=skMixPose(caMeta(w.actor,v),uniHandsKey(A),uniHandsKey(B),f,'linear').u;w.u.view=v;
  }
  w.u.head=w.q.roll;
 }
 return uniFinalMix(w,from,to,f)
}
function caTrack(marks,opt={}){
 check(marks.length>=2,'Сохраните хотя бы два ключа.');
 const mode=['linear','ease','hold'].includes(opt.mode)?opt.mode:'hold',way=['once','back','loop'].includes(opt.way)?opt.way:'once';
 const hz=[8,12,16,20,24,25,30,48,60].includes(opt.fps)?opt.fps:24;
 const frames=[],order=[],indexes={};let cursor=0;
 function add(w,n){
  const copy=skCopyData(w);delete copy.len;delete copy.label;
  copy.q.guide=!!opt.wires;
  if(copy.u){copy.u.markers=!!opt.wires;copy.u.contacts=false}
  const hash=JSON.stringify(copy);let i=indexes[hash];
  if(i===undefined){i=frames.length;indexes[hash]=i;frames.push(copy)}
  if(!order.length||order[order.length-1][1]!==i)order.push([cursor,i]);
  cursor+=n;
 }
 const list=way==='back'?marks.concat(marks.slice(1,-1).reverse()):marks;
 for(const [i,a]of list.entries()){
  const b=list[i+1]||(way==='once'?null:list[0]),ticks=clamp2(Math.round(opt.steps>0?opt.steps:a.len||4),1,96);
  if(mode==='hold'||!b)add(a,ticks);
  else for(let j=0;j<ticks;j++)add(caMix(a,b,j/ticks,mode),1)
 }
 check(frames.length>1,'Ключи совпадают. Измените позу между ключами.');
 check(frames.length<=(marks[0].u?64:112),'Слишком много промежуточных кадров. Сократите длительность переходов или выберите «По ключам».');
 return {seq:{order,hz,end:cursor,mode,way},frames}
}