'use strict'
const engine=require('./engine.cjs')
const assert=require('node:assert/strict')
function verify(){
 const [assert,fast]=args
 const ids=caAvailable().map(a=>a.id).filter(k=>k!=='em')
 const tally={actors:ids.length,turns:0,poses:0,cycles:0,edits:0,special:0,gestures:0,objects:0,
              props:0,paired:0,blends:0,emAdapters:0,apertures:0,flat:0,maxGripError:0,maxRunAngle:0}
 const bank=uniHandAssetBank()
 assert.equal(HA_GESTURES.length,20)
 assert.equal(HF_VIEWS.length,18)
 assert.equal(Object.keys(bank.props).length,76)
 const near=(a,b,name,eps=.003)=>{
   const err=dist2(a,b)
   assert.ok(err<eps,name+' '+JSON.stringify([a,b,err]))
   tally.maxGripError=Math.max(tally.maxGripError,err)
 }
 const same=(a,b)=>assert.deepEqual(a,b)
 const det=m=>m[0][0]*m[1][1]-m[0][1]*m[1][0]
 function checkHand(d,rec,k,raw=false){
  const h=d.hands[k],tag=rec.actor+'/'+rec.view+'/'+k+'/'+h?.q?.p+'/'+h?.q?.v
  assert.ok(h,tag)
  const q=h.q
  assert.equal(q.side,k==='ra'?'Правая':'Левая')
  near(h.wrist,d.sol.limbs[k].w,tag+' запястье')
  near(h.wrist,proj(d.mat[k],HF_PIN),tag+' центр матрицы')
  near(h.socket,d.pins[k+'Grip'],tag+' точка хвата')
  if(!h.custom){
   assert.ok(det(h.mat)>0,tag+' базовое крепление отражено')
   assert.equal(Math.sign(det(h.art)),k==='ra'?-1:1,tag+' отражение')
   near(h.socket,proj(h.mat,hfSocket(q,true)),tag+' хват')
  }
  assert.equal(h.fingers.length,5)
  for(const [i,f] of h.fingers.entries()){
    assert.equal(f.points.length,4)
    assert.equal(f.angles.length,3)
    assert.ok(f.angles.every(Number.isFinite))
    for(const [j,p] of f.points.entries()){
      assert.ok(p.length===2&&p.every(Number.isFinite))
      near(p,d.pins[k+'Digit'+i+'J'+j],tag+' опора пальца')
    }
  }
  const layers=d.parts.filter(p=>p.handPart===k&&p.paths.length),skin=UH_SKIN[rec.actor]
  const paths=layers.flatMap(p=>p.paths)
  assert.ok(paths.some(p=>p.fill===skin.skin||skin.far&&p.fill===skin.far),tag+' палитра')
  assert.ok(paths.every(p=>p.d&&!/undefined|NaN|Infinity|hook|item/.test(p.d)),tag+' вектор')
  if(q.prop){
    const src=bank.props[q.prop+'_'+q.v]
    for(const key of ['far','near']){
      const made=layers.filter(a=>a.propPart===q.prop&&a.itemDepth===key)
      assert.equal(made.reduce((sum,g)=>sum+g.paths.length,0),src[key].length,tag+' '+q.prop+' '+key)
      if(!made.length)continue
      const theme=layers.findIndex(a=>a.handPart===k&&!a.propPart)
      if(key==='near')assert.ok(layers.indexOf(made[0])>theme,tag+' ближний диск')
      else if(hfDorsal(q))assert.ok(layers.indexOf(made[0])<theme,tag+' предмет за тылом кисти')
    }
    tally.objects++
  }else if(!h.custom&&!q.between&&['Гриф','Хват'].includes(q.p)&&[3,7].includes(q.v)){
   assert.ok(paths.some(p=>p.mask&&p.rule==='EVENODD'))
   tally.apertures++
  }
  if(raw)return
  assert.ok(d.first>=0&&d.last>=d.first&&d.parts.slice(d.first,d.last+1).every(p=>p.headPart),tag+' порядок головы')
  if(['il','tm','vl','an','aa','ak'].includes(rec.actor))
    assert.equal(d.parts.filter(p=>p.key==='watch'||p.key==='laWatch').length,1,tag+' часы')
  if(rec.actor==='iv')assert.equal(d.parts.filter(p=>p.key==='chain').length,1,tag+' цепочка')
 }
 function inspect(rec){
  const before=JSON.stringify(rec),d=caDress(rec)
  assert.equal(JSON.stringify(rec),before,'Входная поза изменена '+rec.actor)
  assert.equal(uniHands(rec,d),d)
  for(const k of skHands)checkHand(d,rec,k)
  return d
 }
 for(const id of ids){
  const role=caRole(id)
  for(let v=0;v<8;v++){
    const blank=caBlank(id,v)
    inspect(blank);tally.turns++
    if(!fast)for(const mode of ['walk','run']){
     const loop=caLoop(id,mode,v)
     for(const frame of loop){
      const d=inspect(frame)
      assert.equal(d.sol.alerts.length,0)
      if(mode==='run')for(const k of skHands){
       const limb=d.sol.limbs[k],bend=Math.abs(normalizeDeg(limb.thetaEnd-ang(sub2(limb.w,limb.e))+90))
       tally.maxRunAngle=Math.max(tally.maxRunAngle,bend);assert.ok(bend<=27)
      }
      tally.cycles++
     }
     inspect(caMix(loop[7],loop[0],.5,'linear'));tally.blends++
    }
  }
  for(const p of role.presets()){
    const rec=caFrom(id,p),d=inspect(rec);tally.poses++
    for(const k of skHands){
     const hold=uniPinGrip(rec,k),s=inspect(hold),back=inspect(uniPinGrip(hold,k,false))
     near(s.hands[k].socket,d.hands[k].socket,id+' фиксирует '+p.name)
     near(s.sol.limbs[k].support,d.hands[k].socket,id+' совмещение '+p.name)
     near(back.hands[k].socket,d.hands[k].socket,id+' снимает '+p.name)
     const edit=uniSetHand(rec,k,{j:[[0,0,20],[0,-19,0],[16,0,0]],s:35,guides:true,pin:true})
     const b=inspect(edit)
     const peer=k==='ra'?'la':'ra'
     same(d.hands[peer],b.hands[peer])
     assert.ok(b.parts.some(p=>p.guidePart&&p.handPart===k))
     assert.notDeepEqual(d.hands[k].fingers,b.hands[k].fingers)
     near(b.hands[k].wrist,d.hands[k].wrist,'жест меняет запястье')
     tally.edits++
     if(d.hands[k].custom){
       const item=z=>z.parts.filter(p=>p.handPart===k&&p.propPart).map(p=>p.paths)
       same(item(d),item(b));tally.special++
     }
     const restored=uniSetHand(edit,k,null)
     same(uniHandPose(rec,k),uniHandPose(restored,k))
    }
  }
  const home=caBlank(id,0)
  for(const k of skHands){
    for(const p of HA_GESTURES)for(const v of fast?[1,5,7]:HF_VIEWS.map((_,i)=>i+1)){
     const rec=uniSetHand(home,k,{p,v})
     const d=caDress(rec)
     checkHand(d,rec,k);tally.gestures++
     assert.equal(d.hands[k].q.v,v)
    }
    for(const v of [2,3,7,8]){
      const rec=uniSetHand(home,k,{p:'Ладонь',v,flat:true})
      const d=inspect(rec),fix=inspect(uniPinGrip(rec,k))
      near(d.hands[k].socket,fix.hands[k].socket,id+' упор')
      assert.equal(d.hands[k].q.flat,true);tally.flat++
    }
    for(let n=1;n<HF_PROP_NAMES.length;n++){
     const demo=uniGripPose(home,k,n),a=inspect(demo)
     if(n===6){
       const art=a.hands[k],src=bank.props[n+'_'+art.q.v]
       const mount=relMatrix(art.art,spinM(src.slot.pt,-hfNormal(art.q)-src.slot.rot,hfSocket(art.q)))
       const mouth=proj(a.mat.face,role.pins(a.opt.headView,a.opt.face).mouth)
       near(proj(mount,[86.2,12]),mouth,id+' мундштук')
       assert.ok(a.parts.findIndex(p=>p.handPart===k&&p.propPart===6)>a.last,id+' трубка перед лицом')
     }
     for(const v of hfAllowed(n)){
      const rec=uniSetHand(demo,k,{v}),d=caDress(rec)
      checkHand(d,rec,k);tally.props++
      assert.equal(d.hands[k].q.v,v)
     }
    }
    const a=uniSetHand(home,k,'free'),b=uniSetHand(home,k,'fist')
    const mix=caMix(a,b,.25,'linear')
    assert.equal(uniHandPose(mix,k).b[0],42);tally.blends++
    const manual=caBodyParam(home,{k,key:'roll',v:73})
    assert.equal(inspect(manual).u[k].roll,73)
  }
  for(const kind of ['rail','bar']){
    const a=uniSetPair(home,kind,0,false,-24),b=uniSetPair(home,kind,100,true,24)
    for(const gap of [-24,0,24])for(const amount of fast?[0,50,100]:Array.from({length:11},(_,i)=>i*10)){
      const rec=uniSetPair(home,kind,amount,true,gap),d=inspect(rec)
      assert.equal(d.parts.filter(p=>p.pairPart===kind).length,1)
      assert.equal(d.sol.alerts.length,0)
      for(const [i,k] of skHands.entries())near(d.pair.targets[i],d.hands[k].socket,id+' две руки '+kind)
      same(uniSetPair(uniSetHand(rec,'ra',{j:[[4,-5,2]]}),null),home)
      tally.paired++
    }
    for(const t of [.0625,.13,.25,.5,.75,.9]){
      const rec=caMix(a,b,t,'linear'),d=inspect(rec)
      assert.ok(d.pair.errors.every(x=>x<.003));tally.blends++
    }
  }
  for(const h of Object.keys(role.gestures()))for(const k of skHands){
    const rec=uniSetHand(home,k,h)
    inspect(rec)
  }
 }
 // Крепление Эмиля повторяет реальные входные данные. Его собственные
 // векторные части не нужны для теста цепочки и двойного отражения.
 for(const k of skHands)for(const v of [1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18]){
  const m=uniHandMeta('em',{limbs:{[k]:{contacts:[[0,0],rot2([0,36],-2)]}}})
  const t=hfBasePose('Гриф',v,uniHandSide(k))
  const rec={actor:'em',view:1,u:{...skNeutral(1),fingers:{[k]:t}},opt:{}}
  const attach=[[.99939,.0349,223.278],[-.0349,.99939,530.596]]
  const wrist=proj(attach,HF_PIN)
  const d=uniHands(rec,{meta:m,parts:[{key:k+'Slot',handPart:k,paths:[]}],mat:{[k]:attach},pins:{},u:rec.u,
       sol:{limbs:{[k]:{w:wrist,e:[305,460],thetaEnd:0}}}})
  checkHand(d,rec,k,true)
  const off=uniHandContact(m.limbs[k],rec.u,k,2)
  near(d.hands[k].socket,add2(wrist,off),'Эмиль · отражение')
  tally.emAdapters++
 }
 return tally
}
const data=engine('return ('+verify.toString()+')()',assert,process.argv.includes('--fast'))
console.log(JSON.stringify(data,null,2))
