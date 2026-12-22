'use strict'
// node figma/rig/items-pocket/verify.cjs
// Движок и данные те же, что в локальном плагине Figma. Сеть и макет не нужны.
const assert=require('node:assert/strict')
const source=require('../../plugin/source.cjs')
const test=()=>{
 uniEmLoad()
 const counters={catalog:0,poses:0,projections:0,locks:0,examples:0,transforms:0,paths:0}
 const actors=caAvailable().map(a=>a.id)
 const codes=Array.from({length:12},(_,i)=>i+8)
 let maxPin=0,maxMove=0
 function verifyPath(p){
   assert.ok(p.name&&p.d&&/^M /.test(p.d),p.name)
   assert.ok(!/NaN|undefined|Infinity/.test(p.d),p.name)
   assert.ok(Number.isFinite(p.w)&&p.w>=0,p.name)
   assert.ok(p.stroke||p.fill,p.name)
   counters.paths++
 }
 for(const code of [8,9]){
   const base=uniDrinkProp(code)
   assert.deepEqual(uniDrinkProp(code,2),base)
   const snapshots=new Set()
   for(const v of [1,2,8]){
     const shot=uniDrinkProp(code,v)
     const item=uniItemArt(code,v)
     assert.deepEqual(item.back,shot.back,'Сохранить ракурс напитка '+code+'/'+v)
     assert.deepEqual(item.front,shot.front,'Ближние блики '+code+'/'+v)
     snapshots.add(JSON.stringify(shot))
   }
   assert.equal(snapshots.size,3,'Три разных ракурса напитка '+code)
 }
 for(const n of codes){
   for(let v=1;v<=18;v++){
     const item=n<10?uniDrinkProp(n,v):uniPocketItem(n,v)
     assert.ok(item.back.length&&Array.isArray(item.front))
     if(n>=10){
       assert.equal(item.gesture,uniPropGesture(n))
       assert.equal(item.preset,uniPropMode(n))
       assert.ok(item.name)
       const snapshot=JSON.stringify(item)
       item.back.length=0
       assert.equal(JSON.stringify(uniPocketItem(n,v)),snapshot,'Мутирующие векторы '+n)
     }
     const art=uniItemArt(n,v)
     const paths=art.back.concat(art.front)
     paths.forEach(verifyPath)
     const b=hdBounds(paths.flatMap(p=>cPath(p.d,offset(0,0))))
     assert.ok(b.l<0&&b.r>0&&b.b>0&&b.t<0,'Предмет не охватывает точку хвата '+n+'/'+v)
     assert.ok(b.w<180&&b.h<260,'Размер '+n+'/'+v)
     counters.catalog++
   }
 }
 function close(p,q,limit,label){
   const delta=dist2(p,q)
   assert.ok(Number.isFinite(delta)&&delta<limit,label+' '+delta)
   return delta
 }
 function run(rec,k,n,what){
   const ref=JSON.stringify(rec)
   const d=caDress(rec),h=d.hands[k],t=h.q,who=rec.actor+'/'+rec.view+'/'+n+'/'+k+'/'+t.v
   assert.equal(h.prop,n,who)
   assert.equal(t.side,uniHandSide(k),who)
   assert.equal(t.p,uniPropGesture(n),who)
   assert.equal(h.fingers.length,5,who)
   assert.equal(JSON.stringify(rec),ref,'Сборка изменила запись '+who)
   const art=uniItemArt(n,t.v)
   const parts=d.parts.filter(p=>p.handPart===k&&p.propPart===n)
   assert.equal(parts.length,art.front.length?2:1,who)
   assert.equal(parts[0].itemDepth,'far')
   const m=relMatrix(h.art,spinM([0,0],-hfNormal(t),uniPropSocket(t)))
   maxPin=Math.max(maxPin,close(proj(m,[0,0]),h.socket,.001,who))
   maxPin=Math.max(maxPin,close(h.socket,d.pins[k+'Grip'],.001,who))
   for(const g of parts){
     const layer=g.itemDepth==='far'?art.back:art.front
     assert.equal(layer.length,g.paths.length)
     if(g.itemDepth==='near'){
       assert.ok(d.parts.indexOf(g)>d.parts.findLastIndex(p=>p.handPart===k&&!p.propPart&&!p.guidePart),who)
     }
     g.paths.forEach(verifyPath)
     const local=cPath(layer[0].d,offset(0,0))[0].a
     const world=cPath(g.paths[0].d,offset(0,0))[0].a
     // uniHandPath записывает каждую координату с точностью 0,01.
     assert.deepEqual(proj(m,local).map(hfF),world)
     maxMove=Math.max(maxMove,close(proj(m,local),world,Math.SQRT2*.005+.000001,who))
     counters.transforms++
   }
   counters[what]++
   return h
 }
 for(const [who,make,n]of [['tm',uniDrinkTestTimur,8],['em',uniDrinkTestEmil,9]]){
   const r=make()
   assert.equal(r.actor,who)
   assert.equal(r.outfit,'resort')
   const h=run(r,'la',n,'examples')
   const top=proj(h.art,add2(uniPropSocket(h.q),rot2([0,-30],-hfNormal(h.q))))
   assert.ok(Math.abs(top[0]-h.socket[0])<.01&&top[1]<h.socket[1]-25,'Вертикаль напитка')
 }
 for(const actor of actors)for(const k of skHands)for(const n of codes){
   const summer=['tm','em'].includes(actor)
   const start=(view)=>({...caBlank(actor,view),...(summer?{outfit:'resort'}:{})})
   for(let v=0;v<8;v++)run(uniGripPose(start(v),k,n),k,n,'poses')
   const a=uniGripPose(start(k==='la'?1:7),k,n)
   for(const v of uniPropViews(n)){
     const q=uniSetHand(a,k,{v})
     const h=run(q,k,n,'projections')
     assert.equal(h.q.v,v)
   }
   const anchor=caDress(a).hands[k].socket
   const locked=uniPinGrip(a,k)
   const again=run(locked,k,n,'locks')
   maxPin=Math.max(maxPin,close(anchor,again.socket,.002,actor+' · '+k+' фиксация '+n))
   assert.equal(uniPinGrip(locked,k,false).u[k].pin,false)
 }
 return {...counters,actors:actors.length,maxPin,maxMove}
}
const run=new Function('assert',source.assets()+'\n'+source.kernel()+'\nreturn ('+test.toString()+')()')
console.log(run(assert))
