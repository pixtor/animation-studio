import type {Motion} from './animation'
import {catalog} from '../art/vector'
import {chapters} from './restDay'

export const groups={
 move:'Движение',speech:'Речь',gesture:'Жесты',reaction:'Реакции',exercise:'Спорт',story:'Действия',camera:'Камера',transition:'Переходы',caption:'Текст',effect:'Слои',chapter:'Сцены',mine:'Мои пресеты'
}
export type Group=keyof typeof groups
export type Builtin=Exclude<Group,'mine'>
export interface Preset {
 id:string
 title:string
 group:Group
 count:number
 ticks?:number
 motion?:Motion
 detail?:string
 index?:number
 text?:string
}
export const cameraDefaults:Record<string,number>={push:50,pull:50,portrait:130,slideLeft:20,slideRight:20,crane:25,rumble:30,pulse:36}
const basic:Preset[]=[
 {id:'run',title:'Бег',group:'move',count:8,motion:'Бег',detail:'Цикл из восьми фаз. Бежит на месте или со смещением.'},
 {id:'walk',title:'Ходьба',group:'move',count:8,ticks:2,motion:'Ходьба',detail:'Идёт вперёд с переносом опоры на каждом шаге.'},
 {id:'turnRun',title:'Поворот в беге',group:'move',count:16,motion:'Бег',detail:'Поворот головы опережает смену ракурса корпуса.'},
 {id:'turnWalk',title:'Поворот на ходу',group:'move',count:16,motion:'Ходьба',detail:'Ведёт взглядом и постепенно разворачивает плечи.'},
 {id:'sprint',title:'С места в бег',group:'move',count:13,detail:'Толчок и первый цикл бега в профиль.'},
 {id:'brake',title:'Бег → шаг',group:'move',count:16,detail:'Эмиль сбрасывает темп и переходит на шаг в три четверти.'},
 {id:'stepIn',title:'Идёт к зрителю',group:'move',count:16,detail:'Анфас с приближением и опусканием линии опоры.'},
 {id:'stepOut',title:'Уходит вдаль',group:'move',count:16,detail:'Ходьба со спины с постепенным уменьшением фигуры.'},
 {id:'line',title:'Своя реплика',group:'speech',count:0,text:'Привет! Меня Эмиль зовут.'},
 {id:'closeLine',title:'Крупный план',group:'speech',count:0,text:'Ну что, ещё один?'},
 {id:'runLine',title:'На бегу',group:'speech',count:0,text:'Я так, чисто ноги размять.'},
 {id:'walkLine',title:'На ходу',group:'speech',count:0,text:'Сегодня у меня день отдыха.'},
 {id:'countLine',title:'Считает вслух',group:'speech',count:0,text:'Раз… Два… Три!'},
 {id:'curl',title:'Подъём на бицепс',group:'exercise',count:24,motion:'Бицепс',detail:'Гантель анфас. Локоть остаётся у корпуса.'},
 {id:'sideCurl',title:'Бицепс в профиль',group:'exercise',count:4,motion:'Бицепс в профиль',ticks:3},
 {id:'press',title:'Отжимание',group:'exercise',count:16,motion:'Отжимание',detail:'Кисти и носки прижаты к полу. Коврик можно отключить.'},
 {id:'sidePress',title:'Отжимание сбоку',group:'exercise',count:4,ticks:3},
 {id:'pullUp',title:'Подтягивание',group:'exercise',count:4,ticks:3,motion:'Подтягивание'},
 {id:'lift',title:'Поднять гантель',group:'exercise',count:15,detail:'Наклон к полу, пальцы смыкаются на грифе, подъём.'},
 {id:'toast',title:'Поднять кружку',group:'gesture',count:24,motion:'Тост',detail:'Локоть на стойке. Кружка возвращается на подставку.'},
]
const gestures:[string,string,number,number][]=[
 ['wave','Машет рукой',28,14],['like','Лайк',28,12],['ok','Окей',52,11],
 ['point','Указывает',24,10],['show','Предлагает',54,12],['come','Зовёт к себе',56,12],
 ['phone','Позвони мне',58,12],['explain','Объясняет',26,14],['token','Показывает жетон',50,12],
 ['count','От одного до пяти',28,15],['time','Проверяет часы',22,15],['read','Читает сообщение',0,18],
 ['water','Глоток воды',2,14],['hip','Руки на поясе',48,16]
]
const reactions:[string,string,number,Motion?][]=[
 ['blink','Моргание',6,'Моргание'],['nod','Кивок',9,'Кивок'],['shake','Мотает головой',11],
 ['look','Поворот головы',9,'Поворот головы'],['hear','Услышал оклик',12],
 ['scan','Осматривается',15],['really','Подозрение',12],['smile','Улыбается',12],
 ['laugh','Смеётся',16],['shock','Удивление',13],['sigh','Выдыхает',16],
 ['hmm','Задумался',14],['lost','Разочарование',15],['strain','Усилие',11],['wink','Едва сдержал смех',12]
]
const effects:Partial<Record<Builtin,[string,string,number][]>>={
 camera:[['push','Приближение',16],['pull','Отъезд',16],['portrait','На лицо',16],['slideLeft','Панорама влево',18],['slideRight','Панорама вправо',18],['crane','Снизу вверх',18],['rumble','Дрожание',10],['pulse','Резкий наезд',9]],
 transition:[['black','Через чёрный',11],['flash','Вспышка',7],['curtain','Шторка',13],['stripe','Полоса цвета',11],['fadeOut','Затемнение',9],['fadeIn','Из темноты',9]],
 caption:[['type','Печать текста',18],['bubble','Облачко речи',15],['thought','Мысль',16],['chapterTitle','Заголовок',20],['lower','Титр снизу',18],['countdown','Обратный отсчёт',36]],
 effect:[['appear','Появление',9],['leave','Исчезновение',9],['fly','Влёт слева',14],['drop','Сверху вниз',14],['jump','Подскок',13],['spin','Оборот',18],['breathe','Пульсация',16],['wobble','Покачивание',15]]
}
const texts:Record<string,string>={type:'Меня Эмиль зовут.',bubble:'Привет!',thought:'А если ещё один?',chapterTitle:'День отдыха',lower:'Тем временем в зале',countdown:'3'}
for(const [id,title,index,count]of gestures)basic.push({id,title,index,count,group:'gesture'})
for(const [id,title,count,motion]of reactions)basic.push({id,title,count,motion,group:'reaction'})
for(const [name,list] of Object.entries(effects)){
 const group=name as Builtin
 for(const [id,title,count]of list)basic.push({id,title,group,count,text:texts[id]})
}
export function builtinPresets():Preset[]{
 const day=catalog('rest').flatMap((c,n):Preset[]=>n%5?[]:[{group:'story',id:'story'+n,title:c.values.Действие,index:n,count:5,ticks:2}])
 const scenes=chapters.map(([,title],index):Preset=>({id:'day'+index,index,title,group:'chapter',count:0,detail:'Сцена из «Дня отдыха» со всеми редактируемыми слоями.'}))
 return [...basic,...day,...scenes]
}
export const normalize=(text:string)=>text.trim().toLowerCase().replaceAll('ё','е')
const terms:Record<string,string>={
 run:'бежит пробежка бегать', walk:'шагает идет идти',turnWalk:'поворот шаг',curl:'гантель гантели',sideCurl:'гантель гантели',pullUp:'турник',press:'отжимается коврик',
 line:'говорит разговор рот фраза фонемы',runLine:'бежит говорит',walkLine:'идет говорит',wave:'приветствует приветствие жест',time:'время запястье',water:'бутылка пьет',read:'телефон',hear:'поворот головы',like:'большой палец',count:'считает цифры',toast:'пиво кружка бар тост',
 portrait:'крупный план камера',push:'зум zoom',pull:'зум zoom',rumble:'тряска',type:'текст буквы',fadeIn:'fade',fadeOut:'fade'
}
export function matchesPreset(p:Preset,q:string){
 const key=normalize([p.title,p.detail,p.text,groups[p.group],terms[p.id],p.group==='speech'?'говорит фраза рот озвучка':null,p.group==='chapter'||p.group==='story'?'день отдыха':null].join(' '))
 return normalize(q).split(/\s+/).every(v=>key.includes(v))
}
