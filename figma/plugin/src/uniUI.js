let uniDigit=0,uniTo='il',uniAbsolute=false,uniDouble=true,uniMotion='wave'
function uniSend(key,sub,v){
 const k=key==='shoe'&&uniDouble&&sub==='model'?'both':segment
 return {type:'caJoint',key,sub,v,k,finger:uniDigit}
}
function uniSelect(prop,v){
 const [group,sub]=prop.slice(2).split('_')
 if(group==='finger'){uniDigit=+v;view();return}
 if(group==='absolute'){uniAbsolute=v;return}
 if(group==='both'){uniDouble=v;return}
 if(group==='hero'){uniTo=v;return}
 if(group==='move'){uniMotion=v;return}
 send(uniSend(group,sub,v))
}
function uniAxis(prop,v,flush){
 const [group,sub]=prop.slice(2).split('_')
 queue(uniSend(group,sub,v),flush)
}
function uniDownload(clip){
 const file=new Blob([JSON.stringify(clip)],{type:'application/json'})
 if(file.size>2*1024*1024){say('Много данных. Разделите ключи на два файла.',true);return}
 const a=document.createElement('a'),url=URL.createObjectURL(file)
 a.href=url
 a.download=clip.character+'-'+clip.frames.length+'.motion.json'
 document.body.appendChild(a);a.click();a.remove()
 setTimeout(()=>URL.revokeObjectURL(url),30000)
 say('Ключей в файле — '+clip.frames.length+'. В студии откройте «Движения» → «Движение из Figma».')
}
function uniExportUI(){
 return btn(S.keys?.length?'Ключи для студии · JSON':'Поза для студии · JSON','caUExport','flat full','save')
}
function uniClick(a,arg){
 if(a==='caUExport'){send({type:'caExport'},true);return}
 const id=caChoose()
 if(a==='caUOriginal'){send({type:'caNew',actor:'em',native:true,v:S.view??1,body:true},true);return}
 if(a==='caUShared'||a==='caUResort'){
  caNext='pose';send({type:'caShared',actor:arg||id,v:S.view??1,outfit:a==='caUResort'?'resort':'classic'},true);return
 }
 if(a==='caUOwn'||a==='caUTo'){
   caNext=S.keys?.length?'keys':'pose'
   send({type:'caTransfer',actor:a==='caUTo'?uniTo:'em',keep:uniAbsolute},true);return
 }
 if(a==='caUWear'){send({type:'caWardrobe'});return}
 if(a==='caUGo'){
   caOptions.mode='hold';caOptions.fps=24;caNext='keys'
   send({type:'caShort',key:uniMotion},true);return
 }
 const cmd={caUGrip:['gesture','align'],caUNative:['gesture','native'],caUFinger:['gesture','reset'],caUReset:['shoe','reset'],caUNeutral:['shoe','neutral']}[a]
 if(cmd)send(uniSend(cmd[0],cmd[1],true))
}
function uniTransferUI(){
 if(!(S.hasBody||S.kind==='free'))return ''
 const choices=caPeopleUI().filter(q=>q.id!==caChoose()).map(q=>[q.id,q.title])
 if(!choices.length)return ''
 if(!choices.some(a=>a[0]===uniTo))uniTo=choices[0][0]
 return '<div class="ca-note stack sm"><h2>Передать позу'+(S.keys?.length?' и ключи':'')+'</h2>'+
 '<p>Перенести мимику, жесты, предметы и движение на отдельную копию другого героя.</p>'+
 '<div class="row">'+caPickUI('Кому передать позу','u_hero',choices,uniTo)+btn('Перенести','caUTo','flat','copy')+'</div>'+
 tick('Сохранить координаты закреплённых точек','ca-u_absolute',uniAbsolute)+uniExportUI()+'</div>'
}
function uniMovementUI(){
 const acts=[['wave','Приветствие'],['like','Лайк'],['point','Указание рукой'],['sit','Сесть'],['jump','Прыжок'],['phone','Телефон'],['drink','Глоток воды'],['curl','Гантель'],['lift','Подъём штанги'],['pullup','Подтягивание']]
 return '<div class="row">'+caPickUI('Готовое движение','u_move',acts,uniMotion)+btn('Создать ключи','caUGo','flat','play')+'</div>'
}
function uniSuitUI(){
 const m=S.unified
 let s=''
 if(S.actor==='em'||S.actor==='tm'){
   const suits=[['classic',S.actor==='em'?'Спортивный костюм':'Худи'],['resort',S.actor==='em'?'Майка и зелёные брюки':'Гавайская рубашка и шорты']]
   s+=rowSel('Одежда','ca-u_look_outfit',suits,m.outfit)
 }
 if(S.keys.length)s+=btn('Костюм и обувь во всех ключах','caUWear','flat','copy')
 const p=m.pair
 s+=rowSel('В двух руках','ca-u_pair_kind',[['','Без снаряда'],['rail','Турник'],['bar','Штанга']],p?.kind||'')
 if(p)s+=caField('Подъём','u_pair_level',p.level,0,100)+caField('Ширина хвата','u_pair_gap',p.gap,-24,24,'px')+tick('Показать точки хвата','ca-u_pair_show',p.show)
 return s
}
function uniHandUI(k){
 const meta=cfg.hd.shared,t=S.unified[k],held=S.unified.pair
 const prop=t.prop||0,opened=meta.allowed[prop]
 const select=(title,f,list,value)=>rowSel(title,'ca-u_gesture_'+f,list,value)
 const slide=(title,f,x,a,b,u)=>caField(title,'u_gesture_'+f,x,a,b,u)
 let s='<div class="line"></div>'+heading(t.side+' кисть',t.p)
 if(!held){
   s+=select('Жест','p',meta.gestures,t.p)
   s+=select('Предмет','prop',meta.items.map((t,i)=>[i,t]),prop)
   s+=select('Ракурс','v',opened.map(n=>[n,meta.views[n-1]]),t.v)
   if(prop)s+=btn('Подобрать положение руки','caUGrip','flat','arrow')
   if(!prop&&t.p==='Ладонь'&&[2,3,7,8].includes(t.v))s+=tick('Упор на ладонь','ca-u_gesture_flat',!!t.flat)
   s+=tick('Зафиксировать хват','ca-u_gesture_fix',S.p[k].pin&&S.p[k].anchor===2)
   s+=tick('Точка контакта','ca-u_gesture_pin',!!t.pin)
 }
 s+=tick('Скелет пальцев','ca-u_gesture_guides',!!t.guides)
 s+=slide('Разведение','s',t.s,0,100)
 s+=rowSel('Палец','ca-u_finger',meta.digits.map((t,i)=>[i,t]),uniDigit)
 s+=slide('Сгиб','b',t.b[uniDigit],0,100)+slide('Отклонение','a',t.a[uniDigit],-24,24,'°')
 for(const [j,v]of t.j[uniDigit].entries())s+=slide(['У основания','Середина','Кончик'][j],'j'+j,v,-54,54,'°')
 s+='<div class="two">'+btn('Сбросить палец','caUFinger','flat','redo')+(held?'':btn('Исходная кисть','caUNative','flat','redo'))+'</div>'
 return s
}
function uniShoeUI(k){
 const m=S.unified,t=m[k]
 let s='<div class="line"></div>'+heading(k==='ll'?'Левая стопа':'Правая стопа','Обувь')
 s+=rowSel('Обувь','ca-u_shoe_model',m.models,t.model)+tick('Менять обувь на обеих ногах','ca-u_both',uniDouble)
 s+=rowSel('Ракурс','ca-u_shoe_view',cfg.dirs.map((v,i)=>[i,v]),t.view)
 s+=rowSel('Фаза','ca-u_shoe_phase',cfg.hd.shared.steps.map((v,i)=>[i,v]),t.phase)
 s+=rowSel('Опора','ca-u_shoe_plant',[['free','Свободно'],[0,'Щиколотка'],[1,'Стопа целиком'],[2,'Пятка'],[3,'Носок']],t.plant??'free')
 if(t.plant)s+=tick('Переносить опору при перекате','ca-u_shoe_follow',t.follow)
 s+=caField('Перекат','u_shoe_rock',t.rock)+caField('Сгиб','u_shoe_flex',t.flex,-18,54,'°')+caField('Носок','u_shoe_tip',t.tip,-14,21,'°')
 s+=tick('Скелет стопы','ca-u_shoe_guide',t.guide)
 s+='<div class="two">'+btn('Выровнять','caUNeutral','flat','redo')+btn('Своя обувь','caUReset','flat','redo')+'</div>'
 return s
}
function uniPages(){
 const buttons=[['caEmSummer','Эмиль · лето'],['caTmSummer','Тимур · курорт'],['caProps40','Предметы и хваты'],['caShared40','Общие движения · I'],['caShared41','Общие движения · II']].map(([key,title])=>hdLink(key,title)).join('')
 return buttons?'<h3>Общие детали и образы</h3><div class="navset">'+buttons+'</div>':''
}
