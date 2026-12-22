const caLocalDrag=(()=>{const clamp2=(x,l=0,h=1)=>Math.max(l,Math.min(x,h)),normalizeDeg=x=>((x+180)%360+360)%360-180;
// Голова · положительные X/Y направлены вправо и вниз на экране. L/R принадлежат персонажу.
const HD_D=["Анфас","Чуть влево","¾ влево","Почти профиль влево","Профиль влево","Сзади ¾ влево","Сзади","Сзади ¾ вправо","Профиль вправо","Почти профиль вправо","¾ вправо","Чуть вправо"],HD_V=[0,.5,1,1.5,2,3,4,5,6,6.5,7,7.5],HD_Y=[0,-22.5,-45,-67.5,-90,-135,180,135,90,67.5,45,22.5],HD_P=[110,185];
const HD_MOODS=["Оценивает","На старте","Ещё один?","Усилие","Выдох","Получилось","Подозрение","Вот это да","Проиграл","Ну конечно","Сдержал смех","Рассмеялся"];
const HD_EYE=["Прямо","Прикрыты","Закрыты","Влево","Вверх","Вправо","Вниз","Речь","На старте","Искоса","Зажмурены","Недоверие","Распахнуты","Понуро","К верхнему веку","Смех","Вниз влево","Вниз вправо"],HD_BROW=["Спокойные","Сведены","С ухмылкой","Ровные","Одна вверх","Вверх","Домиком","Дугой"],HD_MOUTH=["Покой","М · Б · П","А","И · Э","О","У","Ф · В","Л · Т · Д","Ш · Ж · Ч · Щ","С · З · Ц","Усмешка","Стиснутые зубы","Улыбка","Сомнение","Удивление","Грусть","Сдержал смех","Смех"];
const HD_JAW=[0,0,85,24,49,31,16,46,30,11,0,18,24,0,56,0,0,84];
const HD_MATCH=[[0,0,0],[8,1,0],[9,2,10],[10,1,11],[6,3,4],[5,5,12],[11,4,13],[12,5,14],[13,6,15],[14,3,0],[10,1,16],[15,7,17]];
const HD_VECS=['gazeX','gazeY','blinkL','blinkR','browL','browR','tiltL','tiltR','arch','jaw','smile','smirk','wide','pitch','converge','pupil','cheeks'];
const HD_RANGE={jaw:[0,100],pupil:[-65,80],roll:[-38,38],converge:[-80,80]};
const HD_JOINTS=['Затылок','Глаза','Веки','Брови','Челюсть','Рот','Щёки'];
function hdRange(x,k){
 const b=HD_RANGE[k]||[-100,100];return clamp2(typeof x==='number'&&isFinite(x)?x:0,b[0],b[1])
}
function hdSide(n){return n.startsWith('Слева')||n.endsWith('слева')?'R':'L'}
function hdRealSide(a,mirror){return mirror?a==='L'?'R':'L':a}
function hdToYaw(x){let best=1e6,j=0;for(let i=0;i<HD_Y.length;i++){const e=Math.abs(normalizeDeg(HD_Y[i]-x));if(e<best){best=e;j=i}}return j}
function hdId(a,x){return typeof a==='string'?Math.max(0,x.indexOf(a)):Number.isInteger(a)&&a>=0&&a<x.length?a:0}
function hdDir(x){return hdId(x,HD_D)}
function hdPivot(j){return Math.min(j,12-j)}
function hdNames(h){return {'Поворот':HD_D[hdDir(h.turn)],'Эмоция':HD_MOODS[hdId(h.emo,HD_MOODS)]}}
function hdSetMouth(q,index,manual=true){
 q.mouth=hdId(index,HD_MOUTH);q.jaw=HD_JAW[q.mouth];q.smile=0;q.smirk=0;q.wide=0;
 if(manual)q.voice=true;return q
}
const HD_BLINKS={1:58,2:100,8:12,10:100,12:-100,13:8,15:100};
const HD_LOOK=[[0,0],[0,0],[0,0],[-100,0],[0,-92],[100,0],[0,96],[0,-66],[-74,-64],[84,-15],[0,0],[74,68],[0,0],[-53,85],[0,-85],[0,0],[-44,85],[44,85]];
function hdWithEyes(q,index,keep=false){
 const i=hdId(index,HD_EYE);q.look=i;
 const pair=HD_LOOK[i];q.gazeX=(q.turn>6&&![3,5,16,17].includes(i)?-1:1)*pair[0];q.gazeY=pair[1];q.blinkL=q.blinkR=HD_BLINKS[i]||0;
 q.converge=0;q.pupil=0;if(!keep)q.lookFix=false;
 return q
}
function hdPreset(turn=0,emo=0,opts={}){
 const t=hdDir(turn),e=hdId(emo,HD_MOODS);
 const [eye,brow,mouth]=HD_MATCH[e];
 const q={turn:t,emo:e,look:eye,brow,mouth,roll:0,guide:false,sweat:e===3,voice:false,teeth:true,tongue:true};
 for(const k of HD_VECS)q[k]=0;
 hdWithEyes(q,eye);hdSetMouth(q,mouth,false);q.cheeks=e===11?44:e===10?38:e===5?18:0;
 return Object.assign(q,opts)
}
function hdFrom(raw={},fallback={}){
 raw=raw||{};fallback=fallback||{};
 const a=hdPreset(raw.turn??fallback['Поворот'],raw.emo??fallback['Эмоция']);
 for(const k of [...HD_VECS,'roll'])if(raw[k]!==undefined)a[k]=hdRange(raw[k],k);
 for(const k of ['guide','sweat','voice','teeth','tongue','lookFix'])if(typeof raw[k]==='boolean')a[k]=raw[k];
 for(const [k,v]of [['mouth',HD_MOUTH],['brow',HD_BROW],['look',HD_EYE]])if(raw[k]!==undefined)a[k]=hdId(raw[k],v);
 return a
}
function hdMix(from,to,t){
 if(t<=0)return hdFrom(from);if(t>=1)return hdFrom(to);
 const q=hdFrom(t<.5?from:to);
 for(const k of [...HD_VECS,'roll'])q[k]=r(mix1(from[k],to[k],t));
 if(from.turn!==to.turn)q.turn=hdToYaw(keepAngle(HD_Y[from.turn],HD_Y[to.turn],t));
 return q
}
function hdEase(u){const v=clamp2(u);return v*v*(3-2*v)}
function hdStep(a,l,h){return hdEase((a-l)/(h-l))}
function hdMov(u,a,b,g){return u+g*(b-a)}

function hdDrag(raw,id,dx,dy,pair){
 const q=hdFrom(raw),side=id.slice(-1),other=side==='L'?'R':'L';
 if(id.startsWith('brow')||id.startsWith('tilt')){
   const k=id.startsWith('brow')?'brow':'tilt';
   const v=hdRange(q[k+side]-dy*(k==='brow'?7.5:10),k+side);q[k+side]=v;
   if(pair)q[k+other]=v;
 }else if(id==='mouth'||id==='jaw'){
   q.jaw=hdRange(q.jaw+dy*(id==='jaw'?6:4.2),'jaw');if(id==='mouth')q.wide=hdRange(q.wide+dx*4,'wide')
 }else if(id==='leftMouth'||id==='rightMouth'){
   const s=id==='leftMouth'?-1:1;
   q.smile=hdRange(q.smile-dy*(pair?7:4.8),'smile');q.wide=hdRange(q.wide+dx*5*s,'wide');
   if(!pair)q.smirk=hdRange(q.smirk-dy*7*s,'smirk')
 }else if(id==='crown'){q.roll=hdRange(q.roll+dx*.38,'roll')}
 else if(id==='nose'||id==='nape'||id==='hinge'){q.pitch=hdRange(q.pitch+dy*3.4,'pitch');q.turn=hdToYaw(HD_Y[q.turn]+dx*.9)}
 else if(id.startsWith('lid')){q['blink'+side]=hdRange(q['blink'+side]+dy*7,'blink');if(pair)q['blink'+other]=q['blink'+side]}
 else if(id.startsWith('eye')||id.startsWith('gaze')){q.gazeX=hdRange(q.gazeX+dx*5.2,'gazeX');q.gazeY=hdRange(q.gazeY+dy*9,'gazeY')}
 return hdFrom(q)
}
return hdDrag})();