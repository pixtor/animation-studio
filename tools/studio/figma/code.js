'use strict';
const TITLE='Слонята · Экспорт Эмиля';
function check(ok,msg){if(!ok)throw new Error(msg)}
function feedback(note){figma.ui.postMessage({type:'note',note})}
async function node(id){return figma.getNodeByIdAsync(id)}
function r(n){return Math.round(n*1000)/1000}
function basic(n){return n?[n.id,n.name,n.type,r(n.width||0),r(n.height||0),n.children?n.children.length:0]:null}
async function shot(files,n,name,w){if(n)files.push({name:name+'.png',bytes:await n.exportAsync({format:'PNG',constraint:{type:'WIDTH',value:w},useAbsoluteBounds:true})})}
async function prepare(){
 const p=await node('0:1');check(p&&p.type==='PAGE'&&p.name==='Эмиль','Нужен файл Эмиля');await p.loadAsync();
 for (const id of ['55:932351','21:19638']) {
  const page=await node(id); if(page&&page.type==='PAGE')await page.loadAsync();
 }
 figma.skipInvisibleInstanceChildren=false;
}
// Read-only export of the local Figma document. Paths use Figma's local coordinates.
// The dictionary preserves fills, expanded stroke geometry, mirrors, clips, and nested variants.
function vectorScene(){
 const data={version:1,paths:[],paints:[],roots:{},warnings:{},sets:{},counts:{},stats:{}}
 const knownPaths=new Map(),knownPaints=new Map()
 function warn(k,n){if(!data.warnings[k])data.warnings[k]=[0,n.id,n.name];data.warnings[k][0]++}
 function color(c,a){const hex=v=>('0'+Math.round(255*Math.max(0,Math.min(v,1))).toString(16)).slice(-2);return '#'+hex(c.r)+hex(c.g)+hex(c.b)+(a<1?hex(a):'')}
 function paint(a,n){
  if(a.type==='SOLID')return color(a.color,a.opacity)
  if(a.type==='GRADIENT_LINEAR'||a.type==='GRADIENT_RADIAL'){
   const t=a.gradientTransform
   return [a.type==='GRADIENT_RADIAL'?'r':'l',[t[0][0],t[1][0],t[0][1],t[1][1],t[0][2],t[1][2]],a.gradientStops.map(k=>[k.position,color(k.color,k.color.a*a.opacity)])]
  }
  warn('paint '+a.type,n);return '#00000000'
 }
 function pixels(v,n){
  if(!v||v===figma.mixed){if(v===figma.mixed)warn('mixed',n);return []}
  return v.filter(p=>p.visible!==false&&p.opacity!==0).map(p=>{
   const value=paint(p,n),key=JSON.stringify(value);
   if(!knownPaints.has(key)){knownPaints.set(key,data.paints.length);data.paints.push(value)}
   return knownPaints.get(key)
  })
 }
 function intern(arr){
  const out=[]
  for(const a of arr||[]){
   if(!a.data)continue
   const s=a.data
   if(!knownPaths.has(s)){knownPaths.set(s,data.paths.length+1);data.paths.push(s)}
   const id=knownPaths.get(s)
   out.push(a.windingRule==='EVENODD'?-id:id)
  }
  return out
 }
 function local(n,parent){
  if(!parent)return null
  const p=parent.absoluteTransform,m=n.absoluteTransform
  const a=p[0][0],b=p[1][0],c=p[0][1],d=p[1][1],e=p[0][2],f=p[1][2],det=a*d-b*c
  const x=m[0][2]-e,y=m[1][2]-f
  const pair=(x,y)=>[(d*x-c*y)/det,(-b*x+a*y)/det]
  const arr=pair(m[0][0],m[1][0]).concat(pair(m[0][1],m[1][1]),pair(x,y))
  return arr.map(v=>Math.round(v*100000)/100000)
 }
 function add(n,parent,root){
  if(parent&&(!n.visible||n.opacity===0))return null
  const group=n.type==='GROUP',nested=n.children&&n.type!=='BOOLEAN_OPERATION',m=local(n,parent)
  const o={n:n.name,t:n.type,w:r(n.width),h:r(n.height)}
  if(m)o.m=m;else o.id=n.id
  if(n.opacity!==1&&n.opacity!==undefined)o.a=r(n.opacity)
  if(n.isMask)o.mask=n.maskType||'ALPHA'
  if(n.clipsContent)o.clip=true
  if(n.variantProperties)o.v=n.variantProperties
  if(n.type==='INSTANCE'||n.type==='COMPONENT')o.ref=n.id.split(';').pop()
  if(!group){
   const f=pixels(n.fills,n),s=pixels(n.strokes,n)
   if(f.length||n.isMask){
    const paths=intern(n.fillGeometry)
    if(paths.length){o.fill=paths;o.f=f}
    else if(n.width>0&&n.height>0){
     if(n.type==='TEXT'){o.text=n.characters;o.font=n.fontSize}
     else if(!nested||n.isMask)warn('empty fill '+n.type,n)
     o.f=f
    }
   }
   if(s.length&&n.strokeWeight!==0){
    const paths=intern(n.strokeGeometry)
    if(paths.length){o.stroke=paths;o.s=s}
    else if(n.strokeWeight>0)warn('empty stroke '+n.type,n)
   }
   if(n.effects&&n.effects.length&&n.effects.some(e=>e.visible))warn('effects '+n.effects[0].type,n)
  }
  if(nested){
   let ch=Array.from(n.children)
   if(n.itemReverseZIndex){o.reversed=true;ch.reverse()}
   o.c=ch.map(x=>add(x,n,root)).filter(z=>z!==null)
  }
  if(!parent){
   const bb=n.absoluteRenderBounds,abs=n.absoluteTransform
   if(bb)o.bounds=[r(bb.x-abs[0][2]),r(bb.y-abs[1][2]),r(bb.width),r(bb.height)]
  }
  return o
 }
 return {data,add}
}
async function collect(batch,preview,extraInfo){
 await prepare();const scene=vectorScene(),files=[],info=scene.data;
 for(const key of Object.keys(batch)){
  const [id,start,end,mode]=batch[key],n=await node(id)
  if(!n){info.warnings['missing '+id]=key;continue}
  const children=n.type==='COMPONENT_SET'||mode==='children'?n.children:[n]
  info.sets[key]=[basic(n),children.length]
  info.roots[key]=[]
  const subset=children.slice(start||0,end)
  for(let i=0;i<subset.length;i++){
   const k=subset[i]
   if(i%8===0)feedback(n.name+' · '+(i+1)+'/'+subset.length)
   try{const item=scene.add(k,null,k);info.roots[key].push(item)}
   catch(error){throw new Error(key+'/'+i+' '+k.name+': '+String(error)+' '+String(error.stack).slice(0,230))}
   if(preview&&preview[key]&&preview[key].indexOf(i)>=0)await shot(files,k,key+i,Math.ceil(k.width))
   if(i%8===7)await new Promise(resolve=>setTimeout(resolve,16))
  }
 }
 info.stats={paths:info.paths.length,bytes:info.paths.reduce((a,s)=>a+s.length,0)}
 if(extraInfo)await extraInfo(info,files)
 return {info,files}
}
// One archive at a time limits peak plugin memory on large documents.
const batches={
  '01-actors':{"poses":["23:105965"],"actions":["31:151921"],"sport":["30:59583"],"press":["61:3861375"],"curl":["60:536708"],"curlBase":["60:542076"],"curlProfile":["31:153349"],"toast":["61:3953562"],"mug":["61:3953561"],"bench":["60:533844"],"props":["31:151511"]},
  '02-motion':{"walk":["61:3383542"]},
  '03-faces':{"head":["60:928500"],"mouth0":["16:1289"],"mouth1":["16:1418"],"mouth2":["16:1579"],"mouth3":["60:1249237"],"eyes0":["16:1729"],"eyes1":["16:1878"],"eyes2":["16:1983"],"eyes3":["60:1248927"],"eyes4":["60:1249102"],"brows0":["16:2018"],"brows1":["16:2054"],"brows2":["16:2081"],"brows3":["60:1248953"],"brows4":["60:1249128"]},
  '04-hands':{"hand":["57:1030587"]},
  '05-parts':{"right":["60:1852991"],"left":["60:1861346"],"leg":["23:95848"],"shoes":["16:209"],"watch":["23:91758"],"torso":["23:92082"]},
  '06-scenes':{"rest0":["33:332062"],"rest1":["33:332644"],"rest2":["33:333246"],"rest3":["33:333888"],"rest4":["33:334535"],"rest5":["33:334766"],"rest6":["33:335424"],"rest7":["33:336072"],"rest8":["33:336700"],"rest9":["33:337288"],"rest10":["33:337496"],"rest11":["33:338715"],"rest12":["33:339940"],"rest13":["33:341155"],"rest14":["33:342355"],"rest15":["33:342607"],"rest16":["33:343535"],"rest17":["33:344473"],"rest18":["33:345413"],"rest19":["33:346350"],"rest20":["33:346596"],"rest21":["33:347982"],"rest22":["33:349385"],"rest23":["33:350801"],"rest24":["33:352274"],"rest25":["33:419465"],"rest26":["33:419936"],"rest27":["33:420407"],"rest28":["33:420894"],"rest29":["33:421389"],"rest30":["33:421566"],"rest31":["33:422042"],"rest32":["33:422518"],"rest33":["33:422994"],"rest34":["33:423470"],"rest35":["33:561947"],"rest36":["33:562283"],"rest37":["33:562619"],"rest38":["33:562786"],"rest39":["33:563120"],"rest40":["33:563298"],"rest41":["33:563846"],"rest42":["33:564207"],"rest43":["33:564735"],"rest44":["33:565085"],"rest45":["33:565271"],"rest46":["33:565972"],"rest47":["33:566676"],"rest48":["33:567203"],"rest49":["33:567903"],"rest50":["33:568090"],"rest51":["33:569497"],"rest52":["33:570897"],"rest53":["33:572120"],"rest54":["33:573512"],"rest55":["33:370570"],"rest56":["33:371278"],"rest57":["33:371989"],"rest58":["33:372701"],"rest59":["33:373413"],"rest60":["33:373603"],"rest61":["33:374312"],"rest62":["33:374846"],"rest63":["33:375554"],"rest64":["33:376082"],"rest65":["33:376270"],"rest66":["33:377140"],"rest67":["33:377844"],"rest68":["33:378719"],"rest69":["33:379415"],"rest70":["33:379601"],"rest71":["33:380299"],"rest72":["33:380831"],"rest73":["33:381558"],"rest74":["33:382113"],"rest75":["33:382310"],"rest76":["33:382816"],"rest77":["33:383318"],"rest78":["33:383820"],"rest79":["33:384322"],"rest80":["33:384585"],"rest81":["33:385844"],"rest82":["33:387096"],"rest83":["33:388343"],"rest84":["33:389588"],"rest85":["33:389849"],"rest86":["33:391379"],"rest87":["33:392899"],"rest88":["33:394398"],"rest89":["33:396092"],"rest90":["33:330405"],"rest91":["33:330447"],"rest92":["33:330450"],"rest93":["33:330572"],"rest94":["33:330639"],"rest95":["33:330648"],"rest96":["33:330755"],"rest97":["33:330780"],"rest98":["33:330798"],"rest99":["33:330825"],"rest100":["33:585297"],"rest101":["33:585565"],"rest102":["33:585761"],"rest103":["33:586009"],"rest104":["33:586319"],"rest105":["33:330873"],"rest106":["33:330908"],"rest107":["33:330930"],"rest108":["33:330952"],"rest109":["33:330974"],"rest110":["33:331015"],"rest111":["33:331023"],"rest112":["33:331031"],"rest113":["33:331039"],"rest114":["33:331048"],"rest115":["33:331056"],"rest116":["33:331190"]}
};
figma.showUI(__html__,{width:365,height:457,themeColors:true,title:TITLE});
let busy=false;
figma.ui.onmessage=async message=>{
 if(!message||busy)return;
 if(message.type==='close'){figma.closePlugin();return}
 if(message.type!=='export'||!Object.prototype.hasOwnProperty.call(batches,message.set))return;
 busy=true;
 try{
  feedback('Читаю векторные слои…')
  const result=await collect(batches[message.set]);
  const warnings=Object.keys(result.info.warnings)
  if(warnings.length)throw Error('Проверьте слои перед выгрузкой. '+JSON.stringify(result.info.warnings).slice(0,350))
  figma.ui.postMessage({type:'result',set:message.set,info:result.info})
 }catch(error){figma.ui.postMessage({type:'error',note:String(error)})}
 finally{busy=false}
};