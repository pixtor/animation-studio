// Черновая артикуляция по русской орфографии. Номера форм совпадают
// с порядком ячеек speech-10.png. К одному рисунку ведут разные буквы.
'use strict';
const Speech=(()=>{
 const groups=['','мбп','ая','иэеый','оё','ую','фв','лтднркгх','шжчщ','сзц'];
 const formOf=new Map(groups.flatMap((letters,form)=>Array.from(letters,c=>[c,form])));
 const vowels='аоуыэяёюие';

 function duration(letter,stress){
   if(vowels.includes(letter))return stress||letter==='ё'?6:4;
   if('мвфзсшжщ'.includes(letter))return 3;
   return 2;
 }
 function pause(mark){
   if(/…|\.{2}/.test(mark))return 16;
   if(/[.?!]/.test(mark))return 11;
   return /[—–]/.test(mark)?8:6;
 }

 function score(input){
   const text=input.normalize('NFC').trim().replace(/\s+/gu,' ');
   const parts=[],skipped=new Set();
   for(const [s] of text.matchAll(/[а-яё]\u0301?|[.…?!,:;—–]+|./giu)){
     const letter=s[0].toLowerCase(),form=formOf.get(letter);
     if(form!==undefined){
       parts.push({s,form,length:duration(letter,s.endsWith('\u0301'))});
     }else if(/[.…?!,:;—–]/u.test(s)){
       parts.push({s,form:0,length:pause(s)});
     }else{
       // Между словами нет отдельного движения. Ь и Ъ не получают своей позы.
       const prev=parts.at(-1);
       if(s===' '&&prev?.form)prev.length++;
       if(!/[ьъ «»„“”"'‘’()\-‑]/iu.test(s))skipped.add(s);
       parts.push({s,length:0});
     }
   }
   if(!parts.some(p=>p.form))return null;
   // В начале и конце герой расслабляет губы. Повтор одной и той же
   // формы не разрываем кадром покоя даже при смене подсвеченной буквы.
   const frames=[],keys=groups.map(()=>-1);
   function hold(part){
     part.at=frames.length;
     if(keys[part.form]===-1)keys[part.form]=part.at;
     for(let i=0;i<part.length;i++)frames.push(part);
   }
   hold({form:0,length:5});
   for(const [index,part] of parts.entries()){
     if(part.length){part.index=index;hold(part)}
   }
   if(frames.at(-1).form)hold({form:0,length:10});
   return {text,parts,frames,keys,skipped:[...skipped].join('')};
 }

 // Не меняем исходную пробу. Её же использует анимация лица в «Комбо».
 function page(sample,take){
   if(!take)return sample;
   const {keys,frames}=take,total=frames.length;
   const seconds=(total/30).toLocaleString('ru-RU',{maximumFractionDigits:1});
   return {...sample,keys,total,take,poseAt:f=>frames[f].form,
     title:'Своя реплика · '+seconds+' с',
     summary:'Нажми на букву под лицом, чтобы остановиться на ней. Для точной синхронизации нужен записанный голос.'};
 }
 return {groups,score,page};
})();

// Справка и воспроизведение используют один и тот же набор соответствий.
function speechGuide(page){
 const guide=document.createElement('details'),head=document.createElement('summary');
 head.textContent='Как выбирается форма губ';
 const list=document.createElement('dl'),note=document.createElement('p');
 Speech.groups.forEach((letters,i)=>{
   const label=page.beats[i][0];
   const extra=Array.from(letters.toUpperCase()).filter(c=>!label.includes(c));
   if(!extra.length)return;
   const name=document.createElement('dt'),value=document.createElement('dd');
   name.textContent=extra.join(', ');
   value.textContent='→ '+label;
   list.append(name,value);
 });
 note.textContent='Ь и Ъ не меняют позу. На запятой пауза короче, чем на точке. Самая длинная пауза на многоточии. Знак ударения, как в «таки́м», продлевает гласную. Числа пиши словами.';
 guide.append(head,list,note);
 guide.id='speechGuide';
 return guide;
}

// Фраза живёт только в открытой вкладке и остаётся при смене героя.
function speechPanel($,onPlay,onSeek){
 const form=$('speechForm'),input=$('speechText'),status=$('speechStatus'),line=$('speechLine');
 let take=null,active=null;
 const parts=[];
 function message(error=false){
   input.setAttribute('aria-invalid',String(error));
   status.textContent=error?'Введи фразу русскими буквами. Числа напиши словами.':
     take?.skipped?'Пропущены символы «'+take.skipped+'». Напиши их словами по-русски.':'';
 }
 form.onsubmit=e=>{
   e.preventDefault();
   const next=Speech.score(input.value);
   if(!next){message(true);input.focus();return}
   input.value=next.text;
   take=next;
   onPlay();
 };
 input.oninput=()=>{status.textContent='';input.removeAttribute('aria-invalid')};
 $('speechReset').onclick=()=>{take=null;input.value='';onPlay()};

 function mount(session){
   const enabled=session.page.kind==='speech';
   form.hidden=!enabled;
   line.hidden=!enabled||!take;
   parts.length=0;active=null;line.replaceChildren();
   if(!enabled)return;
   message();
   const p=session.page=Speech.page(session.reference,take);
   $('intro').textContent=p.title;
   $('details').textContent=p.summary;
   if(!take)return;
   // Вся реплика остаётся обычным текстом. Клик по букве ставит
   // курсор на её первый кадр. С клавиатуры доступен переход по словам.
   let word=null;
   for(const part of take.parts){
     if(part.s===' '){line.append(' ');word=null;continue}
     if(!word){
       word=document.createElement('button');word.type='button';
       line.append(word);
     }
     const letter=document.createElement('span');
     letter.textContent=part.s;
     if(part.length){
       letter.dataset.at=part.at;
       word.dataset.at??=part.at;
       parts[part.index]=letter;
     }else{
       letter.title='Нет отдельной формы рта';
     }
     word.append(letter);
   }
   for(const word of line.children)word.disabled=!word.dataset.at;
   line.scrollLeft=0;
 }
 line.onclick=e=>{
   // Клавиатурой выбирают слово, мышью или касанием — букву.
   // Нажатие на Ь или Ъ не должно перебрасывать к началу слова.
   const at=e.target.dataset.at;
   if(at!=null)onSeek(Number(at));
 };
 function highlight(frame){
   const cue=take?.frames[frame],next=parts[cue?.index];
   if(active!==next){
     active?.removeAttribute('aria-current');
     active=next;
     if(active){
       active.setAttribute('aria-current','true');
       const x=active.offsetLeft-line.scrollLeft;
       if(x<8||x+active.offsetWidth>line.clientWidth-8)
         line.scrollLeft=active.offsetLeft-line.clientWidth/3;
     }
   }
   return cue?.form?cue.s[0].toUpperCase():'';
 }
 return {mount,highlight};
}
