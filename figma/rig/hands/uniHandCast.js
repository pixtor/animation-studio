// Особые контакты из авторских поз. Пять цепочек заданы в плоскости старого
// крепления относительно запястья. Для каждой цепочки перечислены основание,
// два сгиба и кончик. Четвёртый сустав большого пальца соответствует ногтю.
const UH_RESTS={
 mobile:[
  [-16,53,-7,61,6,63,14,60],[-17,43,-5,46,9,46,16,44],[-16,32,-4,30,9,30,16,29],[-12,21,0,17,9,16,15,14],
  [5,13,16,22,17,41,12,52]],
 text:[
  [-16,53,-7,61,6,63,14,60],[-17,43,-5,46,9,46,16,44],[-16,32,-4,30,9,30,16,29],[-12,21,0,17,9,16,15,14],
  [6,12,15,24,17,39,12,46]],
 phone:[
  [35,59,30,73,20,78,10,80],[32,50,20,60,8,64,-6,64],[30,38,16,45,0,47,-11,47],[23,21,10,26,-2,28,-11,29],
  [-8,12,-24,31,-31,47,-25,59]],
 narrow:[
  [-31,68,-36,84,-34,94,-31,98],[-31,54,-38,65,-32,78,-25,84],[-28,39,-35,54,-29,62,-21,66],[-23,23,-29,29,-26,39,-20,43],
  [18,13,33,26,38,45,36,68]],
 cup:[
  [-12,48,-3,58,11,60,24,60],[-13,39,-1,43,13,43,25,43],[-12,28,0,26,14,26,25,26],[-9,16,2,13,12,13,20,13],
  [5,16,12,43,18,61,25,72]],
 type:[
  [-11,55,-11,69,1,77,16,81],[-6,46,-7,56,4,64,22,66],[2,38,2,46,10,50,25,49],[7,24,11,31,17,33,25,33],
  [8,8,13,13,16,19,21,26]],
 quiet:[
  [6,38,9,58,12,77,14,96],[7,40,19,41,29,39,30,34],[6,30,15,31,23,26,25,22],[3,17,13,16,18,14,18,12],
  [-10,13,-13,28,-7,39,0,43]],
 cross:[
  [-10,41,0,52,13,59,23,61],[-10,32,1,40,16,45,26,50],[-6,24,3,28,16,33,27,37],[-2,11,11,16,20,20,25,24],
  [-9,12,-17,20,-18,34,-13,45]],
 fist:[
  [25,34,29,55,29,72,23,66],[8,37,8,61,11,78,12,65],[-10,37,-12,57,-12,76,-10,66],[-25,34,-33,54,-30,65,-25,57],
  [13,13,28,25,22,38,11,46]],
 tool:[
  [24,31,34,49,32,70,29,59],[7,34,13,52,14,73,11,60],[-10,35,-8,56,-8,71,-9,58],[-27,37,-29,53,-28,67,-24,55],
  [12,13,24,24,20,39,12,46]],
 pad:[
  [3,39,11,54,15,64,15,76],[-10,36,-9,48,-8,59,-8,72],[-21,33,-23,44,-24,56,-25,63],[-31,27,-36,37,-37,47,-36,53],
  [16,9,42,19,53,35,51,60]],
 strap:[
  [-17,26,-18,42,-17,53,-14,46],[-1,27,-1,41,1,56,3,45],[11,28,14,41,17,54,18,42],[22,25,27,36,29,46,26,40],
  [-8,13,-24,25,-20,41,-16,50]],
 coffee:[
  [-31,50,-33,61,-23,65,-11,65],[-33,39,-35,47,-24,49,-11,49],[-30,32,-32,33,-22,36,-11,37],[-28,23,-25,23,-19,25,-14,26],
  [14,12,25,23,40,41,38,62]],
 pocket:[
  [12,20,12,31,11,38,9,41],[4,20,4,32,3,42,3,44],[-5,21,-6,31,-6,41,-5,43],[-14,20,-15,28,-15,38,-13,41],
  [8,10,15,18,14,27,12,34]]
};
const UH_CONTACTS={
 mobile:[25,42],text:[25,42],phone:[2,53],narrow:[1,60],
 cup:[21.5,43],type:[22,50],quiet:[14,96],cross:[0,34],
 key:[25,64],tool:[0,44],cloth:[0,55],receipt:[0,65],wallet:[12,58],pad:[25,47],
 strap:[-6,36],coffee:[10,49],bottle:[0,47],pocket:[0,28]
};
function uniHandBinding(rec,k,t){
 const id=rec.actor,g=uniHandName(rec,k);
 if(!id||id==='em'||t.prop||t.flat||t.between||rec.u?.pair)return null;
 let type=g;
 if(id==='aa'&&rec.opt?.pockets)type='pocket';
 else if(g==='phone')type=id==='il'||id==='tm'||id==='kr'||id==='ak'?'mobile':id==='iv'||id==='vl'?'narrow':'phone';
 if(!Object.prototype.hasOwnProperty.call(UH_CONTACTS,type))return null;
 const base=uniHandBase(rec,k);
 if(t.p!==base.p||t.v!==base.v)return null;
 const narrow=id==='iv'||id==='vl',size=narrow?.84:1;
 let sign=k==='la'?1:-1;
 if(narrow&&type!=='narrow'||type==='phone'||type==='pocket')sign=-sign;
 if(type==='phone'&&rec.view>=3&&rec.view<=5)sign=-sign;
 const stretch=type==='phone'&&id==='aa'?1.045:1;
 const chain=['key','cloth','receipt','wallet'].includes(type)?'fist':type==='bottle'?'tool':type;
 const [x,y]=UH_CONTACTS[type];
 return {type,g,base,size,stretch,sign,chain,point:[x*sign*size,y*size*stretch]}
}
function uniHandOffsets(rec){
 const offsets={};
 for(const k of skHands){
   const bind=uniHandBinding(rec,k,uniHandPose(rec,k));
   if(bind)offsets[k]=bind.point
 }
 return offsets
}
// Ограничения предмета задают исходные положения фаланг. Сгиб, разведение,
// наклон и поправки каждого сустава вычисляет та же 3D-проекция hfSkeleton.
function uniHandRetarget(st,binding,attach){
 const poses=UH_RESTS[binding.chain],base=uniHandShapes(binding.base).h.hand;
 const anchors=[];
 const target=([x,y])=>proj(attach,[74+x*binding.sign,22+y*binding.stretch]);
 const fingers=st.model.h.hand.map((bone,i)=>{
  const raw=poses[i],P=[0,2,4,6].map(j=>[raw[j],raw[j+1]]);
  const home=base[i].screen,move=bone.screen;
  const tangent=toUnit(P[0],P[2]);
  const offset=ang(tangent)-ang(sub2(home[2],home[0]));
  const ratio=clamp2(dist2(P[0],P[2])/Math.max(14,dist2(home[0],home[2])),.56,1.26);
  const pts=P.map((p,j)=>{
   const delta=mul2(rot2(sub2(move[j],home[j]),offset),ratio);
   const max=[1.6,5.4,8.2,12.4][j],gain=1/Math.sqrt(1+dp(delta,delta)/(max*max));
   const a=target(p),b=target(pointM(p,delta,gain));
   anchors.push({pt:a,delta:sub2(b,a)});return b
  });
  return {index:i,name:HF_NAMES[i],angles:bone.angs.slice(),points:pts}
 });
 const changed=anchors.some(a=>dp(a.delta,a.delta)>.00001);
 function warp(x,y){
  let dx=0,dy=0,sum=0;
  for(const a of anchors){
   const d=(x-a.pt[0])**2+(y-a.pt[1])**2+19;
   const w=1/(d*d);
   sum+=w;dx+=a.delta[0]*w;dy+=a.delta[1]*w
  }
  const cover=hfRamp(12,31,dist2([x,y],st.wrist))/sum;
  return [x+dx*cover,y+dy*cover]
 }
 return {fingers,warp:changed?warp:null}
}
function uniHandCustom(rec,d,st){
 const {t,k}=st,bind=uniHandBinding(rec,k,t);
 if(!bind)return null;
 const attach=d.mat[k],mapped=uniHandRetarget(st,bind,attach);
 st.custom=bind.g;
 st.fingers=mapped.fingers;
 st.socket=add2(st.wrist,rot2(bind.point,d.sol.limbs[k].thetaEnd));
 st.mat=attach;st.m=bind.sign===1?attach:relMatrix(attach,UH_MIRROR);
 const out=[];
 const props={
   key:['Кольцо ключа','Сталь','Лезвие','Канавка','Брелок','Отверстие'],
   cloth:['Ткань','Тень на ткани','Складка'],
   bottle:['Стеклянная бутылка','Стекло','Горлышко','Тёмная грань','Отблеск'],
   receipt:['Кассовый чек','Строки чека','Завиток'],
   wallet:['Кожаный кошелёк','Внутренняя сторона','Купюры','Края купюр','Синяя карта','Вторая карта','Карманы','Строчка'],
   tool:['Гаечный ключ','Штамповка','Накидная головка'],
   phone:['Телефон','Камера','Объективы','Блик']
 };
 const names=props[bind.g]||[];
 const shown=rec.opt?.items?.[k]!==false;
 const keep=[[1,0,0],[0,1,0]];
 for(const part of st.raw){
   const item=[k+'Cup',k+'Steam',k+'Mobile'].includes(part.key);
   let segment=null,count=0;
   for(const p of part.paths){
     const prop=item||names.includes(p.name);
     if(prop&&!shown)continue;
     if(!segment||!!segment.propPart!==prop){
       segment={...part,handPart:k,paths:[]};
       if(prop){segment.propPart=bind.g;segment.name=item?part.name:p.name;segment.key=item?part.key:k+'ActorItem'}
       else if(count++)segment.key=part.key+'Tips';
       out.push(segment)
     }
     if(prop||!mapped.warp)segment.paths.push(p);
     else segment.paths.push(uniHandPath(p,keep,mapped.warp))
   }
 }
 return out
}
