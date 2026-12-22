'use strict';
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert/strict');
const root=path.dirname(__dirname);
const src=process.env.FIGMA_SOURCE||path.resolve(root,'..','..','Slonyata-Figma-Source');
const bankPath=path.join(root,'..','data','foot-skins.json');
const read=f=>fs.readFileSync(f,'utf8').replace(/^\uFEFF/,'');
const spec=JSON.parse(read(path.join(src,'modules.json')));
const skin=JSON.parse(read(bankPath));
const roles=['il','iv','an','tm','vl','aa'];
const all=spec.main.filter(n=>!['hfMovieMain'].includes(n));
const source=all.map(n=>read(path.join(src,'src',n+'.js')));
const files=fs.existsSync(path.join(root,'modules.json'))?JSON.parse(read(path.join(root,'modules.json'))):[];
const api=files.map(n=>read(path.join(root,n)));
const resort=path.join(root,'..','resort-timur','resortKeds.js');
if(fs.existsSync(resort))api.push(read(resort));
const ctx={console,assert,skin};
vm.createContext(ctx);
const bridge=process.argv[2]==='emil';
const patchEmil=require('../patch-emil.cjs');
let project=source.join('\n');
if(bridge){
 const changed=patchEmil(Object.fromEntries(all.map((name,i)=>[name,source[i]])));
 project=patchEmil(project);
 assert.equal(project,all.map(k=>changed[k]).join('\n'));
}
const raw=project+'\nfoCache.skin=skin;\n'+api.join('\n')+
 (bridge?'\nFO_SHOES.push(...uniFEStyles());foCache.sets.run={};foCache.sets.court={};':'');
vm.runInContext(raw,ctx,{filename:'figma.js'});
const {caMeta,caLoop,caRole,caDress,caBlank,caPose,caFloor,caFloorPhases,skKinematics,skNeutral,proj,add2,sub2,rot2,dist2,r,unified}=ctx;
if(ctx.uniFeetDress){
  ctx.caDressOriginal=caDress;
  ctx.caDress=rec=>{const meta=caMeta(rec.actor,rec.view),u=ctx.uniFeetPrepare(rec,meta);
   return ctx.uniFeetDress(rec,caDress({...rec,u}))};
}
const local=f=>read(path.join(__dirname,f+'.js'));
const test=process.argv[2]||'inspect';
const args=process.argv.slice(3);
const render=(...args)=>require('./render.cjs')(...args);
eval(local(test));
