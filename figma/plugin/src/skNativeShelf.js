const skLeans=[0,-12,12];
function skNatSamples(page,create=true){
 let a=skFind(page,'sk-poses');
 if(!a&&create){
  const area=[33400,6140,7680,3660];skSpace(page,...area);a=skSection(page,'sk-poses','Эмиль · Свободная поза · исходные варианты',...area,'#E7EFF5')
 }
 return a
}
function skNatSeat(m,local=false){
 const u=skGetMeta(m,'view');check(u,'Нет указателя позы');
 m.x=(local?0:170)+u.v*920+26;m.y=(local?0:250)+(u.wa===-12?0:u.wa===0?1:2)*1100+36
}
function skNatPack(bank){
 const ready=skFind(bank,'rig-sources');if(ready)return ready;
 const list=bank.children.filter(a=>a.type==='COMPONENT'&&skGetMeta(a,'view'));
 check(list.length===8*skLeans.length,'Готово '+list.length+' из '+(8*skLeans.length));
 list.sort((a,b)=>{const a1=skGetMeta(a,'view'),b1=skGetMeta(b,'view');return skLeans.indexOf(a1.wa)-skLeans.indexOf(b1.wa)||a1.v-b1.v});
 const set=figma.combineAsVariants(list,bank);set.name='Эмиль / Свободная поза';set.strokes=[];set.fills=[];set.clipsContent=false;
 set.resizeWithoutConstraints(7360,3300);set.x=170;set.y=250;for(const m of list)skNatSeat(m,true);
 skMark(set,'rig-sources');set.description='Ракурс и наклон корпуса, поворот головы, эмоция. У каждой руки и ноги три независимых угла. Для проверки включите оси нужной конечности.';
 for(let i=0;i<8;i++)skText(bank,skDirs8[i],170+920*(i+.5),152,35,'bold','ink','center');
 for(let i=0;i<3;i++)skText(bank,skParam((i-1)*12),98,250+1100*(i+.5),36,'bold','nav','center');
 skText(bank,'Эмиль   /   Свободная поза',56,36,43,'bold','ink');skLink(bank,'К рабочим фигурам','72:590405',7540,39,32,'right');
 return set
}
function skPoseBy(set,v,wa=0){
 const m=set.children.find(f=>{const a=skGetMeta(f,'view');return a&&a.v===v&&a.wa===wa});check(m,'Нет ракурса '+v+' '+wa);return m
}