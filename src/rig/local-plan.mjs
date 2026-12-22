import {localMotions} from './choreo/localMotion.mjs'
const places=[[/стадион|арен/iu,'arena-sunset'],[/зал|штанг|гантел|подтяг|турник|отжим/iu,'gym-weights'],[/скаме|лавк/iu,'park-bench'],[/диван|кресл/iu,'lounge-sofa'],[/кафе|ресторан/iu,'restaurant-hall'],[/гостин|дом/iu,'lounge-wide'],[/мор[ею]|пляж/iu,'shore-beach'],[/лифт/iu,'lift-open'],[/город|улиц/iu,'city-avenue'],[/лес|полян/iu,'forest-clearing'],[/парк|дорожк/iu,'park-track']]
const tokens=/[«“"]([^»”"\n]{1,480})[»”"]|альфа[- ]андре[йяю]|эмил[ьяю]|иль[яюе]|(?<!\p{L})иван(?:ом|[ауе])?(?!\p{L})|андре[йяю]|(?<!\p{L})(?:тим[еу]р(?:ом|[ауе])?|кореш(?:ем|ом|[ауе])?)(?!\p{L})|влад[ау]?|(?<!\p{L})аскар(?:ом|[ауе])?(?!\p{L})|беж\S*|побеж\S*|пробеж\S*|пробег\S*|бег(?!ов)\S*|ид[её]т|подход\S*|пош[её]л|проход\S*|шага\S*|пешком|садится|садятс[яа]|садитс[ья]|присаж\S*|сел(?:а|и)?|сидит|присел[аи]?|вста\S*|вст[аё]л|поднимается|остана\S*|сто[ия]\S*|жд[её]т|замира\S*|помаш\S*|помах\S*|маш\S*|маха\S*|приветств\S*|кива\S*|кивн\S*|миг\S*|морг\S*|сме[еёюя]\S*|хохоч\S*|улыба\S*|повор\S*|развер\S*|обора\S*|смотр\S*|огляды\S*|прыга\S*|подпрыг\S*|лайк|палец вверх|указыв\S*|показыв\S*|телефон\S*|звон\S*|пь[её]\S*|вод[уы]|бутыл\S*|гантел\S*|штанг\S*|(?:лазерн\S*\s+|деревянн\S*\s+)?меч[аоуе]?|кружк\S*|кокос\S*|стакан\S*|смартфон\S*|кошел[ьеё]\S*|купюр\S*|ключ\S*|фонар\S*|морожен\S*|кофе|газировк\S*|микрофон\S*|роз[ауы]|сабл\S*|(?:(?:баскетбол|волейбол|футбол|теннис)\S*\s+)?мяч\S*|ракетк\S*|бит[уыа]|клавиатур\S*|мыш[ьи]\S*|геймпад\S*|планшет\S*|блокнот\S*|книг\S*|карандаш\S*|фотоаппарат\S*|кисть|синтезатор\S*|отжим\S*|подтягив\S*|турник\S*/giu
const aliases=[
 [/альфа/u,'alpha-andrey'],[/эмил/u,'emil'],[/иль/u,'ilya'],[/иван/u,'ivan'],[/андре/u,'andrey'],[/тим[еу]р/u,'timur'],[/кореш/u,'koresh'],[/влад/u,'vlad'],[/аскар/u,'askar']
]
const props=[[/круж/,3],[/кокос/,8],[/стакан/,9],[/смарт/,10],[/кошел/,11],[/купюр/,12],[/ключ/,13],[/фонар/,14],[/морожен/,15],[/кофе/,16],[/газиров/,17],[/микроф/,18],[/^роз/,19],[/сабл/,21],[/лазер/,22],[/дерев/,23],[/меч/,20],[/баскет/,24],[/волей/,26],[/теннис/,27],[/мяч/,25],[/ракет/,28],[/^бит/,29],[/клави/,30],[/мыш/,31],[/геймпад/,32],[/планш/,33],[/блокно/,34],[/книг/,35],[/каранд/,36],[/фото/,37],[/кисть/,38],[/синтез/,39]]
function parseActions(prompt,cast){
 const beats=[]
 let who=cast[0],duration=0
 function add(action,seconds,opt={}){
  if(beats.length>=16||duration+seconds>36)return
  const last=beats.at(-1)
  if(last?.action===action&&action!=='speak'&&last.prop===opt.prop&&last.actor===who)return
  beats.push({actor:who,action,seconds,...opt});duration+=seconds
 }
 for(const hit of prompt.matchAll(tokens)){
  if(hit[1]?.trim()){
    const text=hit[1].trim()
    add('speak',Math.min(8,Math.max(1.2,Math.round(text.length/1.35)/10)),{text})
    continue
  }
  const w=hit[0].toLowerCase(),name=aliases.find(([r,id])=>cast.includes(id)&&r.test(w))
  if(name){who=name[1];continue}
  if(/^(?:бег|беж|побеж|пробеж|пробег)/u.test(w))add('run',2)
  else if(/^(?:шага|ид|подход|пош|пешком|проход)/u.test(w))add('walk',2.4)
  else if(/^(?:сади|садя|присаж|сел|сиди|присел)/u.test(w))add('sit',1.25)
  else if(/^(?:вста|поднимается)/u.test(w))add('stand',1.25)
  else if(/^(?:остан|сто|жд|зами)/u.test(w))add('idle',.7)
  else if(/^(?:помаш|помах|маш|мах|привет)/u.test(w))add('wave',1.25,{mood:'happy'})
  else if(/^кив/u.test(w))add('nod',.8)
  else if(/^м(?:иг|орг)/u.test(w))add('blink',.5)
  else if(/^(?:сме|хохоч|улыб)/u.test(w))add('laugh',1.2,{mood:'funny'})
  else if(/^(?:повор|развер|обора)/u.test(w))add('turn',1)
  else if(/^(?:смотр|огляды)/u.test(w))add('look',1)
  else if(/^(?:прыг|подпрыг)/u.test(w))add('jump',1)
  else if(/^(?:лайк|палец)/u.test(w))add('like',1.2,{mood:'happy'})
  else if(/^(?:указ|показыв)/u.test(w)){
    const next=prompt.slice(hit.index+hit[0].length).trim().split(/[.\s,]/u)[0].toLowerCase()
    if(!/^(?:лайк|палец|вод|телефон|гантел|штанг|бутыл)/u.test(next)&&!props.some(([r])=>r.test(next)))add('point',1)
  }
  else if(/^(?:тел|звон)/u.test(w))add('phone',2)
  else if(/^(?:пь|вод|бутыл)/u.test(w))add('drink',2)
  else if(/^гантел/u.test(w))add('curl',2)
  else if(/^штанг/u.test(w))add('lift',2)
  else if(/^отжим/u.test(w))add('pushup',2.2)
  else if(/^(?:подтягив|турник)/u.test(w))add('pullup',2.4)
  else {const prop=props.find(([r])=>r.test(w))?.[1];if(prop)add('hold',1.8,{prop})}
 }
 return beats
}
export function localPlan({prompt,cast,location}){
 const beats=parseActions(prompt,cast)
 const bg=location||places.find(([r])=>r.test(prompt))?.[1]||'park-walk'
 const simultaneous=localMotions(prompt,cast,bg,beats,parseActions)
 if(!beats.length&&!simultaneous)beats.push({actor:cast[0],action:'look',seconds:1},{actor:cast[0],action:'nod',seconds:.9})
 const line=prompt.split(/[.?!\n«“"]/u)[0].trim().replace(/\s+(?:и\s+)?(?:сказал|говорит|ответил|спросил)\W*$/iu,'')
 const title=line.length<=55?line:line.slice(0,54).replace(/\s+\S*$/u,'')+'…'
 return {title:title||'Новая сцена',location:bg,beats,...simultaneous}
}
