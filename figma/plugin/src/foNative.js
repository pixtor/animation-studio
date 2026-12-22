function foNativeRole(n){
 if(!n||(n.type!=='COMPONENT'&&n.type!=='INSTANCE'))return false;
 const a=n.variantProperties;
 return !!(a&&['Левая','Правая'].includes(a['Стопа'])&&skDirs8.includes(a['Ракурс'])&&FO_SHOES.some(m=>m.name===a['Обувь']))
}
function foReadAssembly(n){
 const a=n.variantProperties,side=a['Стопа']==='Правая'?'rl':'ll',view=skDirs8.indexOf(a['Ракурс']),model=FO_SHOES.find(m=>m.name===a['Обувь']).id;
 const items=n.type==='INSTANCE'?n.componentProperties||{}:{},ctrl=Object.keys(items).find(k=>k.startsWith('Суставы#'));
 const show=Object.keys(items).find(k=>k.startsWith('Показать обувь#'));
 const sm=n.findOne(t=>t.type==='INSTANCE'&&t.name==='Пара');
 const v=sm&&sm.variantProperties;
 return foSoloDefaults({model,side,view,phase:v&&v['Фаза'],dir:v&&v['Ракурс'],guide:ctrl&&!!items[ctrl].value,bare:show&&!items[show].value})
}