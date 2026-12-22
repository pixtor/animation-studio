import {useEffect,useLayoutEffect,useRef,useState} from 'react'
import {ArrowLeft,ArrowRight,Check,X} from 'lucide-react'
import {findVariant} from '../art/vector'
import {clamp} from '../core/model'
import {modal,read} from '../core/store'
import {Art,Icon,smallScreen,useMedia} from './Atoms'

const key='slonyata.first-tour.v1'
export function firstVisit(){
 try{return !localStorage.getItem(key)}
 catch{return true}
}
function finish(){
 try{localStorage.setItem(key,'done')}catch{/* Private browsing. */}
 if(read().modal==='tour')modal(null)
}
type Side='above'|'below'|'left'|'right'
type Step={target:string;side:Side;title:string;body:string}
function tourSteps(mobile:boolean,landscape:boolean):Step[]{
 const rail:Side=mobile&&!landscape?'above':'right'
 return [
  {target:'.brand',side:'below',title:'Начните с готовой сцены',
   body:'Пробежку Эмиля уже можно менять. Нажмите на логотип, чтобы создать свой мультик или открыть «День отдыха» и разобрать его по кадрам.'},
  {target:'[data-pane="location"]',side:rail,title:'Выберите локацию',
   body:'Укажите, где менять фон — в кадре или во всей сцене. '+(mobile?'Разведите два пальца для приближения, одним перетащите фон.':'Наведите курсор на сцену и прокрутите колесо. Приближённый фон можно перетащить мышью.')},
  {target:mobile?'.mobile-selection':'.inspect-top',side:mobile?'above':'left',title:'Настройте позу',
   body:mobile?'Выберите персонажа и коснитесь значка фигуры, чтобы двигать суставы. В меню «Настроить» меняйте эмоцию и жест.':'Выберите позу слева и включите «Суставы». Тяните за точки на холсте, чтобы согнуть руку, наклонить корпус или повернуть голову. Справа меняйте эмоцию и жест.'},
  {target:'.frame-tools',side:landscape?'left':'above',title:'Соберите движение',
   body:mobile?'Два квадрата копируют кадр. Переместите Эмиля на копии и выберите «Промежуточные кадры» в меню «…». Удерживайте миниатюру для выделения диапазона. На вкладке «Части тела» отметьте нужные суставы.':'Создайте копию через Ctrl D и сдвиньте Эмиля. Кнопка «Между» добавит промежуточные кадры. Shift и щелчок выделяют фрагмент. Shift + T меняет только отмеченные части тела.'},
  {target:'[data-pane="actor"]',side:rail,title:'Вставьте сразу несколько кадров',
   body:'В разделе «Персонаж» откройте «Движения». Выберите бег, ходьбу или введите реплику. На выделенных кадрах можно сохранить шаги и изменить только мимику.'},
  {target:'.timeline .play',side:landscape?'left':'above',title:'Проверьте анимацию',
   body:mobile?'Нажмите ▶ для воспроизведения. Стрелки переключают кадры, кнопка с диагональными стрелками над сценой открывает полный просмотр.':'Пробел запускает и останавливает анимацию. Для просмотра с самого начала нажмите «Просмотр» в верхней панели.'},
  {target:'.export-btn',side:'below',title:'Сохраните мультфильм',
   body:'Правки сохраняются в этом браузере. В «Экспорте» выберите MP4 для просмотра или «Проект», чтобы продолжить работу на другом устройстве.'}
 ]
}
type Layout={x:number;y:number;side:Side;pointer:number}
export function Tour(){
 const mobile=useMedia(smallScreen)
 const landscape=useMedia('(max-height:540px) and (min-aspect-ratio:6/5)')
 const [index,show]=useState(0)
 const card=useRef<HTMLElement>(null),forward=useRef<HTMLButtonElement>(null)
 const [pos,place]=useState<Layout>()
 const steps=tourSteps(mobile,landscape),step=steps[index],last=index===steps.length-1
 const next=()=>last?finish():show(index+1)
 useLayoutEffect(()=>{
  const el=card.current!
  const target=document.querySelector<HTMLElement>(step.target)??document.querySelector<HTMLElement>('.brand')!
  target.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'})
  target.classList.add('tour-highlight')
  function measure(){
    const anchor=target.getBoundingClientRect(),width=el.offsetWidth,height=el.offsetHeight
    const edge=12,space=14
    let side=step.side
    if(side==='above'&&anchor.top<height+space+edge)side='below'
    if(side==='below'&&innerHeight-anchor.bottom<height+space+edge)side='above'
    if(side==='right'&&innerWidth-anchor.right<width+space+edge)side='above'
    const vertical=side==='above'||side==='below'
    const midX=anchor.left+anchor.width*.5,midY=anchor.top+anchor.height*.5
    const x=clamp(vertical?midX-width*.5:side==='right'?anchor.right+space:anchor.left-width-space,edge,innerWidth-width-edge)
    const y=clamp(!vertical?midY-height*.5:side==='above'?anchor.top-height-space:anchor.bottom+space,edge,innerHeight-height-edge)
    const pointer=vertical?clamp(midX-x,17,width-17):clamp(midY-y,17,height-17)
    place({x,y,side,pointer})
  }
  measure()
  const obs=new ResizeObserver(measure)
  obs.observe(el);obs.observe(target)
  window.addEventListener('resize',measure)
  const rail=target.closest('.rail')
  rail?.addEventListener('scroll',measure)
  return ()=>{target.classList.remove('tour-highlight');obs.disconnect();window.removeEventListener('resize',measure);rail?.removeEventListener('scroll',measure)}
 },[step.target,step.side,mobile,landscape])
 useEffect(()=>{
  const outside=(e:PointerEvent)=>{if(!card.current?.contains(e.target as Node))finish()}
  const keys=(e:KeyboardEvent)=>{
   if(e.key==='Escape'){e.preventDefault();finish()}
   else if(e.key==='ArrowRight'){e.preventDefault();next()}
   else if(e.key==='ArrowLeft'){e.preventDefault();show(Math.max(0,index-1))}
   else if(!card.current?.contains(e.target as Node)&&e.key!=='Tab')finish()
  }
  document.addEventListener('pointerdown',outside,true);document.addEventListener('keydown',keys,true)
  return ()=>{document.removeEventListener('pointerdown',outside,true);document.removeEventListener('keydown',keys,true)}
 })
 const head=findVariant('head',{Поворот:'¾ вправо',Эмоция:'Получилось'})
 return <aside ref={card} role="dialog" aria-label="Знакомство со студией" className={'tour-card '+(pos?.side??'')} style={pos?{left:pos.x,top:pos.y}:{visibility:'hidden'}}>
  <i className="tour-pointer" style={pos?.side==='above'||pos?.side==='below'?{left:pos?.pointer}:{top:pos?.pointer}}/>
  <div className="tour-upper">
   <div>{head&&<Art art={head} pad={.03}/>}</div>
   <strong>Знакомство со студией</strong><span>{index+1} / {steps.length}</span>
   <Icon icon={X} size={16} label="Закрыть подсказки" onClick={finish}/>
  </div>
  <div aria-live="polite" aria-atomic><h3>{step.title}</h3><p>{step.body}</p></div>
  <div className="tour-controls">
   {index===0?<button className="ghost" onClick={finish}>Пропустить</button>:<button className="ghost" onClick={()=>show(index-1)}><ArrowLeft size={14}/>Назад</button>}
   <button ref={forward} className="primary" onClick={next}>{last?'Готово':'Дальше'}{last?<Check size={15}/>:<ArrowRight size={15}/>}</button>
  </div>
 </aside>
}
