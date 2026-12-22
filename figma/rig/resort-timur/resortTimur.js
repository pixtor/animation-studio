// Переодеваем уже решённую позу. Голова, кисти и авторские предметы сохраняют
// исходные слои, матрицы и их место относительно корпуса. Передать результат
// в uniFeetDress и uniHands так же, как при стандартном костюме.
function uniTimurResort(rec,d){
 if(rec?.actor!=='tm'||rec.outfit!=='resort'||!d?.sol||!d.parts||d.outfit==='resort')return d
 const V=ilView(rec.view),sol=d.sol,parts=[],pins={...d.pins}
 const clothes={lining:[],hood:[],neck:[tmrNeck(V,sol)],hoodie:tmrTorso(V,sol),waist:[tmrBelt(V,sol)],hip:[tmrSeat(V,sol)]}
 const collar=ilMapLayer(tmrCollar(V),p=>ilGarmentPoint(sol,p,V.dir))
 const top=tmrSeatDetails(V,sol)
 if(V.back)clothes.waist.unshift(top)
 else clothes.hip.push(top)
 pins.shortsTop=sol.body.hip
 if(V.edge)clothes.hoodie.push(collar)
 else clothes.hood=[collar]
 for(const k of ['rl','ll']){
  const shoe=d.parts.find(m=>m.key===k+'Shoe')
  if(!shoe)continue
  const forward=d.parts.indexOf(shoe)>d.parts.findIndex(m=>m.key==='hip')
  clothes[k+'Shoe']=tmrLeg(V,sol,k,shoe,forward)
  for(const item of ['A','B','J','Hem'])clothes[k+item]=[]
  const q=sol.limbs[k]
  for(const item of ['Shorts','Pocket','A'])pins[k+item]=q.s
  pins[k+'B']=pins[k+'J']=q.e
  pins[k+'Ankle']=q.w
 }
 for(const k of ['ra','la']){
  const arm=tmrArm(V,rec,d,k)
  clothes[k+'A']=arm.upper;clothes[k+'B']=arm.lower
  for(const item of ['Shoulder','J','Base','Cuff'])clothes[k+item]=[]
  clothes[k+'Watch']=arm.watch
  const q=sol.limbs[k]
  for(const item of ['A','Shoulder','PalmPrint'])pins[k+item]=q.s
  pins[k+'B']=pins[k+'J']=q.e
  pins[k+'Base']=pins[k+'Cuff']=q.w
 }
 pins.belt=sol.body.hip;pins.collar=sol.body.neck
 for(const item of ['shirt','sunset','palmPrint','shirtFold','placket'])pins[item]=sol.body.chest
 for(const part of d.parts)parts.push(...(clothes[part.key]||[part]))
 const first=parts.findIndex(p=>p.headPart)
 let last=first
 if(first>=0)while(parts[last+1]?.headPart)last++
 return {...d,parts,pins,first,last,outfit:'resort'}
}
