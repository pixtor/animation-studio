'use strict'
// Проигрываем команду со штатными рисунками и ключами, без подключения к файлу Figma.
const assert=require('node:assert/strict')
const source=require('./source.cjs')
const compile=new Function('figma',source.assets()+'\n'+source.kernel({plugin:true})+'\nreturn {akInstall,skGetMeta,skSetMeta,caGet,caPick,caSource,skRunChecks,hfTimeAt}')

async function test(timeline){
 const nodes=new Map()
 function make(type,id='test:'+nodes.size){
   const data={}
   const n={id,type,name:'',x:0,y:0,width:0,height:0,children:[],
     relativeTransform:[[1,0,0],[0,1,0]],
     getPluginData:k=>data[k]||'',setPluginData(k,v){assert.ok(Buffer.byteLength(v)<100000,k);data[k]=v},
     appendChild(child){this.insertChild(this.children.length,child)},
     insertChild(i,child){
       if(child.parent)child.parent.children=child.parent.children.filter(c=>c!==child)
       child.parent=this;this.children.splice(i,0,child)
     },
     remove(){this.removed=true;this.parent.children=this.parent.children.filter(c=>c!==this)},
     resize(width,height){Object.assign(this,{width,height})},
     resizeWithoutConstraints(w,h){this.resize(w,h)},
     rescale(s){this.resize(this.width*s,this.height*s)},
     addComponentProperty(k){return k+'#'+this.id},
     createInstance(){const i=make('INSTANCE');i.resize(this.width,this.height);i.source=this;return i},
     async loadAsync(){},
   }
   if(type==='FRAME'&&timeline)Object.assign(n,{
     timelines:[{id:'motion',duration:1}],manualKeyframeTracks:{},
     setTimelineDuration(id,duration){this.timelines[0].duration=duration},
     applyManualKeyframeTrack({name},track){this.manualKeyframeTracks[name]=track}
   })
   nodes.set(id,n);return n
 }
 function group(list,p,t){const g=make(t);p.appendChild(g);for(const n of list)g.appendChild(n);return g}
 const figma={
   createFrame:()=>make('FRAME'),createSection:()=>make('SECTION'),createText:()=>make('TEXT'),
   createVector:()=>make('VECTOR'),createRectangle:()=>make('RECTANGLE'),createComponent:()=>make('COMPONENT'),
   combineAsVariants:(a,p)=>group(a,p,'COMPONENT_SET'),group:(a,p)=>group(a,p,'GROUP'),
   getNodeByIdAsync:async id=>nodes.get(id),loadFontAsync:async()=>{},
   createPage:()=>assert.fail('В проекте доступны только три существующие страницы'),
   setCurrentPageAsync:async current=>assert.equal(current,page),
   viewport:{scrollAndZoomIntoView(){}},
 }
 const {akInstall,skGetMeta,skSetMeta,caGet,caPick,caSource,skRunChecks,hfTimeAt}=compile(figma)
 const main=make('PAGE','0:1'),page=make('PAGE','21:19638')
 main.name='Эмиль · Илья · Иван'
 const v=make('SECTION'),reserved=make('SECTION')
 Object.assign(v,{name:'Влад · Сборка и движение',x:1400,y:12,width:10550,height:6900})
 Object.assign(reserved,{x:3000,y:7300,width:4200,height:1100})
 page.appendChild(v);page.appendChild(reserved)
 const initial={nav:{cavlHome:v.id},refs:{vlBody:'old'},revision:7}
 skSetMeta(main,'castHome',initial)
 await assert.rejects(akInstall(),/исходный макет/)
 page.name='Андрей · Тимур · Влад'
 await assert.rejects(akInstall(async label=>{if(label.includes('восемь'))throw Error('остановка')}),/остановка/)
 assert.deepEqual(page.children,[v,reserved])
 assert.deepEqual(skGetMeta(main,'castHome'),initial)
 const result=await akInstall()
 const {nav,refs,revision}=skGetMeta(main,'castHome')
 assert.equal(revision,7);assert.equal(nav.cavlHome,v.id);assert.equal(refs.vlBody,'old')
 assert.equal(result.existing,false);assert.equal(result.play,timeline)
 const section=nodes.get(result.id)
 assert.equal(section.parent,page)
 assert.deepEqual(page.children,[v,reserved,section])
 assert.equal(section.x,v.x);assert(section.y>reserved.y+reserved.height)
 assert.equal(section.children.length,8)
 for(const [key,count] of [['akHead',12],['akBody',8]]){
   const set=nodes.get(refs[key])
   assert.equal(set.children.length,count)
   for(const [i,m] of set.children.entries()){
     const rec=caSource(caPick(m))
     assert.equal(rec.actor,'ak');assert.equal(rec.view??rec.q.turn,i)
     assert.equal(m.children[0].children.at(-1).componentPropertyReferences.visible,skGetMeta(set,'caSet').ctrl)
   }
 }
 assert.equal(nodes.get(nav.caakPoses).children.filter(n=>n.type==='FRAME').length,6)
 for(const key of ['Talk','Walk','Run']){
   const stage=nodes.get(nav['caak'+key]),d=caGet(stage)
   assert.equal(caPick(stage).kind,'actorMotion')
   assert.equal(d.rec.actor,'ak')
   assert.ok(key==='Talk'?new Set(d.marks.map(m=>m.q.mouth)).size>=4:d.marks.length===8)
   if(timeline)assert.deepEqual(skRunChecks(stage,hfTimeAt(stage),d.clip.seq).problems,[])
   else assert.match(stage.name,/Ключи/)
 }
 for(const actor of ['tm','kr']){
   const created=await akInstall(undefined,actor)
   assert.equal(created.existing,false)
   const {refs,nav}=skGetMeta(main,'castHome')
   assert.equal(nav['ca'+actor+'Home'],created.id)
   const current=nodes.get(created.id)
   assert.ok(current.y>section.y+section.height)
   for(const [suffix,count] of [['Head',12],['Body',8]]){
     const set=nodes.get(refs[actor+suffix])
     assert.equal(set.children.length,count)
     for(const m of set.children)assert.equal(caSource(caPick(m)).actor,actor)
   }
   for(const key of ['Talk','Walk','Run']){
     const clip=caGet(nodes.get(nav['ca'+actor+key]))
     assert.equal(clip.rec.actor,actor)
     assert.ok(clip.marks.every(p=>p.actor===actor))
   }
   const size=nodes.size
   assert.deepEqual(await akInstall(undefined,actor),{...created,existing:true})
   assert.equal(nodes.size,size)
 }
 assert.equal(page.name,'Андрей · Тимер · Кореш · Влад · Аскар')
 const count=nodes.size
 assert.deepEqual(await akInstall(),{...result,existing:true})
 assert.equal(nodes.size,count)
 console.log('Аскар, Тимер, Кореш · по 20 вариантов, 6 поз, 3 дубля, сохранение ссылок и повторное открытие проверены '+(timeline?'с Motion.':'без Motion.'))
}
test(true).then(()=>test(false)).catch(error=>{console.error(error);process.exitCode=1})
