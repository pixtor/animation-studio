function skStudio(page,make=true){
 const room=skFind(page,'sk-room');if(room)return room;
 check(make,'Нужен раздел 2D-скелета');const rect=[33400,0,12420,5690];skSpace(page,...rect);
 return skSection(page,'sk-room','Эмиль · 2D-скелет',...rect,'#E7EFF5')
}
function skSubLink(p,id,t,x,y,size,tag,align='left'){
 let a=skFind(p,tag);if(!a)a=skMark(skLink(p,t,id,x,y,size,align),tag);
 else a.hyperlink={type:'NODE',value:id};return a
}
function skBoneKey(p,x,y){
 for(const [j,label] of ['Правая сторона','Левая сторона','Таз и позвоночник'].entries()){
   const point=skDots(p,label,[[x+255*j,y+14]],['#40E4DC','#FFB14D','paper'][j],'night',9,2.1);skText(p,label,x+255*j+23,y,21,'medium','body');
 }
}
function skLegend(p,x,y,t,note){skText(p,t,x,y,23,'bold','ink');skText(p,note,x,y+44,22,'base','slate','left',720)}
function skWorkCard(host){
 const p=skMark(skRect(host,'Свободный скелет  /  Восемь направлений',142,2860,3910,2660,'paper',true),'free-board');
 skHead(p,'Скелет  /  Рабочие фигуры','Скопируйте целиком рамку «Эмиль». Чтобы увидеть оси, включите слой «Скелет · суставы».',38);
 skBoneKey(p,68,2572);
 skLink(p,'Детали рук и ног','72:341059',1750,2570,23);skLink(p,'Корпус и шея','72:518393',2110,2570,23);
 skLink(p,'Кисти',PAGES.hands,2455,2570,23);skLink(p,'Обувь','16:209',2670,2570,23);skLink(p,'Legacy','72:278870',2890,2570,23);skLink(p,'Сборка персонажа','23:91711',3845,2570,23,'right');
 return p
}
async function skFillWork(page,z,kit,info){
 const room=skStudio(page),p=skFind(room,'free-board')||skWorkCard(room);
 const cells=[];
 for(let i=0;i<8;i++){
   const was=skFind(p,'working-'+i);if(was){cells.push(was.id);continue}
   const x=52+(i%4)*954,y=161+Math.floor(i/4)*1180;
   const cell=skRect(p,'Вид '+skNum(i+1)+' · '+skDirs8[i],x,y,944,1168,(i+Math.floor(i/4))%2?'tint':'ice');
   try{
    skText(cell,skNum(i+1),31,33,26,'bold','nav');skText(cell,skDirs8[i],472,1081,30,'bold','ink','center');
    const g=await skBuildFree(cell,z.poses.children[skFacePose[i]],kit,i,{x:45,y:40,name:'Эмиль · '+skDirs8[i]});
    const u=g.state;u.markers=i===1||i===5;
    const sol=skRotateParts(g,u);skGuideUpdate(g,sol);
    skMark(cell,'working-'+i);cells.push(cell.id);info.rigs.push([i,g.top.id,cell.id,sol.deltas]);
   }catch(e){if(!cell.removed)cell.remove();throw e}
   await new Promise(ok=>setTimeout(ok,20));
 }
 const menu=await node('23:91711'),temp=await node('60:198800');
 const h=skFind(room,'native-board')||p;
 skSubLink(menu,h.id,'Скелет',2190,41,23,'rig-link');
 skSubLink(temp,h.id,'Скелет',2133,45,22,'rig-link');
 return {room,board:p,ids:cells}
}
function skJointsID(k){
 const leg=k.endsWith('l');
 return [skWords[k],leg?'Бедро':'Плечо',leg?'Колено':'Локоть',leg?'Стопа':'Запястье']
}
function skExposeNode(n,yes=true){if(n&&n.type==='INSTANCE'&&n.isExposedInstance!==yes)n.isExposedInstance=yes;return n}