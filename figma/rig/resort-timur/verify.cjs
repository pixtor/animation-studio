'use strict'
// Запуск из корня проекта через node figma/rig/resort-timur/verify.cjs
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const source=require('../../plugin/source.cjs')
const data=Object.entries(source.data).map(([k,p])=>[k,JSON.parse(fs.readFileSync(path.join(__dirname,'../data',p+'.json'),'utf8'))])
const test=()=>{
 const tally={views:0,poses:0,motion:0,mix:0,shoes:0,pairs:0,gestures:0,turns:0,anchors:0,paths:0}
 let drift=0,slip=0
 function near(p,q){
   const delta=dist2(p,q)
   assert.ok(Number.isFinite(delta)&&delta<.002,'Сместилась опора '+p+' '+q)
   drift=Math.max(delta,drift)
   tally.anchors++
 }
 function frame(src,key){
   const rec={...src,outfit:'resort'},before=JSON.stringify(rec)
   const w=caDress(rec)
   assert.equal(before,JSON.stringify(rec),'Изменилась переданная поза')
   assert.equal(w.outfit,'resort')
   assert.ok(w.first>=0&&w.last>=w.first)
   assert.ok(w.parts.every((p,i)=>!!p.headPart===(i>=w.first&&i<=w.last)))
   const list=w.parts.map(z=>z.key)
   for(const name of ['neck','shirt','collar','palmPrint','laCuff','rlShorts','llShorts','raShoulder','laShoulder','belt','hip'])
      assert.equal(list.filter(z=>name===z).length,1,name+' '+key)
   for(const old of ['hood','hoodie','lining','laWatch','rlHem','llHem'])assert.ok(!list.includes(old),old)
   near(proj(w.mat.face,HD_P),w.sol.body.head)
   for(const k of skHands){
      const h=w.hands[k],j=w.sol.limbs[k]
      assert.equal(h.fingers.length,5)
      assert.ok(h.fingers.every(f=>f.points.length===4))
      near(h.wrist,j.w)
      near(proj(w.mat[k],[74,22]),j.w)
      if(w.pair)near(w.pins[k+'Grip'],h.socket)
   }
   for(const k of skFeet){
      const raw=w.u.feet?.[k]?.model
      assert.equal(w.feet[k].model,!raw||raw==='native'?'tm-resort':raw)
      near(w.pins[k+'Ankle'],w.sol.limbs[k].w)
      near(proj(w.mat[k],[120,120]),w.sol.limbs[k].w)
      assert.ok(list.indexOf(k+'Shoe')>list.indexOf(k+'B'))
   }
   for(const p of w.parts)for(const z of p.paths){
     assert.ok(z.d&&!/NaN|undefined|Infinity/.test(z.d)&&(!z.w||Number.isFinite(z.w)),p.key+' · '+z.name)
     if(z.grad)assert.equal(z.grad.colors.length,z.grad.stops.length)
     tally.paths++
   }
   tally[key]++
   return w
 }
 for(let v=0;v<8;v++){
   const rec=caBlank('tm',v),basic=caDress(caBlank('kr',v)),summer=frame(rec,'views')
   assert.ok(basic.parts.some(z=>z.key==='hoodie'))
   assert.notDeepEqual(basic.parts.filter(z=>z.headPart),summer.parts.filter(z=>z.headPart),'У Кореша и Тимера разные лица')
   assert.deepEqual(basic.sol.body,summer.sol.body)
   assert.deepEqual(basic.hands,summer.hands)
   const turn=uniCastView({...rec,outfit:'resort'},(v+1)%8,true)
   assert.equal(turn.outfit,'resort')
   frame(turn,'turns')
   for(const t of uniFeetModels('tm'))frame(uniFeetChange({...rec,outfit:'resort'},'both',{model:t.id}),'shoes')
   for(const k of skHands)for(const [i,p]of HA_GESTURES.entries()){
     frame(uniSetHand(rec,k,{p,v:(i+v*5)%18+1}),'gestures')
   }
   for(const mode of ['walk','run']){
     const loop=caLoop('tm',mode,v).map(x=>({...x,outfit:'resort'}))
     for(const [i,t] of loop.entries()){
       const d=frame(t,'motion'),low=caFloor(d)
       assert.equal(d.sol.alerts.length,0)
       if(mode==='walk'||i%4<2)slip=Math.max(slip,Math.abs(low-CA_BASELINE))
       if(mode==='run'&&i%4===3)assert.ok(low<CA_BASELINE-18,'Не отрывается от земли')
       for(const f of [.25,.5,.75])frame(caMix(t,loop[(i+1)%loop.length],f,'linear'),'mix')
     }
   }
 }
 assert.ok(slip<.2,'Сместился пол на '+slip)
 for(const w of tmPresets())frame(caFrom('tm',w),'poses')
 for(const kind of ['rail','bar'])for(let i=0;i<=100;i+=5){
   const pose=uniSetPair(caBlank('tm',0),kind,i)
   frame(pose,'pairs')
 }
 return {...tally,drift,slip}
}
const run=new Function('assert',...data.map(([name])=>name),source.kernel()+'\nreturn ('+test.toString()+')()')
console.log(run(assert,...data.map(([,value])=>value)))
