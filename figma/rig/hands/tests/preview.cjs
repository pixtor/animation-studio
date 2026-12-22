'use strict'
// Необязательные листы визуальной проверки. Запись только во внешний каталог.
const path=require('node:path')
const fs=require('node:fs')
const os=require('node:os')
const sharp=require('sharp')
const engine=require('./engine.cjs')
const out=process.argv[3]||fs.mkdtempSync(path.join(os.tmpdir(),'slonyata-hands-'))
fs.mkdirSync(out,{recursive:true})
const opts=process.argv.slice(4)
function svgRows(entries,columns,maxWidth){
 let id=0,defs=''
 const w=maxWidth,h=Math.round(w*entries[0].box[3]/entries[0].box[2])
 const paint=p=>{
  if(!p.grad)return p.fill||'none'
  const tag='g'+(++id)
  defs+='<linearGradient id="'+tag+'" x1="0%" y1="0%" x2="0%" y2="100%">'+p.grad.colors.map((c,i)=>'<stop offset="'+((p.grad.stops?.[i]??i/(p.grad.colors.length-1))*100)+'%" stop-color="'+c+'"/>').join('')+'</linearGradient>'
  return 'url(#'+tag+')'
 }
 const layer=l=>{
  let markup='',clip=''
  for(const p of l.paths){
   const rule=p.rule==='EVENODD'?'evenodd':'nonzero'
   if(p.mask){
    clip='c'+(++id)
    defs+='<clipPath id="'+clip+'"><path d="'+p.d+'" clip-rule="'+rule+'" fill-rule="'+rule+'"/></clipPath>'
    continue
   }
   const a='fill="'+paint(p)+'" stroke="'+(p.stroke||'none')+'" stroke-width="'+(p.w??1.7)+'" stroke-linecap="'+(p.cap==='NONE'?'butt':'round')+'" stroke-linejoin="round" fill-rule="'+rule+'" opacity="'+(p.opacity??1)+'"'
   markup+='<path d="'+p.d+'" '+a+(clip?' clip-path="url(#'+clip+')"':'')+'/>'
  }
  return markup
 }
 const body=entries.map(({parts,box},i)=>{
   const [x,y,a,b]=box,start='<svg x="'+((i%columns)*w)+'" y="'+(Math.floor(i/columns)*h)+'" width="'+w+'" height="'+h+'" viewBox="'+box.join(' ')+'">'
   return start+'<rect x="'+x+'" y="'+y+'" width="'+a+'" height="'+b+'" fill="'+(i%2?'#E9F3F4':'#F5F7FB')+'"/>'+parts.map(layer).join('')+'</svg>'
 }).join('')
 const svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+(w*columns)+'" height="'+(h*Math.ceil(entries.length/columns))+'"><defs>'+defs+'</defs>'+body+'</svg>'
 if(/undefined|NaN|Infinity/.test(svg))throw Error('Некорректный вектор')
 return Buffer.from(svg)
}
async function sheet(name,entries,columns,width){
 const buf=svgRows(entries,columns,width)
 const info=await sharp(buf,{unlimited:true}).png().toFile(path.join(out,name+'.png'))
 console.log(name,info.width,info.height)
}
function render(){
 const [sheet,opts]=args;
 const actors=caAvailable().filter(t=>t.id!=='em').map(t=>t.id);
 const full=(rec,box=[0,0,854,1012])=>({parts:caDress(rec).parts,box});
 const hand=(rec,k,w=246,h=230)=>{
  const d=caDress(rec),[x,y]=d.hands[k].wrist;
  return {parts:d.parts,box:[x-w*.5,y-h*.5,w,h]}
 };
 const tasks=[];
 const add=(name,cols,width,build)=>{
  if(opts.length&&!opts.includes(name))return;
  tasks.push(()=>sheet(name,build(),cols,width))
 };
 const both=(cb)=>actors.flatMap(id=>skHands.flatMap(k=>cb(id,k)));
 add('neutral',8,184,()=>actors.flatMap(id=>skDirs8.map((_,v)=>full(caBlank(id,v)))));
 add('poses',6,239,()=>actors.flatMap(id=>caRole(id).presets().map(p=>full(caFrom(id,p)))));
 add('wrists',8,180,()=>actors.flatMap(id=>[0,1,2,3,4,5,6,7].map(v=>hand(caBlank(id,v),v<5?'la':'ra',160,187))));
 add('wristsFar',8,180,()=>actors.flatMap(id=>[0,1,2,3,4,5,6,7].map(v=>hand(caBlank(id,v),v<5?'ra':'la',160,187))));
 for(const k of skHands){
  add('held'+k,7,203,()=>actors.flatMap(id=>HF_PROP_NAMES.slice(1).map((_,i)=>full(uniGripPose(caBlank(id,0),k,i+1),[0,-50,854,840]))));
  add('grip'+k,7,203,()=>actors.flatMap(id=>HF_PROP_NAMES.slice(1).map((_,i)=>hand(uniGripPose(caBlank(id,0),k,i+1),k,337,314))));
 }
 add('pair',6,227,()=>actors.flatMap(id=>['bar','rail'].flatMap(type=>[0,50,100].map(level=>full(uniSetPair(caBlank(id,0),type,level),[0,type==='rail'?-310:0,854,1035])))));
 add('joins',8,185,()=>actors.flatMap(id=>[0,18,40,65,84,108,140,175].map(angle=>{
  const z=caBlank(id,0);z.u.ra.roll=angle;return hand(z,'ra',203,205)
 })));
 for(const name of ['walk','run'])for(let v=0;v<8;v++){
  add(name+v,8,172,()=>actors.flatMap(id=>caLoop(id,name,v).map(p=>full(p))));
 }
 if(typeof uaOriginal==='function')add('legacy',6,205,()=>actors.flatMap(id=>caRole(id).presets().map(p=>({parts:uaOriginal(caFrom(id,p)).parts,box:[0,0,854,1012]}))));
 add('custom',6,240,()=>actors.flatMap(id=>caRole(id).presets().map(p=>{
   const rec=caFrom(id,p),k=rec.opt.hands.ra==='free'?'la':'ra';
   return hand(rec,k,302,325)
 })));
 add('customBones',6,240,()=>actors.flatMap(id=>caRole(id).presets().map(p=>{
   const rec=caFrom(id,p),k=rec.opt.hands.ra==='free'?'la':'ra';
   return hand(uniSetHand(rec,k,{guides:true,pin:true}),k,302,325)
 })));
 add('gestures',10,143,()=>actors.flatMap(id=>HA_GESTURES.map((p,i)=>{
  const k=i%2?'la':'ra';
  return hand(uniSetHand(caBlank(id,0),k,{p,v:5}),k,190,228)
 })));
 add('aperture',4,250,()=>both((id,k)=>[3,7].map(v=>hand(uniSetHand(caBlank(id,0),k,{p:'Гриф',prop:0,v}),k,169,179))));
 return (async()=>{for(const t of tasks)await t()})()
}
engine('return ('+render.toString()+')()',sheet,opts).catch(err=>{console.error(err);process.exitCode=1})
