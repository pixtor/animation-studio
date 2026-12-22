'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const sharp=require('sharp');
const {compose}=require('./raster.cjs');
const {names,checkSvg}=require('./render.cjs');
const read=f=>fs.readFileSync(f,'utf8');
const mkdir=p=>fs.mkdirSync(p,{recursive:true});
const check=(ok,message)=>{if(!ok)throw Error(message)};
function bounds(data,w,h){
  let x0=w,x1=-1,y0=h,y1=-1,count=0;
  for(let i=0;i<w*h;i++){
    const j=i*4;
    check(data[j+3]===255,'Ожидался непрозрачный PNG');
    if(Math.min(data[j],data[j+1],data[j+2])>235)continue;
    const x=i%w,y=Math.floor(i/w);
    if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;
    count++;
  }
  return {x0,y0,x1,y1,count,margin:Math.min(x0,y0,w-1-x1,h-1-y1)};
}
async function inspect(dir){
 if(!dir)throw Error('Укажите каталог результата render.cjs');
 const sheets=JSON.parse(read(path.join(dir,'sheets.json'))),out=path.join(dir,'proof');
 const report={},phases=new Map();mkdir(out);
 for(const [name,info] of Object.entries(sheets)){
   check(names.includes(name),'Неизвестный лист '+name);
   const {width:w,height:h,poses}=info,action=name.split('-')[0];
   const file=path.join(dir,name+'.png'),meta=await sharp(file).metadata();
   check(w===(action==='run'?740:556)&&h===992&&meta.format==='png'&&meta.width===4*w&&meta.height===2*h,'Изменена сетка '+name);
   const sheet=read(path.join(dir,'svg',name+'.svg'));
   checkSvg(sheet,w,h);
   const hashes=new Set(),rows=[],hands=[[],[]],frames=[];
   if(poses){
     const key=JSON.stringify(poses.map(p=>[p.phase,p.contact]));
     if(phases.has(action))check(phases.get(action)===key,'Сбился ритм между ракурсами');
     phases.set(action,key);
   }
   for(let i=0;i<8;i++){
     const rect={left:i%4*w,top:Math.floor(i/4)*h,width:w,height:h};
     const pixels=await sharp(file).extract(rect).ensureAlpha().raw().toBuffer();
     hashes.add(crypto.createHash('sha256').update(pixels).digest('hex'));
     const raw={width:w,height:h,channels:4},box=bounds(pixels,w,h);
     const label=name+' '+(i+1);
     check(box.margin>2&&box.y1-box.y0>h*.64&&box.count>65000,'Проверьте границы и силуэт '+label);
     if(poses){
       const {id,phase,wrist,contact}=poses[i];
       check(sheet.includes('<g id="'+id+'"')&&sheet.includes(id+'-head"')&&sheet.includes(id+'-cuff-watch-left"'),'Неполные слои '+label);
       check(phase>=0&&phase<2&&(i===0?phase===0:phase>poses[i-1].phase),'Неверный порядок фаз '+label);
       check(contact.length===2&&(action==='run'||contact.some(Boolean)),'Потеря опоры '+label);
       for(let j=0;j<2;j++){
         const [x,y]=wrist[j],size=178;
         const left=Math.round(Math.max(0,Math.min(w-size,x-89)));
         const top=Math.round(Math.max(0,Math.min(h-size,y-(action==='run'?90:52))));
         check(x>0&&x<w&&y>0&&y<h,'Кисть за пределами кадра '+label);
         const crop=await sharp(pixels,{raw}).extract({left,top,width:size,height:size}).resize(225,225)
            .extend({top:1,bottom:1,left:1,right:1,background:'#eee'}).png().toBuffer();
         hands[j].push(crop);
       }
     }
     rows.push(box);
     frames.push(await sharp(pixels,{raw}).resize({width:248,height:390,fit:'contain',background:'#fff'}).png().toBuffer());
   }
   check(hashes.size===8,'Дубли кадров '+name);
   report[name]=rows;
   fs.writeFileSync(path.join(out,name+'.png'),await compose(frames,4,248,390));
   if(poses)fs.writeFileSync(path.join(out,name+'-hands.png'),await compose(hands.flat(),8,227,227));
   console.log(name,hashes.size,'фаз, минимальное поле',Math.min(...rows.map(b=>b.margin)),'px');
 }
 fs.writeFileSync(path.join(out,'bounds.json'),JSON.stringify(report,null,2)+'\n');
}
if(require.main===module)inspect(process.argv[2]).catch(e=>{console.error(e.message);process.exitCode=1});
