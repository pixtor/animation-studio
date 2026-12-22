const HD_MOVES=[['blink','Моргание'],['wink','Подмигивание'],['nod','Кивок'],['look','На оклик'],['doubt','Сомнение'],['laugh','Смех'],['turn','Поворот'],['line','Реплика']];
const HD_BOTH=['blink','tilt','browY'];
function hdParam(raw,k,val){
 let q=hdFrom(raw);
 const num=Number(val);
 if(k==='initial')return hdPreset(q.turn,0,{guide:q.guide,roll:q.roll,pitch:q.pitch});
 if(k==='turn')q.turn=hdDir(val);
 else if(k==='emo')q=hdPreset(q.turn,val,{pitch:q.pitch,roll:q.roll,guide:q.guide});
 else if(k==='brow')Object.assign(q,{brow:hdId(val,HD_BROW),browL:0,browR:0,tiltL:0,tiltR:0,arch:0});
 else if(k==='look')hdWithEyes(q,val);
 else if(k==='mouth')hdSetMouth(q,val);
 else if(k==='eyes'){
  q.gazeX=hdRange(val[0],'gazeX');q.gazeY=hdRange(val[1],'gazeY');
 }else if(k==='clearEyes')Object.assign(hdWithEyes(q,0),{blinkR:0,blinkL:0});
 else if(k==='clearMouth')hdSetMouth(q,0,false);
 else if(k==='gazeFix'){q.gazeX=0;q.gazeY=0;q.converge=0}
 else if(k==='mirror'){
   q.turn=(12-q.turn)%12;
   q.gazeX*=-1;q.roll*=-1;q.smirk*=-1;
   for(const base of ['blink','brow','tilt']){const a=q[base+'L'];q[base+'L']=q[base+'R'];q[base+'R']=a}
 }else if(k==='presetTurn'){q.turn=hdToYaw(HD_Y[q.turn]+num)}
 else if(['guide','sweat','teeth','tongue'].includes(k))q[k]=!!val;
 else if(HD_VECS.includes(k)||k==='roll')q[k]=hdRange(num,k);
 else if(HD_BOTH.includes(k)){const b=k==='browY'?'brow':k;q[b+'L']=q[b+'R']=hdRange(num,b+'R')}
 else throw Error('Нет настройки лица');
 return q
}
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
function hdPhonemes(text,capacity=32){
 const str=String(text||'').trim().toLowerCase();
 check(str&&/[а-яёa-z]/i.test(str),'Введите короткую реплику. Например, «Где Илья?»');
 const map=['','мбпbmp','аяa','иэыеiey','оёo','уюuw','фвfv','лдтнркгхйltdnrkgh','шжчщjqx','сзцszc'];
 const out=[{i:0,len:3}];
 for(const c of str){
   let i=map.findIndex(s=>s.includes(c));
   if(i===-1){
    if(c==='ь'||c==='ъ'||c==='-')continue;
    const h=/[!?.…]/.test(c)?7:/[,–—]/.test(c)?5:1;
    if(out[out.length-1].i===0)out[out.length-1].len=Math.max(h,out[out.length-1].len);
    else out.push({i:0,len:h});continue
   }

   const n=[0,3,5,4,5,4,2,2,3,2][i];
   const p=out[out.length-1];
   if(i===p.i)p.len=Math.min(p.len+2,9);
   else out.push({i,len:n})
 }
 if(out[out.length-1].i!==0)out.push({i:0,len:4});
 else out[out.length-1].len=Math.max(4,out[out.length-1].len);
 check(out.length<=capacity,'Разбейте фразу на более короткие реплики, до 32 позиций рта.');
 return out
}
function hdStory(base,kind,text='',capacity=32){
 const a=hdFrom(base),f=x=>hdFrom({...a,...x}),m=(i,x)=>hdPreset(a.turn,i,{roll:a.roll,pitch:a.pitch,guide:a.guide,...x});
 const d=hdPivot(a.turn)>4?0:a.turn;
 const s=HD_Y[d]>0?-1:1;
 if(kind==='line'){
   const forms=hdPhonemes(text,capacity),n=forms.length-1;
   return forms.map(({i,len},t)=>{
    const y=2*Math.PI*t/n,side=1-Math.cos(y),q=hdSetMouth(f({pitch:a.pitch+8*Math.sin(y*2),roll:a.roll+side*1.6,browR:a.browR+side*13,browL:a.browL+side*9}),i);
    if(t===0||t===n)return {q:a,len};
    if(t>3&&i===0&&t<n-1&&(n<=32?t%2:t%18<4)){q.blinkL=q.blinkR=81}
    return {q:hdFrom(q),len}
   })
 }
 const start={q:a,len:7},end={q:a,len:6};
 let list=[];
 function pair(v,len=3){list.push({q:f(v),len})}
 function mood(i,x,len=4){list.push({q:m(i,x),len})}
 if(kind==='blink'){
   list.push(start);
   for(const x of [34,76,100,68,31,9])pair({blinkL:x,blinkR:x},x===100?2:1);
   list.push(end)
 }else if(kind==='wink'){
   const e=a.turn===8||a.turn===9?'R':'L',other=e==='L'?'R':'L';
   list.push(start);
   for(const x of [32,78,100,76,45,15]){
    pair({['blink'+e]:x,['brow'+e]:-x*.4,['brow'+other]:x*.47,cheeks:x*.57,roll:a.roll-4*s*x/100,smile:x*.61,smirk:s*x*.4},x===100?5:2)
   }
   list.push(end)
 }else if(kind==='nod'){
   list.push(start);
   for(const n of [-12,9,47,83,78,44,12,-5])pair({pitch:a.pitch+n,blinkL:Math.max(0,n*.94),blinkR:Math.max(0,n*.94),browL:-n*.4,browR:-n*.4},n===83?3:2);
   list.push(end)
 }else if(kind==='look'||kind==='turn'){
   const startT=a.turn,to=kind==='turn'?(HD_Y[startT]<=0?8:4):(HD_Y[startT]<=0?10:2);
   const target=HD_Y[to],b=HD_Y[startT],diff=normalizeDeg(target-b);
   list.push(start);
   for(const t of [0,.08,.23,.42,.55,.72,.89,1]){
    const v=Math.sin(Math.PI*t),k=t===0?.85:1-t;
    pair({turn:hdToYaw(b+diff*t),gazeX:s*(15+k*82),gazeY:-5,blinkL:v*71,blinkR:v*71,roll:a.roll+s*v*6,pitch:a.pitch+v*22,browL:t*37,browR:t*52},t===1?8:2)
   }
   const back=list.slice(1,-1).reverse().map(w=>({q:hdFrom({...w.q,gazeX:-s*52}),len:2}));
   list.push(...back,end)
 }else if(kind==='doubt'){
   list.push(start);pair({gazeX:-s*81,gazeY:6},4);pair({gazeX:-s*81,blinkL:50,blinkR:51},1);
   mood(6,{blinkL:100,blinkR:100},2);
   mood(6,{gazeX:79*s,browR:42,roll:a.roll+6*s,smile:-30,smirk:30},8);
   mood(2,{gazeX:68*s,browL:-18,browR:61,roll:a.roll+7*s,pitch:a.pitch-21,smile:28,smirk:55},9);
   pair({gazeX:32*s,blinkL:40,blinkR:40,roll:a.roll+3*s},3);list.push(end)
 }else if(kind==='laugh'){
   list.push(start);
   mood(10,{cheeks:51,pitch:32,roll:a.roll+2*s},5);
   mood(5,{blinkL:25,blinkR:25,jaw:26,cheeks:40},2);
   for(const x of [53,85,96,79,44,68,91,70,37])mood(11,{jaw:x,pitch:(64-x)*1.5,roll:a.roll+s*(x-49)*.13,smile:32,cheeks:57},x===96?4:2);
   mood(5,{cheeks:28,blinkL:34,blinkR:34},5);list.push(end)
 }else throw Error('Выберите движение головы.');
 return list.map(t=>({q:hdFrom(t.q),len:t.len}))
}