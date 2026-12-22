'use strict'
const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')
const modules = require('./modules.json')
const read = names => names.map(k => fs.readFileSync(path.join(__dirname,'src',k+'.js'),'utf8')).join('\n')
const core = require('./source.cjs')
const kernel = core.assets()+'\n'+core.kernel()
const test = body => new Function('result',kernel+'\n'+body)([])
const views = test("const issues=[];const list=[];for(const c of caAvailable().slice(1)){\n let count=0,paths=0,bad=0,maxErr=0,frames=0,keys=0;\n const id=c.id;const area=aa=>aa.reduce((t,l)=>t+l.paths.length,0);\n const states=c.presets().map(w=>caFrom(id,w));\n for(let v=0;v<8;v++){\n  states.push(caBlank(id,v));\n  for(const name of ['walk','run']){\n    const loop=caLoop(id,name,v);const track=caTrack(loop,{});frames+=track.frames.length;\n    states.push(...loop);states.push(caMix(loop[4],loop[5],.5,'ease'))\n  }\n }\n for(const rec of states){\n   const w=caDress(rec);count++;paths+=area(w.parts);\n   if(w.first<0)issues.push([id,count,'headPart']);\n   const err=dist2(proj(w.mat.face,HD_P),w.sol.body.head);maxErr=Math.max(maxErr,err);\n   for(const k of skLimbs)maxErr=Math.max(maxErr,dist2(proj(w.mat[k],k.endsWith('l')?[120,120]:[74,22]),w.sol.limbs[k].w));\n   for(const layer of w.parts)for(const p of layer.paths)if(!p.d||/NaN|undefined|Infinity/.test(p.d))issues.push([id,count,layer.key,'bad path']);\n   if(w.sol.alerts.length)bad++;\n   if(!Number.isFinite(err)||err>.11)issues.push([id,count,err])\n }\n for(let turn=0;turn<12;turn++)for(let i=0;i<18;i++){\n  const t=hdPreset(turn,i%12);hdSetMouth(t,i);const qa=caHeadArt(id,t);keys++;\n  if(!qa.points.root||hdPivot(turn)<5&&!qa.points.mouth)issues.push([id,turn,'no pin']);\n  for(const layer of qa.layers)for(const p of layer.paths)if(!p.d||/NaN|undefined|Infinity/.test(p.d))issues.push([id,turn,i,'face path'])\n }\n list.push([id,count,paths,bad,maxErr,frames,keys])\n}return {list,bad:issues.length,issues:issues.slice(0,10)}")
assert.equal(views.bad,0,JSON.stringify(views.issues))
assert.deepEqual(views.list.map(q=>q[0]),['il','iv','an','tm','kr','vl','aa','ak'])
assert.ok(views.list.every(r=>r[1]===158 && r[3]===0 && r[5]===128 && r[6]===216))
const feet = test("const issues=[];let n=0,worst=0,flight=0;\nfor(const a of caAvailable().slice(1))for(let v=0;v<8;v++)for(const mode of ['walk','run']){\n const h=caFloorPhases(a.id,mode,v);\n h.forEach((y,i)=>{\n  const must=mode==='walk'||i%4<=1||i%4===2&&!['il','tm','kr','ak'].includes(a.id);\n  if(must)worst=Math.max(worst,Math.abs(y-CA_BASELINE));\n  if(!must&&y<CA_BASELINE-1)flight++;\n  if(must&&Math.abs(y-CA_BASELINE)>.19||y>CA_BASELINE+.19||mode==='run'&&i%4===3&&y>CA_BASELINE-18)issues.push([a.id,v,mode,i,y]);\n  n++\n })\n}\nreturn [n,worst,flight,issues.slice(0,8)]")
assert.deepEqual(feet[3],[])
assert.equal(feet[0],views.list.length*8*2*8)
const limbs = test("for(const c of caAvailable().slice(1)){\n const name=c.id;let ix=0;const controls=Object.keys(c.gestures());\n for(let v=0;v<8;v++){\n  const blank=caBlank(name,v);\n  for(const k of skLimbs){\n    for(const [key,val]of [['swing',12],['fold',48],['roll',-12],['pin',true],['point',[340,603]],['layer','back']]){\n      const test=caBodyParam(blank,{key,k,v:val});const a=caDress(test);\n      if(!a.parts.length||a.parts.some(p=>p.paths.some(t=>/NaN|undefined|Infinity/.test(t.d))))throw Error('Кость '+name+' '+v+' '+k+' '+key)\n      ix++\n    }\n  }\n  for(const h of ['ra','la'])for(const gesture of controls){\n   const rec=caBodyParam(blank,{key:'hand',k:h,v:gesture});const a=caDress(rec);if(!a.parts.length)throw Error('Кисть '+name);ix++\n  }\n }\n result.push([name,ix])\n}\nreturn result")
const faces = test(`
let n=0
for(const actor of caAvailable())for(let i=0;i<HD_D.length;i++)for(let j=0;j<HD_MOODS.length;j++){
  const q=hdPreset(i,j)
  if(actor.id==='em'){if(q.turn!==i||q.emo!==j)throw Error('Параметры Эмиля');n++;continue}
  const p=caHeadLive(actor.id,q)
  if(!p.paths.length || p.paths.some(t=>!t[0]||/NaN|undefined|Infinity/.test(t[0])))throw Error(actor.id+' '+i+' '+j)
  n++
}
return n`)
assert.equal(faces,(views.list.length+1)*12*12)
assert.equal(test("return cPath(hfDisk([74,22],15.8),offset(0,0))[0].s.length"),4)
new Function(read(modules.main))
new Function(read(modules.ui).split('<script>')[1].split('</script>')[0])
console.log(JSON.stringify({actors:views.list.map(q=>q[0]),phases:feet[0],footError:feet[1],jointsAndGestures:limbs.reduce((s,t)=>s+t[1],0),faces}))
