// Аскар. Локальные размеры сняты с портрета в кепке. Hinge и HD_P
// остаются на шее, даже когда подбородок опускается при речи.
const akPortrait={
  ink:'#120F11',skin:'#FFC298',shade:'#DC976F',soft:'#F3AD81',
  hair:'#2B211E',edge:'#1C1616',glint:'#44342D',brow:'#2B2423',
  cap:'#C4BD87',seam:'#ACA574',peak:'#918957',thread:'#FFFDF5',
  outer:'#090809',frame:'#201F20',white:'#FFFDFB',mouth:'#642725',tongue:'#E17B79'
}
const akPortraitScale=.615
function akPortraitState(view,q){
  const turn=anSelect(view),m=turn.mirror,i=Math.round(turn.mode*2)
  const pitch=anPercent(q,'pitch'),cheeks=anPercent(q,'cheeks')
  const mouth=anLimit(Math.round(+q.mouth||0),0,17),jaw=anLimit(q.jaw??anJaws[mouth],0,100)/100
  const lift=(y)=>pitch*10*hdStep(y,0,124)*(1-hdStep(y,241,352))
  const pos=(x,y)=>[anRound(110+m*x*akPortraitScale),anRound(185+(y-294+lift(y))*akPortraitScale)]
  const chin=[0,-23,-51,-77,-90][i],mx=[0,-27,-57,-82,-97][i]
  const pin={root:HD_P.slice(),crown:pos(0,0),nape:pos([0,31,55,71,81,0,63,0,0][i],222)}
  return {i,m,pitch,cheeks,mouth,jaw,chin,mx,pin,pos,q}
}
function akCap(s){
  const {i,m}=s,c=akPortrait,back=i>4,side=i===6
  const cap=anLayer('hairCap','Кепка · тулья, козырёк и вышивка')
  const paths=cap.paths
  const peak=[
    'M -98 83 C -154 152 -54 101 0 94 C 54 101 154 152 98 83 Q 0 20 -98 83 Z',
    'M -99 61 C -145 82 -143 111 -87 114 C -58 66 8 74 75 110 Q 19 43 -99 61 Z',
    'M -78 51 C -154 27 -194 88 -86 104 Q -26 76 41 96 Q -17 42 -78 51 Z',
    'M -79 49 C -178 5 -218 64 -103 86 L -4 82 Z',
    'M -84 56 C -192 9 -209 44 -111 75 L -43 80 Z'
  ]
  if(!back)paths.push(anFill(peak[i],c.peak,3.2,'Низ козырька'))
  if(side)paths.push(anFill('M -83 68 C -152 52 -189 73 -94 99 L -66 95 Z',c.cap,3.25,'Козырёк на просвет'))
  paths.push(anFill(anOval(2,5,10,5),c.cap,2.7,'Пуговица'))
  const dome=[
    'M -105 134 C -116 53 -78 5 0 5 C 78 5 116 53 105 134 C 62 110 40 77 0 77 C -40 77 -62 110 -105 134 Z',
    'M -105 112 C -106 40 -68 6 -4 5 C 81 3 120 62 105 146 C 73 107 34 85 -23 76 Q -68 75 -105 112 Z',
    'M -103 73 C -88 19 -47 2 4 5 C 80 7 125 75 98 157 C 38 114 -30 80 -103 73 Z',
    'M -106 67 C -88 10 -53 1 4 5 C 80 8 121 70 95 158 Q -15 90 -106 67 Z',
    'M -110 66 C -95 13 -58 -4 9 5 C 83 11 124 78 95 161 Q -11 103 -110 66 Z'
  ]
  const rear=side?'M -107 95 C -99 36 -54 -2 8 5 C 91 8 116 68 96 151 C 39 166 -34 150 -107 95 Z':
    'M -104 143 C -114 49 -82 5 0 5 C 82 5 114 49 104 143 Q 3 177 -104 143 Z'
  paths.push(anFill(back?rear:dome[i],c.cap,3.25,'Оливковая кепка'))
  const panels=[
    'M -4 7 Q -50 12 -66 72 M 4 7 Q 50 12 66 72',
    'M 1 7 Q 55 18 61 98 M -4 7 Q -49 22 -75 55',
    'M 6 8 Q 36 42 21 112 M 8 8 Q 90 23 90 150',
    'M 4 9 Q 4 44 -12 97 M 10 8 Q 72 26 70 140',
    'M 1 7 Q -14 42 -26 96 M 8 8 Q 61 36 57 139'
  ]
  paths.push(anLine(back?(side?'M 6 7 Q 42 43 33 126 M 1 7 Q -62 22 -67 120':'M 0 8 L 0 112 M -3 8 Q -67 27 -66 151 M 3 8 Q 67 27 66 151'):panels[i],1.2,'Швы тульи',c.seam))
  if(back){
    const fit=(d)=>anTranslatePath(d,side?59:0,side?139:146,side?.74:1,side?.95:1)
    paths.push(
      anFill(fit('M -37 5 C -38 -39 38 -39 37 5 Q 0 12 -37 5 Z'),c.edge,2.4,'Вырез на затылке'),
      anFill(fit('M -37 -1 Q 2 3 37 -1 L 37 9 Q 2 14 -37 9 Z'),c.cap,2.15,'Ремешок'),
      anFill(fit('M 12 -3 L 23 -4 L 23 9 L 12 10 Z'),c.seam,1.9,'Пряжка'),
      ...[-27,-20,-13,-6].map(x=>anPaint(fit(anOval(x,5,1.5)),c.peak,'Отверстие'))
    )
    return cap
  }
  const brim=[
    'M -105 134 C -134 117 -104 57 0 57 C 104 57 134 117 105 134 C 80 109 64 76 0 76 C -64 76 -80 109 -105 134 Z',
    'M -86 114 C -150 110 -129 64 -79 56 C -18 44 41 83 74 111 C 16 104 -38 48 -86 114 Z',
    'M -89 102 C -168 96 -177 59 -128 48 C -75 38 -20 65 34 100 Q -57 54 -89 102 Z',
    'M -103 85 C -188 75 -200 22 -125 36 C -84 43 -45 66 -4 88 Q -77 55 -103 85 Z',
    'M -111 74 C -190 59 -204 13 -132 40 L -41 85 C -81 69 -109 61 -111 74 Z'
  ]
  const band=[
    'M -105 129 C -120 101 -82 62 0 62 C 82 62 120 101 105 129',
    'M -111 107 C -148 56 -43 35 44 92',
    'M -147 79 C -160 53 -105 36 -42 63',
    'M -165 57 Q -173 21 -62 62',
    'M -171 48 Q -184 24 -104 56'
  ]
  // За ободком видна только нижняя плоскость козырька.
  paths.push(anFill(brim[i],c.peak,2.55,'Козырёк'),anLine(band[i],3.7,'Строчка на козырьке',c.cap))
  if(i<4){
    const x=[0,-27,-64,-85][i],y=[33,34,32,36][i],sx=[1,.94,.71,.37][i],sy=[1,.97,.85,.66][i]
    const patch=d=>anMapPath(d,(u,v)=>[x+sx*u-.18*i*v,y+sy*v+.035*i*u])
    paths.push(
      anFill(patch(anOval(0,0,27,21)),c.thread,1.8,'Круглая нашивка',c.peak),
      anLine(patch(anOval(0,0,23.7,18.3)),1,'Ободок нашивки',c.seam),
      anLine(patch('M -19 -2 Q -23 -9 -8 -13 L -17 0 M -12 0 L -4 -15 M -5 -8 L -10 -6 M 0 -15 L -6 -2 L 6 -13 L 1 -3 M 11 -12 L 6 -1 L 16 -9 L 14 0 L 19 -4 M -19 3 L -16 10 L -10 3 L -12 12 M -7 4 L -6 15 L 0 3 L 7 1 L 0 14 M 4 13 L 14 2 Q 19 6 11 9 L 8 13 M 14 10 L 19 5'),2.55,'Нити вышивки',c.peak)
    )
  }
  return cap
}

// Основные пряди в анфас расходятся по сторонам шеи. В профиль они
// образуют один силуэт за ухом, со спины закрывают верх капюшона.
function akLocks(s) {
  const {i}=s,c=akPortrait
  if(i>=6){
    const hair='M -94 112 Q -105 153 -99 175 Q -114 212 -123 242 L -116 231 Q -140 296 -109 346 L -111 319 Q -87 388 -58 390 L -63 380 Q -37 414 -14 403 L -6 418 Q 24 397 42 391 L 32 404 Q 71 394 86 354 L 88 364 C 125 327 126 260 107 228 L 122 248 Q 106 209 100 180 L 104 191 Q 91 146 94 109 Q -4 75 -94 112 Z'
    const strands='M -67 145 Q -64 202 -87 246 Q -112 302 -91 347 Q -107 308 -81 249 Q -56 190 -67 145 Z M -32 148 Q -20 205 -44 268 Q -63 327 -31 382 Q -60 333 -39 269 Q -17 194 -32 148 Z M -7 166 Q 14 219 -13 298 Q 11 275 1 373 Q 21 304 -6 293 Q 19 215 -7 166 Z M 35 159 C 44 260 93 284 47 375 C 102 300 48 259 35 159 Z M 71 149 Q 75 213 99 264 Q 80 206 71 149 Z'
    const shine='M -81 166 Q -83 216 -101 243 Q -87 197 -81 166 Z M -22 208 Q -13 251 -37 297 Q -23 255 -22 208 Z M 31 195 Q 41 249 54 273 Q 34 251 31 195 Z M 78 299 Q 83 343 58 364 Q 76 331 78 299 Z'
    const xf=d=>i===6?anMapPath(d,(x,y)=>[29+.86*x+13*hdStep(y,153,376),y-6*hdStep(y,155,416)]):d
    return anLayer('hairBack','Волосы на спине',
      anFill(xf(hair),c.hair,3.8,'Длинные волосы'),anPaint(xf(strands),c.ink,'Рисунок прядей'),anPaint(xf(shine),c.glint,'Блики на прядях'))
  }
  const layers=anLayer('hair','Волосы за ушами')
  if(i<=2) {
    const far=[-77,-92,-99][i]
    const lock=d=>anTranslatePath(d,far,0,-[1,.76,.44][i],1)
    layers.paths.push(anFill(lock('M 9 86 Q 20 119 11 175 C 23 213 25 245 48 290 L 33 279 Q 53 302 57 339 Q 41 309 30 302 L 32 326 Q 12 312 4 293 C 19 348 -9 359 -10 391 C -36 356 -34 293 -24 266 L -23 283 Q -36 213 -17 146 Z'),c.hair,3.1,'Дальние пряди'),
      anPaint(lock('M 2 219 Q 2 266 28 285 Q 12 263 2 219 Z M -13 278 Q 1 323 -17 360 Q -6 306 -13 278 Z'),c.ink,'Дальние кончики'))
  }
  const root=[76,64,43,21,-4][i],width=[1,1.15,1.37,1.54,1.6][i]
  const lock=(d)=>anMapPath(d,(x,y)=>[root+x*width+(i*7)*hdStep(y,121,334),y+(i*6)*hdStep(y,109,365)])
  layers.paths.push(anFill(lock('M -23 86 C 2 49 32 99 28 173 C 34 208 38 242 56 280 L 43 266 Q 65 298 60 333 L 53 316 Q 62 350 41 386 L 42 362 Q 37 379 26 392 C 24 369 12 339 10 324 L 6 342 Q -2 322 -4 306 C 1 351 -10 357 -14 382 C -33 353 -36 323 -24 281 L -29 287 Q -33 238 -19 200 Z'),c.hair,3.6,'Пряди за ухом'),
    anPaint(lock('M 12 164 Q 12 256 34 281 Q 18 250 12 164 Z M 33 248 Q 37 285 50 300 Q 43 282 33 248 Z M 18 241 C 11 298 44 322 34 362 C 50 314 18 292 18 241 Z M -13 266 Q -21 291 -18 352 Q -14 284 -13 266 Z'),c.ink,'Тени между прядями'),
    anPaint(lock('M 24 188 Q 26 229 31 242 Q 21 230 24 188 Z M 22 329 Q 29 346 28 361 Q 26 346 22 329 Z'),c.glint,'Блик'))
  return layers
}
function akEar(x,y,dir,scale,name,key){
  const c=akPortrait
  const p=d=>anTranslatePath(d,x,y,dir*scale,scale)
  return anLayer(key,name,
    anFill(p('M -4 -7 C 3 -32 29 -15 20 8 C 16 21 5 31 -4 26 Q -11 18 -4 -7 Z'),c.skin,2.95,'Ухо'),
    anPaint(p('M 15 0 C 14 -11 5 -11 2 -3 Q 10 -7 7 11 Q 15 6 15 0 Z'),c.shade,'Ушная раковина'),
    anLine(p('M 1 0 Q 7 -12 13 -7 M 5 -5 Q 11 2 5 11'),1.8,'Завиток'))
}
function akSideLocks(s){
  const c=akPortrait,{i}=s,items=[]
  const hair='M -6 80 C -8 136 9 142 30 174 Q 48 201 37 226 Q 37 191 11 175 C 21 189 42 217 17 251 C 25 221 24 212 14 193 C 11 224 6 241 10 259 L 4 252 Q 7 274 -5 292 C 2 251 -6 250 -3 223 L -10 239 Q -7 204 -5 178 Q -20 141 -17 97 Z'
  const head=(u,x,dir,scale,far=false)=>{
    const tx=d=>anTranslatePath(d,x,0,dir*scale,1)
    items.push(anLayer(far?'templeFar':'temple','Пряди у виска · '+u,
      anFill(tx(hair),c.hair,2.4,'Выбившиеся пряди'),
      anPaint(tx('M 6 153 Q 16 177 9 209 Q 12 176 6 153 Z M -2 137 Q 0 170 6 181 Q -8 162 -2 137 Z M 18 211 L 12 221 Q 20 209 15 201 Z'),c.edge,'Висок')))
  }
  if(i===0)head('справа',-81,-1,.76,true)
  else if(i===1)head('справа',-92,-1,.48,true)
  head('слева',[81,73,53,28,-1][i],1,[.76,.9,1,1.12,1.15][i])
  return items
}
function akSkull(s){
  const {i,jaw,chin,pin,pos}=s,c=akPortrait
  const l=[-75,-90,-97,-104,-102][i],r=[75,62,47,19,6][i]
  const cheek=6*s.cheeks,low=292+21*jaw
  const left=[48,37,23,12,10][i],right=[48,54,60,74,78][i]
  const outline='M '+l+' 184 C '+[l,72,l+22,44,-18,42].join(' ')+' C '+[67,46,r+4,85,r,197].join(' ')+
    ' C '+[r+cheek,233,r-9+cheek,261+6*jaw,chin+right-16,low-15].join(' ')+
    ' C '+[chin+24,low-6,chin+13,low,chin,low].join(' ')+
    ' C '+[chin-left*.58,low,chin-left*.91,low-9,chin-left,low-22].join(' ')
  const far=i===4?
    ' C '+[-110,low-17,-106,low-27,-104,low-37].join(' ')+' C '+[-110,248+jaw*9,-110,236,-105,230].join(' ')+' Q -109 205 -102 184 Z':
    ' C '+[l-2-cheek,246+4*jaw,l-cheek,225,l,184].join(' ')+' Z'
  const shade='M '+(chin+right-16)+' '+(low-15)+' Q '+[chin+19,low-9,chin-left*.75,low-16].join(' ')+' Q '+[chin,low+12,chin+right-16,low-15].join(' ')+' Z'
  pin.hinge=pos(r-2,223)
  pin.jaw=pos(chin,low+5)
  return anLayer('jaw','Лицо и подбородок',anFill(outline+far,c.skin,3.25,'Скулы и челюсть'),anPaint(shade,c.soft,'Тень на подбородке'))
}
function akNose(s){
  const {i,pin,pos}=s,c=akPortrait
  const d=[
    'M -10 176 C -10 196 -24 202 -14 210 Q -6 218 11 211',
    'M -35 173 C -38 193 -56 202 -46 210 Q -39 217 -20 211',
    'M -68 170 C -70 192 -94 198 -85 209 Q -79 218 -55 210',
    'M -94 171 C -97 191 -120 201 -111 211 Q -104 218 -82 209',
    'M -104 166 C -108 184 -130 200 -121 209 Q -116 215 -99 211'
  ][i]
  const x=[-7,-39,-79,-102,-117][i]
  pin.nose=pos(x,212)
  return anLayer('nose','Нос',
    i>1&&anPaint(d+' L '+(x+26)+' 202 L '+(x+16)+' 168 Z',c.skin,'Переход к щеке'),
    anPaint(anTranslatePath('M -7 1 Q 2 9 19 -3 Q 2 3 -7 1 Z',x,211),c.soft,'Полутень'),
    anFill(d,c.skin,i>2?2.85:2.1,'Кончик носа'),
    i>1&&anPaint(anTranslatePath('M -5 0 Q 1 -4 6 1 Q 1 -1 -5 0 Z',x+16,209),c.ink,'Ноздря'))
}

// Размеры линз заданы вместе с глазами. На полуобороте дальняя линза
// уходит за переносицу, в профиль остаются одна линза и дужка.
function akEyeLayout(i,near){
  const [x,w]=near?[[39,33],[17,34],[-12,32],[-42,30],[-79,19]][i]:
    [[-39,33],[-61,31],[-81,21],[-102,9]][i]
  return {x,w,y:near?169:168.5}
}
function akEye(s,near){
  const c=akPortrait,{i,m,q,pin,pos}=s,sign=near?1:-1
  const side=sign*m>0?'L':'R'
  const {x,w,y}=akEyeLayout(i,near),scale=w/33
  const openness=anPercent(q,'blink'+side),shut=Math.max(0,openness),wide=Math.max(0,-openness)
  const up=-5+10*shut-9*wide,down=16-11*shut+3*wide-2*s.cheeks*(1-shut)
  const aside=1-.145*shut
  const local=d=>anTranslatePath(d,x,y,scale*aside,1)
  const paths=[]
  pin['eye'+side]=pos(x,y)
  pin['rim'+side]=pos(x+23*scale*sign,y)
  pin['lid'+side]=pos(x,y+up)
  if(shut<.94){
    const t=-2.6*(1-shut)-8*wide
    const u='M -23 '+up+' C '+[-12,up+t,12,up+t,23,up].join(' ')
    const white=local(u+' C '+[25,up*.55+down*.45,16,down,0,down].join(' ')+
      ' C '+[-16,down,-25,up*.55+down*.45,-23,up].join(' ')+' Z')
    paths.push(anFill(white,c.white,1.9,'Белок и веко'))
    const radius=anLimit(4.3+2.55*anPercent(q,'pupil')+.35*wide,1.6,12*scale)
    const gx=anLimit(anPercent(q,'gazeX')*m-sign*anPercent(q,'converge')*.46,-1,1)
    const gy=anPercent(q,'gazeY'),bound=23*scale-radius-1
    const base=near?[-1,-5,-9,-11,-7][i]:[1,-4,-7,-2][i]
    const dx=base*(1-Math.abs(gx))+gx*bound
    const px=x+anLimit(dx,-bound,bound),py=y-2+(gy>0?9.5+wide*3:4+wide*7)*gy
    const pupil=hdMaskDots(hdDotV(px,py,radius,radius),cPath(white,[[1,0,0],[0,1,0]]),.55)
    if(pupil.length&&hdBounds(pupil).h>.35)paths.push(anPaint(cData(pupil),c.ink,'Зрачок'))
    pin['gaze'+side]=pos(px,py)
    paths.push(anLine(local(u),2.1,'Верхнее веко'))
    if(shut<.5&&wide<.5)paths.push(anLine(local('M -23 '+up+' Q -22 -12 -18 -14 M 23 '+up+' Q 22 -12 18 -14'),1.1,'Складка века',c.shade))
  }else{
    const laughing=q.look===15||q.look===10
    paths.push(anLine(local(laughing?'M -22 5 Q -1 -14 22 4':'M -23 2 Q 0 11 23 2'),3.1,'Сомкнутые веки'))
  }
  const by=131-17*anPercent(q,'brow'+side)-2*wide,tilt=anPercent(q,'tilt'+side)*9
  const arch=anPercent(q,'arch')*7
  const brow=(u,v)=>[x+sign*scale*u,by+v-tilt*u/25-arch*(1-(u/26)**2)]
  const d=anMapPath('M -21 -3 C -19 -7 13 -13 26 9 C 11 1 -6 3 -21 5 Q -26 5 -21 -3 Z',brow)
  pin['brow'+side]=pos(...brow(0,-1))
  pin['tilt'+side]=pos(...brow(21,3))
  return [
    anLayer('eye'+side,side==='L'?'Левый глаз':'Правый глаз',...paths),
    anLayer('brow'+side,side==='L'?'Левая бровь':'Правая бровь',anFill(d,c.brow,1.8,'Густая бровь'))
  ]
}
function akGlasses(s){
  const {i}=s,c=akPortrait,near=akEyeLayout(i,true),far=i===4?null:akEyeLayout(i,false)
  const parts=anLayer('glasses','Очки')
  const add=(d,w,name)=>{
    parts.paths.push(anLine(d,w,name,c.outer),anLine(d,w-3,name+' · верхняя грань',c.frame))
  }
  const edge=(lens,k)=>lens.x+k*lens.w
  const rim=({x,y,w})=>{
    const d='M -32 -11 C -30 -21 25 -22 31 -14 Q 35 -7 30 16 C 27 32 -21 34 -28 23 Q -33 15 -32 -11 Z'
    return anTranslatePath(d,x,y,w/33,1)
  }
  if(far){
    add(rim(far),anLimit(8*far.w/30,4.2,8),'Дальняя оправа')
    const r=edge(far,1),l=edge(near,-1)
    add('M '+r+' 166 Q '+(r+l)/2+' 159 '+l+' 166',9.8,'Мостик')
    if(i===0)add('M -71 160 Q -85 163 -89 174',7.4,'Дальняя дужка')
  }else{
    add('M -110 165 Q -105 159 -97 165',7.2,'Мостик сбоку')
  }
  const ear=[88,84,66,45,19][i],at=edge(near,1)-2
  add('M '+at+' 159 C '+[at+12,160,ear-7,162,ear,178].join(' '),8.1,'Дужка')
  add(rim(near),i===4?6.9:8.2,'Ближняя оправа')
  return parts
}

function akWhiskers(s){
  const {i,mx,chin,jaw}=s,c=akPortrait
  const w=[1,.98,.89,.73,.60][i]
  const x=i===4?-88:i===3?-77:mx
  const moustache='M -1 -3 C -10 -3 -20 -6 -35 2 Q -43 6 -41 17 Q -37 11 -33 10 L -33 14 L -28 10 Q -8 12 -3 6 L -2 9 Q 1 4 -1 -3 Z'
  const goatee='M -25 5 L -21 9 L -19 6 L -15 10 L -14 5 L -11 9 L -6 7 L 0 -4 L 5 7 L 8 4 L 10 10 L 13 6 L 15 11 L 21 6 L 21 10 L 25 6 Q 25 19 18 24 Q 11 31 5 31 L 6 29 Q 1 35 -5 31 L -9 28 L -9 31 C -19 27 -26 18 -25 5 Z'
  const beard=anTranslatePath(goatee,chin,267+21*jaw,[1,1,.96,.84,.76][i],1)
  const whisker=(dir)=>anTranslatePath(moustache,x,217,-dir*w*(dir<0?[1,.92,.78,.56,.63][i]:1),1)
  return anLayer('stubble','Усы и бородка',
    anFill(whisker(-1),c.hair,1.9,'Дальняя половина усов'),
    anFill(whisker(1),c.hair,1.9,'Ближняя половина усов'),
    anFill(beard,c.hair,2.1,'Бородка'),
    anPaint(anTranslatePath('M -9 1 Q -5 9 -9 13 Q -7 8 -9 1 Z M 8 5 Q 11 13 4 15 Q 9 10 8 5 Z',chin,275+21*jaw),c.edge,'Кончики волосков'))
}
function akMouth(s){
  const {q,i,m,mx,pin,pos,mouth:id,jaw:j}=s,c=akPortrait
  const profile=i===4,round=[4,5,15,17].includes(id)
  const scale=[1,.98,.86,.72,.54][i]
  const width=[29,24,31,34,16,11,26,31,19,32,34,36,29,36,31,22,25,18][id]
  const w=width*scale*(1+.22*anPercent(q,'wide')-.17*Math.max(0,s.cheeks))
  const x=profile?-105+w:i===3?Math.max(-102+w,mx):mx
  const smile=anPercent(q,'smile')*10+([10,11,14,16].includes(id)?6:id===12?-8:id===0?2.8:0)
  const smirk=anPercent(q,'smirk')*m*10+(id===14?6:0)
  const top=238-2*j,height=36*j+Math.min(1,j/.12)*(1-j)*4
  const lip=(u,v)=>{
    const amount=(u/32)**2,asym=u>0?-smirk:smirk
    const corner=anLimit(asym-smile,-9,10)*(profile&&u<0?.12:1)
    return [x+w*u/32,top+v+amount*corner]
  }
  const draw=d=>anMapPath(d,lip),map=d=>anMapPath(d,(u,v)=>lip(u,v*height/32))
  const paths=[]
  if(j<.04){
    const d=id===1?'M -32 0 Q -11 -3 0 0 Q 13 -3 32 0 M -33 -4 Q -30 0 -33 4 M 33 -4 Q 30 0 33 4':
      smile<0?'M -32 0 C -17 -3 16 -3 32 0':'M -32 0 C -23 3 19 4 32 0'
    paths.push(anLine(draw(d),2.3,id===1?'Сомкнутые губы':'Линия губ'))
  }else if(round){
    const oval=map(anOval(0,16,31,16))
    paths.push(anFill(oval,c.mouth,2.6,'Округлённые губы'))
    if(q.tongue!==false&&j>.43)paths.push(anPaint(map('M -21 26 Q -5 16 21 26 Q -2 34 -21 26 Z'),c.tongue,'Язык'))
  }else{
    const laughing=id===11
    const upper=laughing?'M -32 0 Q 0 6 32 0':id===6?'M -32 16 Q 0 -13 32 16':'M -32 5 C -30 -1 30 -1 32 5'
    const lower=laughing?' C 26 42 -26 42 -32 0 Z':id===6?' Q 0 43 -32 16 Z':' C 41 41 -41 41 -32 5 Z'
    const outline=map(upper+lower)
    const teeth=[3,6,8,9,13,16].includes(id)&&q.teeth!==false
    if(teeth&&j<.34){
      paths.push(anPaint(outline,c.white,'Зубы'))
      if(id!==6)paths.push(anLine(map(id===3?'M -31 14 L -13 17 M 13 17 L 31 14':'M -31 16 Q 0 18 31 16'),1.4,'Просвет между зубами'))
    }else{
      paths.push(anPaint(outline,c.mouth,'Ротовая полость'))
      if(q.teeth!==false){
        const edge=laughing?' L 29 9 Q 0 15 -29 9 Z':id===6?' Q 0 20 -32 16 Z':' L 31 10 Q 0 8 -31 10 Z'
        paths.push(anFill(map(upper+edge),c.white,1.3,'Верхние зубы'))
      }
      if(q.tongue!==false&&!teeth){
        const d=id===7?'M -21 25 Q -1 -5 21 25 Q 0 36 -21 25 Z':
          'M -20 25 C -12 18 -7 16 0 20 C 8 16 15 19 20 25 Q 0 36 -20 25 Z'
        paths.push(anFill(map(d),c.tongue,1.4,'Язык'))
      }
    }
    paths.push(anLine(outline,2.35,'Губы'))
  }
  if(j<.42&&!profile)paths.push(anLine(anTranslatePath('M -10 0 Q 0 2.7 10 0',x,top+15+height*.56,scale,1),1.85,'Складка под губой'))
  if(smile>1.8&&!profile)paths.push(anLine(draw('M 29 -3 Q 35 -3 34 3'),1.8,'Ямочка'))
  pin.mouth=pos(x,top+height/2)
  pin.leftMouth=pos(...lip(-32*m,height*.22))
  pin.rightMouth=pos(...lip(32*m,height*.22))
  return anLayer('mouth','Рот',...paths)
}
function akBuildHead(view=0,q={}){
  const s=akPortraitState(view,q),{i,m,pin,pos}=s,c=akPortrait
  const layers=[]
  if(i>=6){
    if(i===6){
      layers.push(anLayer('jaw','Дальняя щека',
        anFill('M -89 130 C -110 173 -111 249 -67 275 L -21 208 L -23 141 Z',c.skin,2.9,'Щека')),
        anLayer('glasses','Дужка очков',anLine('M -114 159 L -111 192 M -112 167 Q -99 159 -75 175',7.4,'Оправа',c.outer)),
        akEar(-71,184,-1,.89,'Ухо','ear'))
    }
    layers.push(akLocks(s),akCap(s))
  }else{
    layers.push(akLocks(s))
    if(i<2)layers.push(akEar(i===0?-76:-90,190,-1,i===0?1:.76,'Дальнее ухо','earFar'))
    layers.push(akSkull(s))
    layers.push(akEar([76,70,53,24,-3][i],190,1,1,'Ближнее ухо','ear'))
    if(i<4)layers.push(...akEye(s,false))
    layers.push(...akEye(s,true),akNose(s),akMouth(s),akWhiskers(s),akGlasses(s),...akSideLocks(s),akCap(s))
  }
  return {layers:anMapLayers(layers,pos,akPortraitScale),pins:pin}
}
function akHead(view,q){return akBuildHead(view,q).layers}
function akPins(view,q){return akBuildHead(view,q).pins}

