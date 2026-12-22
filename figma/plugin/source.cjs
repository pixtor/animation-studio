'use strict'
const fs=require('node:fs')
const path=require('node:path')
const modules=require('./modules.json')
const read=(...p)=>fs.readFileSync(path.join(__dirname,...p),'utf8')
const join=list=>list.map(k=>read('src',k+'.js')).join('\n')
const extra=['feet','hands','resort-emil','resort-timur','resort-drinks','items-pocket','items-sport','items-desk','action-grips']
const data={'UNI_EM':'emil','UNI_FOOT_SKINS':'foot-skins','UNI_HAND_ASSETS':'hand-assets'}
function assets(wrap){
 return Object.entries(data).map(([k,p])=>{
  const json=read('../rig/data',p+'.json')
  return 'const '+k+'='+ (wrap?wrap(json):json)
 }).join('\n')
}
function kernel({plugin=false}={}){
 const entry=modules.main.at(-1)
 if(entry!=='hfMovieMain')throw Error('Проверьте точку входа плагина.')
 const b=join(modules.main.slice(0,-1))
 const common=[...extra.flatMap(dir=>JSON.parse(read('../rig',dir,'modules.json')).map(file=>read('../rig',dir,file))),read('../rig/arm-depth.js'),read('../rig/pushup.js'),read('../rig/emil.js'),read('../rig/common.js'),read('../rig/actions.js'),read('../rig/items.js')].join('\n')
 return (plugin?require('../rig/feet/patch-emil.cjs')(b):b)+'\n'+common+'\nuniFeetLoad(UNI_FOOT_SKINS);\n'
}
function main(){return assets()+'\n'+kernel({plugin:true})+'\n'+join(['hfMovieMain'])}
module.exports={assets,kernel,main,ui:()=>join(modules.ui),extra,data}
