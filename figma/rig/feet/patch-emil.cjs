'use strict';
// Подключается только при сборке плагина. Файлы исходного кода остаются без изменений.
// Принимает строку объединённых модулей или объект {имяМодуля: исходныйКод}.
const changes={
 foInk:[
  ['async function foInit(z){','async function foInit(z){\n for(const a of uniFEStyles())if(!FO_SHOES.some(x=>x.id===a.id))FO_SHOES.push(a);'],
  ['function foSkin(model,key){','function foSkin(model,key){\n if(uniFEModel(model))return uniFESource(model,key).vectors;'],
  ['function foCloud(model,key){','function foCloud(model,key){\n if(uniFEModel(model))return uniFESource(model,key).cloud;']
 ],
 foShape:[
  ['function foPlan(q,key){','function foPlan(q,key){\n if(uniFEModel(q.model))return uniFEEntry(q,key).plan;']
 ],
 foAttach:[
  ['function foEntry(q,key){','function foEntry(q,key){\n if(uniFEModel(q.model))return uniFEEntry(q,key);'],
  ['function foLocalPoints(frame,raw,key,matrix,original){','function foLocalPoints(frame,raw,key,matrix,original){\n if(uniFEModel(raw.model))return uniFEContacts(frame,matrix);'],
  ['if(c.pin&&c.anchor&&(c.foFollow||c.anchor===1','if(uniFEModel(q.model)&&c.pin)uniFEPlant(q,entry,m,c);\n else if(c.pin&&c.anchor&&(c.foFollow||c.anchor===1'],
  ['const show=enabled&&(q.flex||q.tip||q.rock),want=show||q.guide;','const show=enabled&&(uniFEModel(q.model)||q.flex||q.tip||q.rock),want=show||q.guide;'],
  ['foWear(n,q.model,key);','if(!uniFEModel(q.model))foWear(n,q.model,key);'],
  ['function foClearance(q,entry,m,deg=0){','function foClearance(q,entry,m,deg=0){\n if(uniFEModel(q.model))return uniFEClear(entry,m,deg);'],
  ['const before=foWorldLow(g,rec);','const customPair=uniFEModel(model)||both.some(k=>uniFEModel(rec.u.feet?.[k]?.model));\n  const before=foWorldLow(g,rec);'],
  ['if(Math.abs(shift)<=7){','if(Math.abs(shift)<=(customPair?32:7)){'],
  ['check(m&&foCache.sets[m.id],','check(m&&(foCache.sets[m.id]||uniFEModel(m.id)),']
 ],
 foSolo:[
  ['&&foCache.sets[val],','&&(foCache.sets[val]||uniFEModel(val)),'],
  ['skAt(axes,foMaster(q.model,key),',"skAt(axes,foMaster(uniFEModel(q.model)?'run':q.model,key),"],
  ["if(q.model!=='run')n.setPluginData('footModel26',q.model);","if(q.model!=='run'&&!uniFEModel(q.model))n.setPluginData('footModel26',q.model);"]
 ],
 hfMotionEntry:[
  ['FO_SHOES.filter(x=>foCache.sets[x.id])','FO_SHOES.filter(x=>foCache.sets[x.id]||uniFEModel(x.id))']
 ]
};
function patchEmil(src){
 const str=typeof src==='string';
 let out=str?src:{...src};
 for(const [name,edits]of Object.entries(changes)){
  const key=str?'':name in out?name:name+'.js';
  let text=str?out:out[key];
  if(typeof text!=='string')throw Error('Не найден модуль '+name);
  for(const [from,to]of edits){
   const count=text.split(from).length-1;
   if(count!==1)throw Error('Проверьте '+name+' · совпадений '+count+' для '+from);
   text=text.replace(from,to)
  }
  if(str)out=text;else out[key]=text
 }
 return out
}
module.exports=patchEmil;
