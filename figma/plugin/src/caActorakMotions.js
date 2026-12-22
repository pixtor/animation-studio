function akGestures(){
  return {
    free:'Свободная',fist:'Кулак',open:'Ладонь',one:'Один',quiet:'Тише',cup:'Чашка кофе',
    offer:'Ладонь вверх',cross:'На локте',grip:'Гриф',phone:'Телефон',text:'Вторая рука у телефона'
  }
}

// Входы в карман смещаются в проекции вместе с центром худи.
// Локти и запястья задаются на скелете, чтобы направляющие шли за рукавами.
function akPocketPose(view=0){
  const V=ilView(view),d=V.dir,meta=akMeta(view),u=skNeutral(view)
  const opt={pockets:true,headView:view,hands:{ra:'fist',la:'fist'},layers:{},face:{smile:12}}
  for(const k of ['ra','la']){
    const A=ilSide(V,k),s=A.screen
    const [ex,ey,wx,wy,roll]=[
      [131*s,458,83*s,512,80*s],
      A.near?[122*d,458,59*d,511,84*d]:[-108*d,458,-72*d,506,-86*d],
      A.near?[32*d,459,-10*d,511,88*d]:[24*d,456,0,505,89*d],
      A.near?[-117*d,456,-91*d,508,-84*d]:[102*d,458,63*d,508,84*d],
      [128*s,458,77*s,509,80*s]
    ][V.slot]
    ilPoseAt(meta,u,k,ilHome(ex,ey),ilHome(wx,wy),roll)
    opt.layers[k]=V.back||A.far?'back':'front'
  }
  return {id:'pockets',name:'Руки в кармане худи',view,u,opt}
}

const akPocketFields=['swing','fold','roll','lenA','lenB']
const akPocketRefs=[]
function akTuckedHands(view,u,opt){
  if(!opt?.pockets||u?.pair)return []
  if(!u)return ['ra','la']
  const ref=akPocketRefs[view]||(akPocketRefs[view]=akPocketPose(view))
  // Рука с ручной правкой, предметом или закреплённым запястьем свободна от кармана.
  return ['ra','la'].filter(k=>{
    const arm=u[k],hand=u.fingers?.[k]
    if(!arm||arm.pin||arm.layer&&arm.layer!=='auto'||hand&&(hand.prop||hand.p!=='Кулак'))return false
    if(opt.hands?.[k]!=='fist'||opt.layers?.[k]!==ref.opt.layers[k])return false
    return akPocketFields.every(f=>Math.abs(arm[f]-ref.u[k][f])<.001)
  })
}
function akPocketView(source,target){
  const tucked=akTuckedHands(source.view,source.u,source.opt)
  const after=akPocketPose(target.view)
  for(const k of tucked){
    for(const f of akPocketFields)target.u[k][f]=after.u[k][f]
    target.opt.layers[k]=after.opt.layers[k]
  }
  if(!tucked.length)delete target.opt.pockets
  return target
}

function akPresets(){
  const poses=[]
  function pose(id,name,view,headView,hands,face,angles,joints){
    const meta=akMeta(view),u=Object.assign(skNeutral(view),angles)
    const opt={headView,hands:{ra:'free',la:'free',...hands},face,layers:{}}
    for(const [k,[ex,ey,wx,wy,roll]] of Object.entries(joints)){
      ilPoseAt(meta,u,k,ilHome(ex,ey),ilHome(wx,wy),roll)
      opt.layers[k]='front'
    }
    const p={id,name,view,u,opt}
    poses.push(p)
    return p
  }
  pose('stand','Слушает',1,1,{}, {gazeX:-26,smile:8}, {}, {})
  poses.push(akPocketPose())
  pose('wave','Приветствует',0,0, {ra:'open'}, {smile:43,browL:14,browR:11}, {},
    {ra:[-203,383,-218,269,169]})
  pose('offer','Объясняет',1,.5, {la:'offer'},
    {mouth:4,jaw:33,gazeX:-72,browR:32,smile:8}, {head:-4,waist:2},
    {la:[113,453,12,418,94]})
  pose('message','Печатает',0,0, {ra:'phone',la:'text'},
    {gazeX:-12,gazeY:100,pitch:94,browR:17}, {head:-5},
    {ra:[-133,454,-58,394,180],la:[127,451,21,394,180]})
  pose('laugh','Смеётся',7,7, {ra:'cross'},
    {mouth:11,jaw:76,blinkL:95,blinkR:95,cheeks:86,pitch:-36}, {waist:-4,head:8},
    {ra:[-114,458,-15,448,-104]})
  return poses
}

function akCycle(name='walk',view=1){
  const meta=akMeta(view),V=ilView(view),run=name==='run',label=run?'Бег':'Ходьба'
  const profile=V.edge?1:V.oblique?.71:0,depth=V.edge?0:V.oblique?.55:1
  const frames=[]
  for(let i=0;i<8;i++){
    const u=skNeutral(view)
    const opt={
      headView:view,hands:{},soles:{},layers:{},
      face:run?{tiltR:15,tiltL:17,browL:-10,browR:-14,gazeY:11,mouth:1}:{gazeY:4,smile:5}
    }
    const wave=(i>3?-1:1)*[.6,1,.62,.23][i%4]
    u.dy=(run?[23,43,9,-4]:[16,24,6,0])[i%4]
    u.dx=depth*wave*(V.back?1:-1)*(run?9:5)
    u.waist=-(run?6.6:1.55)*V.dir*profile+wave*depth*1.35
    u.chest=-(run?2.36:.52)*V.dir*profile
    u.head=(run?4.7:1.2)*V.dir*profile-wave*depth*1.4
    for(const side of ['r','l']){
      const phase=(i+(side==='l'?4:0))%8
      tmStride(meta,V,side+'l',u,opt,run,phase)
      tmStrideArm(meta,V,side+'a',u,opt,run,phase)
    }
    if(!V.edge&&!V.oblique)opt.forwardLeg=(i<2||i>5)!==V.back?'rl':'ll'
    frames.push({id:name+'-'+(i+1),name:label+' · 0'+(i+1),view,u,opt})
  }
  return frames
}
