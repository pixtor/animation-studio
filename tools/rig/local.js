// Basic art for local work while the cross-character adapters are being prepared.
function uniAssemble(rec,d) {
 if(rec.actor!=='em')return d
 for(const layer of d.parts){
  const k=layer.handPart||layer.shoePart
  if(!k)continue
  if(layer.handPart){
   const g=rec.details?.hands?.[k]||{},side=k==='ra'?'Правая':'Левая'
   const t=rec.u.fingers?.[k]||hfBasePose(g['Жест']||'Свободная кисть',parseInt(g['Ракурс']||'1'),side)
   const m=side==='Правая'?relMatrix(d.mat[k],[[-1,0,148],[0,1,0]]):d.mat[k]
   layer.paths=uniDPaths(hfDesign(t).stack.filter(q=>!q.hook).map(q=>({name:q.n,fill:q.f||'none',stroke:q.s||'none',d:q.d,w:q.w})),m)
  }else{
   const p=rec.details?.shoes?.[k]
   if(p){
    const skin=UNI_FOOT_SKINS['run/'+foPair(p)]
    if(skin)layer.paths=uniDPaths(skin.filter(n=>n.visible).map(q=>({name:q.name,fill:foRgb(q.f),stroke:foRgb(q.s),d:q.paths.map(p=>cData(p.s)).join(' '),w:q.w,opacity:q.o})),d.mat[k])
   }
  }
 }
 return d
}
function uniTransfer(s,id){
 const t=caBlank(id,s.view)
 t.u=skCopyData(s.u);t.q=hdFrom(s.q);t.len=s.len
 return t
}
