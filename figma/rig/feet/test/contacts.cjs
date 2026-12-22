'use strict';
// Из figma/rig/feet:
// node --import tsx test/contacts.cjs places all seat,stand,grip,bar short dense camera flip
// node --import tsx test/contacts.cjs places split seat,stand,grip,bar short dense camera
// node --import tsx test/contacts.cjs motion all
// node --import tsx test/contacts.cjs pins all
// node --import tsx test/contacts.cjs show native park-bench seat1 andrey,emil-r,ivan 380 wide
const path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../../../..');
const {formats}=require(path.join(root,'src/core/model.ts'));
const P=require(path.join(root,'src/rig/places.ts'));
const R=require(path.join(root,'src/rig/index.ts'));
const L=require(path.join(root,'src/data/locations.json'));
const [test='places',opt='native',...rest]=process.argv.slice(2);
const models=opt==='all'?['native','run','court','il','iv','an','tm','tm-resort','vl','aa','ak']:opt.split(',');
const owners=R.characters.map(p=>p.id).concat('emil-r','timur-r');
const names=process.env.FEET_ACTORS?.split(',')||owners;
const round=n=>Math.round(n*1000)/1000;
const legs=['ll','rl'];
const native={emil:'run','emil-r':'run',ilya:'il',ivan:'iv',timur:'tm','timur-r':'tm-resort',andrey:'an','alpha-andrey':'aa',vlad:'vl',askar:'ak'};
const context=(source,flip=false)=>({source,fit:'cover',zoom:1,x:.5,y:.5,flip});
function persona(name){
 const resort=name.endsWith('-r'),id=resort?name.slice(0,-2):name;
 return {resort,id}
}
function start(name,view=0){
 const {id,resort}=persona(name);
 const rig=R.neutral(id,view);if(resort)rig.outfit='resort';
 return {kind:'actor',character:id,rig,angle:0,scale:1,flip:false,x:0,y:0}
}
function equipped(id,pose,model){
 if(model==='native')return pose;
 if(model==='split')return R.setFoot(id,R.setFoot(id,pose,'ll',{model:'court'}),'rl',{model:'tm-resort'});
 return R.setFoot(id,pose,'both',{model})
}
function bottoms(d){
 const a=d.feet.ll.low,b=d.feet.rl.low;
 assert(Number.isFinite(a)&&Number.isFinite(b));
 return {floor:Math.max(a,b),upper:Math.min(a,b),spread:Math.abs(a-b),a,b}
}
function aggregate(samples,key='local'){
 const sorted=samples.filter(z=>Number.isFinite(z[key])).sort((a,b)=>a[key]-b[key]);
 if(!sorted.length)return null;
 const first=sorted[0],last=sorted[sorted.length-1],peak=Math.abs(first[key])>Math.abs(last[key])?first:last;
 const pick=k=>round(sorted[Math.floor((sorted.length-1)*k)][key]);
 return {n:sorted.length,low:pick(0),p10:pick(.1),p50:pick(.5),p90:pick(.9),high:pick(1),off:sorted.filter(a=>Math.abs(a[key])>1).length,big:sorted.filter(a=>Math.abs(a[key])>8).length,worst:peak.tag}
}
function group(samples,field,key='local'){
 const map={};
 for(const a of samples)(map[a[field]]||=[]).push(a);
 return Object.fromEntries(Object.entries(map).map(([k,v])=>[k,aggregate(v,key)]))
}
const vectorDistance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const project=(actor,[x,y])=>[actor.x+(actor.flip?-1:1)*actor.scale*(x-427),actor.y+actor.scale*(y-506)];
function snapInfo(name,model,source,p,format,flip=false){
 const bg=P.focusPoint(context(source,flip),format,p);
 const actor=start(name,p.view),id=actor.character;
 actor.rig=equipped(id,actor.rig,model);
 const at=P.snap(actor,p,bg,format),cam=P.cameraBox(bg,format);
 const d=R.resolve(id,at.rig),f=bottoms(d);
 assert.equal(at.rig.outfit,actor.rig.outfit);
 for(const side of legs){
  const expected=model==='native'?native[name]:model==='split'?(side==='ll'?'court':'tm-resort'):model;
  assert.equal(d.feet[side].model,expected,name+' '+source+' '+p.id+' '+side)
 }
 const target=p.type==='stand'?p.y:p.feet?.[1]??p.floor;
 const floorWorld=project(at,[0,f.floor])[1],base=cam.canvas(p.x,target)[1];
 const px=floorWorld-base,local=px/at.scale;
 const pins=['ra','la'].filter(k=>at.rig.u[k].pin);
 const drift=Math.max(0,...pins.map(k=>d.solution.limbs[k].drift));
 const grasp=p.type==='grip'||p.type==='bar';
 const bar=p.type==='bar';
 let error=0;
 if(grasp){
  const goals=bar?[p.left,p.right]:[[p.x,p.y]];
  const spots=goals.map(q=>cam.canvas(...q)).sort((a,b)=>a[0]-b[0]);
  const sockets=pins.map(k=>project(at,d.hands[k].socket)).sort((a,b)=>a[0]-b[0]);
  assert.equal(spots.length,sockets.length);
  error=Math.max(...spots.map((q,i)=>vectorDistance(q,sockets[i])))/at.scale
 }
 const origin=project(at,at.dock.origin),marker=cam.canvas(p.x,p.y);
 const center=vectorDistance(origin,marker)/at.scale;
 if(p.type==='seat'){
  const [x,y]=d.solution.body.hip;
  assert(vectorDistance(project(at,[x,y+(id==='emil'?41:44)]),marker)<.01)
 }else if(p.feet){
  const feet=project(at,[d.solution.body.hip[0],f.floor]);
  assert(vectorDistance(feet,cam.canvas(...p.feet))<.01)
 }
 const floor=bar?Math.max(0,local):Math.abs(local);
 const delta=Math.max(floor,error,center,drift);
 const scene={source,name,model,sample:p.id,type:p.type,view:p.view,local,px,spread:f.spread,drift,error,delta,center,full:at.dock.full,tag:[name,model,source,p.id].join('/')};
 return {scene,actor:at,cam,bg,d,f,target}
}
function verify(samples,key,tol=.01){
 for(const s of samples)assert(Math.abs(s[key])<tol,s.tag+' '+key+'='+s[key]);
}
function appPlaces(){
 const out=[];
 const types=(rest[0]||'seat,stand,grip,bar').split(',');
 const focus=new Set();
 for(const [source,location]of Object.entries(P.places)){
  if(!location.usable)continue;
  const desc=L.find(q=>q.id===source),format=desc.width>desc.height?'16:9':'9:16';
  for(const p of location.points){
   if(!types.includes(p.type))continue;
   if(p.type==='stand'&&!rest.includes('dense')){
    if(focus.has(p.view))continue;
    focus.add(p.view)
   }
   for(const name of names)for(const model of models){
    const sample=snapInfo(name,model,source,p,format,rest.includes('flip'));
    if(rest.includes('camera'))checkCamera(sample,p,format);
    out.push(sample.scene)
   }
  }
 }
 for(const type of types){
  const list=out.filter(s=>s.type===type);
  const body=type==='bar'?{clearance:aggregate(list.map(s=>({...s,local:-s.local})))}:{ground:aggregate(list)};
  console.log(type,JSON.stringify({...body,contact:aggregate(list,'delta')}));
  if(!rest.includes('short'))console.log('by actor',JSON.stringify(group(list,'name','delta')));
  if(rest[1]==='full')console.log('by scene',JSON.stringify(group(list,'source','delta')));
  const off=list.filter(s=>s.delta>.009).sort((a,b)=>b.delta-a.delta);
  if(off.length)console.log('worst',JSON.stringify(off.slice(0,8).map(s=>[s.tag,round(s.local),round(s.error),round(s.drift)])))
 }
 assert(out.length);
 verify(out,'delta')
}
function checkCamera({actor,d,f,scene,bg,target},p,format){
 const modified={...bg,zoom:bg.zoom*1.14,x:.31,y:.39,flip:!bg.flip};
 const next=P.placeActors({layers:[actor],bg:modified},format)[0],cam=P.cameraBox(modified,format);
 const point=project(next,actor.dock.origin);
 assert(vectorDistance(point,cam.canvas(p.x,p.y))<.01);
 assert(vectorDistance(cam.image(...point),[p.x,p.y])<.001);
 assert.equal(next.rig,actor.rig);
 const dy=project(next,[0,f.floor])[1]-cam.canvas(p.x,target)[1];
 assert(p.type==='bar'?dy<0:Math.abs(dy)<.01,scene.tag);
 if(p.type==='grip'){
  const k=next.rig.u.la.pin?'la':'ra';
  assert(vectorDistance(project(next,d.hands[k].socket),point)<.015,scene.tag);
 }
}
function gait(){
 const out=[];
 for(const name of names)for(const kind of ['walk','run'])for(let view=0;view<8;view++){
  const {id,resort}=persona(name),seq=R.cycle(id,kind,view);
  assert.equal(seq.length,8);
  for(const [i,z]of seq.entries()){
   if(resort)z.outfit='resort';
   const base=bottoms(R.resolve(id,z)).floor;
   for(const model of models){
    const pose=equipped(id,z,model),d=R.resolve(id,pose),f=bottoms(d);
    const status=kind==='walk'?'walk':i%4===3?'air':i%4===2?'takeoff':'run';
    const local=f.floor-base,delta=f.floor-990;
    const drift=Math.max(...legs.map(k=>d.solution.limbs[k].drift));
    const pins=legs.filter(k=>pose.u[k].pin&&pose.u[k].anchor&&pose.u[k].aim);
    const snap=Math.max(0,...pins.map(k=>Math.hypot(...d.feet[k].contacts[pose.u[k].anchor].map((n,j)=>n-pose.u[k].aim[j]))));
    out.push({name,kind,status,model,view,phase:i+1,local,delta,floor:f.floor,spread:f.spread,drift,pins:pins.length,snap,tag:[name,model,kind,view,i+1].join('/')})
   }
  }
 }
 const classic=out.filter(z=>!z.name.startsWith('emil')),em=out.filter(z=>z.name.startsWith('emil'));
 console.log('motion',JSON.stringify({local:aggregate(out),drift:aggregate(out,'drift'),pinned:aggregate(out.filter(z=>z.pins),'snap')}));
 console.log('non-Emil rigs',JSON.stringify(group(classic,'status','delta')));
 console.log('emil',JSON.stringify(group(em,'status','floor')));
 const side=em.filter(z=>z.view===2||z.view===6);
 console.log('emil profile',JSON.stringify(group(side,'status','floor')));
 verify(out,'local');
 verify(out.filter(z=>z.pins),'snap');
}
function pinTests(){
 const out=[];
 for(const name of names)for(let view=0;view<8;view++){
  const {character:id,rig}=start(name,view);
  for(const model of models){
   const orig=equipped(id,rig,model);
   const ground=bottoms(R.resolve(id,orig)).floor;
   for(const k of legs){
    for(let i=1;i<4;i++){
     let v=R.setFoot(id,orig,k,{plant:i,guide:true});
     for(const change of i===1?[null,{rock:93},{rock:-87},{rock:0,tip:15,flex:31},{angle:12}]:[null]){
      if(change)v=R.setFoot(id,v,k,change);
      const d=R.resolve(id,v),a=v.u[k].anchor,t=v.u[k].aim;
      const drift=d.solution.limbs[k].drift,local=d.feet[k].low-ground;
      const pin=Math.hypot(...d.feet[k].contacts[a].map((q,j)=>q-t[j]));
      out.push({name,view,k,model,drift,local,pin,tag:[name,model,k,view,i,a,JSON.stringify(change)].join('/')})
     }
    }
   }
  }
 }
 console.log('pins',JSON.stringify({local:aggregate(out),drift:aggregate(out,'drift'),pin:aggregate(out,'pin')}));
 verify(out,'pin');verify(out,'drift');
}
if(test==='places')appPlaces();
if(test==='motion')gait();
if(test==='pins')pinTests();
async function show(){
 const {createCanvas,Path2D,loadImage}=require('@napi-rs/canvas');
 const [source='park-bench',id='seat1',selection='andrey,emil-r,ivan']=rest;
 const actors=selection.split(','),p=P.places[source].points.find(x=>x.id===id);
 const desc=L.find(q=>q.id===source),wide=desc.width>desc.height;
 const format=wide?'16:9':'9:16';
 const [w,h]=formats[format],im=await loadImage(path.join(root,'locations',source.replace('-','/')+'.png'));
 const panel=Number(rest[3])||360;
 const test=actors.map(n=>snapInfo(n,models[0],source,p,format,rest.includes('flip')));
 const factor=rest.includes('wide')?1:Math.max(1,Math.min(3,.88/p.height));
 const scale=panel/h*factor,W=Math.round(panel*w/h),cols=Math.min(actors.length,wide?2:5),rows=Math.ceil(actors.length/cols);
 const c=createCanvas((W+4)*cols,(panel+25)*rows),g=c.getContext('2d');g.fillStyle='white';g.fillRect(0,0,c.width,c.height);
 for(const [i,t]of test.entries()){
  const {actor:a,d,cam,bg,scene}=t;
  g.save();g.translate((i%cols)*(W+4),Math.floor(i/cols)*(panel+25)+22);
  g.fillStyle='#192e44';g.font='bold 14px Arial';g.fillText(actors[i]+' '+round(scene.delta)+'px',3,-4);
  g.beginPath();g.rect(0,0,W,panel);g.clip();
  const dx=Math.min(0,Math.max(W-w*scale,W*.5-a.x*scale)),dy=Math.min(0,Math.max(panel-h*scale,panel*.5-a.y*scale));
  g.translate(dx,dy);g.scale(scale,scale);
  g.save();if(bg.flip){g.translate(w,0);g.scale(-1,1)}g.drawImage(im,cam.x,cam.y,cam.w,cam.h);g.restore();
  g.save();g.translate(a.x,a.y);g.scale(a.flip?-a.scale:a.scale,a.scale);g.translate(-427,-506);
  for(const layer of d.layers){
   g.save();
   for(const z of layer.paths){
    const path=new Path2D(z.d);
    if(z.mask){g.clip(path);continue}
    g.globalAlpha=z.opacity??1;
    if((z.fill&&z.fill!=='none')||z.grad){g.fillStyle=z.fill&&z.fill!=='none'?z.fill:z.grad.colors[0];g.fill(path,z.rule==='EVENODD'?'evenodd':'nonzero')}
    if(z.stroke&&z.stroke!=='none'){g.strokeStyle=z.stroke;g.lineWidth=z.w||1;g.lineCap='round';g.lineJoin='round';g.stroke(path)}
   }
   g.restore();
  }
  g.restore();
  if(!rest.includes('clean')){
   const mark=(q,color)=>{
    const [x,y]=cam.canvas(...q);
    g.strokeStyle=color;g.lineWidth=1.5/scale;
    g.beginPath();g.arc(x,y,4/scale,0,Math.PI*2);g.stroke();
   };
   mark([p.x,p.y],'#f40b5e');
   if(p.type==='bar'){mark(p.left,'#f40b5e');mark(p.right,'#f40b5e')}
   const level=cam.canvas(0,t.target)[1];
   g.beginPath();g.moveTo(a.x-180*a.scale,level);g.lineTo(a.x+180*a.scale,level);g.lineWidth=1.3/scale;g.strokeStyle='#27ebbc';g.stroke();
  }
  g.restore();
 }
 console.log(c.toDataURL('image/jpeg',.91));
}
if(test==='show')show().catch(e=>{console.error(e);process.exitCode=1});
