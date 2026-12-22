'use strict';
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert/strict');
const root=path.dirname(__dirname);
const pluginRoot=path.resolve(root,'../../plugin');
const src=process.env.FIGMA_SOURCE||pluginRoot;
const plugin=path.resolve(src)===pluginRoot?require('../../../plugin/source.cjs'):null;
const bankPath=path.join(root,'..','data','foot-skins.json');
const read=f=>fs.readFileSync(f,'utf8').replace(/^\uFEFF/,'');
const skin=JSON.parse(read(bankPath));
const ctx={console,assert,skin};
vm.createContext(ctx);
const bridge=process.argv[2]==='emil';
function kernel(){
 if(plugin)return plugin.assets()+'\n'+plugin.kernel({plugin:bridge})+'\nuniEmLoad();';
 const spec=JSON.parse(read(path.join(src,'modules.json')));
 const all=spec.main.filter(n=>n!=='hfMovieMain');
 const source=all.map(n=>read(path.join(src,'src',n+'.js')));
 const files=fs.existsSync(path.join(root,'modules.json'))?JSON.parse(read(path.join(root,'modules.json'))):[];
 const api=files.map(n=>read(path.join(root,n)));
 const resort=path.join(root,'..','resort-timur','resortKeds.js');
 if(fs.existsSync(resort))api.push(read(resort));
 let project=source.join('\n');
 if(bridge){
  const patchEmil=require('../patch-emil.cjs');
  const changed=patchEmil(Object.fromEntries(all.map((name,i)=>[name,source[i]])));
  project=patchEmil(project);
  assert.equal(project,all.map(k=>changed[k]).join('\n'));
 }
 return project+'\n'+api.join('\n');
}
const raw=kernel()+'\nfoCache.skin=skin;\n'+
 (bridge?'\nFO_SHOES.push(...uniFEStyles());foCache.sets.run={};foCache.sets.court={};':'');
vm.runInContext(raw,ctx,{filename:'figma.js'});
const {caMeta,caLoop,caRole,caDress,caBlank,caPose,caFloor,caFloorPhases,skKinematics,skNeutral,proj,add2,sub2,rot2,dist2,r,unified}=ctx;
const roles=ctx.caAvailable().map(a=>a.id).filter(k=>k!=='em');
if(ctx.uniFeetDress&&!plugin){
  ctx.caDressOriginal=caDress;
  ctx.caDress=rec=>{const meta=caMeta(rec.actor,rec.view),u=ctx.uniFeetPrepare(rec,meta);
   return ctx.uniFeetDress(rec,caDress({...rec,u}))};
}
const local=f=>read(path.join(__dirname,f+'.js'));
const test=process.argv[2]||'inspect';
const args=process.argv.slice(3);
const render=(...args)=>require('./render.cjs')(...args);
eval(local(test));
