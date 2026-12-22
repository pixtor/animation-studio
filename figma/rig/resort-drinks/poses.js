// Положение оси хватов определяется через локальную вертикаль каждого актёра.
// У Эмиля исходная ориентация запястья чуть отличается от вертикали.
function uniDrinkExample(actor,code,elbow,wrist){
 let r=caBlank(actor,1)
 r.outfit='resort'
 const meta=caMeta(actor,1),axis=meta.limbs.la.uniHand.y
 const rotation=90-(ang(axis)-90)
 ilPoseAt(meta,r.u,'la',elbow,wrist,rotation)
 uniHandFront(r,'la')
 r=uniSetHand(r,'la',{p:'Хват',prop:code,v:2})
 r.q=hdFrom({...r.q,gazeX:-47,gazeY:6,browL:10,smile:14})
 return r
}
function uniDrinkTestTimur(){
 const r=uniDrinkExample('tm',8,[552,464],[464,471])
 r.label='На курорте · кокос'
 return r
}
function uniDrinkTestEmil(){
 const r=uniDrinkExample('em',9,[547,424],[446,409])
 r.label='Стакан со льдом'
 return r
}
