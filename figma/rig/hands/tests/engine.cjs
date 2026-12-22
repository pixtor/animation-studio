'use strict'
// Стенд работает с исходными модулями плагина или уже собранным ядром.
// Импортированные файлы читаются как текст и не перезаписываются.
const fs=require('node:fs')
const path=require('node:path')
const root=path.resolve(__dirname,'..')
const source=process.argv[2]||process.env.SLONYATA_RIG
if(!source)throw Error('Укажите каталог исходного плагина с modules.json вторым аргументом.')
const read=file=>fs.readFileSync(file,'utf8').replace(/\r/g,'')
// The studio plugin shares the complete rig with the editor. Its caDress
// already calls uniPrepare and uniHands, so the legacy adapter would wrap
// the same hands twice and leave out common.js and the character assets.
if(path.resolve(source)===path.resolve(root,'../../plugin')){
 const plugin=require('../../../plugin/source.cjs')
 const kernel=plugin.assets()+'\n'+plugin.kernel()+'\nuniEmLoad();\n'
 module.exports=(body,...args)=>new Function('args',kernel+body)(args)
 return
}
const names=JSON.parse(read(path.join(source,'modules.json'))).main
const base=names.filter(name=>name!=='hfMovieMain').map(k=>read(path.join(source,'src',k+'.js'))).join('\n')
const adapt=kernel=>kernel.replace("function hfContactVector(lm,u,k,anchor){","function hfContactVector(lm,u,k,anchor){\n if(lm.uniHand)return uniHandContact(lm,u,k,anchor);").replace(" return m\n}\nfunction caKey(u,p){"," return uniHandMeta(id,m)\n}\nfunction caKey(u,p){").replace(/caKey\((from|to|A|B)\.u\)/g,"uniHandsKey($1)").replace("function caDress(rec){","function uaOriginal(rec){").replace("function caGuides(p,sol){","function caDress(rec){const cur=uniHandsPrepare(rec);return uniHands(cur,uaOriginal(cur));}\nfunction caGuides(p,sol){").replace("lm.leg?151:153","lm.leg?151:(c.gripLimit||153)").replace("entries.map(w=>caFrom(id,w,name==='run'?2:3))","entries.map(w=>uniHandMotion(caFrom(id,w,name==='run'?2:3),name))")
const local=JSON.parse(read(path.join(root,'modules.json'))).map(k=>read(path.join(root,k))).join('\n')
const assets=JSON.parse(read(path.join(root,'../data/hand-assets.json')))
const kernel=base.includes('function uniHands(')?base:adapt(base)+'\n'+local
const extra=/(?:const|let|var) UNI_HAND_ASSETS\s*=/.test(kernel)?'':'const UNI_HAND_ASSETS=data;'
module.exports=(body,...args)=>new Function('data','args',kernel+'\n'+extra+'\n'+body)(assets,args)
