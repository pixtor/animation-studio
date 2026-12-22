// Голова вставляется единым компонентом между first и last. Переносим
// только те части поднятой руки, которые ещё лежат под этим компонентом.
function uniArmDepth(rec,d){
 const over=rec?.opt?.overFace
 if(!over||!d?.parts||d.u?.pair)return d
 const first=d.parts.findIndex(p=>p.headPart)
 if(first<1)return d
 let last=first
 while(d.parts[last+1]?.headPart)last++
 const keys=new Set()
 const sides=new Set()
 for(const k of ['ra','la']){
  if(over[k]!==true||['far','under'].includes(d.u?.[k]?.layer))continue
  sides.add(k)
  // Окат рукава и татуировка плеча остаются за подбородком.
  for(const name of ['B','J','Base','WristJoin','Cuff','Hand','-lower','-seam','-cuff'])keys.add(k+name)
  for(const name of ['forearm','cuff','wrist'])keys.add(name+k)
  if(k==='la')for(const name of ['watch','laWatch','la-watch'])keys.add(name)
  if(k==='ra'&&rec.actor==='iv')keys.add('chain')
  // У Андрея рукав цельный, у Влада рука закрыта отдельным рукавом.
  if(rec.actor==='an'||rec.actor==='aa')keys.add(k+'Sleeve')
  if((rec.actor==='iv'||rec.actor==='vl')&&!d.parts.some(p=>p.key==='forearm'+k)){
   keys.add('arm'+k)
   keys.add('sleeve'+k)
  }
 }
 if(!sides.size)return d
 const below=[],above=[]
 for(const layer of d.parts.slice(0,first)){
  const front=sides.has(layer.handPart)||keys.has(layer.key)
  if(front)above.push(layer)
  else below.push(layer)
 }
 if(!above.length)return d
 // Сохраняем исходную последовательность пальцев, предмета, часов и манжеты.
 const head=d.parts.slice(first,last+1)
 const parts=below.concat(head,above,d.parts.slice(last+1))
 return {...d,parts,first:below.length,last:below.length+head.length-1}
}
