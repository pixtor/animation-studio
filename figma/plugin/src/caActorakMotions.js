function akGestures(){
  return {
    free:'Свободная',fist:'Кулак',open:'Ладонь',one:'Один',quiet:'Тише',cup:'Чашка кофе',
    offer:'Ладонь вверх',cross:'На локте',grip:'Гриф',phone:'Телефон',text:'Вторая рука у телефона'
  }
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
  const relaxed=pose('pockets','Руки в кармане худи',0,0,
    {ra:'fist',la:'fist'}, {smile:12}, {},
    {ra:[-131,458,-83,512,-80],la:[131,458,83,512,80]})
  relaxed.opt.pockets=true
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
