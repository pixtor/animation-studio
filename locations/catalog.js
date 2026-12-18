'use strict';
// Первые три поля — название, описание и рисунки в папке локации.
// Подборки вроде «Острова» ссылаются на готовые фоны по ключам из других папок.
const locationsCatalog={
 lounge:["Кинозал","У дивана два отдельных столика. Если смотреть на экран, слева направо сидят Андрей, Влад, Илья, Эмиль, Иван и Тимур. Дверь напротив Тимура. Для вечерних сцен выключи верхний свет.",{"vertical-night":"Сверху · вечер","wide-night":"Общий план · вечер","sofa-night":"От телевизора · вечер","tv-night":"К экрану · вечер","armchair":"Кресло","screen":"Экран и консоль","wide":"Общий план · споты","sofa":"Диван · споты","vertical":"Сверху · споты","seating/sofa":"Рассадка у дивана","seating/tv":"Вид со спины","seating/wide":"Все шестеро","seating/vertical":"Рассадка сверху"}],
 ilya:["Квартира Ильи","Прихожая и зелёный диван. Во флешбэках сохраняй положение дивана и Ильи.",{"entry":"Прихожая","sofa":"Зелёный диван"}],
 garage:["Гараж Ивана","Закат слева. Для самостоятельного движения машины выбери фон с пустым боксом.",{"golf":"С бордовым «Гольфом»","bay":"Пустой бокс"}],
 focus:["Ford Focus III","Ночной и дневной салон. Через лобовое стекло водитель справа в кадре. На его сиденье белая меховая накидка.",{"night":"Ночью","day":"Днём"}],
 micro:["Кабина Андрея","Пульт внутри головы. Крышка уходит назад, маленький Андрей сидит за рычагами.",{"pilot":"За пультом"}],
 restaurant:["Ресторан","В зале работает Илья. Свет в окнах и на столиках остаётся неподвижным во время движения персонажей.",{"hall":"Зал ресторана"}],
 timur:["Дом Тимура","Домашнее рабочее место. Общий ракурс и крупный план монитора для склейки.",{"desk":"Рабочий стол","monitor":"Экран"}],
 vlad:["Дом Влада","Два ракурса крыльца и вид на улицу. При смене плана сохрани сторону, в которую открывается дверь.",{"house":"Дом с улицы","door":"Крыльцо","street":"Вид от двери"}],
 office:["Кабинет","Кабинет Андрея. Характер работы считывается по обстановке и реквизиту.",{"desk":"Рабочее место"}],
 cafe:["Кофейня","Столик у окна. Чашку и чек можно положить на передний план.",{"booth":"Столик у окна"}],
 lift:["Лифт","Два положения дверей и зеркало на боковой стене. В зеркале оставь лампу, лифт и растение неподвижными.",{"closed":"Двери закрыты","open":"Двери открыты","mirror":"Зеркало в холле"}],
 park:["Парк","Для движения в камеру или со спины подойдёт прямая дорожка. Для посадки в три четверти используй скамью на газоне. Герой останавливается на траве.",{"walk":"Дорожка и скамейка","track":"Беговая дорожка","bench":"Скамейка на газоне · ¾"}],
 gym:["Тренажёрный зал","Свет падает из большого окна. Упражнения в полный рост ставь на свободной части пола перед стойками.",{"weights":"Зал с гантелями"}],
 city:["Город","Вечерняя улица. При движении автомобиля горизонт и фасады должны оставаться на месте.",{"avenue":"Вечерний проспект"}],
 forest:["Лес","Дорога из третьей «Полторашки» и дневные планы леса на острове. Для ночного кадра машины используй вариант с «Фокусом».",{"road":"Лесная дорога","car":"Focus в лесу","clearing":"Поляна","canopy":"Кроны деревьев","nest":"Птичье гнездо"}],
 shore:["Берег","Передний план оставлен свободным для прохода вдоль берега. Следи за уровнем горизонта.",{"beach":"Пляж"}],
 island:["Остров","На берегу — открытый песок, дальше по тропинке — поляна, кроны и гнездо. Здесь собраны фоны из «Берега» и «Леса».",{},["shore/beach","forest/clearing","forest/canopy","forest/nest"]],
 playground:["Детская площадка","Площадка с качелями. Сохраняй высоту перекладины и направление теней.",{"swings":"Качели"}],
 polling:["Избирательный участок","Участок перед шторой. При движении руки сохраняй высоту стола и ящика для бюллетеней.",{"booth":"Перед шторой"}],
 show:["Шоу и полёт","Со сцены в воздух. Сохраняй положение троса и клетки при смене ракурса.",{"stage":"Сцена","tower":"Клетка над городом","flight":"Вертолёт"}],
 tiny:["Мир в миниатюре","Для маленького персонажа размер задают соль, крошки и предметы на полу.",{"kitchen":"Ночная кухня","counter":"На столешнице","floor":"У пола"}],
 store:["Магазин игрушек","Синяя дверь ведёт из кабинета управляющего в зал с кассами. В соседних отделах стоят велосипеды и мягкие игрушки.",{"tills":"Кассы","office":"Кабинет управляющего","bikes":"Стеллаж с велосипедами","bears":"Отдел игрушек"}],
 arena:["Арена","Широкая сцена на закате. Подходит для прохода или пробежки в полный рост.",{"sunset":"Помост на закате"}]
};
const locationViews=Object.entries(locationsCatalog).flatMap(([key,[roomName,,images]])=>
  Object.entries(images).map(([file,label])=>({key,roomName,label,slug:key+'/'+file,
     file:'../locations/'+key+'/'+file+'.png',seating:file.startsWith('seating/')})));
function forRoom(room){
  const selection=locationsCatalog[room]?.[3];
  if(selection)return selection.map(slug=>locationViews.find(view=>view.slug===slug));
  return room?locationViews.filter(view=>view.key===room):locationViews;
}
const Backgrounds=(()=>{
 let room='',filter='all',items=[],position=0,lastX;
 const $=id=>document.getElementById(id);
 const dialog=$('locationView'), grid=$('placeGrid'),menu=$('placeList');
 function view(i){
   if(!items.length)return;
   position=(i+items.length)%items.length;
   const {file,label,roomName}=items[position],img=$('locationArt');
   img.onload=()=>dialog.classList.toggle('wide',img.naturalWidth>img.naturalHeight);
   img.src=asset(file);img.alt=roomName+' · '+label;
   $('locationTitle').textContent=img.alt;
   $('locationIndex').textContent=(position+1)+' / '+items.length;
   $('locationDownload').href=img.src;
   $('locationDownload').download=items[position].key+'-'+downloadFile(file);
   $('locationPrev').disabled=$('locationNext').disabled=items.length<2;
   if(!dialog.open)dialog.showModal();
 }
 function display(){
   const list=forRoom(room);
   const seating=list.filter(x=>x.seating).length;
   if(!seating)filter='all';
   const nums={all:list.length,back:list.length-seating,seating};
   const bar=$('placeTypes');
   bar.hidden=!seating;
   for(const b of bar.children){
     const key=b.dataset.filter;
     b.setAttribute('aria-pressed',String(filter===key));
     b.textContent=({all:'Все',back:'Фоны',seating:'Рассадка'})[key]+' · '+nums[key];
   }
   items=list.filter(x=>filter==='all'||x.seating===(filter==='seating'));
   grid.replaceChildren();
   const observer=new IntersectionObserver(entries=>{
     for(const e of entries){
       if(!e.isIntersecting)continue;
       e.target.src=asset(e.target.dataset.file);
       observer.unobserve(e.target);
     }
   },{rootMargin:'500px'});
   grid.observer?.disconnect();grid.observer=observer;
   items.forEach(({label,file,roomName,seating},i)=>{
     const btn=document.createElement('button');
     const image=new Image();
     image.dataset.file=file;image.alt='';image.decoding='async';
     const name=document.createElement('strong');name.textContent=label;
     const note=document.createElement('small');note.textContent=roomName+' · '+(seating?'Рассадка':'Фон');
     btn.append(image,name,note);grid.append(btn);btn.onclick=()=>view(i);
     observer.observe(image);
   });
 }
 menu.innerHTML='<option value="">Все локации</option>'+Object.entries(locationsCatalog).map(([k,[n]])=>'<option value="'+k+'">'+n+'</option>').join('');
 menu.onchange=()=>{location.hash=menu.value?'locations/'+menu.value:'locations'};
 $('placeTypes').onclick=e=>{
   const b=e.target.closest('button');
   if(b){filter=b.dataset.filter;display()}
 };
 $('locationPrev').onclick=()=>view(position-1);
 $('locationNext').onclick=()=>view(position+1);
 $('locationClose').onclick=()=>dialog.close();
 dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
 dialog.onkeydown=e=>{
   if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
     e.preventDefault();view(position+(e.key==='ArrowLeft'?-1:1));
   }
 };
 $('locationArt').onpointerdown=e=>{lastX=e.clientX;e.target.setPointerCapture(e.pointerId)};
 $('locationArt').onpointerup=e=>{if(Math.abs(lastX-e.clientX)>40)view(position+(lastX>e.clientX?1:-1))};
 function open(id){
   room=Object.hasOwn(locationsCatalog,id)?id:'';
   filter='all';menu.value=room;
   const [name,note]=locationsCatalog[room]||['Все локации','Выбери место или открой схему рассадки в кинозале. Нажми на рисунок, чтобы увеличить его или скачать.'];
   $('where').textContent=name;$('placeNote').textContent=note;
   document.title=name+' · Слонята';
   display();
 }
 return {open};
})();
