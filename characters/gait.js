// Слонята. Профиль берём из первой позы sit.png. Контуры головы и принтов
// заданы в координатах листа. Кости и опора стоп рассчитываются в плоскости пола.
'use strict';
const Gait = (() => {
const models = {
  ilya: {"crop":140,"waist":[102,544],"shoulder":[132,315],"hand":[118,125],"warm":"#F2AC8D","cloth":"#2c2724","pant":"#b17c50","sole":"#d6c9bf","shoe":"#4c4542","shoeW":141,"ground":915,"leg":48,"arm":29,"step":226,"tempo":17,"pump":0.31,"tilt":0.009,"clip":"M133,26 116,25 115,28 95,27 83,29 71,33 63,37 61,39 62,41 49,48 39,58 34,68 33,79 36,83 39,83 40,86 37,95 37,101 34,103 32,108 36,122 32,132 33,141 25,149 8,174 8,179 11,182 23,184 20,192 20,198 24,201 24,208 28,212 26,221 26,235 32,248 39,254 49,257 62,256 79,250 81,253 82,272 73,281 65,292 46,326 38,348 32,379 97,379 97,296 98,295 165,295 155,274 140,256 139,252 140,220 147,215 162,198 171,184 185,156 192,136 195,122 194,96 196,94 196,85 192,76 184,69 183,62 179,53 169,42 168,42 169,46 167,47 159,39 150,33Z"},
  andrey: {"crop":119,"waist":[117,548],"shoulder":[145,323],"hand":[117,118],"warm":"#f8bf9c","cloth":"#556b84","pant":"#25334f","sole":"#f1f0f2","shoe":"#f6f7fa","shoeW":115,"ground":920,"leg":38,"arm":31,"step":241,"tempo":14,"pump":0.39,"tilt":-0.031,"clip":"M157,33 143,30 125,29 106,31 89,35 73,41 58,50 50,58 46,68 47,77 58,90 50,102 45,114 42,131 37,137 37,145 41,149 39,152 39,157 29,168 19,183 10,201 8,211 12,216 16,217 30,213 31,214 25,227 25,230 28,233 27,241 34,246 32,263 34,268 39,273 44,275 57,275 72,270 85,263 88,276 78,285 74,291 69,305 69,312 64,319 54,341 46,368 42,392 42,401 113,401 113,309 114,308 167,308 168,309 168,348 178,348 178,346 190,336 198,320 199,298 196,290 189,282 190,273 188,265 180,256 175,253 168,251 149,252 147,246 147,240 161,232 173,221 182,210 197,186 211,152 215,134 215,118 212,107 202,91 204,80 202,70 197,60 182,45 168,37Z"},
  timur: {"crop":132,"waist":[103,535],"shoulder":[130,335],"hand":[105,106],"warm":"#ffbda7","cloth":"#dfc9ba","pant":"#283754","sole":"#f4f4f5","shoe":"#fbfbfd","shoeW":145,"ground":920,"leg":43,"arm":35,"step":204,"tempo":18,"pump":0.26,"tilt":-0.022,"clip":"M120,22 108,20 93,20 77,23 62,28 52,34 43,42 36,54 34,61 35,74 40,83 44,87 38,96 31,119 33,136 28,144 29,154 13,170 9,180 11,185 15,188 25,190 23,196 23,202 26,205 25,213 27,218 25,230 26,235 30,242 42,249 61,249 75,245 78,253 79,262 69,270 64,276 61,282 62,292 57,298 50,311 42,333 35,370 31,414 79,414 79,312 80,311 159,311 160,321 175,321 174,319 175,317 177,318 185,317 192,311 198,300 200,292 199,275 194,264 187,256 187,243 184,236 178,231 169,229 150,232 145,231 146,230 145,215 147,210 172,174 185,149 192,123 192,105 196,100 195,86 187,73 188,68 186,62 172,47 155,35 144,31 136,30Z"},
  vlad: {"crop":130,"waist":[105,534],"shoulder":[129,316],"hand":[117,120],"warm":"#f7b994","cloth":"#d5e3ee","pant":"#303549","sole":"#f4f4f6","shoe":"#f6f7f9","shoeW":145,"ground":924,"leg":48,"arm":38,"step":222,"tempo":16,"pump":0.34,"tilt":0.02,"clip":"M158,27 135,21 107,21 95,23 78,28 70,32 63,38 58,40 53,45 50,51 49,61 51,67 56,74 50,85 46,102 42,108 43,115 45,118 39,125 40,137 24,159 18,171 18,176 22,180 33,181 34,182 31,189 39,196 39,200 35,204 35,209 39,214 37,221 37,230 39,235 45,241 54,244 68,244 77,242 79,245 81,257 70,265 61,286 61,290 56,297 41,329 35,353 34,379 22,402 10,434 8,451 83,451 83,298 84,297 184,297 175,273 167,258 168,251 164,237 161,233 157,233 155,231 155,221 157,209 177,179 195,140 204,112 205,90 201,76 196,68 182,58 182,52 178,43 167,32Z"},
  emil: {"crop":130,"waist":[107,509],"shoulder":[130,276],"hand":[131,127],"warm":"#a36240","cloth":"#222640","pant":"#222740","sole":"#273f6e","shoe":"#306eb7","shoeW":153,"ground":920,"leg":45,"arm":31,"step":267,"tempo":13,"pump":0.44,"tilt":-0.035,"clip":"M136,28 125,26 105,26 88,29 69,37 62,42 51,54 44,65 39,78 36,104 41,111 39,117 39,127 33,133 28,141 18,150 17,153 18,161 21,164 28,165 30,167 22,175 22,181 27,185 25,190 26,193 32,198 32,213 37,221 45,224 54,224 75,218 77,220 79,228 68,237 67,243 70,263 64,269 56,282 52,284 49,288 48,297 51,300 46,311 42,327 86,327 86,246 87,246 163,246 162,243 158,236 158,214 155,210 147,208 147,188 149,175 152,169 171,150 181,132 186,114 187,105 186,87 181,69 171,51 159,39 153,35Z"},
  ivan: {"crop":97,"waist":[134,578],"shoulder":[174,367],"hand":[108,112],"warm":"#754833","cloth":"#98c5e9","pant":"#282627","sole":"#efefef","shoe":"#f7f7f7","shoeW":164,"ground":923,"leg":64,"arm":36,"step":186,"tempo":16,"pump":0.305,"tilt":-0.004,"clip":"M217,35 200,30 183,27 148,28 119,36 100,46 85,57 64,80 50,107 47,120 43,126 43,145 39,149 34,158 35,173 38,182 27,195 15,199 9,206 8,214 12,222 20,227 15,236 12,246 12,250 14,252 12,260 16,267 18,284 25,299 37,313 50,322 72,331 89,334 80,348 68,376 60,410 58,429 133,429 133,339 134,338 210,338 201,323 221,317 244,303 260,286 268,274 276,258 288,221 295,175 295,143 290,115 279,88 266,69 245,50 234,43Z"},
};
for (const m of Object.values(models)) m.shape = new Path2D(m.clip);

const tau = Math.PI * 2;
// Ближняя стопа стоит чуть позади дальней и не скрывает её носок.
const stance = 23;

const ink = '#180f10';

const clamp = (x,h=1) => Math.min(h,Math.max(0,x));
const smooth = t => (t=clamp(t),t*t*(3-2*t));
const mod = (v,m=1) => (v%m+m)%m;
const add = (a,b) => [a[0]+b[0],a[1]+b[1]];
const diff = (a,b) => [a[0]-b[0],a[1]-b[1]];
const mul = (a,f) => [a[0]*f,a[1]*f];
const len = a => Math.hypot(...a);
const unit = a => mul(a,1/(len(a)||1));
const perp = a => [-a[1],a[0]];
const turn = ([x,y],a) => [x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)];
const bone = (p,len,r) => add(p,turn([0,len],-r));
const shade = (hex,k=.8) => '#' + hex.slice(1).match(/../g).map(x=>Math.floor(parseInt(x,16)*k).toString(16).padStart(2,'0')).join('');

// При перекате меняется центр поворота ботинка. Положение опорной точки
// в комнате постоянно. Оба ботинка используют одну и ту же систему координат.
function shoeAt(x, lift, angle, m, planted) {
  const scale=m.shoeW/145, anchor=(angle>0?39:-85)*scale;
  const point=[x+anchor,-lift];
  const base=add(point,turn([-anchor,0],angle));
  const ankle=add(base,turn([0,-44],angle));
  const toe=add(base,turn([-85*scale,0],angle));
  const heel=add(base,turn([39*scale,0],angle));
  return {x,lift,angle,point,base,ankle,toe,heel,planted};
}

function walkingFoot(m,u,near,mode,hipX) {
  const s=m.step;
  const p=mod((u+(near?0:1))*.5);
  // При старте и торможении вторая стопа догоняет первую за полшага.
  if(mode==='travel' && u<0) {
    const t=clamp(u+1), swing=clamp((t-.15)/.85);
    if(near){
      return shoeAt(s*(.5-smooth(swing))+stance*(1-smooth(swing)), 49*Math.sin(Math.PI*swing)**1.5,
        -.29*Math.sin(Math.PI*swing)+.18*smooth((swing-.55)/.4),m,t<=.15);
    }
    return shoeAt(s*.5,0,-.28*smooth((t-.66)/.34),m,true);
  }
  if(mode==='travel' && u>=3) {
    const t=clamp(u-3), swing=clamp((t-.16)/.76);
    if(near) {
      return shoeAt(s*(-2.5-smooth(swing))+stance*smooth(swing),43*Math.sin(Math.PI*swing)**1.5,
        (-.28-.17*smooth(t/.16))*(1-smooth(swing/.78)),m,t<=.16||t>=.92);
    }
    return shoeAt(-3.5*s,0,.18*(1-smooth(t/.19)),m,true);
  }
  const release=.605;
  const t=clamp((p-release)/(1-release));
  const landing=.18, toe=-.58;
  const swing=smooth(t);
  const x=hipX+s*(2*p-.5-2*swing);
  let angle=landing*(1-smooth(p/.095));
  if(p>release) angle=toe+(landing-toe)*smooth((t-.09)/.79);
  else if(p>.4) angle+=p<.5?-.28*smooth((p-.4)/.1):-.28+(toe+.28)*smooth((p-.5)/.105);
  const arc=Math.sin(t*Math.PI);
  const lift=(58+8*Math.cos(t*Math.PI))*arc**1.6;
  return shoeAt(x,lift,angle,m,p<=release);
}

// Длины бёдер и голеней не меняются. Пересечение двух окружностей
// задаёт колено, всегда со стороны носка. Координата y растёт вниз.
function knee(hip,ankle,L) {
  const d=diff(ankle,hip);
  return add(mul(add(hip,ankle),.5),mul(perp(unit(d)),Math.sqrt(Math.max(0,L*L-len(d)**2))*.5));
}

// u измеряется в шагах, полный цикл занимает два шага.
// Эмиль бежит влево. Единица времени — шаг, у каждой ноги свой цикл в два шага.
// Беговая дорожка, галерея и монтаж используют одинаковый вынос вперёд и шаг.
const drive={stride:508, strike:.212, release:.68};
// Длина шага в координатах рисунка, темп в кадрах, время в долях шага.
// У пяти героев различаются перекат, траектория пятки и работа плеч.
// В спортивном цикле и на старте Эмиля остаётся исходная траектория погони.
const runs=new Map([
  [models.ilya, { // Трусца. Плечи опущены, кисти свободно следуют за локтями.
    tempo:12, stride:342, land:81, release:.714, toe:.64, heel:163, rise:.196,
    drop:21, bounce:17, low:.30, lean:.061, nod:.016, gaze:.067,
    front:-.21, back:.76, flex:1.16, open:.165, lead:.034, roll:7, drag:.16
  }],
  [models.andrey, { // Спешит. Грудь впереди таза, кулаки взлетают до груди.
    tempo:9, stride:438, land:90, release:.645, toe:.88, heel:222, rise:.097,
    drop:27, bounce:21, low:.268, lean:.259, nod:.031, gaze:.172,
    front:-.49, back:1.077, flex:1.64, open:.194, lead:.082, roll:13, drag:.056
  }],
  [models.timur, { // Тихий бег. Плечи почти неподвижны, кисти у рёбер.
    tempo:11, stride:304, land:63, release:.721, toe:.585, heel:147, rise:.085,
    drop:18, bounce:12, low:.307, lean:.14, nod:.011, gaze:.121,
    front:-.103, back:.68, flex:1.615, open:.118, lead:.052, roll:5, drag:.051
  }],
  [models.vlad, { // Размашистый бег. Плечи идут за локтями, пятка высоко.
    tempo:11, stride:418, land:96, release:.656, toe:.79, heel:216, rise:.213,
    drop:24, bounce:23, low:.285, lean:.124, nod:.036, gaze:.143,
    front:-.32, back:1.183, flex:1.424, open:.24, lead:.021, roll:15, drag:.123
  }],
  [models.ivan, { // Частый низкий шаг. Не раскачиваем голову вместе с плечами.
    tempo:8, stride:274, land:57, release:.659, toe:.509, heel:147, rise:.112,
    drop:22, bounce:11, low:.316, lean:.157, nod:.019, gaze:.136,
    front:-.238, back:.916, flex:1.275, open:.12, lead:.088, roll:9, drag:.068
  }]
]);
function stride(m,run) { return run ? (m===models.emil ? drive.stride : runs.get(m).stride) : m.step; }
function runTempo(m) { return m===models.emil ? 10 : runs.get(m).tempo; }

// Положение и касательная на концах каждого интервала. Вынос колена и возврат
// стопы под таз занимают разное время. Отдельно задан разворот кроссовка.
function sampleCurve(t,points){
  let i=1;
  while(i<points.length-1 && t>points[i][0])i++;
  const [a,x,v]=points[i-1],[b,y,w]=points[i], d=b-a, p=clamp((t-a)/d), q=1-p;
  return x*q*q*(1+2*p)+y*p*p*(1+2*q)+d*p*q*(v*q-w*p);
}

function plantedStride(m,p) {
  const x=drive.stride*(p-drive.strike);
  const a=sampleCurve(p,[[0,.13,-1.7],[.14,0,0],[.32,0,0],[.49,-.259,-2.62],[.68,-.86,-3.22]]);
  return shoeAt(x,0,a,m,true);
}

function runnerFoot(m,p,hipX) {
  const push=drive.release;
  if(p<=push){
    const support=plantedStride(m,p);
    return shoeAt(hipX+support.x,0,support.angle,m,true);
  }
  // Пятка поднимается к ягодице, колено выходит вперёд, затем голень
  // раскрывается. До касания земли стопа уже движется назад относительно таза.
  const a=plantedStride(m,push).ankle, b=plantedStride(m,0).ankle;
  const x=sampleCurve(p,[[push,a[0],196],[.88,218,0],[1.13,158,-367],[1.39,58,-468],
    [1.59,-51,-571],[1.82,-143,0],[2,b[0],426]]);
  const y=sampleCurve(p,[[push,a[1],-83],[.86,-182,-601],[1.075,-250,0],[1.29,-226,192],
    [1.53,-167,245],[1.78,-103,280],[1.94,-61,241],[2,b[1],60]]);
  const angle=sampleCurve(p,[[push,-.86,-3.22],[.96,-1.37,0],[1.22,-1.14,1.48],
    [1.50,-.63,2.38],[1.85,.222,0],[2,.13,-1.7]]);
  return airborne(m,hipX+x,y,angle);
}

function airborne(m,x,y,angle){
  const base=add([x,y],turn([0,44],angle));
  const pivot=(angle>0?39:-85)*m.shoeW/145;
  const lift= -base[1]-pivot*Math.sin(angle);
  return shoeAt(base[0]+pivot*(Math.cos(angle)-1),lift,angle,m,false);
}

function chasePose(u){
  const m=models.emil, L=m.ground-m.waist[1]-42;
  const x= -drive.stride*u, t=mod(u);
  const y=-380+24*Math.cos(tau*(t-.285));
  const hip=[x,y];
  const sway=-.293-.027*Math.cos(tau*(t-.39));
  // Плечи идут навстречу коленям. Сгиб локтя отстаёт от маха плеча.
  // Взгляд удерживается на цели, пока корпус принимает вес.
  const head=.147+.021*Math.cos(tau*(t-.46));
  const joints=[false,true].map(near=>{
    const f=runnerFoot(m,mod(u+(near?0:1),2),x);
    const leg=knee(hip,f.ankle,L);
    const beat=Math.PI*(u+.073)+(near?0:Math.PI);
    const swing=Math.cos(beat);
    const root=[(near?23:-16)+12*swing,-231-6*Math.cos(beat-.4)];
    const shoulder=add(hip,turn(root,sway));
    const armAngle=.302+.757*swing;
    const bend=1.555-.177*Math.cos(beat-.46);
    const elbow=bone(shoulder,m.hand[0],armAngle);
    const wrist=bone(elbow,m.hand[1],armAngle-bend);
    const handAngle=bend-armAngle-.068+.067*Math.sin(beat);
    return {near,shoulder,elbow,wrist,leg,f,handAngle};
  });
  return {id:'emil',m,u,x,y,hip,joints,sway,head,run:true,L};
}

// Старт из стойки. В конце мировая система уже совпадает с chasePose(0).
// Первый кроссовок уходит с места, второй отталкивается там, где он стоял.
function launch(t) {
  const u=(t-45)/10;
  if (t>=45)return chasePose(u);
  const m=models.emil, L=m.ground-m.waist[1]-42;
  const start=drive.stride*(1-drive.strike)+stance;
  const go=35+drive.release*10;
  const x=t>=go ? -drive.stride*u : start+sampleCurve(t,[
    [0,0,0],[17,0,0],[28,14,0],[33,-15,-9],[37,-72,-23],[go,-start-drive.stride*(go-45)/10,-drive.stride/10]]);
  const run=chasePose(u);
  const spring=smooth((t-36)/6);
  const gather=smooth((t-18)/13), wind=smooth((t-20)/16);
  const y=(-411+67*gather)*(1-spring)+run.y*spring;
  const hip=[x,y];
  const lean=smooth((t-33)/12);
  const sway=-.462*wind*(1-lean)+run.sway*lean;
  const head=(.108*smooth((t-9)/8)+.145*wind)*(1-lean)+run.head*lean;
  const roll=plantedStride(m,clamp((t-35)/10)).angle;
  const joints=[false,true].map((near,i)=>{
    const aim=run.joints[i];
    let f;
    if(t>=go)f=aim.f;
    else if(!near)f=shoeAt(start-stance,0,t>=38?roll:0,m,true);
    else if(t<=30)f=shoeAt(start,0,-.52*smooth((t-26)/4),m,true);
    else {
      const follow=smooth((t-38)/3.8);
      const mix=(v,w)=>v+(w-v)*follow;
      const origin=shoeAt(start,0,-.52,m,false).ankle;
      const ax=sampleCurve(t,[[30,origin[0]-start,0],[34,-47,-4],[36,-61,-13],[38,-109,-37],[41.8,-361,-91]]);
      const ay=sampleCurve(t,[[30,origin[1],0],[33,-121,-21],[36.8,-176,0],[41.8,-125,23]]);
      const angle=mix(sampleCurve(t,[[30,-.52,0],[34,-.88,0],[38,-.55,.14],[41.8,-.028,.11]]),aim.f.angle);
      f=airborne(m,mix(start+ax,aim.f.ankle[0]),mix(ay,aim.f.ankle[1]),angle);
    }
    const leg=knee(hip,f.ankle,L);
    const lift=smooth((t-32)/11);
    const loc=add([near?23:-22,-233],mul(diff(turn(diff(aim.shoulder,run.hip),-run.sway),[near?23:-22,-233]),lift));
    const shoulder=add(hip,turn(loc,sway));
    const angle=(a,b)=>Math.atan2(b[0]-a[0],b[1]-a[1]);
    const up=angle(aim.shoulder,aim.elbow);
    const fore=angle(aim.elbow,aim.wrist);
    const reach=smooth((t-37)/7);
    const a=(.092+(near?.93:-.232)*gather)*(1-reach)+reach*up;
    const b=(-.128-(near?.061:1.75)*gather)*(1-reach)+reach*fore;
    const elbow=bone(shoulder,m.hand[0],a),wrist=bone(elbow,m.hand[1],b);
    const handAngle=-b+(aim.handAngle+fore)*reach;
    return {near,shoulder,elbow,wrist,leg,f,handAngle};
  });
  return {id:'emil',m,u,x,y,hip,joints,sway,head,run:t>=25,launch:t,L};
}

// Пока стопа на полу, её горизонтальная координата в мире неизменна.
// До отрыва пятки точка вращения у пятки, после — у носка.
function runningFoot(m,r,p,hipX) {
  const {stride:s,land,release:end,toe,heel,rise}=r;
  const roll=-2*toe/(end-.24);
  const settle=-2*rise/.16;
  const step=p=>s*p-land;
  if(p<=end) {
    const angle=sampleCurve(p,[[0,rise,settle],[.16,0,0],[.315,0,0],[end,-toe,roll]]);
    return shoeAt(hipX+step(p),0,angle,m,true);
  }

  // Продолжаем скорость лодыжки при отрыве и заранее отводим стопу назад
  // перед касанием. Размер обуви учитывается в обеих граничных скоростях.
  const leaving=shoeAt(step(end),0,-toe,m,true);
  const landing=shoeAt(-land,0,rise,m,true);
  const [ax,ay]=leaving.ankle, [bx,by]=landing.ankle;
  const speed=(f,spin)=>{
    const [x,y]=diff(f.ankle,f.point);
    return [s-spin*y,spin*x];
  };
  const [vx,vy]=speed(leaving,roll),[wx,wy]=speed(landing,settle);
  const rear=ax+vx*.103+s*.047, forward=bx-wx*.09;
  const x=sampleCurve(p,[[end,ax,vx],[end+.206,rear,0],
    [1.36,rear*.69+forward*.31,(forward-rear)*1.65],[1.82,forward,0],[2,bx,wx]]);
  const y=sampleCurve(p,[[end,ay,vy],[1.096,-heel,0],
    [1.5,-heel*.67-10,heel*.92],[1.842,by-34,238],[2,by,wy]]);
  const angle=sampleCurve(p,[[end,-toe,roll],[.962,-toe*1.55,0],
    [1.52,-toe*.61,toe*2.7],[1.836,rise+.079,0],[2,rise,settle]]);
  return airborne(m,hipX+x,y,angle);
}

function runningPose(id,u) {
  const m=models[id],r=runs.get(m),L=m.ground-m.waist[1]-42;
  const x=-r.stride*u, t=mod(u), down=tau*(t-r.low);
  const y=-L-44+r.drop+r.bounce*Math.cos(down);
  const hip=[x,y],sway=-r.lean-r.nod*Math.cos(down-.52);
  // Подбородок чуть запаздывает за плечами. Центр поворота — у основания головы.
  const head=r.gaze+r.nod*.83*Math.cos(down-.84);
  const joints=[false,true].map(near=>{
    const f=runningFoot(m,r,mod(u+(near?0:1),2),x);
    const leg=knee(hip,f.ankle,L);
    const beat=Math.PI*(u+r.lead)+(near?0:Math.PI);
    const pump=Math.cos(beat);
    const root=diff(m.shoulder,m.waist);
    root[0]+=r.roll*pump-(near?0:45);
    root[1]-=.45*r.roll*Math.cos(beat-.4);
    const shoulder=add(hip,turn(root,sway));
    const a=r.front+(r.back-r.front)*(.5+.5*pump);
    const b=a-r.flex+r.open*Math.cos(beat-.5);
    const elbow=bone(shoulder,m.hand[0],a),wrist=bone(elbow,m.hand[1],b);
    const handAngle=-b-r.drag*(1+Math.sin(beat));
    return {near,shoulder,elbow,wrist,leg,f,handAngle};
  });
  return {id,m,u,x,y,hip,joints,sway,head,run:true,L};
}

function sample(id,u,mode='walk') {
  if(id==='emil'&&mode==='launch')return launch(u);
  if(mode==='run')return id==='emil'?chasePose(u):runningPose(id,u);
  const m=models[id], travel=mode==='travel';
  const base=m.ground-m.waist[1], L=base-42;
  const beats=travel?Math.min(smooth((u+1)*1.24),smooth((4-u)*1.24)):1;
  let x=-m.step*u;
  if(travel && u<0)x=.5*m.step*(1-clamp(u+1)**2)+stance*(1-smooth(u+1));
  if(travel && u>3)x=-m.step*(3.5-clamp(4-u)**2*.5)+stance*smooth(u-3);
  const feet=[false,true].map(near=>walkingFoot(m,u,near,mode,x));
  const curve=Math.sin(tau*u);
  let y=-base+beats*(12+12*curve);
  for(const f of feet) {
    const reach=L-1;
    y=Math.max(y,f.ankle[1]-Math.sqrt(Math.max(0,reach**2-(f.ankle[0]-x)**2)));
  }
  const hip=[x,y];
  const sway=beats*m.tilt+beats*.012*Math.cos(tau*(u-.35));
  const joints=feet.map((f,i)=>{
    const leg=knee(hip,f.ankle,L);
    const near=!!i, signal=Math.cos(Math.PI*(u-.055))*(near?1:-1);
    const shoulder=add(hip,turn([m.shoulder[0]-m.waist[0]-(near?0:45),m.shoulder[1]-m.waist[1]],sway));
    const armAngle=.092+m.pump*signal*beats;
    const bend=.22+.116*(1-signal)*beats;
    const elbow=bone(shoulder,m.hand[0],armAngle);
    const wrist=bone(elbow,m.hand[1],armAngle-bend);
    return {near,shoulder,elbow,wrist,leg,f,handAngle:-(armAngle-bend)*.84+.07};
  });
  return {id,m,u,x,y,hip,joints,sway,run:false,L,...(id==='emil'&&travel?{travel}:null)};
}


// Посадка и присед. Сохраняем контакт обеих стоп, угол корпуса и работу рук
// задаём отдельно от высоты таза. t идёт от 0 (стойка) до 1 (нижняя поза).
function seatHeight(id) {
  const m=models[id];
  return Math.round(44+(m.ground-m.waist[1]-42)*.5-Math.min(m.leg+13,73)+2);
}
function lower(id,t,kind='sit',at=0) {
  const m=models[id],isChair=kind==='sit',L=m.ground-m.waist[1]-42;
  const f=smooth((t-.05)/(isChair?.74:.92));
  const lean=smooth(t/.6);
  const relief=smooth((t-.69)/.31);
  const sway=isChair?-.405*lean+.35*relief:-.392*lean+.192*relief;
  const base=m.ground-m.waist[1],low=isChair?44+L*.5:({ilya:131,andrey:135,emil:143,timur:137,ivan:131,vlad:134}[id]);
  const y=-base+f*(base-low);
  const x=at+L*(isChair?.50:.295)*f;
  const hip=[x,y];
  const joints=[false,true].map((near,i)=>{
    const f=shoeAt(at+(near?0:-stance),0,0,m,true);
    const leg=knee(hip,f.ankle,L);
    const shoulder=add(hip,turn([m.shoulder[0]-m.waist[0]-(near?0:45),m.shoulder[1]-m.waist[1]],sway));
    const [upper,lower]=m.hand;
    const hanging=bone(bone(shoulder,upper,.092),lower,-.128);
    const ahead=add(shoulder,[-(upper+lower)*.766,(upper+lower)*.56]);
    const goal=isChair?[leg[0]+(near?69:40),leg[1]-m.leg-20]:[leg[0]-(near?29:59),leg[1]-m.leg-18];
    // Дальняя ладонь видна у края колена, ближняя лежит на бедре.
    if(Hands.enabled(id)){
      if(isChair&&!near)goal[0]-=21;
      if(!isChair){
        goal[0]=leg[0]-(near?25:80);
        goal[1]=leg[1]-(near?36:20);
      }
    }
    const anticipate=(isChair?.33:.94)*smooth(t/.48);
    const rest=smooth((t-(isChair?.32:.48))/(isChair?.48:.50));
    const guide=add(mul(hanging,1-anticipate),mul(ahead,anticipate));
    if(id==='emil'&&isChair)guide[1]-=42*smooth(t/.36);
    const delta=diff(add(mul(guide,1-rest),mul(goal,rest)),shoulder);
    const aim=unit(delta);
    const reach=clamp(len(delta),upper+lower-1.25);
    const wedge=(upper**2-lower**2+reach**2)/(2*reach);
    const jointOffset=Math.sqrt(Math.max(0,upper**2-wedge**2));
    const elbow=add(shoulder,add(mul(aim,wedge),mul(perp(aim),-jointOffset)));
    const wrist=add(shoulder,mul(aim,reach));
    // В стойке сохраняем угол кисти последнего шага, без округления.
    const restAngle=id==='emil'?(.22-.092)*.84+.07:.178;
    let handAngle=restAngle+anticipate*(isChair?.5:.84)+rest*(isChair?.80:-.67);
    if(Hands.enabled(id)&&!isChair){
      // В приседе ладонь свешивается с колена вслед за предплечьем.
      const fore=Math.atan2(elbow[0]-wrist[0],wrist[1]-elbow[1]);
      const touch=smooth((t-.52)/.36);
      handAngle+=touch*(fore-.54-handAngle);
    }
    return {near,shoulder,elbow,wrist,leg,f,handAngle};
  });
  return {id,m,u:t,x,y,hip,joints,sway,run:false,L,bend:kind};
}

// Общая кисть для контуров и плоских заливок.
function path(g,d,color,stroke=ink,w=3) {
  const shape=typeof d==='string'?new Path2D(d):d;
  if(color){g.fillStyle=color;g.fill(shape)}
  if(stroke){g.strokeStyle=stroke;g.lineWidth=w;g.stroke(shape)}
}
function line(g,points,color,w) {
  g.strokeStyle=color; g.lineWidth=w; g.beginPath();
  points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));
  g.stroke();
}
function oval(g,p,x,y,color,stroke=null,w=2.6) {
  g.beginPath();g.ellipse(...p,x,y,0,0,tau);
  if(color){g.fillStyle=color;g.fill()}
  if(stroke){g.lineWidth=w;g.strokeStyle=stroke;g.stroke()}
}
function rounded(g,x,y,w,h,r,color,stroke=ink,size=2.5) {
  const q=new Path2D();q.roundRect(x,y,w,h,r);path(g,q,color,stroke,size);
}
// Лицо берётся целиком с листа. Поворот относительно шеи не смещает
// капюшон, воротник или принт. Верхние две точки шеи следуют за головой.
const necks={
  ilya:{pivot:[110,231],top:[[80,246],[139,214]],base:[[83,277],[139,258]],
    chin:'V219 H139 L120 196 L113 222 Q104 242 81 254 H78 V268 H0Z',
    collar:'M0 271 H81 Q112 257 141 254 H225'},
  andrey:{pivot:[113,243],top:[[86,261],[146,236]],base:[[91,289],[146,254]],
    chin:'V239 H145 L135 214 L110 242 Q101 256 85 265 H81 V282 H0Z',
    collar:'M0 278 H86 L91 283 Q110 259 146 250 H225'},
  timur:{pivot:[109,222],top:[[76,242],[144,210]],base:[[81,263],[145,235]],
    chin:'V217 H144 L127 204 L111 212 Q103 234 75 247 H73 V255 H0Z',
    collar:'M0 260 H77 Q107 238 147 231 H225'},
  vlad:{pivot:[114,222],top:[[78,239],[157,205]],base:[[82,259],[155,235]],
    chin:'V209 H156 L130 187 L114 224 Q102 235 78 244 H76 V251 H0Z',
    collar:'M0 256 H81 Q110 238 155 231 H225'},
  // У Ивана подбородок лежит на самом вороте футболки.
  ivan:{pivot:[146,319],chin:'V324 H201 C171 307 129 341 87 335 H0Z',
    collar:'M0 349 Q143 336 210 345 H305'}
};
function profileInMotion(g,im,id,m,head){
  const n=necks[id], pivot=n.pivot;
  if(n.top){
    const [a,b]=n.top.map(p=>add(pivot,turn(diff(p,pivot),head)));
    const [left,right]=n.base;
    path(g,'M'+left.join(' ')+' L'+a.join(' ')+' L'+add(pivot,[-17,-57]).join(' ')+' L'+add(pivot,[22,-57]).join(' ')+
      ' L'+b.join(' ')+' L'+right.join(' ')+' L'+add(left,[8,7]).join(' ')+'Z',m.warm,ink,2.7);
    path(g,'M'+a.join(' ')+' l2 11 q18 -10 28 -33 Z','rgba(96,44,32,.19)',null);
  }else{
    path(g,'M78 358 Q111 288 136 291 Q200 287 210 345',m.cloth,ink,2.8);
  }
  g.save();
  g.clip(m.shape);
  g.clip(new Path2D(n.collar+' V600 H0Z'));
  g.drawImage(im,-m.crop,0);
  g.restore();
  g.translate(...pivot);g.rotate(head);g.translate(-pivot[0],-pivot[1]);
  g.clip(m.shape);
  g.clip(new Path2D('M0 0 H320 '+n.chin));
  g.drawImage(im,-m.crop,0);
}

function profile(g,im,id,m,head=0,moving=false) {
  g.save();
  // Граница рукава, линия живота и низ одежды остаются за плечом.
  const d={
    ilya:'M33 377 L88 365 L91 287 L160 287 Q173 314 168 351 Q158 448 169 516 Q172 533 168 535 Q106 550 30 538 Q24 447 33 377Z',
    andrey:'M43 395 L96 388 L99 282 L154 299 Q180 320 173 398 C171 462 196 510 176 522 L177 537 Q174 553 48 544 Q41 543 44 522 C31 511 40 463 42 451 Q40 424 43 395Z',
    timur:'M33 412 L70 407 L72 304 L166 304 Q180 318 174 386 Q164 428 174 470 Q177 493 166 502 L166 521 Q157 533 40 525 Q34 522 35 503 Q20 495 29 465 Q31 436 33 412Z',
    vlad:'M10 450 L74 449 L76 290 L179 289 Q193 318 186 365 Q179 416 182 452 C187 491 173 504 147 505 L96 506 L38 545 Q7 484 10 450Z',
    emil:'M44 325 L82 323 L83 236 L158 236 Q191 288 168 346 C155 423 185 452 168 464 L170 487 Q125 497 50 494 L49 467 Q40 465 45 410 Q47 370 43 357 Q42 339 44 325Z',
    ivan:'M60 425 L130 421 L131 328 L201 327 Q226 363 216 418 Q213 503 219 556 Q220 568 214 568 Q123 577 53 566 Q47 488 60 425Z'
  }[id];
  // Запас ткани под подвижным плечом и под нижним краем рубашки.
  if(head&&id==='andrey')oval(g,[164,308],9,10,m.cloth);
  if(head&&id==='vlad')oval(g,[161,503],11,10,'#282125');
  if(id==='vlad'){
    path(g,'M21 474 L167 452 L173 499 Q114 529 29 529 Z',m.warm);
    path(g,'M27 500 L174 480 L175 505 L28 533 Z','#282125');
  }
  const suit=id==='emil'&&moving;
  path(g,d,suit?EmilSuit.shade(g,[0,235],[0,485],'#252944','#232740','#21243d'):m.cloth);
  g.save();
  g.clip(new Path2D(d));
  path(g,id==='vlad'?'M167 331 Q150 475 128 527 L205 532 L216 340Z':'M162 307 Q137 493 100 489 L84 561 L225 593 L229 314Z','rgba(32,16,19,.061)',null);
  g.restore();
  if(id==='andrey'){
    path(g,'M42 451 L76 453 Q77 486 94 504 L95 524 M43 522 Q108 530 176 522',null,ink,2.4);
  }else if(id==='timur'){
    path(g,'M35 502 Q102 512 166 502 M77 462 Q96 485 126 486',null,'#755c4c',2.2);
  }else if(id==='vlad'){
    oval(g,[18,465],3,5,'#898e94',ink,1.8);
    path(g,'M58 389 Q72 388 89 396 M70 520 Q89 509 106 504',null,'#5b6165',2);
  }else if(suit){
    path(g,'M49 464 Q85 471 168 461 Q172 470 170 488 Q124 499 51 494 Q48 486 49 464Z','#21253e',ink,2.5);
    path(g,'M51 324 C56 372 49 435 53 464 Q52 480 54 493',null,'#0b111c',2.4);
    path(g,'M46 323 C51 378 45 434 48 463',null,'#c6c7cf',2.6);
    EmilSuit.fold(g,[165,440],[149,453],[113,458],1.2);
    EmilSuit.fold(g,[149,447],[158,434],[162,411]);
    EmilSuit.fold(g,[65,437],[72,421],[65,404],.85);
  }else if(id==='emil'){
    path(g,'M51 326 Q56 431 52 467 M48 466 Q90 473 168 463',null,'#0b111c',2.5);
    path(g,'M46 328 Q52 412 48 464',null,'#c6c7cf',2.3);
  }else if(id==='ivan'){
    path(g,'M76 550 Q93 545 118 551',null,'#54799a',2);
  }
  // Передняя часть воротника, голова и принт берутся в исходном масштабе.
  if(head && id!=='emil'){
    profileInMotion(g,im,id,m,head);
    g.restore();return;
  }
  if(head && id==='emil'){
    // Нижний край подбородка и стойка куртки перекрывают основание шеи.
    // Место стыка остаётся в воротнике даже при наклоне на старте.
    const [nx,ny]=add([112,204],turn([34,-20],head));
    path(g,`M76 190 L130 165 L${nx} ${ny} Q${nx-1} 202 149 217 L82 244 L72 200Z`,m.warm,ink,2.7);
    g.save();
    g.translate(112,204);g.rotate(head);g.translate(-112,-204);
    g.clip(m.shape);
    g.clip(new Path2D('M0 0 H204 V185 L136 186 118 201 78 219 67 229 H0Z'));
    g.drawImage(im,-m.crop,0);
    g.restore();
    g.clip(new Path2D('M0 278 L60 253 69 234 Q102 214 149 210 L202 211 202 235 146 236 Q122 238 96 250 L93 327 H0Z'));
  }
  g.clip(m.shape);
  g.drawImage(im,-m.crop,0);
  g.restore();
}

// Две конические части с общей округлой областью сустава.
function taper(g,a,b,ra,rb,color,roundA=true,roundB=true) {
  const n=perp(unit(diff(b,a)));
  const v=mul(n,ra),w=mul(n,rb);
  g.fillStyle=color;
  g.beginPath();g.moveTo(...add(a,v));g.lineTo(...add(b,w));
  g.lineTo(...diff(b,w));g.lineTo(...diff(a,v));g.closePath();g.fill();
  if(roundA)oval(g,a,ra,ra,color);
  if(roundB)oval(g,b,rb,rb,color);
}
function sleeve(g,a,b,c,r,s,t,color) {
  for(const z of [3.15,0]){
    const fill=z?ink:color;
    taper(g,a,b,r+z,s+z,fill);
    taper(g,b,c,s+z,t+z,fill,true,false);
  }
}
function stripe(g,a,b,c,r,stripeWidth) {
  const n=unit(perp(diff(b,a))),last=unit(perp(diff(c,b))),bend=unit(add(n,last));
  [-r,0,r].forEach(k=>{
    const p=add(a,mul(n,k)),q=add(b,mul(bend,k)),s=add(c,mul(last,k));
    const at=new Path2D();at.moveTo(...p);
    at.lineTo(...add(mul(p,.2),mul(q,.8)));at.quadraticCurveTo(...q,...add(mul(q,.8),mul(s,.2)));
    at.lineTo(...s);path(g,at,null,'#ff7b12',stripeWidth);
  });
}

function shoe(g,id,m,foot,near){
  g.save();g.translate(...foot.base);g.rotate(foot.angle);g.scale(m.shoeW/145,1);
  const c=near?m.shoe:shade(m.shoe,.82),sole=near?m.sole:shade(m.sole,.82);
  if(id==='emil'){
    path(g,'M-96 -19 Q-96 -39 -72 -39 Q-43 -43 -32 -66 Q-22 -83 -10 -72 Q16 -48 32 -63 Q46 -60 46 -20 Q53 -4 42 -2 L10 -1 Q0 -11 -17 -4 Q-25 0 -43 0 L-80 0 Q-98 -2 -96 -19Z',c);
    path(g,'M-96 -23 Q-79 -12 -51 -13 C-16 -12 -14 -28 6 -23 Q34 -17 46 -24 Q53 -4 42 -2 L10 -1 Q0 -11 -17 -4 Q-25 0 -43 0 L-80 0 Q-98 -3 -96 -23Z',sole,ink,2.6);
    path(g,'M24 -55 Q3 -54 -14 -22 L8 -26 Q8 -37 39 -44',null,'#162a4a',2);
    for(let i=0;i<4;i++)line(g,[[-53+i*6,-44-i*5],[-40+i*6,-37-i*4]],'#152b4e',3.3);
  }else{
    path(g,'M-95 -16 Q-96 -33 -73 -37 Q-54 -39 -34 -53 Q-21 -63 -7 -53 Q18 -46 41 -52 L47 -18 Q51 -1 36 0 H-78 Q-96 0 -95 -16 Z',c);
    const lineColor=id==='ilya'?'#271e19':'#66646a';
    path(g,'M-94 -21 Q-88 -12 -65 -13 Q-15 -11 46 -18 L47 -8 Q47 -1 37 0 H-78 Q-97 0 -94 -21Z',sole,ink,2.4);
    path(g,'M-62 -40 L-50 -31 Q-39 -37 -21 -52 M14 -15 Q16 -30 37 -40',null,lineColor,1.8);
    if(id==='vlad'||id==='andrey'||id==='timur') {
      for(let i=0;i<3;i++)path(g,'M'+(-59+i*8)+' '+(-40-i*4)+' q9 0 15 7',null,lineColor,2.7);
    }
    if(id==='ivan'||id==='vlad')path(g,'M-80 -35 Q-66 -20 -46 -22 Q-28 -27 -22 -12',null,lineColor,1.8);
  }
  g.restore();
}

function leg(g,s,j) {
  const {id,m,hip}=s,{f,leg:k,near}=j;
  if(EmilSuit.active(s)){
    EmilSuit.trainer(g,f,true,!near,k);
    EmilSuit.leg(g,hip,j,'profile',(x,y)=>add(hip,turn(diff([x,y],m.waist),s.sway)));
    return;
  }
  const r=m.leg, color=near?m.pant:shade(m.pant,.77);
  const a=f.ankle,dir=unit(diff(a,k)),normal=perp(dir);
  const legAngle=-Math.atan2(dir[0],dir[1]);
  const cuffAngle=legAngle*.56+f.angle*.44;
  const hem=add(a,turn([0,id==='ivan'?-1:4],cuffAngle));
  shoe(g,id,m,f,near);
  // Низ брюк перекрывает задник обуви. Дальняя нога проходит за ближней.
  const thighR=Math.min(r+13,73),kneeR=r*.96;
  sleeve(g,hip,k,add(a,mul(dir,-19)),thighR,kneeR,r*.9,color);
  const corner=sign=>add(diff(a,mul(dir,37)),mul(normal,r*.925*sign));
  g.save();g.translate(...hem);g.rotate(cuffAngle);g.scale(r/46,1);
  const local=(sign)=>{
    const [x,y]=turn(diff(corner(sign),hem),-cuffAngle);
    return [x*46/r,y].join(' ');
  };
  path(g,'M'+local(1)+' Q-44 -29 -41 -26 Q-46 -21 -43 -14 Q-47 -4 -43 2 Q-15 -6 15 2 Q38 8 44 3 Q46 -8 42 -16 Q46 -23 43 -25 L'+local(-1),color,ink,2.75);
  path(g,'M-24 -42 Q-11 -29 17 -24 M-33 -22 Q-26 -21 -5 -14',null,'rgba(12,9,13,.68)',2);
  if(id==='emil')path(g,'M-45 -15 L44 -15 M-43 2 Q0 6 43 3',null,ink,2.6);
  g.restore();
  if(id==='emil'&&near)stripe(g,add(hip,[0,-6]),k,add(hem,mul(dir,-17)),11,7);
  const fold=add(k,mul(normal,-r*.65));
  path(g,'M'+fold.join(' ')+' q-12 8 -21 7',null,'rgba(19,12,16,.47)',1.9);
}

function accessory(g,id,near) {
  if(id==='ivan'){
    if(!near)for(let k=-2;k<3;k++){
      oval(g,[k*9,2-Math.abs(k)*1.5],6.5,4,'#714532','#3f2a22',5.9);
      oval(g,[k*9,2-Math.abs(k)*1.5],6.5,4,null,'#eee8df',3.3);
    }
    return;
  }
  if(!near)return;
  rounded(g,-24,-9,48,18,4,id==='timur'?'#724631':'#2a2525');
  if(id==='vlad'){
    rounded(g,-16,-15,32,30,6,'#2a292c');
    rounded(g,-11,-10,22,20,3,'#778863',ink,1.9);
  }else{
    oval(g,[0,0],15,15,id==='ilya'?'#252423':'#e6e2de',ink,2.4);
    oval(g,[0,0],12,12,id==='ilya'?'#373333':'#f9f8f6','#5b5652',1.7);
    if(id!=='ilya')line(g,[[1,-7],[-2,2],[5,4]],'#382e28',2);
  }
}
function hand(g,id,m,j,run,flex) {
  g.save();g.translate(...j.wrist);g.rotate(j.handAngle);
  const c=j.near?m.warm:shade(m.warm,.89);
  const scale=id==='ivan'?1.1:id==='timur'?.94:1;
  g.scale(scale,scale);
  if(run && (id==='ilya'||id==='vlad'||id==='timur')){
    // У Ильи чуть свисают пальцы, у Влада кисть раскрывается ребром.
    // Короткий хват Тимура остаётся мягким, без сжатого кулака.
    if(id==='ilya'){
      path(g,'M-19 -15 Q-20 1 -29 18 C-33 25 -37 39 -30 42 Q-31 60 -24 69 Q-18 77 -11 73 Q-2 82 6 76 Q14 79 19 70 Q23 60 18 42 Q24 19 19 -15',c);
      path(g,'M-30 42 Q-21 44 -16 26 M-11 73 Q-20 62 -16 47 M6 76 Q-3 60 0 46',null,ink,2.4);
    }else if(id==='vlad'){
      path(g,'M-19 -16 Q-18 1 -28 15 Q-37 23 -38 33 Q-38 42 -29 40 Q-29 70 -19 78 Q-13 82 -8 78 Q0 87 8 81 Q22 86 23 68 L22 25 Q21 6 19 -16',c);
      path(g,'M-29 40 Q-23 37 -17 23 M-8 78 Q-15 60 -12 47 M8 81 Q3 69 5 49',null,ink,2.5);
    }else{
      path(g,'M-19 -15 Q-20 4 -29 14 Q-45 30 -34 40 Q-34 54 -21 60 Q-15 69 -5 66 Q8 73 16 62 Q23 54 21 41 L19 -15',c);
      path(g,'M-34 40 Q-18 32 -15 20 M-21 60 L-10 45 M-5 66 L5 49',null,ink,2.5);
    }
  }else if(run){
    path(g,'M-19 -15 Q-22 8 -32 18 Q-45 33 -37 41 Q-36 54 -25 55 Q-19 64 -9 61 Q-2 68 10 60 Q22 55 21 41 L19 -15',c);
    path(g,'M-36 42 Q-25 34 -15 29 Q-9 24 -14 14 M-25 55 L-8 43 M-9 61 L5 50',null,ink,2.5);
  }else{
    path(g,'M-20 -19 Q-18 -1 -26 15 C-36 33 -34 59 -25 76 Q-18 87 -9 81 Q1 92 10 84 L13 78 Q23 80 22 69 Q14 53 21 34 Q26 16 21 1 L20 -19',c);
    path(g,'M-9 81 Q-21 62 -17 47 M13 78 Q-5 65 -1 46',null,ink,2.5);
  }
  if(flex){
    g.save();g.globalAlpha*=flex;
    // Гибкое запястье закрывает торец предплечья при опоре на колено.
    oval(g,[0,-6],21,18,c,ink,2.4);
    oval(g,[0,-3],19.5,20,c);
    if(!['ilya','ivan','vlad'].includes(id)){
      const d=unit(diff(j.wrist,j.elbow));
      g.save();g.rotate(-j.handAngle-Math.atan2(d[0],d[1]));
      rounded(g,-24,-27,48,20,5,j.near?m.cloth:shade(m.cloth,.84),ink,2.3);
      g.restore();
    }
    g.restore();
  }
  accessory(g,id,j.near);g.restore();
}
// Рукав Эмиля в профиль. Силуэт и полосы начинаются у стойки куртки.
// Положение шеи задаёт корпус, ниже шва рисунок идёт за движением руки.
function emilSleeve(g,s,a,b,c,r,color){
  const u=unit(diff(b,a)),d=unit(diff(c,b)),n=perp(u),v=perp(d);
  const local=(x,y)=>add(s.hip,turn(diff([x,y],s.m.waist),s.sway));
  const top=add(a,mul(u,31));
  sleeve(g,top,b,add(c,mul(d,-12)),r+1,r-2,24,color);
  const near=add(top,mul(n,r+1.6)),far=add(top,mul(n,-r-1.6));
  const rim=local(157,236),seam=local(97,249);
  const p=new Path2D();
  p.moveTo(...near);
  p.bezierCurveTo(...add(near,mul(u,-28)),...local(91,269),...seam);
  p.quadraticCurveTo(...local(127,237),...rim);
  p.bezierCurveTo(...local(166,246),...add(far,mul(u,-25)),...far);
  path(g,p,color,ink,2.95);
  for(const i of [-1,0,1]){
    const x=10.8*i,along=add(top,mul(n,x));
    const centre=add(b,mul(unit(add(n,v)),x)),bottom=add(add(c,mul(d,-23)),mul(v,x));
    const stripe=new Path2D();
    stripe.moveTo(...local(128-x,244+x*.22));
    stripe.bezierCurveTo(...local(133-x,255+x*.22),...add(along,mul(u,-25)),...along);
    stripe.lineTo(...add(mul(along,.25),mul(centre,.75)));
    stripe.quadraticCurveTo(...centre,...add(mul(centre,.79),mul(bottom,.21)));
    stripe.lineTo(...bottom);
    path(g,stripe,null,'#ff7b12',7.1);
  }
}
function arm(g,s,j){
  const {id,m,run}=s,{shoulder:a,elbow:b,wrist:c,near}=j;
  const vec=unit(diff(c,b)),up=unit(diff(b,a)),ang=-Math.atan2(up[0],up[1]);
  const tone=near?m.warm:shade(m.warm,.89),dress=near?m.cloth:shade(m.cloth,.84);
  const shirt=['ilya','ivan','vlad'].includes(id);
  const end=add(c,mul(vec,-12)),r=m.arm;
  const palm=Hands.enabled(id)?Hands.pose(s,j):null;
  if(EmilSuit.active(s)){
    EmilSuit.sleeve(g,j,'profile',(x,y)=>add(s.hip,turn(diff([x,y],m.waist),s.sway)),palm.band);
  }else if(shirt){
    sleeve(g,add(a,mul(up,29)),b,c,r-6,r-3,id==='ivan'?23:19,tone);
    const length=m.hand[0]*(id==='ivan'?.66:.65);
    g.save();g.translate(...a);g.rotate(ang);g.scale(r/32,length/83);
    if(id==='vlad'){
      path(g,'M-34 119 Q-43 113 -38 104 L-34 80 Q-44 30 -33 -11 C-16 -46 19 -42 32 -9 Q41 17 35 71 Q41 98 33 118Z',dress);
      path(g,'M-39 99 Q-37 86 -23 86 Q0 81 36 88 Q40 92 36 100 Q43 108 36 117 Q0 110 -36 119 Q-43 114 -39 99Z',dress,ink,2.5);
      path(g,'M-38 100 Q-12 94 13 98 M-25 78 Q-12 70 17 77',null,'#627686',2);
    }else{
      path(g,'M-37 81 L-33 10 Q-29 -27 -7 -31 C22 -37 35 -7 35 21 L35 82 Q2 78 -37 83Z',dress);
    }
    g.restore();
  }else{
    if(id==='emil'&&near)emilSleeve(g,s,a,b,c,r,dress);
    else sleeve(g,a,b,end,r+1,r-2,24,dress);
    g.save();g.translate(...c);g.rotate(-Math.atan2(vec[0],vec[1]));
    path(g,'M-28 -52 Q-33 -42 -26 -35 L-25 -25 Q-25 -18 -21 -16 L23 -16 L28 -42 L28 -50',dress,ink,2.7);
    rounded(g,-24,-27,48,21,5,id==='timur'?dress:shade(dress,.91),ink,2.3);
    if(id==='emil'&&near)for(let i=-1;i<=1;i++)line(g,[[i*10.8,-53],[i*10.8,-29]],'#ff7b12',7);
    g.restore();
  }
  if(palm){
    Hands.draw(g,palm);Hands.band(g,palm);
  }else hand(g,id,m,j,run,s.bend?1:0);
}

// Проекция на неподвижный пол. Скелет можно вывести поверх чистовой модели.
function paint(g,s,im,guides=false) {
  const {id,m,joints,hip,sway}=s;
  g.save();g.lineJoin='round';g.lineCap='round';
  const overKnee=id==='emil'&&s.bend&&s.u>.38;
  if(!overKnee)arm(g,s,joints[0]);
  leg(g,s,joints[0]);leg(g,s,joints[1]);
  if(overKnee)arm(g,s,joints[0]);
  g.save();g.translate(...hip);g.rotate(sway);g.translate(-m.waist[0],-m.waist[1]);
  profile(g,im,id,m,s.head,EmilSuit.active(s));
  g.restore();
  arm(g,s,joints[1]);
  if(guides) {
    for(const j of joints) {
      const col=j.near?'#dd5718':'#007b96';
      for(const row of [[j.wrist,j.elbow,j.shoulder,hip],[hip,j.leg,j.f.ankle]]){
        line(g,row,'#fff',8);line(g,row,col,4.7);
        row.forEach(p=>oval(g,p,8,8,col,'#fff',3.5));
      }
      if(j.f.planted){
        const {toe,heel}=j.f;
        const lo=toe[1]>-1?toe[0]:heel[0]-18,hi=heel[1]>-1?heel[0]:toe[0]+18;
        line(g,[[lo,4],[hi,4]],col,9);
        oval(g,[(lo+hi)/2,21],7,7,col,'#fff',2);
      }
    }
  }
  g.restore();
}

// При дробной четверти шага выбираем реальный кадр из цикла.
// Для фазы полёта берём момент, когда виден зазор под обеими стопами.
function runKey(id,i){
  const tempo=runTempo(models[id]);
  const phase=[0,.25,.5,.80][i%4];
  return Math.floor(i/4)*tempo+Math.round(tempo*phase);
}
function keyPose(id,mode,i){
  // Для Эмиля каждый рисунок совпадает с выбранным кадром проигрывателя.
  const u=mode==='run'?runKey(id,i)/runTempo(models[id]):
    id==='emil'?Math.round(i*models[id].tempo/4)/models[id].tempo:i/4;
  return sample(id,u,mode);
}

function runPhase(id,u){
  const step=Math.floor(u), p=u-step;
  const release=id==='emil'?drive.release:runs.get(models[id]).release;
  // Метка «Полёт» активна ровно на тех кадрах, где нет опоры.
  return mod(step,2)*4+(p>release?3:p<.134?0:p<.396?1:2);
}

// Восемь опорных рисунков для печати. Этим же способом сняты walk.png и run.png.
function sheet(canvas,id,mode,img){
  if(id==='emil')return EmilSuit.sheet(canvas,mode,(g,i)=>{
    const s=keyPose(id,mode,i);
    g.translate(-s.x,0);paint(g,s,img);
  });
  const w=mode==='run'?740:556, h=992;
  canvas.width=w*4;canvas.height=h*2;
  const g=canvas.getContext('2d');g.fillStyle='white';g.fillRect(0,0,canvas.width,canvas.height);
  g.imageSmoothingQuality='high';
  for(let i=0;i<8;i++){
    const s=keyPose(id,mode,i);
    g.save();g.translate(w*(i%4+.5)-s.x,h*(i<4?0:1)+942);
    paint(g,s,img);g.restore();
  }
}
return {models,sample,paint,sheet,lower,seatHeight,shoeAt,knee,stance,stride,runTempo,runKey,keyPose,runPhase};
})();
