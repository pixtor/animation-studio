'use strict'
// node figma/rig/action-grips/verify.cjs
// Проверка локальной сборки. Читает слои тем же способом, что плагин и редактор.
const assert=require('node:assert/strict')
const source=require('../../plugin/source.cjs')
const test=()=>{
 uniEmLoad()
 const counters={frames:0,turns:0,contacts:0,surfaces:0,paths:0,grips:0}
 const actors=caAvailable().map(a=>a.id)
 const wardrobe=actors.map(id=>[id]).concat([['em','resort'],['tm','resort']])
 const max={mouth:0,step:0,anchor:0,liquid:0,lower:0,upper:0}
 const valid=(pt,label)=>assert.ok(pt.length===2&&pt.every(Number.isFinite),label)
 function render(rec,action,t){
   const code={phone:10,drink:4,curl:2}[action],k=action==='curl'?'ra':'la'
   const r=uniMotionGrip(rec,action,t)
   const d=caDress(r),h=d.hands[k],j=d.sol.limbs[k]
   const label=[r.actor,r.outfit||'',action,t].join('/')
   assert.equal(rec.actor,r.actor,label)
   assert.equal(rec.outfit,r.outfit,label)
   assert.equal(h.prop,code,label)
   assert.equal(h.q.p,uniPropGesture(code),label)
   assert.equal(h.q.side,uniHandSide(k),label)
   assert.equal(h.fingers.length,5,label)
   for(const p of [j.w,j.e,h.socket,h.wrist,d.pins[k+'Grip'],d.pins[k+'Hand']])valid(p,label)
   for(const c of [r.u[k].lenA,r.u[k].lenB])assert.ok(c>.11&&c<1.09,label+' длина '+c)
   max.upper=Math.max(max.upper,r.u[k].lenA)
   max.lower=Math.max(max.lower,r.u[k].lenB)
   max.anchor=Math.max(max.anchor,dist2(h.socket,d.pins[k+'Grip']),dist2(h.wrist,j.w))
   assert.ok(max.anchor<.02,label+' крепление '+max.anchor)
   assert.ok(d.parts[d.first]?.headPart&&d.parts[d.last]?.headPart,label)
   const item=d.parts.find(p=>p.handPart===k&&p.propPart===code)
   assert.equal(item.itemDepth,'far')
   const front=d.parts.findLastIndex(p=>p.handPart===k&&!p.propPart&&!p.guidePart)
   assert.ok(d.parts.indexOf(item)<front,label+' пальцы')
   if(r.actor==='em'&&!r.outfit&&k==='la'){
     const band=d.parts.findIndex(p=>p.key==='la-watch')
     const cuff=d.parts.findIndex(p=>p.key==='la-cuff')
     assert.ok(band>front&&cuff>front,label+' край рукава позади ладони')
   }
   if(action==='curl'&&h.q.v===9){
     const cuff=d.parts.findLastIndex(p=>[k+'-cuff',k+'Cuff','chain'].includes(p.key))
     assert.ok(cuff<d.parts.indexOf(item),label+' манжета')
   }
   for(const l of d.parts)for(const p of l.paths){
     assert.ok(p.d&&typeof p.d==='string'&&!/NaN|undefined|Infinity/.test(p.d),label+' '+l.key+' '+p.name)
     counters.paths++
   }
   if(code===4){
     const mask=item.paths.find(p=>p.mask),rim=item.paths.find(p=>p.name==='Мениск')
     assert.ok(mask&&rim,label)
     const poly=uniMotionContour(mask.d),y=cPath(rim.d,offset(0,0))[0].a[1]
     const area=uniMotionArea(uniMotionBelow(poly,y))/uniMotionArea(poly)
     const error=Math.abs(area-.346)
     assert.ok(error<.0005,label+' уровень '+error)
     max.liquid=Math.max(max.liquid,error)
     counters.surfaces++
     if(t>=.39&&t<=.62){
       const slot=UNI_HAND_ASSETS.props['4_'+h.q.v].slot
       const m=relMatrix(h.art,spinM(slot.pt,-hfNormal(h.q)-slot.rot,hfSocket(h.q)))
       const mouth=proj(d.mat.face,caHeadArt(r.actor,r.q).points.mouth)
       const target=proj(m,[66,26]),error=dist2(mouth,target)
       assert.ok(d.parts.indexOf(item)>d.last,label+' бутылка за лицом')
       assert.ok(error<2.1,label+' расстояние до губ '+error)
       max.mouth=Math.max(max.mouth,error)
       counters.contacts++
     }
   }
   counters.frames++
   return h
 }
 for(const [id,outfit]of wardrobe){
   const rec=caBlank(id,0)
   if(outfit)rec.outfit=outfit
   const snapshot=JSON.stringify(rec)
   for(const action of ['drink','phone','curl']){
     const frames=48
     const grip=new Set()
     let last=null
     for(let i=0;i<=frames;i++){
       const t=i/frames,h=render(rec,action,t)
       if(last)max.step=Math.max(max.step,dist2(h.socket,last))
       last=h.socket
       grip.add(h.q.v)
     }
     if(action==='curl')assert.deepEqual([...grip],[5,9,1])
     assert.deepEqual(uniMotionGrip(rec,action,0),uniMotionGrip(rec,action,1))
     assert.deepEqual(uniMotionGrip(rec,action,0),uniMotionGrip(rec,action,-1))
     assert.equal(JSON.stringify(rec),snapshot,'Изменена входная поза')
   }
 }
 assert.ok(max.step<50,'Рывок рукоятки '+max.step)
 for(const id of actors){
   for(let turn=0;turn<12;turn++){
     const rec=caBlank(id,0)
     rec.q=hdFrom({...rec.q,turn,smile:-15,browL:13,gazeY:-8,pitch:14})
     render(rec,'drink',.5)
     counters.turns++
   }
   for(const k of skHands)for(const v of hfAllowed(4)){
      const rec=uniSetHand(caBlank(id,0),k,{prop:4,p:'Хват',v})
      rec.u[k].roll=37*v
      const d=caDress(rec)
      const part=d.parts.find(p=>p.propPart===4&&p.paths.some(q=>q.mask))
      assert.ok(part)
      const poly=uniMotionContour(part.paths.find(p=>p.mask).d)
      const y=cPath(part.paths.find(p=>p.name==='Мениск').d,offset(0,0))[0].a[1]
      assert.ok(Math.abs(uniMotionArea(uniMotionBelow(poly,y))/uniMotionArea(poly)-.346)<.0005)
      counters.grips++
   }
 }
 for(const bar of ['rail','bar']){
   const rec=uniSetPair(caBlank('em',0),bar,35,true,0)
   const d=caDress(rec)
   const shaft=d.parts.indexOf(d.pair.part)
   assert.ok(shaft>=0)
   for(const k of skHands){
     const idx=d.parts.findLastIndex(p=>p.handPart===k&&!p.guidePart)
     assert.ok(shaft<idx)
     assert.ok(idx<d.parts.findIndex(p=>p.key===k+'-cuff'))
     if(k==='la')assert.ok(idx<d.parts.findIndex(p=>p.key==='la-watch'))
   }
 }
 return {actors:actors.length,outfits:wardrobe.length,...counters,max}
}
const run=new Function('assert',source.assets()+'\n'+source.kernel()+'\nreturn ('+test.toString()+')()')
console.log(run(assert))
