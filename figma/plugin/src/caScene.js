function caRole(id){const a=CA_CAST[id];check(a&&a.id===id,'Не выбран персонаж');return a}
function caAvailable(){return Object.values(CA_CAST).filter(q=>q.id==='em'||q.body&&q.meta&&q.presets&&q.head&&q.cycle)}
const CA_MOUTH=[0,1,2,3,4,5,6,7,8,9,14,13,10,12,15,12,16,11];
const CA_BROW=[[0,0,0,0],[0,-14,62,0],[11,28,21,5],[0,2,0,-12],[4,53,4,28],[45,45,-8,12],[2,5,-58,30],[25,24,-15,66]];
function caExpression(raw){
 const q=hdFrom(raw),a=CA_BROW[q.brow],left=q.turn<=6;
 q.browL=hdRange(q.browL+a[left?1:0],'browL');q.browR=hdRange(q.browR+a[left?0:1],'browR');
 q.tiltL=hdRange(q.tiltL+a[2],'tiltL');q.tiltR=hdRange(q.tiltR+a[2],'tiltR');q.arch=hdRange(q.arch+a[3],'arch');
 if(!q.voice&&q.mouth===13){q.smile=hdRange(q.smile-10,'smile');q.smirk=hdRange(q.smirk-26,'smirk')}
 // «Сомнение» и «Грусть» имеют общую основу. Оставляем номер варианта
 // художнику портрета только в локальном описании мимики.
 q.mouthIndex=q.mouth;
 q.mouth=CA_MOUTH[q.mouth];
 return q
}
function caHeadArt(id,raw){
 if(!id||id==='em')return hdScene(raw);
 const c=caRole(id),q=hdFrom(raw),v=HD_V[q.turn],expr=caExpression(q);
 const layers=c.head(v,expr),points=c.pins(v,expr);
 points.root=HD_P.slice();
 for(const h of ['L','R']){
   const p=points['eye'+h],b=points['brow'+h];
   if(!p)continue;
   if(!points['gaze'+h])points['gaze'+h]=[p[0]+q.gazeX*.1,p[1]+q.gazeY*.05];
   const sign=h==='L'?1:-1;
   if(!points['lid'+h])points['lid'+h]=[p[0],p[1]-9+q['blink'+h]*.12];
   if(b&&!points['tilt'+h])points['tilt'+h]=[b[0]+sign*15,b[1]-3];
 }
 if(points.mouth){
   const [x,y]=points.mouth,side=q.turn>6?1:-1,w=hdPivot(q.turn)===4?9:18;
   points.leftMouth=points.leftMouth||[x-w,y-1];points.rightMouth=points.rightMouth||[x+w,y-1];
 }
 return {layers,points,q}
}
function caInfo(id){const a=caRole(id);return {id,title:a.title,preview:caHeadLive(id,hdPreset(2)),body:id==='em'||!!a.body,gestures:a.gestures?a.gestures():{},poses:uniBodyPresets(id)}}
function caBodyForHead(i){
 const h=HD_V[hdDir(i)];
 return (h>4?8-Math.round(8-h):Math.round(h))%8
}
function hdConfig(){
 return {shared:uniPanelConfig(),facing:HD_D.map((_,i)=>caBodyForHead(i)),fromBody:skDirs8.map((_,i)=>HD_V.indexOf(i)),turn:HD_D,emo:HD_MOODS,look:HD_EYE,brow:HD_BROW,mouth:HD_MOUTH,moves:HD_MOVES,people:caAvailable().map(a=>caInfo(a.id))}
}
