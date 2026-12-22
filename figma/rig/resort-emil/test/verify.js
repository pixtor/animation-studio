const log={samples:0,walk:0,run:0,poses:0,swap:0,hands:0,bends:0,maxKnee:0,maxShoe:0,paths:0};
function checkFrame(p,kind){
 const v=p.view,code=kind+' in '+v;
 const {raw,d}=sample(p);
 const by=k=>d.parts.find(item=>item.key===k);
 assert(d.emilResort&&d.handsReady&&d.feet&&d.hands,code);
 assert(d.first>=0&&d.parts[d.first].headPart&&d.first===d.last,code);
 assert.equal(uniEmilResort({...p,outfit:'native'},raw),raw);
 assert.equal(uniEmilResort({...p,actor:'tm',outfit:'resort'},raw),raw);
 assert.equal(uniEmilResort({...p,outfit:'resort'},d),d);
 assert.deepEqual(raw.mat.face,d.mat.face);
 assert.equal(by('emrPrint')!=null,(v<3||v>5)&&d.u.emblem!==false,code);
 assert.equal(by('laLion')!=null,v<=4,code);
 assert.equal(by('emrPendant')!=null,v<3||v>5,code);
 for(const k of ['llKneeWrap','emrShirt','laWatch','emrChest','emrNecklace','la-upper','ra-upper','la-lower','ra-lower']){
  const l=by(k);assert(l&&l.paths.length&&d.pins[k]?.every(Number.isFinite),k+' '+code);
  assert.equal(d.parts.filter(t=>t.key===k).length,1)
 }
 assert.equal(dist2(d.pins.llKneeWrap,d.sol.limbs.ll.e),0);
 assert.equal(dist2(d.pins.laWatch,d.sol.limbs.la.w),0);
 if(by('laLion'))assert.equal(dist2(d.pins.laLion,d.sol.limbs.la.s),0);
 const b=hdBounds(cPath(by('llKneeWrap').paths[0].d,offset(0,0)));
 const err=dist2([b.x,b.y],d.pins.llKneeWrap);
 log.maxKnee=Math.max(log.maxKnee,err);assert(err<77,code+' '+err);
 for(const k of ['ll','rl']){
  const f=d.feet[k];assert(f&&f.contacts.every(z=>z.every(Number.isFinite)),code);
  const a=dist2(d.sol.limbs[k].w,d.pins[k+'Shoe']);
  log.maxShoe=Math.max(log.maxShoe,a);assert(a<.001);
  assert.equal(d.parts.filter(z=>z.shoePart===k).length,1)
 }
 for(const k of ['ra','la'])assert.equal(d.hands[k].fingers.length,5,code);
 for(const l of d.parts)for(const p of l.paths){
  assert(p.d&&!/NaN|undefined|Infinity/.test(p.d),code+' '+l.key+' '+p.name);
  assert(!/Лампас|Контур ткани/.test(p.name),p.name);
  log.paths++
 }
 log.samples++;log[kind]++
}
for(let v=0;v<8;v++){
 checkFrame(select(v),'poses');
 for(const k of ['walk','run'])for(let i=0;i<8;i++)checkFrame(select(v,k,i),k);
 for(const k of ['sit','wave','like','point','jump']){
  for(const z of k==='sit'?[1]:[.22,.5,.75])checkFrame(select(v,k,z),'poses')
 }
 for(const {id:model} of UNI_F_STYLES.filter(s=>s.id!=='native'&&uniFAvailable(s))){
  const q=uniFeetChange(select(v),'ll',{model,rock:51,tip:5,flex:7,guide:true});
  checkFrame(q,'swap')
 }
 for(const a of [-33,33,-75,75]){
  const p=select(v);
  Object.assign(p.u,{waist:a*.4,chest:a*.6,neck:-a*.4,head:a*.17,emblem:false});
  uniAngleBone(p,'ra',90-a,100-1.6*a,10);
  uniAngleBone(p,'la',90+a,76+1.6*a,31);
  uniAngleBone(p,'ll',90+a*.4,90-a,0);
  checkFrame(p,'bends')
 }
}
for(const k of ['la','ra'])for(const prop of [1,2,3,4,5,6,7])checkFrame(uniGripPose(select(0),k,prop),'hands');
for(const k of ['drink','phone','curl','lift'])for(const t of [.1,.38,.5,.78])checkFrame(select(0,k,t),'poses');
console.log(log)
