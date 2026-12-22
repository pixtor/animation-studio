// Используем реальный контур штанины после кинематики и изгиба колена.
// Слой повязки следует за обеими границами этого контура, включая сильный сгиб.
function emrKneeSide(side,reverse){
 const samples=[];
 for(const seg of side.s){
  if(!samples.length)samples.push(seg[0]);
  for(let i=1;i<=8;i++)samples.push(cvEval(seg,i/8))
 }
 if(reverse)samples.reverse();
 const lengths=[0];
 for(let i=1;i<samples.length;i++)lengths.push(lengths[i-1]+dist2(samples[i-1],samples[i]));
 return t=>{
  const dist=clamp2(t)*lengths[lengths.length-1];
  let i=1;while(i<samples.length-1&&dist>lengths[i])i++;
  return mix2(samples[i-1],samples[i],clamp2((dist-lengths[i-1])/Math.max(.0001,lengths[i]-lengths[i-1])))
 }
}
function emrBandage(layer,d){
 const outline=layer.paths.find(p=>p.name.startsWith('Обводка'));
 if(!outline)return;
 const [left,right]=cPath(outline.d,offset(0,0));
 if(!left?.s.length||!right?.s.length)return;
 const a=emrKneeSide(left,false),b=emrKneeSide(right,true);
 const knee=d.sol.limbs.ll.e,far=emrFar(d,'ll'),ink=EMR.ink;
 const at=([x,y])=>{
  const t=.027+.00946*y,p=a(t),q=b(t);
  const w=Math.min(1.7,dist2(p,q)*.021);
  const m=dist2(p,q)>.4?toUnit(p,q):[0,0];
  return mix2(pointM(p,m,-w),pointM(q,m,w),x*.01)
 };
 const wrap=far?'#DED8C8':EMR.fabric,thread=far?'#766856':EMR.fabricLine;
 const fabric=[
  emrPath('Эластичный бинт','M 0 3 Q 47 7 100 0 L 100 96 Q 54 103 0 98 Z',wrap,ink,2.25),
  emrFill('Тень под витком','M 0 11 Q 36 18 98 18 Q 27 23 0 14 Z M 43 47 Q 72 46 100 39 L 100 45 Q 80 46 43 47 Z M 0 76 Q 40 77 91 56 Q 52 76 0 81 Z',far?'#C8BFA9':EMR.fabricShadow),
  emrLine('Верхний виток','M 0 12 Q 55 21 100 18 M 0 36 Q 21 38 41 36',thread,1.42),
  emrLine('Перекрёстная намотка','M 0 20 C 37 36 67 34 100 40 M 0 50 Q 47 43 98 40 M 0 79 Q 64 66 100 51 M 43 44 Q 57 51 77 59',thread,1.56),
  emrLine('Нижний виток','M 0 62 Q 18 62 37 67 M 13 77 Q 51 89 100 82 M 47 97 Q 66 92 79 83',thread,1.38),
  emrLine('Стежки','M 72 27 L 78 28 M 16 28 L 21 29 M 26 54 L 33 53 M 76 70 L 82 68 M 31 90 L 33 89',thread,1.12)
 ];
 return emrLayer('llKneeWrap','Левое колено · повязка',emrCurve(fabric,at),knee)
}
function emrTrouser(layer,d,k,part){
 const dim=emrFar(d,k),main=dim?EMR.greenFar:EMR.green;
 const paths=[];
 for(const p of layer.paths){
  if(/Лампас|Контур ткани|Маска/.test(p.name))continue;
  const q={...p};
  if(q.fill&&q.fill!=='none'&&!/^Носок/.test(q.name)){
   q.fill=/Складка|Защип|Напуск|Тень|Подрез/.test(q.name)?dim?EMR.pantsDark:EMR.pantsShadow:
    /Резинка|Пояс/.test(q.name)?dim?'#2C6443':'#38764F':main
  }
  if(q.stroke&&q.stroke!=='none')q.stroke=/шов|Отстрочка|Защип/.test(q.name)?EMR.pantsDark:EMR.ink;
  paths.push(q)
 }
 const pin=k==='belt'?d.sol.body.hip:(part==='band'?d.sol.limbs[k].w:part==='lower'||part==='seam'?d.sol.limbs[k].e:d.sol.limbs[k].s);
 const caption={cap:'Бедро',upper:'Штанина',lower:'Голень',seam:'Сгиб колена',band:'Край штанины',sock:'Носок'};
 return emrLayer(layer.key,k==='belt'?'Зелёные брюки · пояс':(k==='ll'?'Слева · ':'Справа · ')+(caption[part]||layer.name),paths,pin)
}
