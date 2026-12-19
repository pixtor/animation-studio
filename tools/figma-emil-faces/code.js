// Эмиль · Лицо. Локальный плагин Figma, все координаты в системе turnaround.png.
// Каждый контур рисуется вектором. Растровых подложек и сетевых запросов нет.
const TITLE='Эмиль · Лицо';
const ANGLES=['Анфас','Три четверти','Профиль'];
const ANGLE_KEYS=['front','quarter','profile'];
const WORDS=['Покой','М · Б · П','А','И · Э','О','У','Ф · В','Л · Т · Д','Ш · Ж · Ч · Щ','С · З · Ц'];
const LIPS=WORDS.concat(['Усмешка','Стиснутые зубы','Улыбка','Сомнение','Удивление','Грусть','Сдержал смех','Смех']);
const EYES=['Прямо','Прикрыты','Закрыты','Влево','Вверх','Вправо','Вниз','Речь','На старте','Искоса','Зажмурены','Недоверие','Распахнуты','Понуро','К верхнему веку','Смех'];
const BROWS=['Спокойные','Сведены','С ухмылкой','Ровные','Одна вверх','Вверх','Домиком','Дугой'];
const BLINK=[0,1,2,0,3,4,5,6];
const GAZES=['Открыты','Прикрыты','Закрыты','Открыты','Влево','Вверх','Вправо','Вниз'];
// Имя в галерее, глаза, брови, рот, наклон, высота взгляда, высота рта.
// Ракурс меняется отдельно от реакции. Пауза и смыкание губ — разные рисунки.
const POSES=[
  ['Оценивает',0,0,0,0,0,0],
  ['На старте',8,1,0,-3,2,0],
  ['Ещё один?',9,2,10,3,-1,0],
  ['Усилие',10,1,11,-1,2,0],
  ['Выдох',6,3,4,0,2,0],
  ['Получилось',5,5,12,-4,-3,-1],
  ['Подозрение',11,4,13,-1,0,0],
  ['Вот это да',12,5,14,0,-2,0],
  ['Проиграл',13,6,15,4,3,1],
  ['Ну конечно',14,3,0,0,0,0],
  ['Сдержал смех',10,1,16,-1,1,0],
  ['Рассмеялся',15,7,17,-6,-6,-2]
];
const PARTS={base:'Основа',collar:'Воротник',eyes:'Глаза',brows:'Брови',mouth:'Рот',face:'Лицо'};
const NAMES={eyes:EYES,brows:BROWS,mouth:LIPS};
const PROP={eyes:'Взгляд',brows:'Изгиб',mouth:'Форма'};
const W=220,H=272;
const INKS={ink:'100B0A',black:'100C0C',skin:'A76440',hair:'70452F',beard:'885338',brow:'482B1D',lip:'7F462C',rose:'B46C48',shade:'754027',mouth:'47201A',deep:'311713',tongue:'BB695B',snow:'FFFEFD',cloth:'222641',trim:'DCDAD5',navy:'1C2743',slate:'50647B',orange:'FA7613',rule:'DFE5ED',paper:'FFFFFF'};
function check(ok,msg){if(!ok)throw Error(msg);}
function tidy(t){return Math.round(t*1000)/1000;}
function color(key){
  const hex=INKS[key]||key;
  check(/^[0-9A-Fa-f]{6}$/.test(hex),'Цвет '+key);
  return {r:parseInt(hex.slice(0,2),16)/255,g:parseInt(hex.slice(2,4),16)/255,b:parseInt(hex.slice(4),16)/255};
}
function paint(key){return {type:'SOLID',color:color(key)};}
// Оставляем кривые Безье в исходном масштабе. Квадратичные переводятся в кубические точно.
function path(data,project) {
  const tokens=data.match(/[A-Za-z]|-?(?:\d+\.?\d*|\.\d+)/g);
  let i=0,x=0,y=0;
  const out=[];
  function num(){const a=Number(tokens[i++]);check(Number.isFinite(a),'Точка кривой '+data);return a;}
  function pt(a,b){const p=project(a,b);out.push(tidy(p[0]),tidy(p[1]));}
  while(i<tokens.length){
    const c=tokens[i++];
    if(c==='M'||c==='L'){out.push(c);x=num();y=num();pt(x,y);}
    else if(c==='C'){out.push(c);pt(num(),num());pt(num(),num());x=num();y=num();pt(x,y);}
    else if(c==='Q'){
      const u=num(),v=num(),a=num(),b=num();
      out.push('C');pt((x+2*u)/3,(y+2*v)/3);pt((a+2*u)/3,(b+2*v)/3);pt(a,b);x=a;y=b;
    }else if(c==='Z'){out.push(c);}
    else throw Error('Команда контура '+c);
  }
  return out.join(' ');
}
// Компактные рамки деталей, привязанные к переносице и углам рта.
function box(k,a){
  if(k==='face')return [0,0,W,H];
  if(k==='collar')return [38,154,145,134];
  if(k==='effort')return [0,0,W,H];
  if(k==='base')return [10,23,184,212];
  if(k==='eyes')return [[44,102,124,48],[17,102,116,48],[32,102,61,48]][a];
  if(k==='brows')return [[44,73,125,44],[17,73,117,44],[30,73,64,44]][a];
  return [[62,165,88,64],[32,165,82,64],[10,166,69,58]][a];
}
function drawPart(k,a,i,emit){
  const b=box(k,a);
  function d(name,p,fill,weight=0,stroke='ink',project=(x,y)=>[x,y]){
    const data=path(p,(x,y)=>{const q=project(x,y);return [q[0]-b[0],q[1]-b[1]];});
    emit(name,data,fill,weight,stroke);
  }
  if(k==='effort'){
    const px=[151,128,91][a];
    d('Капля пота','M0 -8 C-1 -2 -5 1 -3 5 C-1 8 4 7 3 2 Q1 -2 0 -8 Z','snow',1.31,'ink',(x,y)=>[x+px,y+82]);
    if(a!==2){
      const x0=a===0?106:66;
      d('Напряжение','M-8 119 Q0 116 8 119 Q0 117 -8 120 Z M-6 120 Q1 119 6 122 Q0 120 -6 121 Z','ink',0,'ink',(x,y)=>[x+x0,y]);
    }
  }
  if(k==='base')drawBase(a,d);
  if(k==='collar')drawCollar(a,d);
  if(k==='eyes')drawEyes(a,i,d);
  if(k==='brows')drawBrows(a,i,d);
  if(k==='mouth')drawMouth(a,i,d);
}

function drawBase(a,d){
  if(a===0){
    const outline='M40 128 C26 123 22 138 28 156 Q33 175 47 170 L50 190 C51 201 57 207 68 216 C79 227 88 231 105 231 C126 231 134 226 144 217 Q158 205 161 191 L165 170 C188 179 192 119 169 128 C185 72 155 28 105 27 C57 27 24 72 40 128 Z';
    d('Лицо и уши',outline,'skin');
    d('Короткая стрижка','M40 128 C24 72 57 27 105 27 C155 28 185 72 169 128 C169 106 166 100 161 95 C158 92 162 77 156 66 C150 54 140 54 126 55 C103 57 95 55 78 55 C56 54 50 63 50 85 C50 96 48 94 45 100 C41 107 41 117 40 128 Z','hair');
    d('Щетина','M47 164 C50 174 61 176 70 190 C74 162 138 160 142 190 C148 180 158 177 165 164 L161 191 Q158 205 144 217 C134 226 126 231 105 231 C88 231 79 227 68 216 C57 207 51 201 50 190 Z','beard');
    d('Подбородок','M76 190 C78 173 132 170 136 189 Q137 204 130 211 C124 217 118 208 106 209 C95 208 90 216 83 212 Q75 206 76 190 Z','skin');
    d('Силуэт',outline,null,2.38);
    d('Скулы','M40 128 C43 130 45 147 47 170 M169 128 C166 131 166 152 165 170',null,2.14);
    d('Нос','M92 151 C86 151 83 159 87 162 C90 164 93 161 97 164 C101 168 110 169 114 165 C119 161 123 165 126 162 C130 159 127 152 121 151',null,1.8);
    d('Переносица','M96 128 Q96 135 93 151 Q91 153 90 152 Q93 150 96 128 Z','ink');
    d('Крыло носа','M119 150 C124 151 127 153 128 157 Q126 153 121 152 Z','ink');
  }else if(a===1){
    const outline='M29 96 C29 59 63 28 104 28 C153 28 178 59 177 97 Q177 113 172 127 C188 130 175 179 151 170 Q146 195 130 207 C107 224 87 233 61 230 C51 229 47 224 43 215 C27 183 19 156 26 134 Q20 125 27 115 Q20 107 29 96 Z';
    d('Лицо и ухо',outline,'skin');
    d('Короткая стрижка','M45 55 C59 38 81 28 104 28 C153 28 178 59 177 97 Q177 113 172 127 Q155 125 149 140 C151 118 151 109 139 96 C135 91 145 69 132 61 C113 49 83 64 45 55 Z','hair');
    d('Щетина','M34 185 C41 161 101 160 106 190 C119 173 144 181 149 134 L151 170 Q146 195 130 207 C107 224 87 233 61 230 C51 229 47 224 43 215 Q35 197 34 185 Z','beard');
    d('Подбородок','M42 192 C42 172 94 168 99 188 Q99 201 89 211 C84 216 72 204 55 212 Q45 218 42 192 Z','skin');
    d('Силуэт',outline,null,2.38);
    d('Ухо','M153 137 Q158 125 172 127 Q160 126 153 137 Z M151 170 L151 166 Q149 168 151 170 Z','ink',1.18);
    d('Нос','M59 128 L53 151 C46 151 43 163 50 163 Q54 162 58 165 Q62 168 68 165 Q73 162 78 163 C86 166 85 152 77 151',null,1.88);
  }else{
    const top='M38 99 C37 58 73 29 115 29 C162 28 190 62 188 106 C187 133 178 152 160 169 Q153 174 152 184';
    const chin='M32 211 C32 218 30 225 40 230 C57 237 104 217 119 199 Q124 193 124 173';
    const nose='M27 169 C15 173 12 158 20 154 Q24 153 26 149 C32 140 35 135 41 131 Q37 121 41 115 Q37 112 38 99';
    // В профиль губы замыкают внешний контур от носа до подбородка.
    d('Лицо и затылок',top+' Q142 189 124 183 Q124 193 119 199 C104 217 57 237 40 230 C30 225 32 218 32 211 L43 192 L42 176 L27 169 C15 173 12 158 20 154 Q24 153 26 149 C32 140 35 135 41 131 Q37 121 41 115 Q37 112 38 99 Z','skin');
    d('Короткая стрижка','M51 58 C65 40 88 29 115 29 C162 28 190 62 188 106 C187 133 178 152 160 169 Q153 174 152 184 Q140 188 123 181 L116 150 C119 133 123 113 109 98 C104 93 119 68 105 61 C91 53 73 57 51 58 Z','hair');
    d('Щетина','M32 211 L45 189 Q63 201 68 194 C76 177 104 189 117 135 Q121 126 129 156 L124 173 Q124 193 119 199 C104 217 57 237 40 230 C30 225 32 218 32 211 Z','beard');
    d('Силуэт',top+' '+chin+' '+nose,null,2.32);
    d('Ухо','M127 136 C139 120 156 127 154 146 C152 161 139 179 124 173','skin',2.08);
    d('Ноздря','M27 169 Q34 165 39 167 C48 171 49 157 42 156',null,1.88);
  }
}

function drawCollar(a,d){
  if(a<2){
    const shift=a===0?0:-7;
    const c=(n,p,f,w=0,s='ink')=>d(n,p,f,w,s,(x,y)=>[x+shift,y]);
    c('Стойка','M66 219 C55 221 50 226 49 232 L47 257 C46 265 63 276 82 281 Q106 288 133 280 C149 275 166 264 165 257 L163 232 Q163 222 146 218 Z','cloth',2.24);
    c('Отворот','M58 228 Q51 233 76 251 L135 251 Q161 229 153 226 Q150 222 142 221 L67 222 Q60 223 58 228 Z','171A2D');
    if(a===0){
      c('Шея','M65 190 L146 190 L146 241 L132 251 L129 279 Q107 288 83 280 L80 252 L65 241 Z','skin',2.1);
      c('Застёжка','M81 253 L84 281 M131 253 L128 281',null,6.2);
      c('Застёжка · металл','M81 253 L84 281 M131 253 L128 281',null,3.55,'trim');
      c('Цепочка','M84 272 Q106 294 128 272',null,4.7);
      c('Цепочка · свет','M84 272 Q106 294 128 272',null,2.4,'trim');
    }else{
      c('Шея','M67 189 L150 166 L155 227 Q148 235 123 248 L121 281 Q92 287 75 277 L73 250 L67 241 Z','skin',2.1);
      c('Застёжка','M73 251 L76 278 M122 250 L120 282',null,6.2);
      c('Застёжка · металл','M73 251 L76 278 M122 250 L120 282',null,3.5,'trim');
      c('Цепочка','M76 268 Q90 293 120 270',null,4.6);
      c('Цепочка · свет','M76 268 Q90 293 120 270',null,2.4,'trim');
    }
  }else{
    d('Шея','M70 196 L124 157 L148 156 Q152 194 152 228 L91 252 L79 224 Z','skin',2.1);
    d('Стойка','M72 241 C92 232 124 220 157 219 Q165 219 165 226 L166 245 Q173 252 174 260 Q140 286 84 280 L69 277 Q69 269 72 264 Z','cloth',2.25);
    d('Шов воротника','M74 267 C98 245 136 243 166 245 C128 244 96 251 74 269 Z','ink',1.18);
    d('Застёжка','M72 241 L73 265 L68 276',null,5.5);
    d('Застёжка · металл','M72 241 L73 265 L68 276',null,2.8,'trim');
    d('Планка молнии','M71 244 Q66 258 68 275 L73 265 Z','cloth',1.8);
  }
}

function dot(x,y,r){
  const t=r*.55228475;
  return 'M'+(x+r)+' '+y+' C'+(x+r)+' '+(y+t)+' '+(x+t)+' '+(y+r)+' '+x+' '+(y+r)+' C'+(x-t)+' '+(y+r)+' '+(x-r)+' '+(y+t)+' '+(x-r)+' '+y+' C'+(x-r)+' '+(y-t)+' '+(x-t)+' '+(y-r)+' '+x+' '+(y-r)+' C'+(x+t)+' '+(y-r)+' '+(x+r)+' '+(y-t)+' '+(x+r)+' '+y+' Z';
}
function drawEyes(a,i,d){
  const loc=[[[74,127,1],[138.5,127,1]],[[41,127,.824],[101.6,127,1.016]],[[61.6,128,1]]][a];
  loc.forEach((v,j)=>{
    const side=a===2||j===1?1:-1;
    const prefix=a===2?'':(j?'Справа · ':'Слева · ');
    const f=(x,y)=>[v[0]+x*v[2],v[1]+y];
    const part=(n,p,fill,w=0,s='ink')=>d(prefix+n,p,fill,w,s,f);
    const mirror=(n,p,fill,w=0)=>d(prefix+n,p,fill,w,'ink',(x,y)=>f(x*side,y));
    if(i===2){
      mirror('Веко','M-22 2 C-12 5 10 5 22 2 C18 8 -14 9 -22 4 Q-23 3 -22 2 Z','ink');
      mirror('Внутренний угол','M-22 4 Q-23 1 -21 -4 Q-21 1 -20 4 Z','ink');
      return;
    }
    if(i===10||i===15){
      const high=i===15;
      mirror('Зажмуренное веко',high?'M-22 1 C-15 -8 8 -11 21 -1 Q24 3 19 1 C6 -6 -11 -4 -21 3 Z':'M-22 5 C-9 -2 9 -5 21 0 Q23 3 20 2 C8 -1 -11 2 -21 7 Z','ink');
      mirror('Складка',high?'M-21 9 Q-2 -2 17 6 Q-2 1 -21 9 Z':'M-20 8 Q-1 6 15 11 Q-1 8 -20 9 Z','ink');
      mirror('Уголок',high?'M-21 2 Q-24 -2 -22 -8 Q-21 -2 -20 1 Z':'M-22 7 Q-23 3 -19 -2 Q-21 3 -20 6 Z','ink');
      if(i===10&&a!==1)mirror('Морщинки','M22 3 Q27 0 29 1 Q26 1 22 4 Z M22 6 Q27 6 28 9 Q25 7 22 7 Z','shade');
      return;
    }
    const wide=i===12,blink=i===1,down=i===6||i===13,high=i===14;
    const top=blink?3.2:down?-4.1:high?-5.7:i===7?-6.5:i===8?-6.2:-8.5;
    const slant=i===13?1.9:i===11?-.7:i===9?1.1:0;
    const y1=top-slant,y2=top+slant;
    let shape='M-21 '+y1+' C-15 '+(top-2.2)+' 14 '+(top-2.2)+' 21 '+y2+
      ' C25 4 18 12 1 12 C-17 12 -25 5 -21 '+y1+' Z';
    if(blink)shape='M-21 3 C-10 3.5 10 3.5 21 3 C18 10 11 12 0 12 C-11 12 -18 10 -21 3 Z';
    if(wide)shape='M-21 -1 C-21 -12 -13 -18 0 -18 C12 -18 21 -11 21 -1 C21 10 13 16 0 16 C-13 16 -21 10 -21 -1 Z';
    if(!wide){
      const y=blink?4:top+1.6;
      part('Верхнее веко','M-21 '+(y-slant)+' Q-24 -8 -16 -13 Q-21 -9 -20 '+(y-slant)+' Z M21 '+(y+slant)+' Q24 -8 15 -14 Q21 -9 20 '+(y+slant)+' Z','ink');
      if(a===2)part('Дуга верхнего века','M-21 '+y+' C-19 -22 17 -24 21 '+y+' C15 -21 -13 -18 -21 '+y+' Z','ink');
      if(!blink)mirror('Складка у переносицы','M-21 1 Q-20 8 -13 14 Q-20 10 -21 1 Z','ink');
    }
    part('Белок',shape,'snow',wide?1.88:1.72);
    const straight=a===2?-13.9:a===1?-3.3:0;
    const gaze=[[straight,0],[straight,5],null,[-17,0],[a===2?-6:0,-5],[17,0],[a===2?-7:0,8.35],[straight,-4.1],[-13,-3.3],[15,-1],null,[12,6.1],[a===2?-8:straight,0],[-10,7.3],[a===2?-6:0,-4],null][i];
    const r=wide?2.76:blink?2.86:3.02;
    part('Зрачок',dot(gaze[0],gaze[1],r*(a===1&&j===0?1.075:1)),'black');
  });
}

function drawBrows(a,i,d){
  // Форма задаётся от виска к переносице. Вторая бровь имеет отдельную дугу.
  const neutral='M-23 2 C-20 -9 -6 -5 19 -2 C25 -2 23 8 18 8 C-1 6 -10 2 -21 5 Q-24 6 -23 2 Z';
  const low='M-24 3 C-20 -9 -7 0 15 5 Q21 6 22 2 C25 10 21 16 15 15 C-2 10 -11 4 -21 7 Q-25 8 -24 3 Z';
  const rise='M-23 0 C-20 -12 -3 -20 20 -19 C26 -19 25 -9 21 -9 C2 -11 -11 -6 -20 3 Q-24 6 -23 0 Z';
  const one='M-23 -8 C-15 -25 1 -21 20 -3 C26 2 21 10 16 9 C9 8 -6 -15 -19 -6 Q-25 -2 -23 -8 Z';
  const arch='M-23 1 C-21 -12 -9 -13 19 -4 C25 -2 22 6 17 6 C-2 2 -7 -3 -21 4 Q-25 5 -23 1 Z';
  const flat='M-23 3 C-21 -7 -6 -5 18 -5 C24 -5 24 5 19 5 C-1 4 -11 3 -21 7 Q-24 8 -23 3 Z';
  const sad='M-23 7 C-21 1 -18 3 -13 2 Q7 1 19 -7 C24 -10 25 0 21 3 C12 10 -6 13 -20 12 Q-25 12 -23 7 Z';
  const angry='M-23 0 C-20 -9 -4 1 18 1 Q23 1 23 -2 C26 6 22 11 18 11 C6 11 -10 7 -21 6 Q-25 5 -23 0 Z';
  const types=[[neutral,neutral],[low,low],[neutral,arch],[flat,flat],[angry,one],[rise,rise],[sad,sad],[rise,rise]];
  const loc=[[[74.5,102,1],[138.5,102,1]],[[42,102,.79],[101,102,1.08]],[[62,102,1.01]]][a];
  loc.forEach((v,j)=>{
    const side=a===2||j===1?1:0;
    const p=types[i][side];
    const map=(x,y)=>[v[0]+x*(side?-1:1)*v[2],v[1]+(i===7?-2:0)+(i===4&&side?-4:0)+y*(i===5 ? .86:1)];
    d(a===2?'Бровь':side?'Бровь справа':'Бровь слева',p,'brow',1.64,'ink',map);
  });
  if(i===4&&a!==2){
    d('Между бровями',a===0?'M103 101 Q102 97 103 93 Q103 98 105 101 Z M109 98 Q107 96 109 92 Q108 96 111 99 Z':'M64 101 Q63 97 64 93 Q64 98 66 101 Z M70 98 Q68 96 70 92 Q69 96 72 99 Z','ink');
  }
}

function drawMouth(a,i,d){
  if(a===2){profileMouth(i,d);return;}
  // В три четверти дальний угол губ короче, ближний следует за скулой.
  const transform=a===0?(x,y)=>[106+x,186+y]:(x,y)=>[69+x*(x<0 ? .84:1.04)+y*.09,186+y*.96-x*.026];
  const p=(n,s,f,w=0,c='ink')=>d(n,s,f,w,c,transform);
  const lip=(s)=>p('Верхняя губа',s,'lip',1.45);
  const inside=(s)=>p('Полость рта',s,'mouth',1.55);
  const teeth=(s)=>p('Зубы',s,'snow',1.28);
  const tongue=(s)=>p('Язык',s,'tongue',1.23);
  const rim=(s)=>p('Смыкание губ',s,'ink');
  function lower(dy=0,scale=1){
    const tr=(x,y)=>transform(x*scale,y+dy);
    d('Тень под губой','M-19 6 Q1 13 19 6 C17 16 6 17 0 17 Q-13 17 -19 6 Z','shade',0,'ink',tr);
    d('Нижняя губа','M-19 3 Q0 5 19 3 C17 13 -15 14 -19 3 Z','rose',0,'ink',tr);
    d('Складка под губой','M-20 5 C-9 12 8 13 20 5 C14 15 -14 15 -20 5 Z','ink',0,'ink',tr);
  }
  function corners(){
    p('Уголки','M-39 1 Q-39 -12 -26 -14 Q-37 -11 -39 1 Z M37 0 Q38 -11 27 -14 Q40 -12 37 0 Z','ink');
  }
  if(i===0){
    lower(0,1.02);
    lip('M-25 0 C-18 -6 -11 -10 -3 -8 Q0 -7 4 -8 C11 -10 17 -7 25 0 Q26 1 24 1 Q14 -1 4 0 Q0 1 -3 0 Q-13 -1 -24 1 Q-26 1 -25 0 Z');
  }else if(i===1){
    p('Сжатые губы','M-27 0 Q-15 -8 -4 -6 Q0 -5 5 -6 Q16 -8 27 0 Q14 5 0 4 Q-16 5 -27 0 Z','lip');
    rim('M-27 -1 C-14 -1 10 -1 27 -1 L27 1 C13 1 -13 1 -27 1 Z M-27 -2 Q-25 -1 -27 2 Q-29 0 -27 -2 Z M27 -2 Q29 -1 27 2 Q25 -1 27 -2 Z');
    p('Уголки','M-35 -1 Q-36 -10 -24 -11 Q-34 -8 -35 -1 Z M35 0 Q35 -7 24 -11 Q36 -8 35 0 Z','shade');
  }else if(i===2){
    p('Край губ','M-30 6 C-30 -14 2 -16 18 -9 Q32 -4 30 9 C27 30 -28 32 -30 6 Z','lip');
    inside('M-26 5 C-26 -5 -15 -10 0 -10 C16 -10 26 -5 26 5 C26 15 14 22 0 22 C-14 22 -26 15 -26 5 Z');
    tongue('M-21 15 Q-13 5 -2 9 C6 6 16 8 20 16 C11 24 -11 25 -21 15 Z');
    p('Складка языка','M-5 8 Q0 8 2 12 Q-1 10 -5 9 Z','deep');
  }else if(i===3){
    corners();lower(10,.94);
    p('Губы','M-30 -5 Q-11 -11 -2 -8 Q0 -7 4 -8 Q13 -10 30 -5 Q20 9 0 9 Q-20 9 -30 -5 Z','lip');
    inside('M-29 -5 Q-3 -3 29 -5 Q29 9 1 9 Q-27 10 -29 -5 Z');
    teeth('M-25 -4 Q3 -3 25 -4 L24 3 C17 10 -18 10 -24 3 Z');
    p('Прикус','M-24 0 L-8 2 L-24 1 Z M24 0 L24 1 L7 2 Z','ink');
  }else if(i===4){
    p('Нижняя губа','M-14 6 Q0 11 14 6 C13 23 -13 23 -14 6 Z','rose');
    lip('M-14 3 C-14 -8 -6 -13 0 -10 C6 -13 14 -8 14 3 Q0 10 -14 3 Z');
    inside('M-13 3 Q-2 -8 13 3 Q1 14 -13 3 Z');
    p('Нижняя губа','M-14 7 C-13 23 12 23 14 7 C15 26 -14 26 -14 7 Z','ink');
  }else if(i===5){
    p('Вытянутые губы','M-10 4 C-10 -4 -6 -8 0 -6 C5 -8 10 -4 10 4 Q10 15 0 15 Q-10 15 -10 4 Z','lip',1.36);
    p('Блик губы','M-9 5 Q0 9 9 5 C8 17 -8 17 -9 5 Z','rose');
    inside('M-4.5 4 Q0 0 4.5 4 Q0 8 -4.5 4 Z');
    p('Тень под губой','M-9 12 Q0 20 9 12 Q1 21 -9 12 Z','shade');
  }else if(i===6){
    lower(0,.64);
    p('Губа под зубами','M-29 4 Q-22 -8 -4 -8 Q0 -6 5 -8 Q22 -8 29 4 Q0 8 -29 4 Z','lip');
    inside('M-26 4 Q-25 -4 -6 -4 Q0 -3 7 -4 Q24 -4 26 4 Z');
    teeth('M-24 3 Q-22 -5 -5 -4 Q0 -3 6 -4 Q21 -4 24 3 L18 3 L17 2 L17 3 L-14 3 L-14 2 L-15 3 Z');
  }else if(i===7){
    p('Край губ','M-30 2 C-28 -16 27 -16 30 2 Q29 12 15 15 Q0 24 -16 15 Q-28 11 -30 2 Z','lip');
    inside('M-27 1 C-25 -11 25 -12 27 1 C27 9 12 16 0 16 C-12 16 -27 10 -27 1 Z');
    tongue('M-16 12 C-16 4 -9 -1 0 1 C8 -1 15 4 16 12 Q1 20 -16 12 Z');
    teeth('M-24 -2 C-19 -12 18 -12 24 -2 Q2 2 -24 -2 Z');
  }else if(i===8){
    p('Округлённые губы','M-15 3 Q-15 -8 0 -8 Q15 -8 15 3 Q15 15 0 15 Q-15 15 -15 3 Z','lip',1.36);
    teeth('M-15 3 C-15 -4 15 -4 15 3 C15 11 -15 11 -15 3 Z');
    rim('M-15 2 Q0 2 15 2 L15 4 Q0 4 -15 4 Z');
    p('Складка','M-10 14 Q0 18 10 14 Q0 21 -10 14 Z','shade');
  }else if(i===9){
    p('Растянутые губы','M-29 0 C-28 -11 28 -11 29 0 C29 10 -28 12 -29 0 Z','lip',1.27);
    teeth('M-29 0 C-28 -5 28 -5 29 0 C29 5 -29 6 -29 0 Z');
    rim('M-29 -.85 Q0 -.5 29 -.85 L29 .7 Q0 1.5 -29 .7 Z');

  }else if(i===10){
    lower(1,1.08);
    lip('M-25 1 C-15 -6 -9 -7 -1 -4 C8 -10 17 -4 30 -5 C17 -1 8 3 -3 3 Q-19 2 -25 1 Z');
    p('Уголок','M24 -13 Q36 -12 37 -2 Q34 -11 24 -13 Z','ink');
  }else if(i===11){
    lower(5,.88);
    p('Напряжённые губы','M-30 6 C-30 -9 -18 -14 -6 -11 Q-1 -9 3 -11 Q28 -15 30 6 Q0 12 -30 6 Z','lip');
    teeth('M-26 4 C-26 -5 -21 -9 -8 -8 Q0 -7 7 -8 C22 -9 26 -3 26 4 Q26 8 20 8 Q0 7 -21 8 Q-26 8 -26 4 Z');
    rim('M-26 -1 L-9 0 L-26 1 Z M26 -1 L26 1 L7 0 Z');
    p('Напряжение','M-27 -3 Q-26 -14 -12 -15 Q-25 -12 -27 -3 Z','ink');
  }else if(i===12){
    lower(9,.95);
    corners();
    inside('M-31 -6 Q0 -2 31 -6 C28 13 -25 15 -31 -6 Z');
    teeth('M-27 -5 Q-1 -1 27 -5 C24 12 -22 13 -27 -5 Z');
  }else if(i===13){
    lower(1,.75);
    lip('M-18 3 Q-10 -10 -2 -7 Q0 -6 3 -7 Q10 -11 18 0 Q7 -2 1 0 Q-7 -2 -18 3 Z');
  }else if(i===14){
    lower(7,.82);
    lip('M-19 4 Q-14 -14 -1 -10 Q13 -14 19 4 Q1 10 -19 4 Z');
    inside('M-18 4 Q-2 -10 18 4 Q0 10 -18 4 Z');
    tongue('M-11 5 Q-8 0 0 1 Q8 0 12 5 Q0 9 -11 5 Z');
  }else if(i===15){
    lip('M-24 4 Q-17 -10 -3 -6 Q0 -5 3 -6 Q16 -9 25 6 Q10 0 0 2 Q-13 0 -24 4 Z');
    p('Тень под губой','M-15 12 Q0 13 14 12 Q1 20 -15 12 Z','shade');
    rim('M-15 12 Q0 10 14 12 Q18 14 -14 13 Z');
  }else if(i===16){
    lower(2,1.09);
    p('Щёки','M-37 12 C-43 5 -40 -16 -21 -17 C-33 -12 -30 -4 -30 3 Q-32 16 -37 12 Z M36 9 Q35 -7 24 -16 C42 -11 43 2 36 9 Z','skin');
    lip('M-28 -2 C-20 -7 -11 -7 -2 -4 C7 -9 20 -5 28 -7 Q20 0 -2 3 Q-20 1 -28 -2 Z');
    p('Ямочки','M-31 6 C-38 -3 -31 -9 -23 -10 Q-36 -6 -31 6 Z M23 -15 Q37 -12 34 1 Q34 -10 23 -15 Z','ink');
  }else{
    lower(22,.88);
    p('Поднятые щёки','M-39 4 Q-44 -17 -20 -19 Q-36 -14 -34 0 Z M39 4 Q42 -15 21 -20 Q34 -14 32 0 Z','skin');
    corners();
    inside('M-34 -10 Q-1 -7 34 -10 C30 16 15 29 1 29 C-16 29 -28 15 -34 -10 Z');
    tongue('M-22 18 Q-14 9 -2 13 C6 9 15 11 22 18 C10 33 -9 33 -22 18 Z');
    p('Складка языка','M-4 12 Q1 12 4 17 Q0 14 -4 13 Z','deep');
    teeth('M-32 -9 Q0 -7 32 -9 L29 -1 C21 4 -19 4 -29 -1 Z');
  }
}

// В профиль губы продолжают внешний контур. Обе точки стыка общие для всех звуков.
function profileMouth(i,d){
  const closed='C27 175 22 176 22 180 Q19 187 26 190 Q23 199 31 202 Q33 204 32 211';
  const rounded='Q27 174 20 177 C15 181 17 185 21 188 Q17 194 24 198 Q33 202 32 211';
  const open='Q27 176 23 177 C19 179 19 182 24 184 C27 190 26 196 25 199 Q23 205 30 207 Q32 207 32 211';
  const edge=[
    closed,
    'Q28 175 23 179 Q20 183 24 187 Q22 195 30 198 Q34 201 32 211',
    open,
    'Q26 174 23 177 Q19 182 23 184 Q22 195 30 199 Q33 201 32 211',
    rounded,
    'Q26 174 18 178 C13 181 15 186 19 187 C13 192 19 197 24 198 Q34 201 32 211',
    'Q27 175 24 177 Q20 181 24 184 Q27 188 23 191 C22 196 27 197 31 199 Q33 202 32 211',
    'Q27 174 23 177 Q20 181 23 185 Q24 191 23 195 Q23 200 30 203 Q33 205 32 211',
    rounded,
    'Q27 175 24 178 C19 181 21 185 24 186 Q21 194 30 198 Q33 202 32 211',
    closed,closed,closed,closed,rounded,closed,closed,
    'Q28 174 23 176 C20 178 19 181 23 183 Q24 196 27 204 Q27 210 32 211'
  ][i];
  const silhouette='M27 169 '+edge;
  d('Контур челюсти',silhouette+' C39 216 55 215 61 208 C68 198 61 180 56 177 Q44 169 27 169 Z','skin');
  d('Щетина у губ','M27 171 C49 168 65 177 68 194 Q69 199 74 203 L72 211 L58 218 L43 219 L33 216 L32 208 C51 220 60 213 59 194 C58 182 48 177 27 174 Z','beard');
  const p=(n,data,f,w=0)=>d(n,data,f,w);
  const lip=s=>p('Верхняя губа',s,'lip',1.38);
  const voidOf=s=>p('Полость рта',s,'mouth',1.42);
  const teeth=s=>p('Зубы',s,'snow',1.19);
  const tongue=s=>p('Язык',s,'tongue',1.15);
  function bottom(dx=0,dy=0){
    const tr=(x,y)=>[x+dx,y+dy];
    d('Нижняя губа','M27 190 Q42 187 55 188 C51 196 34 202 29 200 Q24 196 27 190 Z','rose',0,'ink',tr);
    d('Складка под губой','M28 199 Q36 203 48 195 Q40 204 31 202 Z','ink',0,'ink',tr);
  }
  function corner(){p('Ямочка','M56 174 Q69 176 66 187 Q66 178 56 174 Z','ink');}
  if(i===0){
    bottom();
    lip('M23 179 C32 177 42 184 56 187 Q42 187 26 190 Q20 188 23 179 Z');
  }else if(i===1){
    p('Сжатые губы','M24 179 C37 176 44 185 59 186 C50 190 31 193 24 189 Z','lip');
    p('Смыкание губ','M24 187 L57 186',null,1.58);
  }else if(i===2){
    p('Верхняя губа','M23 178 Q42 172 59 188 Q35 179 24 183 Z','lip');
    voidOf('M24 183 Q44 176 58 190 C65 201 42 209 25 199 Q27 192 24 183 Z');
    tongue('M26 199 Q32 192 39 195 C45 192 52 195 54 201 Q42 207 26 199 Z');
    p('Складка языка','M37 194 Q41 194 44 198 Q41 196 37 195 Z','deep');
  }else if(i===3||i===12){
    corner();
    p('Угол рта','M23 181 Q31 176 38 181 L63 181 Q53 196 27 196 Z','lip');
    voidOf('M24 183 Q43 185 61 180 Q55 195 26 194 Z');
    teeth(i===3?'M24 184 Q42 185 58 182 C56 188 47 193 26 193 Z':'M24 184 Q41 186 58 182 C56 190 45 194 26 193 Z');
    if(i===3)p('Прикус','M25 188 L40 188 L25 189 Z M54 186 L48 188 L53 188 Z','ink');
    p('Складка','M29 199 Q42 201 50 196 Q42 204 30 201 Z','ink');
  }else if(i===4||i===5||i===14){
    const u=i===5;
    lip(u?'M17 180 C27 173 35 180 38 186 Q27 184 19 187 Q13 184 17 180 Z':'M20 178 Q38 172 44 188 Q32 183 21 188 Q16 184 20 178 Z');
    voidOf(u?'M19 187 Q25 184 30 187 Q25 190 19 187 Z':i===4?'M21 188 Q28 181 43 187 Q36 194 21 191 Z':'M21 187 Q36 178 48 189 Q34 195 21 191 Z');
    if(i===14)tongue('M25 191 Q30 187 35 189 Q41 187 44 190 Q36 194 25 191 Z');
    p('Нижняя губа',u?'M20 193 Q26 196 36 190 Q30 201 23 197 Z':'M21 193 Q30 198 44 191 C40 199 25 204 21 193 Z','rose');
    p('Складка под губой',u?'M23 197 Q34 198 37 191 Q34 200 25 199 Z':'M25 198 Q37 200 44 192 Q41 201 28 200 Z','ink');
  }else if(i===6){
    p('Губы','M23 182 Q30 174 57 190 Q34 195 24 192 Z','lip');
    voidOf('M24 183 Q36 179 55 190 L25 190 Z');
    teeth('M24 183 Q39 181 52 189 L25 190 Z');
    p('Касание зубов','M24 190 Q30 188 39 190 Q31 189 24 192 Z','ink');
  }else if(i===7){
    voidOf('M23 182 Q49 175 59 188 C60 198 39 204 24 197 Z');
    tongue('M25 197 C30 187 36 186 40 188 Q50 185 51 196 C45 199 32 201 25 197 Z');
    teeth('M23 183 Q42 177 56 186 Q42 189 24 187 Z');
  }else if(i===8||i===9){
    const sh=i===8;
    lip(sh?'M21 178 Q37 174 45 188 Q43 199 24 197 Q19 195 21 188 L18 183 Z':'M23 180 Q37 178 60 187 Q37 196 25 194 Z');
    teeth(sh?'M20 185 Q40 181 43 188 Q39 193 21 192 L22 188 Z':'M24 185 Q45 183 59 187 Q44 190 24 190 Z');
    p('Просвет между зубами',sh?'M21 187 L43 187 L43 189 L21 189 Z':'M24 187 L59 186.5 L59 187.8 L24 188.5 Z','ink');
  }else if(i===10||i===16){
    bottom();corner();
    lip(i===10?'M22 180 C33 178 40 187 62 181 Q45 191 26 190 Q21 188 22 180 Z':'M22 180 Q28 177 35 181 Q42 185 63 179 Q46 191 26 190 Q21 188 22 180 Z');
  }else if(i===11){
    p('Губы','M22 180 Q46 173 58 195 L27 195 Z','lip');
    teeth('M23 183 C37 180 55 183 56 193 Q40 192 26 195 L27 190 Z');
    p('Прикус','M26 188 L40 187 L26 189 Z M54 188 L44 188 L55 189 Z','ink');
  }else if(i===13||i===15){
    bottom();
    lip(i===13?'M22 180 Q28 176 36 181 Q42 180 48 186 Q35 184 26 190 Q21 187 22 180 Z':'M22 180 Q40 176 56 193 Q37 186 26 190 Q21 188 22 180 Z');
  }else{
    corner();
    voidOf('M23 180 C42 182 57 179 69 175 C66 195 51 211 29 206 Q24 194 23 180 Z');
    tongue('M28 201 C36 196 43 194 51 201 Q40 208 29 206 Z');
    teeth('M23 181 Q47 183 67 176 L63 184 Q48 190 24 189 Z');
    p('Складка под губой','M32 210 Q47 211 55 205 Q46 215 32 212 Z','ink');
  }
  d('Профиль губ',silhouette,null,2.1);
}

function partsOfFace(a,index,options={}){
  const pose=POSES[index],turn=pose[4]*Math.PI/180;
  const u=Math.cos(turn),v=Math.sin(turn),cx=104,cy=168;
  const result=[];
  function add(k,i,dy=0){
    const b=box(k,a),x=b[0],y=b[1]+dy;
    const nx=110-[105,102,102][a],ny=-19;
    const t=k==='collar'?[[1,0,x+nx],[0,1,y+ny]]:[
      [u,-v,nx+cx+(x-cx)*u-(y-cy)*v],
      [v,u,ny+cy+(x-cx)*v+(y-cy)*u]];
    result.push({k,i,t});
  }
  add('collar',0);add('base',0);
  add('eyes',options.eyes===undefined?pose[1]:options.eyes,pose[5]);
  add('brows',options.brows===undefined?pose[2]:options.brows,pose[5]);
  add('mouth',options.mouth===undefined?pose[3]:options.mouth,a===2?0:pose[6]);
  if(index===3)add('effort',0);
  return result;
}

// Документ. Метки привязаны к узлам, поэтому новое имя фрейма не ломает плагин.
const REG={family:'Inter',style:'Regular'},BOLD={family:'Inter',style:'Semi Bold'};
const panels=[
  ['main',TITLE,1824,2228,0,0],
  ['blink','Эмиль · Моргание и взгляд',2536,1034,1984,0],
  ['speech','Эмиль · Речь',2536,1034,1984,1194],
  ['details','Эмиль · Детали лица',1824,2324,0,2388]
];
const RELAUNCH={faces:'Собрать лицо Эмиля'};
function key(n){return n.getPluginData('emil');}
function tag(n,k){n.setPluginData('emil',k);return n;}
function pos(n,x,y){n.x=Math.round(x);n.y=Math.round(y);return n;}
function asScale(n){n.constraints={horizontal:'SCALE',vertical:'SCALE'};}
function line(owner,x,y,w,h=1,c='rule'){
  const n=figma.createRectangle();owner.appendChild(n);n.name=h===1?'Разделитель':'Акцент';
  n.fills=[paint(c)];n.resize(w,h);pos(n,x,y);n.locked=true;
}
function label(owner,name,x,y,size,bold=false,c='navy',align='left'){
  const t=figma.createText();
  owner.appendChild(t);t.fontName=bold?BOLD:REG;t.fontSize=size;t.fills=[paint(c)];
  t.characters=name;t.name=name;
  pos(t,align==='center'?x-t.width/2:align==='right'?x-t.width:x,y);
  t.locked=true;return t;
}
function heading(board,title,meta){
  line(board,42,38,8,42,'orange');
  label(board,'Эмиль  /  '+title,68,34,35,true);
  label(board,meta,board.width-44,48,18,false,'slate','right');
  line(board,42,112,board.width-84);
}
function faceOrigin(){
  const nodes=figma.currentPage.children;
  const shoes=nodes.find(n=>n.name==='Эмиль · Кроссовки'&&n.type==='FRAME');
  let x=shoes?shoes.x+shoes.width+160:Math.round(figma.viewport.center.x-912);
  const y=shoes?shoes.y:Math.round(figma.viewport.center.y-1114);
  for(let i=0;i<=nodes.length;i++){
    const clash=nodes.find(n=>n.x<x+4520+52&&n.x+n.width>x-52&&n.y<y+4712+52&&n.y+n.height>y-52);
    if(!clash)return [x,y];
    x=clash.x+clash.width+160;
  }
  throw Error('Нет места для фреймов');
}
function newBoard(spec,origin){
  const n=figma.createFrame();
  n.name=spec[1];tag(n,'board:'+spec[0]);n.resize(spec[2],spec[3]);
  pos(n,origin[0]+spec[4],origin[1]+spec[5]);n.fills=[paint('paper')];
  n.clipsContent=false;
  n.setRelaunchData(RELAUNCH);
  return n;
}
function vector(owner,name,data,fill,weight,stroke){
  const v=figma.createVector();
  owner.appendChild(v);v.name=name;v.x=0;v.y=0;
  try{v.vectorPaths=[{windingRule:'NONZERO',data}];}
  catch(e){throw Error(name+' / '+String(e.message||e));}
  v.fills=fill?[paint(fill)]:[];
  v.strokes=weight?[paint(stroke)]:[];
  if(weight){v.strokeWeight=weight;v.strokeAlign='CENTER';v.strokeJoin='ROUND';v.strokeCap='ROUND';}
  asScale(v);
  return v;
}
function art(n,k,a,i){
  drawPart(k,a,i,(name,data,f,w,s)=>{
    const v=vector(n,name,data,f,w,s);
    check(v.x>=-1&&v.y>=-1&&v.x+v.width<=n.width+1&&v.y+v.height<=n.height+1,
      'За границей '+k+' / '+ANGLES[a]+' / '+i+' / '+name);
  });
}
function makeMaster(panel,k,a,i,name,comment){
  const b=box(k,a);
  const n=figma.createComponent();panel.appendChild(n);
  tag(n,k+':'+a+':'+i);
  n.name=name;n.description=comment;n.resize(b[2],b[3]);n.fills=[];n.strokes=[];n.clipsContent=false;return n;
}
function variants(board,nodes,name,x,y,w,h){
  const locations=nodes.map(n=>[n.x-x,n.y-y]);
  const set=figma.combineAsVariants(nodes,board);
  set.name='Эмиль / '+name;set.layoutMode='NONE';set.fills=[];set.strokes=[];set.clipsContent=false;
  set.resizeWithoutConstraints(w,h);pos(set,x,y);
  nodes.forEach((n,j)=>pos(n,locations[j][0],locations[j][1]));
  return set;
}
function slot(k,a,i){return k+':'+a+':'+i;}
function details(lib){
  const root=lib.details;
  heading(root,'Детали лица','Основные компоненты     •     3 ракурса');
  label(root,'Рот',44,141,25,true);
  label(root,'Слева направо идут 10 форм речи и 8 выражений губ.',221,147,18,false,'slate');
  // У каждого ракурса свой набор. Свободно менять можно только совместимые формы.
  const layout=[['mouth',197,9,119,164],['eyes',1023,8,93,185],['brows',1672,8,94,185]];
  line(root,42,945,1740);label(root,'Глаза',44,966,25,true);
  label(root,'Моргание, взгляд, речь и реакции',221,972,18,false,'slate');
  line(root,42,1601,1740);label(root,'Брови',44,1622,25,true);
  label(root,'Изгиб левой и правой бровей',221,1628,18,false,'slate');
  for(const [k,y0,cols,dy,dx] of layout){
    const names=NAMES[k],rows=names.length/cols;
    for(let a=0;a<3;a++){
      const y=y0+a*rows*dy;
      if(a>0)line(root,42,y-7,1740);
      label(root,ANGLES[a],44,y+Math.round(rows*dy/2)-21,20,true);
      const masters=[];
      for(let j=0;j<names.length;j++){
        const name=names[j],cx=232+(j%cols+.5)*dx,cy=y+Math.floor(j/cols)*dy;
        const n=makeMaster(root,k,a,j,PROP[k]+'='+name,ANGLES[a]+' · '+PARTS[k]+' · '+name);
        pos(n,cx-n.width/2,cy+(k==='mouth'?38:30)-n.height/2);
        art(n,k,a,j);masters.push(n);lib[slot(k,a,j)]=n;
        label(root,name,cx,cy+(k==='mouth'?78:60),16,false,'slate','center');
      }
      variants(root,masters,PARTS[k]+' / '+ANGLES[a],232,y,cols*dx,rows*dy-8);
    }
  }
  line(root,42,1971,1740);
  label(root,'Основа',44,1995,24,true);
  label(root,'и воротник',44,2028,22,true);
  for(const k of ['base','collar']){
    const masters=[];
    for(let a=0;a<3;a++){
      const n=makeMaster(root,k,a,0,'Ракурс='+ANGLES[a],PARTS[k]+' · '+ANGLES[a]);
      const cx=(k==='base'?358:1183)+a*237;
      pos(n,cx-n.width/2,2120-n.height/2);art(n,k,a,0);
      masters.push(n);lib[slot(k,a,0)]=n;
      label(root,ANGLES[a],cx,2252,17,true,'slate','center');
    }
    variants(root,masters,PARTS[k],k==='base'?238:1063,1995,713,242);
  }
  line(root,998,2003,1,247);
}

function assemble(master,lib,a,i){
  for(const item of partsOfFace(a,i)){
    if(item.k==='effort'){
      drawPart(item.k,a,0,(name,data,f,w,s)=>{
        const v=vector(master,name,data,f,w,s);
        const t=item.t,u=v.x,r=v.y;
        v.relativeTransform=[[t[0][0],t[0][1],t[0][2]+t[0][0]*u+t[0][1]*r],
          [t[1][0],t[1][1],t[1][2]+t[1][0]*u+t[1][1]*r]];
      });
      continue;
    }
    const n=lib[slot(item.k,a,item.i)].createInstance();
    master.appendChild(n);n.name=PARTS[item.k];n.relativeTransform=item.t;asScale(n);
    if(NAMES[item.k])n.isExposedInstance=true;
  }
}
function heads(lib){
  const board=lib.main;
  heading(board,'Лицо и эмоции','12 выражений     •     3 ракурса     •     36 вариантов');
  const masters=[],x0=226,dx=257,dy=305;
  for(let block=0;block<2;block++){
    const y0=block===0?188:1208;
    if(block>0)line(board,42,y0-72,1740);
    label(board,block?'Реакции':'Мимика',44,y0-48,23,true,'navy');
    for(let j=0;j<6;j++){
      label(board,POSES[6*block+j][0],x0+(j+.5)*dx,y0-44,19,true,'slate','center');
    }
    for(let a=0;a<3;a++){
      const y=y0+dy*a;
      if(a>0)line(board,42,y-1,1740);
      label(board,ANGLES[a],44,y+134,21,true);
      for(let j=0;j<6;j++){
        const i=block*6+j;
        const master=makeMaster(board,'face',a,i,'Ракурс='+ANGLES[a]+', Эмоция='+POSES[i][0],
          ANGLES[a]+' · '+POSES[i][0]+'. В экземпляре меняйте рот, глаза и брови. Для совмещения с телом отключите воротник.');
        pos(master,x0+(j+.5)*dx-W/2,y+14);
        assemble(master,lib,a,i);
        lib[slot('face',a,i)]=master;masters.push(master);
      }
    }
  }
  lib.set=tag(variants(board,masters,'Лицо',x0,188,dx*6,1935),'face-set');
  lib.collarKey=lib.set.addComponentProperty('Воротник','BOOLEAN',true);
  lib.set.setPluginData('collarKey',lib.collarKey);
  for(const master of masters){
    const c=part(master,'collar');
    c.componentPropertyReferences={visible:lib.collarKey};
  }
  line(board,42,2140,1740);
  label(board,'Для новой позы',44,2167,19,true);
  label(board,'Перетащи «Эмиль / Лицо» из Assets. Выбери ракурс и эмоцию, затем уточни взгляд, брови и форму рта.',255,2167,18,false,'slate');
}
function part(inst,k){
  const n=inst.children.find(c=>c.type==='INSTANCE'&&c.name===PARTS[k]);
  check(n,'Слой «'+PARTS[k]+'» не найден.');return n;
}
function changePart(inst,lib,k,a,i){
  if(i===undefined||i===-1)return;
  const target=lib[slot(k,a,i)];
  check(!!target,'Неизвестный вариант '+PARTS[k]);
  part(inst,k).swapComponent(target);
}
function optionsOn(n,lib,a,opts){
  for(const k of ['eyes','brows','mouth'])changePart(n,lib,k,a,opts[k]);
  if(opts.collar===false){const opt={};opt[lib.collarKey]=false;n.setProperties(opt);}
}
function strip(lib,k){
  const isBlink=k==='blink',root=lib[k];
  const titles=isBlink?GAZES:WORDS,dx=isBlink?280:226,x0=isBlink?237:224;
  heading(root,isBlink?'Моргание и взгляд':'Речь',isBlink?'4 фазы моргания     •     4 направления взгляда':'10 форм рта     •     Порядок как в speech-10.png');
  for(let j=0;j<titles.length;j++){
    const cx=x0+(j+.5)*dx;
    label(root,titles[j],cx,144,20,true,'slate','center');
  }
  if(isBlink)line(root,x0+4*dx,133,2,866,'F5D4BF');
  for(let a=0;a<3;a++){
    const y=180+276*a;
    if(a>0)line(root,42,y-1,root.width-84);
    label(root,ANGLES[a],44,y+119,21,true);
    for(let j=0;j<titles.length;j++){
      const n=lib[slot('face',a,0)].createInstance();root.appendChild(n);
      optionsOn(n,lib,a,isBlink?{eyes:BLINK[j]}:{eyes:7,mouth:j});
      n.name=ANGLES[a]+' / '+String(j+1).padStart(2,'0')+' · '+titles[j];
      tag(n,slot(k,a,j));pos(n,x0+(j+.5)*dx-W/2,y+1);
      lib[slot(k,a,j)]=n;
    }
  }
}
function readKit(){
  const nodes=figma.currentPage.children;
  const found=nodes.filter(n=>key(n).indexOf('board:')===0);
  if(!found.length)return null;
  const lib={};
  for(const [k,name] of panels){
    const candidates=found.filter(n=>key(n)==='board:'+k);
    check(candidates.length===1,'Проверьте фрейм «'+name+'». Нужен один оригинал на странице.');
    lib[k]=candidates[0];
    for(const node of lib[k].children){
      if(node.type==='COMPONENT_SET'){
        if(key(node)==='face-set')lib.set=node;
        for(const child of node.children)if(key(child))lib[key(child)]=child;
      }else if(node.type==='INSTANCE'&&key(node))lib[key(node)]=node;
    }
  }
  check(lib.set,'Не найден исходный набор лица.');
  lib.collarKey=lib.set.getPluginData('collarKey');
  return lib;
}
function focus(n,area=n){
  figma.currentPage.selection=[n];figma.viewport.scrollAndZoomIntoView([area]);
}
async function createKit(){
  const found=readKit();
  if(found)return found;
  for(const spec of panels)check(!figma.currentPage.children.some(n=>n.name===spec[1]),'На странице уже есть фрейм «'+spec[1]+'».');
  await Promise.all([figma.loadFontAsync(REG),figma.loadFontAsync(BOLD)]);
  const origin=faceOrigin(),lib={},created=[];
  try{
    for(const spec of panels){const n=newBoard(spec,origin);lib[spec[0]]=n;created.push(n);}
    progress('Рисую контуры глаз, бровей, губ и основы…');details(lib);
    progress('Собираю варианты лица…');heads(lib);
    progress('Связываю моргание и речь…');strip(lib,'blink');strip(lib,'speech');
    const kit=readKit();await audit(kit,true);
    focus(kit.set,kit.main);
    return kit;
  }catch(e){
    // Удаляем только незавершённые фреймы, созданные этим вызовом.
    for(const n of created)if(!n.removed)n.remove();
    throw e;
  }
}

function ensure(n,label){
  check(n&&!n.removed,'Не найден вариант «'+label+'».');return n;
}
async function linked(inst,master,label){
  check(inst&&inst.type==='INSTANCE'&&master,'Не найден '+label);
  const ref=await inst.getMainComponentAsync();
  check(ref&&ref.id===master.id,'Другая связь у «'+label+'».');
}
async function audit(lib,testSwap=false){
  check(!!lib,'Сначала создайте набор.');
  check(lib.set.children.length===36,'Нужно 36 вариантов лица.');
  const cp=lib.set.componentPropertyDefinitions;
  check(cp[lib.collarKey]&&cp[lib.collarKey].type==='BOOLEAN','Не найдено свойство «Воротник».');
  let masters=0,gallery=0;
  for(let a=0;a<3;a++){
    for(const k of ['base','collar','eyes','brows','mouth']){
      const count=NAMES[k]?NAMES[k].length:1;
      for(let i=0;i<count;i++){
        const n=ensure(lib[slot(k,a,i)],slot(k,a,i));
        check(n.type==='COMPONENT'&&n.children.length&&n.children.every(v=>v.type==='VECTOR'),'Проверьте контуры «'+n.name+'».');
        masters++;
      }
    }
    for(let i=0;i<POSES.length;i++){
      const n=ensure(lib[slot('face',a,i)],POSES[i][0]);
      const name=ANGLES[a]+' · '+POSES[i][0];
      check(n.type==='COMPONENT'&&n.width===W&&n.height===H,'Размер лица «'+name+'» изменился.');
      for(const row of partsOfFace(a,i)){
        if(row.k==='effort')continue;
        const child=part(n,row.k);
        await linked(child,lib[slot(row.k,a,row.i)],name+' / '+PARTS[row.k]);
        if(NAMES[row.k])check(child.isExposedInstance,'Свойства слоя '+PARTS[row.k]+' скрыты.');
        if(row.k==='collar')check(child.componentPropertyReferences.visible===lib.collarKey,'Проверьте воротник '+name);
      }
    }
    for(const k of ['blink','speech']){
      const count=k==='blink'?8:10;
      for(let j=0;j<count;j++){
        const inst=ensure(lib[slot(k,a,j)],slot(k,a,j));
        await linked(inst,lib[slot('face',a,0)],inst.name);
        await linked(part(inst,'mouth'),lib[slot('mouth',a,k==='blink'?0:j)],inst.name+' / Рот');
        await linked(part(inst,'eyes'),lib[slot('eyes',a,k==='blink'?BLINK[j]:7)],inst.name+' / Глаза');
        check(inst.exposedInstances.length>=3,'У экземпляра скрыты свойства лица.');
        gallery++;
      }
    }
  }
  if(testSwap){
    const sample=lib[slot('face',0,0)].createInstance();
    try{
      sample.setProperties({'Ракурс':ANGLES[2],'Эмоция':POSES[7][0]});
      await linked(sample,lib[slot('face',2,7)],'Проверка поворота');
      optionsOn(sample,lib,2,{eyes:2,brows:4,mouth:1,collar:false});
      for(const [k,i] of [['eyes',2],['brows',4],['mouth',1]])await linked(part(sample,k),lib[slot(k,2,i)],'Проба · '+PARTS[k]);
      check(!part(sample,'collar').visible,'Воротник не отключился.');
      // Правки должны следовать за ракурсом, включая новую ширину и точку крепления.
      for(const a of [1,0,2]){
        sample.setProperties({'Ракурс':ANGLES[a]});
        await linked(sample,lib[slot('face',a,7)],'Поворот лица с ручными правками');
        for(const [k,i] of [['eyes',2],['brows',4],['mouth',1]]){
          const n=part(sample,k),ref=part(lib[slot('face',a,7)],k);
          await linked(n,lib[slot(k,a,i)],'Поворот · '+PARTS[k]);
          check(Math.abs(n.width-ref.width)<.05&&Math.abs(n.height-ref.height)<.05&&
            Math.abs(n.x-ref.x)<.05&&Math.abs(n.y-ref.y)<.05,'При повороте сдвинулся слой «'+PARTS[k]+'» в ракурсе «'+ANGLES[a]+'».');
        }
        check(!part(sample,'collar').visible,'При повороте изменился воротник.');
      }
      part(sample,'mouth').setProperties({'Форма':LIPS[8]});
      await linked(part(sample,'mouth'),lib[slot('mouth',2,8)],'Смена звука в профиле');
      await linked(part(sample,'eyes'),lib[slot('eyes',2,2)],'При смене рта изменились веки');
    }finally{if(!sample.removed)sample.remove();}
  }
  return 'Проверены 36 лиц, '+masters+' детали и '+gallery+' связанных примера. При повороте расположение деталей верное.';
}
function insert(lib,event){
  const a=event.angle,i=event.pose;
  check(ANGLES[a]&&POSES[i],'Выберите ракурс и эмоцию.');
  const selected=figma.currentPage.selection;
  let target=selected.length===1&&selected[0].type==='FRAME'?selected[0]:null;
  if(target&&panels.some(([k])=>target.id===lib[k].id))target=null;
  if(target)check(target.layoutMode==='NONE'&&!target.locked,'Выберите незаблокированный кадр без автокомпоновки.');
  const n=lib[slot('face',a,i)].createInstance();
  try{
    if(target)target.appendChild(n);
    optionsOn(n,lib,a,event);
    n.name='Эмиль · '+POSES[i][0];
    const center=target?{x:target.width/2,y:target.height/2}:figma.viewport.center;
    let x=center.x-W/2,y=center.y-H/2;
    if(!target){
      // При фокусе на библиотеке не закрываем образец новой головой.
      const boards=panels.map(([key])=>lib[key]);
      if(boards.some(b=>x<b.x+b.width&&x+W>b.x&&y<b.y+b.height&&y+H>b.y)){
        x=lib.details.x+lib.details.width+160;y=lib.details.y;
      }
      const existing=figma.currentPage.children.filter(t=>t.id!==n.id);
      for(let j=0;j<existing.length;j++){
        const hit=existing.find(t=>x<t.x+t.width+4&&x+W>t.x-4&&y<t.y+t.height+4&&y+H>t.y-4);
        if(!hit)break;
        x=hit.x+hit.width+44;
      }
    }
    n.relativeTransform=[[event.mirror?-1:1,0,Math.round(x)+(event.mirror?W:0)],[0,1,Math.round(y)]];
    tag(n,'copy');n.setRelaunchData(RELAUNCH);
    if(target)figma.currentPage.selection=[n];else focus(n);
  }catch(e){if(!n.removed)n.remove();throw e;}
}

const SHEETS=[
  ['blink',1774,887,4,0],['reactions',1536,1024,3,6],
  ['speech-10',2220,888,5,0],['expressions',1536,1024,3,0]
];
function num2(i){return ('0'+i).slice(-2);}
function exportCell(lib,a,spec,j){
  if(spec[0]==='blink')return lib[slot('blink',a,j)];
  if(spec[0]==='speech-10')return lib[slot('speech',a,j)];
  return lib[slot('face',a,j+spec[4])];
}
async function sheetBytes(lib,a,spec){
  const [name,w,h,cols]=spec;
  const frame=figma.createFrame();
  try{
    frame.name='Выгрузка · '+name;frame.resize(w,h);frame.fills=[paint('paper')];
    pos(frame,lib.details.x+2000,lib.details.y+1200);
    const scale=(name==='reactions'||name==='expressions')?1.83:name==='speech-10'?1.61:1.59;
    for(let i=0;i<cols*2;i++){
      const origin=exportCell(lib,a,spec,i);
      const n=origin.type==='COMPONENT'?origin.createInstance():origin.clone();
      frame.appendChild(n);n.rescale(scale);
      pos(n,(i%cols+.5)*w/cols-n.width/2,(Math.floor(i/cols)+.5)*h/2-n.height/2);
    }
    return await frame.exportAsync({format:'PNG',constraint:{type:'SCALE',value:1}});
  }finally{if(!frame.removed)frame.remove();}
}
async function exportKit(lib){
  await audit(lib);
  const files=[];
  function save(name,bytes){check(bytes&&bytes.length>400,'Пустой экспорт '+name);files.push({name,bytes});}
  for(const [k] of panels){
    progress('Экспортирую «'+lib[k].name+'»…');
    save('boards/'+k+'.png',await lib[k].exportAsync({format:'PNG',constraint:{type:'SCALE',value:1}}));
  }
  for(let a=0;a<3;a++){
    for(const spec of SHEETS){
      const name=spec[0],base=ANGLE_KEYS[a]+'/'+name;
      progress(ANGLES[a]+' · '+name+' · '+(files.length-4)+' из 192 файлов…');
      save('sheets/'+base+'.png',await sheetBytes(lib,a,spec));
      for(let j=0;j<2*spec[3];j++){
        const n=exportCell(lib,a,spec,j),file=base+'-'+num2(j+1);
        save('png/'+file+'.png',await n.exportAsync({format:'PNG',constraint:{type:'SCALE',value:2},useAbsoluteBounds:true}));
        save('svg/'+file+'.svg',await n.exportAsync({format:'SVG',svgIdAttribute:true,useAbsoluteBounds:true}));
      }
    }
  }
  check(files.length===196,'В архиве отсутствуют кадры.');
  figma.ui.postMessage({type:'archive',files});
}

let busy=false;
function progress(note){figma.ui.postMessage({type:'progress',note});}
function state(note='',error=false){
  try{
    const lib=readKit(),ids={};
    if(lib){
      for(const [k] of panels)ids[k]=lib[k].id;
      ids.head=lib.set.id;
      const selected=figma.currentPage.selection;
      if(selected.length===1&&key(selected[0])==='copy')ids.copy=selected[0].id;
    }
    figma.ui.postMessage({type:'state',ready:!!lib,ids,angles:ANGLES,poses:POSES.map(p=>p[0]),names:NAMES,
      note:note||(lib?'Набор открыт. Чтобы изменить одну деталь, выбери экземпляр на листе и открой его свойства.':'Создайте набор на текущей странице. Другие рисунки останутся на месте.'),error});
  }catch(e){figma.ui.postMessage({type:'error',note:String(e.message||e)});}
}
figma.showUI(__html__,{width:402,height:538,themeColors:true,title:TITLE});
figma.root.setRelaunchData(RELAUNCH);
figma.ui.onmessage=async event=>{
  if(!event||busy)return;
  busy=true;
  let note='';
  try{
    if(event.type==='close'){figma.closePlugin();return;}
    if(event.type==='make'){
      const lib=await createKit();focus(lib.set,lib.main);
      note='Готово 36 лиц в трёх ракурсах. Все компоненты связаны.';
    }else if(event.type!=='refresh'){
      const lib=readKit();check(lib,'Не найден набор на текущей странице.');
      switch(event.type){
        case 'audit':note=await audit(lib,true);break;
        case 'show':
          check(panels.some(([k])=>k===event.panel),'Неизвестный лист');
          if(event.panel==='main')focus(lib.set,lib.main);
          else if(event.panel==='details')focus(lib.details);
          else focus(lib[slot(event.panel,0,0)],lib[event.panel]);
          break;
        case 'insert':insert(lib,event);note='Добавлен экземпляр. Форму рта и взгляд можно менять независимо.';break;
        case 'export':await exportKit(lib);note='Архив с лицами готов к сохранению.';break;
        default:throw Error('Неизвестная команда');
      }
    }
    state(note);
  }catch(e){state(String(e.message||e).slice(0,320),true);}
  finally{busy=false;}
};
figma.on('currentpagechange',()=>{if(!busy)state();});
