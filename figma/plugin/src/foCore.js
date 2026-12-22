// Эмиль · стопа. Все размеры до отражения, в системе исходной обуви.
const FO_A=[120,120],FO_PH=['Опора','Перекат','Подъём','Отрыв','Мах','Захлёст','Вынос','Касание'];
const FO_SHOES=[{id:'run',name:'Кроссовки',max:44,toe:17,roll:36,sole:0},{id:'court',name:'Кеды',max:54,toe:21,roll:43,sole:-2.2}];
const FO_V=['Спереди','Три четверти','Профиль','Сзади ¾','Сзади','Сзади ¾ · изнутри','Изнутри','Три четверти · изнутри'];
const FO_LABELS=['Голеностоп','Вся подошва','Пятка','Носок'];
function foModel(q){return FO_SHOES.find(x=>x.id===q.model)||FO_SHOES[0]}
function foConfig(raw={}){
 const m=foModel(raw),safe=(v,a,b)=>clamp2(typeof v==='number'&&isFinite(v)?v:0,a,b);
 return {model:m.id,rock:safe(raw.rock,-100,100),flex:safe(raw.flex,-18,54),tip:safe(raw.tip,-14,21),guide:!!raw.guide}
}
function foView(val){return val==='Изнутри'?'Профиль':val.replace(' · изнутри','')}
function foPair(t){return t['Ракурс']+'|'+t['Фаза']}
function foProps(key){const t=key.split('|');return {'Ракурс':t[0],'Фаза':t[1]}}
function foFields(key){const t=key.split('|');return [foView(t[0]),Math.max(0,FO_PH.indexOf(t[1]))]}
function foDeep(v){return ['Спереди','Сзади','Сверху','Снизу'].includes(v)}
function foDriven(v){return FO_V.includes(v)||['Ближе к профилю','Ближе к анфасу','Сзади сбоку','К пятке'].includes(v)}
function foBlend(a,b,f){const l=a||{},r=b||{},q=foConfig(f<.5?l:r);for(const n of ['rock','flex','tip'])q[n]=mix1(l[n]||0,r[n]||0,f);return q}
function foValues(q,key){
 const [v,i]=foFields(key),m=foModel(q),p=foDriven(v)&&i===0?q.rock:0,turn=p<0?p*.20:p*m.roll*.01;
 const flex=clamp2(q.flex+Math.max(0,turn)*.95,-18,m.max),tip=clamp2(q.tip+Math.max(0,turn-20)*.15,-14,m.toe);
 return {v,i,p,turn,flex,tip,depth:foDeep(v)}
}
// Кости. Середина подушечки, наклон дистальной части, центр пятки, основание носка, длина передней части.
const FO_AXIS={
 'Профиль':[
 [69,147,0,149,162,36,163,50],[81,162,-10,159,150,50,185,49],[96,176,-30,168,133,72,207,47],
 [111,180,-50,170,119,99,222,48],[121,180,-59,169,111,113,225,47],[135,177,-73,167,103,130,225,47],
 [67,122,27,141,176,26,121,52],[66,138,9,151,168,32,149,51]],
 'Три четверти':[
 [83,152,0,151,157,61,173,46],[94,167,-18,167,144,64,195,48],[111,180,-36,178,129,89,220,48],
 [128,182,-54,179,108,122,229,50],[137,181,-62,175,102,135,229,50],[144,179,-72,172,99,147,226,50],
 [75,120,28,137,167,44,124,44],[78,143,9,148,164,50,159,46]],
 'Сзади ¾':[
 [76,146,8,144,171,47,158,43],[85,157,-13,155,157,60,183,43],[89,170,-31,154,151,69,205,45],
 [101,177,-50,153,129,99,226,47],[108,179,-58,153,121,113,229,48],[116,180,-66,152,110,129,229,48],
 [64,119,37,129,190,33,119,39],[70,137,17,149,181,40,145,41]],
 'Ближе к профилю':[[73,151,1,152,161,54,171,48]],'Ближе к анфасу':[[96,151,-2,148,161,90,177,40]],
 'Сзади сбоку':[[69,147,5,151,168,41,160,47]],'К пятке':[[90,142,9,141,171,70,152,33]],
 'На носке':[[112,174,-7,171,129,98,197,47]],'На пятке':[[64,133,16,137,170,29,138,50]],
 'Упор · профиль':[[115,183,0,166,110,97,206,49]],
 'Упор ¾ · ближняя':[[115,183,0,168,111,95,205,51]],'Упор ¾ · дальняя':[[115,183,0,168,111,95,205,51]],
 'Спереди':[
 [127,144,0,100,158,136,176,32],[126,161,0,115,148,130,197,36],[124,176,0,118,136,123,216,40],
 [124,182,0,120,109,125,229,47],[123,181,0,120,101,124,228,47],[121,179,0,120,88,121,227,48],
 [126,120,0,122,174,132,134,25],[128,137,0,100,160,136,163,27]],
 'Сзади':[
 [142,151,0,121,169,157,164,26],[129,156,0,120,162,136,177,25],[128,174,0,121,146,131,206,32],
 [129,181,0,121,124,133,225,44],[129,181,0,121,114,133,228,47],[129,180,0,121,104,133,228,48],
 [145,143,0,121,180,159,152,24],[144,149,0,121,174,158,161,24]],
 'Сверху':[[120,171,0,120,81,120,214,43]],'Снизу':[[120,171,0,120,78,120,219,48]]
};
function foBones(v,i){
 const a=FO_AXIS[v];if(!a)throw Error('Нет ракурса стопы · '+v);
 const [x,y,t,h,k,u,w,l]=a[i]||a[0],d=foDeep(v)?[0,1]:rot2([-1,0],t);
 return {b:[x,y],d,n:mul2(left2(d),-1),heel:[h,k],toe:[u,w],l}
}
function foCut(c,a,b){return clamp2((c-a)/(b-a))}
function foSmooth(c,a,b){const u=foCut(c,a,b);return u*u*(3-2*u)}
// Две дуги постоянной кривизны. Верх и гибкая подошва проходят через одни суставы.
function foArc(x,h,rad,w){
 if(Math.abs(rad)<1e-6||x<=0)return [x,h];
 const d=rad*Math.min(1,x/w),R=w/rad,x1=Math.max(0,x-w),c=Math.cos(d),s=Math.sin(d);
 return [(R+h)*s+x1*c,(R+h)*c-R-x1*s]
}
function foLateral(o,params){
 const {v,turn,flex,tip}=params,{l,b,d,n}=o;
 const project=/Упор|На носке/.test(v)?.31:v==='Ближе к анфасу'||v==='К пятке'?.58:v==='Три четверти'||v==='Сзади ¾'?.85:1;
 const a=clamp2(l*.43,13,22),pitch=turn*project,alpha=flex*project*DEG,beta=tip*project*DEG;
 const hinge=l*.61,w=clamp2(l*.4,13,l*.46),start=hinge-w/2;
 function bend(p){
  const vec=sub2(p,b),x=dp(vec,d),h=dp(vec,n);
  if(x<=-a||(!alpha&&!beta))return p;
  const w0=/Упор|На носке/.test(v)?foSmooth(h,-51,-7):foSmooth(h,-89,-18);if(w0===0)return p;
  const h0=h>=-6?h:-6-10*(1-Math.exp((h+6)/10));
  const t=foArc(x-start,h0,beta,w),f=foArc(t[0]+start+a,t[1],alpha,a*2);
  return add2(p,add2(mul2(d,w0*(f[0]-a-x)),mul2(n,w0*(f[1]-h0))))
 }
 return p=>{const t=bend(p);return pitch?add2(FO_A,rot2(sub2(t,FO_A),-pitch)):t}
}
