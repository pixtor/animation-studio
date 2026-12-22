// Один шаблон для секций второй страницы. Ссылки публикуются после проверки.
const AK_SIZE=[10550,6890]

function akSpace(page,vlad){
 const [width,height]=AK_SIZE,x=vlad.x
 let y=vlad.y+vlad.height+240
 for(;;){
   const busy=page.children.filter(n=>n.x<x+width+120&&n.x+n.width>x-120&&n.y<y+height+120&&n.y+n.height>y-120)
   if(!busy.length)return {x,y}
   y=Math.max(...busy.map(n=>n.y+n.height))+240
   check(y+height<990000,'На странице нет места под секцию персонажа.')
 }
}

function akCard(p,name,x,y,w,h,aside){
 const panel=skRect(p,name,x,y,w,h,'paper')
 skHead(panel,name,aside)
 return panel
}

function akVariants(panel,body,actor){
 const titles=body?skDirs8:HD_D,field=body?'Ракурс':'Поворот',cols=body?4:6
 const [w,h]=body?CA_FORM:[220,224],dx=body?925:268,dy=body?1150:350
 const px=body?54:64,py=body?154:177
 const guides=[]
 const list=titles.map((label,i)=>{
   const rec=body?caBlank(actor,i):caHead(actor,hdPreset(i,0))
   const m=hdMark(skComp(panel,field+'='+label,px+i%cols*dx,py+Math.floor(i/cols)*dy,w,h),'master')
   skSetMeta(m,'caRecord',rec)
   let guide
   if(body){
     const paint=caPaintBody(m,rec)
     check(paint.children.some(c=>hdTag(c)==='nested'&&c.type==='INSTANCE'),'Проверьте связь с головой в ракурсе «'+label+'».')
     guide=caGuides(paint,caDress(rec).sol)
   }else{
     const face=hdBuildFace(m,rec.q,false,false,actor)
     guide=hdAxes(skRect(face,'Оси лица',0,0,w,h),skGetMeta(face,'facePins').points)
   }
   guide.visible=false
   guides.push(guide)
   caBank.sets[caSignature(rec)]=m
   return m
 })
 const set=hdMark(figma.combineAsVariants(list,panel),body?'skeletonSet':'headSet')
 set.name=caRole(actor).title+' / '+(body?'Скелет':'Голова')
 set.fills=[];set.strokes=[]
 set.resizeWithoutConstraints((cols-1)*dx+w+32,dy+h+32)
 set.x=px-16;set.y=py-16
 const ctrl=set.addComponentProperty(body?'Скелет':'Оси лица','BOOLEAN',false)
 skSetMeta(set,'caSet',{actor,body,ctrl})
 for(const [i,m] of list.entries()){
   const guide=guides[i],col=i%cols,row=Math.floor(i/cols)
   m.x=16+col*dx;m.y=16+row*dy
   guide.componentPropertyReferences={visible:ctrl}
   skText(panel,titles[i],px+col*dx+w/2,py+row*dy+h+(body?18:50),body?26:19,'medium','slate','center')
 }
 return {set,list}
}

function akSample(panel,rec,cx,y,scale=1){
 const n=caWidget(panel,rec,[],true)
 if(scale!==1)n.rescale(scale)
 n.x=cx-n.width*.5;n.y=y
 return n
}

function akFacePanels(face,lips,heads,actor){
 const card=skRect(face,'Рабочий экземпляр головы',1750,156,1550,694,'ice')
 const model=skAt(card,heads.list[2],caRole(actor).title+' · Голова',90,65,2.1)
 skText(card,'Голова',700,130,38,'heavy','ink')
 skText(card,'Выбери поворот в свойствах экземпляра. Включи «Оси лица», чтобы увидеть точки крепления.',700,223,29,'base','body','left',720)
 skText(card,'Глаза, брови и рот можно настроить в плагине.',700,427,29,'base','slate','left',720)
 skText(face,'Эмоции',44,906,34,'bold','ink')
 HD_MOODS.forEach((name,i)=>{
   const cx=316+i%6*542,y=997+Math.floor(i/6)*435
   akSample(face,caHead(actor,hdPreset(0,i)),cx,y,1.22)
   skText(face,name,cx,y+360,25,'medium','slate','center')
 })
 HD_MOUTH.forEach((name,i)=>{
   const cx=316+i%6*542,y=174+Math.floor(i/6)*565
   const frame=skRect(lips,'Форма '+skNum(i+1),cx-253,y,506,533,i%2?'tint':'ice')
   akSample(frame,caHead(actor,hdSetMouth(hdPreset(0,0),i)),253,12,1.5)
   skText(frame,name,253,459,26,'bold','body','center')
 })
 return model
}

function akBodyPanels(body,poses,bodies,actor){
 const card=skRect(body,'Экземпляр для копирования',3790,150,1254,2382,'tint')
 const base=skAt(card,bodies.list[7],caRole(actor).title+' · Рабочая копия',200,85)
 skText(card,'Копия позы',627,1215,43,'heavy','ink','center')
 skText(card,'Скопируй фигуру. В свойствах выбери ракурс и включи «Скелет», чтобы увидеть опоры и суставы.',113,1367,32,'base','body','left',1028)
 skText(card,'Вложенная голова поворачивается отдельно. Для настройки рук и мимики выдели фигуру и открой редактор персонажей.',113,1656,32,'base','slate','left',1028)
 skLink(card,'Шесть поз',poses.id,113,2155,30)
 for(const [i,preset] of caRole(actor).presets().entries()){
   const x=43+i%3*1676,y=153+Math.floor(i/3)*1206
   const tile=skRect(poses,preset.name,x,y,1638,1177,['tint','ice','sand'][(i+Math.floor(i/3))%3])
   akSample(tile,caPose(actor,preset.id),819,27)
   skText(tile,preset.name,819,1083,30,'bold','body','center')
 }
 return base
}

// Шкалы Figma требуют рамку непосредственно на странице или в разделе.
// Все планы одного дубля лежат внутри одной фазы, чтобы Hold совпадал.
async function akMovie(section,kind,x,source,actor){
 const run=kind==='run',talk=kind==='talk'
 const names=talk?['Приветствие','Наклон головы и артикуляция']:run?['Бег','Отрыв от опоры']:['Ходьба','Перенос веса']
 const stage=akCard(section,names[0]+' · Play',x,4820,3360,1925,names[1])
 const directions=run?[6,7,0]:[0,1,2]
 const greeting='Привет, я '+caRole(actor).title+'!'
 const cycles=talk?[]:directions.map(v=>caLoop(actor,kind,v))
 const marks=talk?caStory(caPose(actor,actor==='ak'?'wave':'offer'),'line',greeting):cycles[1]
 const {frames,seq}=caTrack(marks,{mode:'hold',way:'loop',fps:24})
 const timeline=stage.timelines?.[0]&&typeof stage.applyManualKeyframeTrack==='function'
 if(timeline)skTimeline(stage,seq.end/seq.hz)
 const layers=[]
 if(talk){
   skRect(stage,'Общий план',48,176,1540,1524,'ice')
   skRect(stage,'Крупный план',1626,176,1686,1524,'tint')
   skText(stage,greeting,1680,1768,38,'bold','ink','center')
 }else{
   directions.forEach((v,i)=>{
     skRect(stage,skDirs8[v],46+i*1100,176,1068,1518,i===1?'ice':'tint')
     skText(stage,skDirs8[v],580+i*1100,1720,31,'bold','ink','center')
   })
 }
 for(const [i,state] of frames.entries()){
   const phase=hfTrack(stage,i)
   layers.push(phase)
   if(talk){
     const body=caPaint(phase,state,true)
     body.rescale(1.38);body.x=818-body.width/2;body.y=223
     const head=caPaint(phase,caHead(actor,state.q),true)
     head.rescale(4.65);head.relativeTransform=spinM(mul2(HD_P,4.65),state.q.roll,[2469,1194])
   }else{
     const index=state.gait.phase
     cycles.forEach((loop,j)=>{
       const body=caPaint(phase,loop[index],true)
       body.rescale(1.27);body.x=580+1100*j-body.width/2;body.y=293
     })
   }
   if(i%3===2)await new Promise(ok=>setTimeout(ok,10))
 }
 if(timeline)caBind(stage,layers,seq,source.id,marks)
 else{
   // В редакторе без Motion оставляем редактируемые ключи без ложной кнопки Play.
   stage.name=names[0]+' · Ключи'
   stage.children.find(n=>n.type==='TEXT').characters=stage.name
   hdMark(stage,'movie');caPut(stage,{rec:marks[0],marks,guard:true,base:stage.id})
   skSetMeta(stage,'motion',{type:'cast26',src:source.id,seq})
 }
 skText(stage,timeline?'Выбери рамку и нажми Play':'Ключи доступны в редакторе персонажей',1680,talk?1841:1815,24,'medium','slate','center')
 return stage
}

async function akFill(section,progress,actor){
 const b=akCard(section,caRole(actor).title+' · Повороты корпуса',130,126,5100,2590,'8 ракурсов')
 const p=akCard(section,'Позы',5320,126,5100,2590,'6 примеров')
 const f=akCard(section,'Голова и мимика',130,2810,3360,1910,'12 поворотов · 12 эмоций')
 const l=akCard(section,'Речь',3595,2810,3360,1910,'18 форм рта')
 const c=akCard(section,caRole(actor).title+' · Детали',7060,2810,3360,1910,'Общий и крупный планы')
 const heads=akVariants(f,false,actor)
 const model=akFacePanels(f,l,heads,actor)
 await progress('Собираю восемь ракурсов и позы')
 const bodies=akVariants(b,true,actor)
 const base=akBodyPanels(b,p,bodies,actor)
 const ref=skRect(c,'На встрече',48,162,1620,1570,'ice')
 const portrait=skRect(c,'Улыбка',1700,162,1612,1570,'sand')
 akSample(ref,caPose(actor,actor==='ak'?'pockets':'coffee'),810,29,1.48)
 akSample(portrait,caHead(actor,hdPreset(10,5)),806,90,4.65)
 skLink(c,'Копия позы',base.id,858,1783,31,'center')
 skLink(c,'Голова',model.id,2506,1783,31,'center')
 const key='ca'+actor,nav={}
 for(const [suffix,frame] of Object.entries({Home:section,Body:b,Poses:p,Face:f,Lips:l,Base:base,Model:model,BodySet:bodies.set,HeadSet:heads.set,Cases:c}))
   nav[key+suffix]=frame.id
 let play=true
 for(const [key,name,x] of [['Talk','Приветствие',130],['Walk','Ходьба',3595],['Run','Бег',7060]]){
   await progress('Собираю движение «'+name+'»')
   const stage=await akMovie(section,key.toLowerCase(),x,base,actor)
   if(!stage.timelines?.[0]||!stage.applyManualKeyframeTrack)play=false
   nav['ca'+actor+key]=stage.id
 }
 for(const [key,label,x] of [['Talk','Приветствие',113],['Walk','Ходьба',494],['Run','Бег',837]])
   skLink(base.parent,label,nav['ca'+actor+key],x,2250,30)
 return {nav,refs:{[actor+'Head']:heads.set.id,[actor+'Body']:bodies.set.id},play}
}

async function akInstall(progress=async()=>{},actor='ak'){
 check(['ak','tm','kr'].includes(actor),'Нет шаблона для этого персонажа.')
 const title=caRole(actor).title,sheet=title+' · Сборка и движение'
 const library=actor+'Library',homeKey='ca'+actor+'Home'
 const main=await node(CA_MAIN),page=await node(CA_TWO)
 check(main?.type==='PAGE'&&main.name.startsWith('Эмиль')&&page?.type==='PAGE'&&page.name.includes('Влад'),'Откройте исходный макет с персонажами Эмилем и Владом.')
 await main.loadAsync();await page.loadAsync()
 const vlad=page.children.find(n=>n.type==='SECTION'&&n.name.includes('Влад')&&n.name.includes('Сборка'))
 check(vlad,'Не найден раздел Влада на странице персонажей.')
 await figma.setCurrentPageAsync(page)
 const old=skGetMeta(main,'castHome')||{}
 // У прежнего Тимура те же ключи навигации. Сохранить его секцию и экземпляры.
 const prev=page.children.find(n=>n.type==='SECTION'&&
   (n.name===sheet||((n.id===old.nav?.[homeKey]||skId(n)===homeKey)&&skGetMeta(n,library))))
 let section=prev,links
 if(prev){
   links=skGetMeta(prev,library)
   check(links?.nav?.[homeKey]===prev.id,'Раздел «'+title+'» уже есть. Его содержимое оставлено без изменений.')
 }else{
   await progress('Проверяю компоненты и шрифты')
   await skFonts()
   uniEmLoad()
   await uniLoadItemBank(skGetMeta(main,'unifiedRig')?.items)
   const {x,y}=akSpace(page,vlad)
   section=figma.createSection()
   try{
     page.appendChild(section);skMark(section,homeKey)
     section.name=sheet;section.resizeWithoutConstraints(...AK_SIZE)
     section.x=x;section.y=y;section.fills=skPaint('#E7EFF6')
     await progress('Собираю повороты головы, эмоции и речь')
     links=await akFill(section,progress,actor)
     skSetMeta(section,library,links)
   }catch(error){if(!section.removed)section.remove();throw error}
 }
 const {nav,refs,play}=links
 for(const [key,id] of Object.entries({...nav,...refs})){
   const n=await node(id)
   check(n&&!n.removed,'Не найден элемент секции «'+title+'» «'+key+'».')
   if(key===actor+'Head'||key===actor+'Body')
     check(n.type==='COMPONENT_SET'&&n.children.length===(key===actor+'Head'?12:8)&&n.children.every(c=>skGetMeta(c,'caRecord')?.actor===actor),'Не удалось проверить компоненты персонажа «'+title+'».')
 }
 const home=skGetMeta(main,'castHome')||{}
 const ready={...home,refs:{...home.refs,...refs},nav:{...home.nav,...nav}}
 if(JSON.stringify(home)!==JSON.stringify(ready))skSetMeta(main,'castHome',ready)
 // Не переименовываем пользовательские страницы и старые сборки.
 if(actor!=='ak'&&page.name==='Андрей · Тимур · Влад'&&['tm','kr'].every(id=>
   page.children.some(n=>n.id===ready.nav['ca'+id+'Home']&&skGetMeta(n,id+'Library')))){
   page.name='Андрей · Тимер · Кореш · Влад'+(ready.nav.caakHome?' · Аскар':'')
 }
 page.selection=[section]
 figma.viewport.scrollAndZoomIntoView([section])
 return {existing:!!prev,id:section.id,play}
}

async function akBoardCommand(actor='ak'){
 figma.showUI('<style>body{font:14px/1.5 Inter,Arial,sans-serif;margin:20px;color:var(--figma-color-text)}button{padding:7px 16px;border:0;border-radius:6px;color:white;background:#007f86;cursor:pointer}</style><div id="status">Открываю страницу персонажей…</div><p id="id"></p><button hidden id="finish" onclick="parent.postMessage({pluginMessage:{close:true}},\'*\')">Готово</button><script>onmessage=e=>{const m=e.data.pluginMessage;if(!m)return;document.getElementById("status").textContent=m.message;document.getElementById("id").textContent=m.id?"Раздел "+m.id:"";document.getElementById("finish").hidden=!m.done}</script>',{width:374,height:172,title:caRole(actor).title+' · Сборка и движение',themeColors:true})
 figma.ui.onmessage=m=>{if(m?.close)figma.closePlugin()}
 try{
   const result=await akInstall(async message=>{figma.ui.postMessage({message});await new Promise(ok=>setTimeout(ok,18))},actor)
   const message=(result.existing?'Секция уже в макете. ':'Секция добавлена на второй странице. ')+'8 ракурсов, 6 поз, 12 поворотов головы и 18 форм рта. '+(result.play?'Три дубля готовы к Play.':'Редактор без Motion. Сохранены ключи трёх дублей.')
   figma.ui.postMessage({message,done:true,id:result.id})
 }catch(error){figma.ui.postMessage({message:String(error.message||error),done:true})}
}
