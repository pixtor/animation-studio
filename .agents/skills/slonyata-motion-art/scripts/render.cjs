'use strict';
// node render.cjs <проверенный корень проекта> <новый каталог> [--frames] [run-quarter ...]
// node render.cjs --from-svg <каталог с SVG> <новый каталог> [--frames] [walk ...]
const fs=require('node:fs'),path=require('node:path');
const {svg}=require('./svg.cjs');
const {raster,compose}=require('./raster.cjs');
const names=['run','walk'].flatMap(a=>['','-back','-front','-quarter'].map(v=>a+v));
const cells=Array.from({length:8},(_,i)=>i);
const read=f=>fs.readFileSync(f,'utf8');
const mkdir=p=>fs.mkdirSync(p,{recursive:true});
const put=(p,body)=>fs.writeFileSync(p,body,{flag:'wx'});
function checkSvg(s,w,h){
  const root=s.match(/<svg\b[^>]*>/)?.[0];
  const attr=k=>root?.match(new RegExp('\\b'+k+'=["\\x27]([^"\\x27]+)["\\x27]'))?.[1];
  const dims=[0,0,w*4,h*2];
  const box=attr('viewBox')?.trim().split(/[\s,]+/).map(Number);
  if(!root||box?.length!==4||box.some((v,i)=>v!==dims[i]))throw Error('Нужен viewBox «'+dims.join(' ')+'»');
  if(/<image\b|<foreignObject|<script\b|<!DOCTYPE|\b(?:xlink:)?href\s*=\s*['"](?!#)|\burl\((?!#)|NaN|Infinity/i.test(s))throw Error('Ожидается автономный векторный лист');
  const ids=[...s.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]),all=new Set(ids);
  if(all.size!==ids.length)throw Error('Повторяющийся id в SVG');
  for(const [,id] of s.matchAll(/url\(#([^)]+)\)/g))if(!all.has(id))throw Error('Отсутствует '+id);
  return root;
}
// Из своих листов извлекаем ровно одну группу вместе с её масками.
// Сдвиг всего листа за границы окна ломает отсечение масок в resvg 2.6.
function splitPoses(s,w,h){
 const frame=/<g id="((?:run|walk)-(?:profile|front|back|quarter)-0[1-8])" transform="translate\((\d+) (\d+)\)">\n/g;
 const found=[...s.matchAll(frame)],defs=s.match(/<defs>\n([\s\S]*?)\n<\/defs>/)?.[1];
 if(!defs||found.length!==8||!s.slice(0,found[0].index).endsWith('<rect id="paper" width="'+w*4+'" height="'+h*2+'" fill="#fff"/>\n'))return null;
 const result=[];
 for(const [i,m] of found.entries()){
   if(Number(m[2])!==i%4*w||Number(m[3])!==Math.floor(i/4)*h)return null;
   const body=s.slice(m.index+m[0].length,found[i+1]?.index??s.lastIndexOf('</svg>'));
   if(!body.endsWith('\n</g>\n'))return null;
   const art=body.slice(0,-6);
   if((art.match(/<g\b/g)||[]).length!==(art.match(/<\/g>/g)||[]).length)return null;
   result.push({id:m[1],defs,art});
 }
 return result;
}
function cell(s,root,i,w,h){
 const attrs=root.replace(/\s(?:width|height|viewBox)\s*=\s*(?:"[^"]*"|'[^']*')/g,'').slice(0,-1);
 return s.replace(root,attrs+' width="'+w+'" height="'+h+'" viewBox="'+[i%4*w,Math.floor(i/4)*h,w,h].join(' ')+'">');
}
async function renderForeign(markup,w,h){
 const sharp=require('sharp');
 return sharp(Buffer.from(markup),{density:288}).flatten({background:'#fff'}).resize(w,h,{kernel:'lanczos3'})
   .ensureAlpha().png({compressionLevel:9}).toBuffer();
}
async function render(args){
 const from=args[0]==='--from-svg';
 if(from)args.shift();
 const frames=args.includes('--frames');
 const [input,output,...selected]=args.filter(v=>v!=='--frames');
 if(!input||!output||selected.some(v=>!names.includes(v)))throw Error('См. SKILL.md. Допустимые имена листов — '+names.join(', '));
 const source=path.resolve(input),out=path.resolve(output);
 if(!fs.existsSync(source)||fs.existsSync(out))throw Error('Укажите существующий источник и новый каталог результата');
 const make=from?null:require('./rig.cjs')(source);
 mkdir(path.join(out,'svg'));
 const manifest={};
 for(const name of new Set(selected.length?selected:names)){
   const [action,view='profile']=name.split('-');
   const w=action==='run'?740:556,h=992;
   const poses=from?null:cells.map(i=>make(action,view,i));
   const sheet=from?read(path.join(source,name+'.svg')):svg(poses,w,h,4);
   const root=checkSvg(sheet,w,h);
   put(path.join(out,'svg',name+'.svg'),sheet);
   const frameDir=path.join(out,'frames',name);
   if(frames)mkdir(frameDir);
   const isolated=from?splitPoses(sheet,w,h):poses;
   const images=[];
   for(const i of cells){
     const markup=isolated?svg([isolated[i]],w,h):cell(sheet,root,i,w,h);
     const png=await (isolated?raster:renderForeign)(markup,w,h);
     images.push(png);
     if(frames){
       const base=path.join(frameDir,name+'-'+String(i+1).padStart(2,'0'));
       if(!from)put(base+'.svg',markup);
       put(base+'.png',png);
     }
   }
   const img=await compose(images,4,w,h);
   put(path.join(out,name+'.png'),img);
   manifest[name]={width:w,height:h,cols:4,rows:2,poses:poses?.map(({id,phase,wrist,contact})=>({id,phase,wrist,contact}))};
   console.log(name,w*4+'x'+h*2,images.length,'кадров');
 }
 put(path.join(out,'sheets.json'),JSON.stringify(manifest,null,2)+'\n');
}
if(require.main===module)render(process.argv.slice(2)).catch(e=>{console.error(e.message);process.exitCode=1});
module.exports={names,cell,checkSvg,splitPoses};
