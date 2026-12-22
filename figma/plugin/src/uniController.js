// The original Emil editor remains available. A shared pose has the same
// addressable limbs, grip anchors and key format for every member of the cast.
function uniPanelConfig(){
 return {gestures:HA_GESTURES,views:HF_VIEWS,items:uniPropNames(),
  allowed:uniPropNames().map((_,n)=>uniPropViews(n)),digits:HF_NAMES,steps:FO_PH}
}
function uniPanelData(s){
 if(!s.u)return null
 const v=s.view,sides={},opt=uniFOpt(s)
 for(const k of skFeet){
  const c=s.u[k],{q,slot,phase,dir}=uniFRoute(s.actor,v,k,s.u.feet?.[k],opt)
  sides[k]={...q,phase,view:slot,dir,plant:c.pin?c.anchor:null,follow:!!c.foFollow}
 }
 for(const k of skHands)sides[k]=uniHandPose(s,k)
 return {...sides,outfit:s.outfit==='resort'?'resort':'classic',
   models:uniFeetModels(s.actor).map(m=>[m.id,m.name]),
   pair:s.u.pair?{kind:s.u.pair.kind,level:s.u.pair.level,gap:s.u.pair.gap||0,show:!!s.u.pair.show}:null}
}
function uniStyleCopy(s,next,face=false){
 const t=skCopyData(next)
 if(s.actor!==t.actor||!s.u||!t.u)return t
 if(s.outfit)t.outfit=s.outfit
 for(const k of skFeet){
  const model=s.u.feet?.[k]?.model
  if(model&&model!=='native'){
   t.u.feet={...t.u.feet,[k]:{...t.u.feet?.[k],model}}
  }
 }
 if(face)t.q=hdFrom({...s.q,turn:t.q.turn,roll:t.u.head})
 return t
}
function uniPanelEdit(s,e){
 const k=e.k,field=e.sub,value=e.v
 check(s.u,'Нужна полная сборка.')
 if(e.key==='look'){
  check(s.actor==='em'||s.actor==='tm','Для героя доступен один костюм.')
  return {...s,outfit:value==='resort'?'resort':'classic'}
 }
 if(e.key==='gesture'){
  if(field==='native')return uniSetHand(s,k,null)
  if(field==='align')return uniGripPose(s,k,uniHandPose(s,k).prop)
  if(field==='fix')return uniPinGrip(s,k,value?undefined:false)
  if(field==='flat')return uniSetHand(s,k,{flat:!!value})
  if(field==='p')return uniSetHand(s,k,{p:value,prop:0})
  if(['pin','guides'].includes(field))return uniSetHand(s,k,{[field]:!!value})
  if(['prop','v','s'].includes(field))return uniSetHand(s,k,{[field]:Number(value)})
  const j=Number(e.finger)
  check(Number.isInteger(j)&&j>=0&&j<5,'Выберите палец.')
  const t=uniHandPose(s,k)
  if(field==='b'||field==='a')t[field][j]=Number(value)
  else if(['j0','j1','j2'].includes(field))t.j[j][Number(field[1])]=Number(value)
  else if(field==='reset'){
    const base=hfBasePose(t.p,t.v,t.side)
    t.j[j]=base.j[j];t.b[j]=base.b[j];t.a[j]=base.a[j]
  }else throw Error('Выберите сустав пальца.')
  return uniSetHand(s,k,t)
 }
 if(e.key==='shoe'){
   if(field==='model')return uniFeetChange(s,k,{model:value,keepFloor:true})
   if(field==='plant')return uniFeetChange(s,k,value==='free'?{release:true}:{plant:Number(value)})
   if(['guide','neutral','reset','follow'].includes(field))return uniFeetChange(s,k,{[field]:!!value})
   check(['rock','flex','tip','phase','view'].includes(field),'Выберите настройку обуви.')
   return uniFeetChange(s,k,{[field]:Number(value)})
 }
 if(e.key==='pair'){
   const p={kind:null,level:0,gap:0,show:false,...s.u.pair,[field]:value}
   const r=p.kind&&s.view!==0?uniStyleCopy(s,caBlank(s.actor,0),true):s
   return uniSetPair(r,p.kind||null,+p.level,p.show,+p.gap)
 }
 throw Error('Укажите настройку сборки.')
}
function uniOriginal(f){
 if(f.kind!=='free')return caReadData(f)
 const g=skPoseRead(f.node),v=g.meta.view,t=skFrameData(g)
 const take=z=>uniEmRec(z.u.view??v,z,skDirs8[z.u.view??v],z.hdTime||4)
 return {rec:take(t),marks:skKeyStrip(g).map(take)}
}
async function uniPanelCommand(app,f,e){
 if(e.type==='caShared'){
  const id=e.actor||'em',v=skDirs8[e.v]?e.v:1
  const p=caBlank(id,v)
  if(e.outfit==='resort'&&['em','tm'].includes(id))p.outfit='resort'
  return caCreate(app,p)
 }
 check(f&&f.node&&(CA_KINDS.includes(f.kind)||f.kind==='free'),'Выберите собранного персонажа.')
 const d=uniOriginal(f),s=d.rec
 check(s.u,'Сначала добавьте тело.')
 if(e.type==='caTransfer'){
   const id=e.actor||s.actor
   const copy=uniTransferStrip(s,d.marks,id,e.keep?'absolute':'relative')
   return caCreate(app,copy.rec,copy.marks,'Создана отдельная сборка. Скопировано ключей — '+copy.marks.length+'.')
 }
 if(e.type==='caShort'){
   const cast=s.actor,id=e.key,track=[]
   if(id==='sit'){
    const v=s.view,b=uniStyleCopy(s,caBlank(cast,v),true),end=uniMotionPose(b,'sit')
    for(let i=0;i<9;i++)track.push(caMix(b,end,i/8,'soft'))
   }else{
    const b=uniStyleCopy(s,caBlank(cast,0),true)
    check(['wave','like','point','jump','lift','pullup','phone','drink','curl'].includes(id),'Выберите движение.')
    for(let i=0;i<17;i++){
     const x=i/16
     const r=id==='pullup'?uniSetPair(b,'rail',96*Math.sin(x*Math.PI)**2):uniMotionPose(b,id,x)
     track.push(r)
    }
   }
   for(const [i,t]of track.entries()){
    t.len=['phone','drink','curl','lift','pullup'].includes(id)?3:2
    t.label=(t.label||skDirs8[t.view])+' · '+skNum(i+1)
   }
   return caCreate(app,track[0],track,'Выберите «Собрать анимацию в Figma» для просмотра.')
 }
 check(f.kind==='actor'&&!(d.guard&&d.base===f.node.id)&&Math.abs(f.node.width-854)<.1,'Сначала создайте рабочую копию.')
 if(e.type==='caWardrobe'){
  const apply=t=>{
    let n=skCopyData(t)
    if(s.outfit)n.outfit=s.outfit
    for(const k of skFeet)n=uniFeetChange(n,k,{model:uniFeetConfig(s.u.feet?.[k]).model,keepFloor:true})
    return n
  }
  d.marks=d.marks.map(apply)
  caPut(f.node,d)
  return {data:caState(f),message:'Костюм и обувь применены ко всем ключам.'}
 }
 check(e.type==='caJoint','Выберите настройку персонажа.')
 d.rec=uniPanelEdit(s,e)
 caUpdate(f.node,d)
 const data=caState(f)
 return {data,message:data.warnings[0]||''}
}

// A prop instance is split into planes around the fingers. Both planes reference
// the same master. Its local grip port is invariant under mirroring and rescaling.
async function uniLoadItemBank(refs){
 caBank.items={}
 await Promise.all(Object.entries(refs||{}).map(async([n,id])=>{
   const set=await node(id)
   if(!set?.children)return
   const cfg=skGetMeta(set,'itemControls')
   if(!cfg)return
   for(const comp of set.children){
     const item=skGetMeta(comp,'itemPort')
     if(item&&item.code===Number(n))uniIndexItem(comp,item,cfg)
   }
 }))
}
function uniIndexItem(comp,item,cfg){
 if(!caBank.items)caBank.items={}
 caBank.items[item.code+'_'+item.view]={comp,item,cfg}
}
function uniMountItem(parent,request,name){
 const binding=caBank.items?.[request.code+'_'+request.view]
 if(!binding||binding.comp.removed)return null
 const {comp,item,cfg}=binding
 const n=comp.createInstance()
 try{
  parent.appendChild(n)
  const back=request.depth==='far',props={[cfg.base]:back,[cfg.guide]:false}
  if(cfg.front)props[cfg.front]=!back
  n.setProperties(props)
  const size=1/item.scale,[x,y]=item.anchor
  const toItem=[[size,0,-x*size],[0,size,-y*size]]
  caNormalizeMatrix(n,relMatrix(request.mat,toItem))
  n.name=name
  return n
 }catch(err){
   if(!n.removed)n.remove()
   throw Error('Крепление предмета «'+name+'» · '+skError(err))
 }
}
function uniPropMasterPose(n){
 const data=skGetMeta(n,'itemPort')
 if(!data)return
 const {code,view,actor}=data
 const original=uniGripPose(caBlank(actor,0),'la',code)
 if(code===8||code===9)original.outfit='resort'
 const t=original.u.fingers.la
 if(view===t.v)return original
 const posed=uniSetHand(original,'la',{v:view})
 if(hfDorsal(t)!==hfDorsal(posed.u.fingers.la)){
  const outward=!hfDorsal(posed.u.fingers.la)
  uniAngleBone(posed,'la',outward?64:72,outward?25:199,outward?-90:90,1,.84)
 }
 return posed
}

// Export explicit keys. Motion edits in Studio remain independent of Figma,
// and a clip contains no vectors, page identifiers, assets or credentials.
function uniMotionJSON(name,track){
 const hero=track[0]?.actor
 check(hero&&track.length<=64,'Выберите от одного до 64 ключей одного персонажа.')
 const person=caRole(hero)
 const frames=track.map(s=>{
  check(s.actor===hero&&s.u&&s.q,'Для студии нужна полная сборка одного персонажа.')
  const ticks=clamp2(Math.round(s.len||4),1,96)
  const pose={view:s.view,u:s.u,q:s.q,opt:s.opt||{hands:{ra:'free',la:'free'}},len:ticks}
  for(const k of ['details','label','outfit','gait'])if(s[k]!==undefined)pose[k]=s[k]
  return {pose,ticks}
 })
 const title=(String(name||'').trim()||person.title+' · Движение').slice(0,90)
 return {type:'slonyata-motion',version:1,character:person.slug,title,fps:24,frames}
}
function uniExportMotion(f){
 check(f?.node&&([...CA_KINDS,'free'].includes(f.kind)),'Выберите персонажа или его анимацию.')
 const d=uniOriginal(f)
 return uniMotionJSON(f.node.name,d.marks.length?d.marks:[d.rec])
}
