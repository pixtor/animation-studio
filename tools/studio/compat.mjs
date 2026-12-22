// The value saved in a .slon is the index in a set. Keep indices and property
// names stable for all releases, even when Figma's children are reordered.
const signature = v => JSON.stringify(Object.keys(v).sort().map(key=>[key,v[key]]))
export function snapshot(sets) {
 const result={}
 for (const [name,items] of Object.entries(sets)){
  const fields=[...new Set(items.flatMap(c=>Object.keys(c.values)))].sort()
  const labels=fields.map(k=>[...new Set(items.map(c=>c.values[k]??null))])
  const rows=items.map(c=>[c.id,...fields.map((k,i)=>labels[i].indexOf(c.values[k]??null))])
  result[name]={fields,labels,rows}
 }
 return result
}
export function lockFile(sets){
 const entries=Object.entries(snapshot(sets)).map(([k,{fields,labels,rows}])=>{
  const simple=JSON.stringify
  return '  '+simple(k)+': {"fields":'+simple(fields)+',"labels":'+simple(labels)+',"rows":[\n    '+rows.map(row=>simple(row)).join(',\n    ')+'\n  ]}'
 })
 return '{\n'+entries.join(',\n')+'\n}\n'
}
export function preserveVariants(sets,lock) {
 for(const [name,{rows,fields,labels}] of Object.entries(lock)){
  const list=sets[name]
  if(!list)throw Error('Нет набора «'+name+'». Выгрузите все шесть частей из макета Эмиля.')
  const lookup=new Map(list.map(c=>[c.id,c]))
  if(lookup.size!==list.length||lookup.has(undefined))throw Error('Повторяющийся или пустой ID · '+name)
  if(new Set(list.map(c=>signature(c.values))).size!==list.length)throw Error('Повторяются настройки двух вариантов · '+name)
  const stable=rows.map(([id,...positions],index)=>{
   const next=lookup.get(id)
   if(!next)throw Error(name+' ['+index+'] · в Figma пропал вариант '+id+'. Старая библиотека сохранена.')
   const values=Object.fromEntries(fields.map((f,i)=>[f,labels[i][positions[i]]]).filter(([,v])=>v!==null))
   if(signature(values)!==signature(next.values))throw Error('Переименованы свойства '+name+' · '+id+' '+JSON.stringify(values)+' → '+JSON.stringify(next.values)+'. Сначала обновите миграцию проектов.')
   lookup.delete(id)
   return next
  })
  for(const entry of lookup.values()){
   if(!(entry.w>0&&entry.h>0&&typeof entry.id==='string')||fields.some(k=>!entry.values[k]))throw Error('Незаполненный вариант · '+name+' '+entry.id)
  }
  sets[name]=stable.concat([...lookup.values()])
 }
 for(const field of ['poses','actions']) {
  if(!sets[field])continue
  const side=field==='poses'?'Поза':'Действие'
  for(const item of sets[field]){
   const opposite=item.values.Разворот==='Прямой'?'Зеркальный':'Прямой'
   if(!sets[field].some(c=>c.values[side]===item.values[side]&&c.values.Разворот===opposite))
    throw Error('Для «'+item.values[side]+'» нужен разворот «'+opposite+'»')
  }
 }
 if(sets.hand){
  const gestures=new Set(sets.hand.map(c=>c.values.Жест))
  for (const gesture of gestures)for(const side of ['Левая','Правая']){
   const count=sets.hand.filter(c=>c.values.Жест===gesture&&c.values.Рука===side).length
   if(count<18)throw Error(gesture+' · '+side+' кисть, доступны '+count+' из 18 ракурсов')
  }
 }
}
