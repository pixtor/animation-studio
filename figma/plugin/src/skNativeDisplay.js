function skMatchAngle(p,k,depth,a){return skNestedAngle(p,k,depth,a)}
function skNativeLimb(p,k,values,skeleton=false){
 for(const [d,a] of [['root',values[0]],['mid',values[1]],['end',values[2]]]){
  if(a===undefined)continue;const c=skMatchAngle(p,k,d,a);if(d==='mid'&&skeleton){const key=Object.keys(c.componentProperties).find(y=>y.startsWith('Оси '));if(key){const o={};o[key]=true;c.setProperties(o)}}
 }
}
function skNativeHand(p,k,name,angle){
 const limb=p.findOne(a=>a.name===skWords[k]&&a.type==='INSTANCE');
 const q=limb.findOne(a=>a.type==='INSTANCE'&&comp(a)&&comp(a)['Жест']);
 check(q,'Нет жеста '+k);
 const o={'Жест':name};if(angle!==undefined)o['Ракурс']=skGripViews[angle-1];q.setProperties(o)
}
function skNativeFace(p,t,o){
 const q=p.findOne(a=>a.type==='INSTANCE'&&comp(a)&&comp(a)['Эмоция']&&comp(a)['Поворот']);
 if(q){const e={};if(t)e['Поворот']=t;if(o)e['Эмоция']=o;q.setProperties(e)}return q
}
function skLabelBadge(p,i,title,sub){
 skText(p,skNum(i+1),40,36,32,'bold','nav');skText(p,title,p.width*.5,p.height-161,38,'bold','ink','center');skText(p,sub,p.width*.5,p.height-91,27,'base','slate','center')
}
function skNativeExample(place,main,i){
 const n=skAt(place,main,'Эмиль · '+['Стойка','Перенос веса','Подъём колена'][i],place.width/2,place.height-235,1.22,0,427,978);
 if(i===1){
  skNativeLimb(n,'la',[15,75,-15],true);skNativeLimb(n,'ra',[-30,15,0]);skNativeLimb(n,'rl',[45,90,15],true);
  skNativeHand(n,'la','Кулак',2);skNativeHand(n,'ra','Кулак',6);skNativeFace(n,'Почти профиль влево','На старте')
 }
 if(i===2){
  skNativeLimb(n,'ra',[30,60,-15]);skNativeLimb(n,'la',[-30,30,0]);skNativeLimb(n,'ll',[60,90,15]);
  skNativeHand(n,'la','Полукулак',1);skNativeHand(n,'ra','Полукулак',5);skNativeFace(n,null,'Оценивает')
 }
 return n
}
async function skNativeDisplay(page,set,info){
 const room=skStudio(page);let p=skFind(room,'native-board');
 if(!p){
  p=skRect(room,'Свободная поза  /  Настройки суставов',142,136,3910,2570,'paper',true);
  try{
   skHead(p,'Эмиль   /   Свободная поза','8 направлений     ·     3 наклона корпуса     ·     12 независимых углов рук и ног',43);
   const titles=['Стойка','Опора на левую ногу','Подъём колена'];
   const captions=['Выберите всю фигуру','Включены оси руки и ноги','Бедро +60°   ·   Колено +90°   ·   Стопа +15°'];
   const workspace=[];
   for(let i=0;i<3;i++){
    const cell=skMark(skRect(p,titles[i],52+1020*i,164,1010,1510,i%2?'ice':'tint',true),'try-'+i);
    skLabelBadge(cell,i,titles[i],captions[i]);skBox(cell,'Уровень пола',113,1276,784,2,'sep');
    const t=skNativeExample(cell,skPoseBy(set,i),i);workspace.push(t.id)
   }
   info.instances=workspace;
   const panel=skRect(p,'Как изменить позу',3112,164,746,1510,'sand',true);
   skText(panel,'Настройка в Figma',54,69,41,'bold','ink');
   const steps=[['Выберите экземпляр','Скопируйте Эмиля целиком. В панели Design задайте ракурс и наклон корпуса.'],['Поставьте ногу','Укажите поворот бедра, сгиб колена и угол стопы. Сверьте подошву с линией пола.'],['Поднимите руку','Сначала выберите угол плеча, затем локтя и запястья. Жест меняется в «Кисти».'],['Поверните голову','В «Голове» задайте поворот и эмоцию. Проверьте край воротника у подбородка.']];
   for(const [j,z] of steps.entries()){
    const y=212+310*j;skText(panel,skNum(j+1),56,y+2,29,'bold','#AE4D0A');
    skText(panel,z[0],128,y,32,'bold','ink');skText(panel,z[1],128,y+64,29,'base','body','left',534)
   }
   const blocks=[['Рука','Плечо   →   Локоть   →   Запястье','Часы и манжета следуют за предплечьем. Поворот кисти сохраняется при смене угла локтя.'],['Нога','Бедро   →   Колено   →   Стопа','Центр бедра закреплён на тазу. Угол стопы считается от голени. Для опоры проверьте пятку и носок.'],['Проверка','Оси руки   /   Оси ноги','Включите оси у нужного локтя или колена. Правая и левая стороны указаны относительно Эмиля.']];
   for(const [j,z] of blocks.entries()){
    const b=skRect(p,z[0],52+1272*j,1712,1262,504,j===1?'tint':'ice');
    skText(b,z[0],62,56,31,'bold','nav');skText(b,z[1],62,135,38,'bold','ink');
    skText(b,z[2],62,224,31,'base','body','left',1088);
    if(j===2)skBoneKey(b,68,406)
   }
   skBox(p,'Линия',52,2296,3806,2,'line');skText(p,'Углы считаются от исходной позы. Выберите 0°, чтобы вернуть сустав в начальное положение.',56,2351,29,'medium','slate');
   const links=[['Сборка персонажа','23:91711',58],['Рабочие скелеты','72:590405',541],['Все 8 ракурсов',set.id,1018],['Углы суставов','72:593109',1460],['Детали скелета','72:341059',1872],['Корпус и шея','72:518393',2288]];
   for(const [t,id,x] of links)skLink(p,t,id,x,2458,29);
   skMark(p,'native-board');
  }catch(e){if(!p.removed)p.remove();throw e}
 }
 for(const [id,x,y,f] of [['23:91711',2190,41,23],['60:198800',2133,45,22]])skSubLink(await node(id),p.id,'Скелет',x,y,f,'rig-link');
 skSubLink(skFind(room,'free-board'),p.id,'Свободная поза',983,2570,23,'free-link');
 return p
}