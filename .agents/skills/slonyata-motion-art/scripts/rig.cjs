'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {Path2D,SvgPen}=require('./svg.cjs');
const paintHead=require('./portrait.cjs');
const hands=require('./hands.cjs');

// Только для локального проверенного проекта. Берём фазы и ориентацию костей
// из его рисунков, не запускаем плеер и не меняем файлы движка.
module.exports=function makeArtist(project){
 const files=['hands','emil/tracksuit','gait','angles'];
 const src=files.map(f=>fs.readFileSync(path.join(project,'characters',f+'.js'),'utf8')).join('\n');
 const rig=vm.runInNewContext(src+'\n;({Gait,Angles,Hands,EmilSuit})',{Path2D},{timeout:2000});
 const {Gait,Angles,EmilSuit}=rig;
 hands(rig,Path2D);
 const side=j=>j.near?'left':'right';
 const layers={
   sleeve:j=>'sleeve-'+side(j),leg:(hip,j)=>'leg-'+side(j),
   trainer:(f,profile,far)=>'shoe-'+(far?'right':'left'),
   front:()=>'shoe-front',heel:()=>'shoe-sole',bentKnee:j=>'knee-'+side(j)
 };
 for(const [key,name] of Object.entries(layers)){
   const fn=EmilSuit[key];
   EmilSuit[key]=(g,...args)=>g.group(name(...args),()=>fn(g,...args));
 }
 return function frame(action,view,i){
   const q=Gait.keyPose('emil',action,i),w=action==='run'?740:556;
   const name=action+'-'+view+'-'+String(i+1).padStart(2,'0');
   const g=new SvgPen(name);
   g.translate(w/2,942);
   let count=0;
   // Вместо растровых фрагментов sit и turnaround рисуем голову в векторе
   // в той же системе координат. Маска среза и дублирующий кант не нужны.
   g.drawImage=()=>{
     g.save();count++;
     if(view!=='profile'){
       g.skip.add(g.clips.at(-1).path);g.clips=[];
       paintHead(g,view,Path2D);
     }else{
       g.clips=[];
       if(!q.head){
         const neck=new Path2D('M75 186 L128 166 L146 184 Q144 198 146 218 L80 238 Z');
         g.fillStyle='#a56340';g.fill(neck);g.strokeStyle='#120e0f';g.lineWidth=2.45;g.stroke(neck);
       }
       if(count===1)paintHead(g,'profile',Path2D);
       if(!q.head||count===2)paintHead(g,'collar',Path2D);
     }
     g.restore();
   };
   Angles.draw(g,q,view,null);
   // В двух позах ближний локоть перекрывает нижний конец застёжки.
   if(action==='run'&&view==='quarter'&&(i===3||i===4)){
     const cuff=g.items.indexOf('<g id="'+name+'-sleeve-left">');
     const tab=g.items.findIndex(p=>p.fill==='fill="#a8a8a5"');
     if(cuff<0||tab<=cuff||g.items[tab+1].fill!=='fill="#494744"')throw Error('Проверьте слои застёжки '+name);
     const pulls=g.items.splice(tab,2);
     g.items.splice(cuff,0,...pulls);
   }
   // В ракурсе вдоль предплечья складку у резинки ведём по дуге.
   // Здесь у каждой пары зеркальных поз свои контрольные точки.
   const frontFold=action==='run'&&view==='front'&&(i===1||i===5);
   const backFold=action==='run'&&view==='back'&&(i===2||i===6);
   if(frontFold||backFold){
     const left=i>=4,side=left?'left':'right';
     const after=g.items.indexOf('<g id="'+name+'-sleeve-'+side+'">');
     const dir=frontFold?(left?1:-1):(left?-1:1);
     const controls=frontFold?
       [[93,-462,92,-459,90,-457],[89,-455,88.6,-455,87.91,-455.75]]:
       [[117,-482,112,-482,110,-485],[108,-487,107,-489,107.05,-490.89]];
     const replacement=controls.map(coords=>'C'+coords.map((v,k)=>k%2?v:dir*v).join(' ')).join('');
     const edge=/L(-?[\d.]+ -[\d.]+)(C[^A-Z]+){2}(?=C)/;
     const revise=data=>data.replace(edge,'L$1'+replacement);
     let edits=0;
     if(after>=0)for(const item of g.items.slice(after+1)){
       if(item==='</g>')break;
       if(item.data?.length>300&&edge.test(item.data)){
         edits++;item.data=revise(item.data);
       }
       if(item.clips)for(const clip of item.clips)if(clip.data.length>300&&edge.test(clip.data)){
         clip.data=revise(clip.data);
       }
     }
     if(edits!==2)throw Error('Проверьте контур манжеты '+name);
   }
   const expected=view==='profile'&&q.head?2:1;
   if(count!==expected)throw Error('Изменилась схема слоёв головы '+name);
   const model=view==='profile'?q:Angles.project(q,Angles.camera(view));
   const wrist=model.joints.map(j=>[j.wrist[0]+w/2-(view==='profile'?q.x:0),j.wrist[1]+942]);
   return {...g.finish(),wrist,phase:q.u,contact:q.joints.map(j=>j.f.planted)};
 };
};
