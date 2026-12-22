const TMK='emil-native-animation-26',tmId=n=>n.getPluginData(TMK);
function stampTm(n,k){n.setPluginData(TMK,k);return n}
function timeTake(n){return [n.id,n.name,n.type,n.opacity,n.timelines,n.manualKeyframeTracks,n.animationStyles]}
function timeApply(n,kf,field='OPACITY',mode='HOLD'){
 const existing=n.manualKeyframeTracks||{},prev=existing[field];
 const ff=kf.map((it,i)=>{
  const t=it[0],v=it[1],ease=it[2]||mode;
  const item={timelinePosition:t,value:{type:'FLOAT',value:v},easing:{type:ease}};
  if(prev&&prev.keyframes){const m=prev.keyframes.find(q=>Math.abs(q.timelinePosition-t)<.0006);if(m&&m.id)item.id=m.id;}
  return item;
 });
 const track={keyframes:ff};if(prev&&prev.id)track.id=prev.id;
 n.applyManualKeyframeTrack({type:'PROPERTY',name:field},track);
 const ref=n.manualKeyframeTracks[field];check(ref&&ref.keyframes&&ref.keyframes.length===ff.length,'Неизвестны ключи '+n.id);
 const deltas=ref.keyframes.map((t,i)=>[Math.abs(t.timelinePosition-ff[i].timelinePosition),Math.abs(t.value.value-ff[i].value.value),t.easing&&t.easing.type===ff[i].easing.type]);
 check(deltas.every((p,i)=>p[0]<.0011&&p[1]<.002&&(i===0||p[2])),'Ключи '+n.id+' '+JSON.stringify(deltas));
 return [n.id,field,ref.keyframes.map(t=>[r(t.timelinePosition),r(t.value.value),t.easing&&t.easing.type])];
}
function markTime(n,sec){
 const p=n.timelines[0];check(p,'Нет шкалы для кадра '+n.id);
 if(p.duration+.0001<sec)n.setTimelineDuration(p.id,sec);
 return n.timelines[0];
}
function atTimes(n,k,order,hz=30){
 const out=[];let last;
 for(const [t,i] of order){const on=k===i?1:0;if(last!==on){out.push([t/hz,on]);last=on}}
 n.opacity=out[0][1];return timeApply(n,out);
}
function heldTime(n,t,field='OPACITY'){
 const p=n.manualKeyframeTracks&&n.manualKeyframeTracks[field];
 if(!p||!p.keyframes||!p.keyframes.length)return n.opacity;
 let r=p.keyframes[0].value.value;
 for(const v of p.keyframes){if(v.timelinePosition>t+.0002)break;r=v.value.value}
 return r;
}
function auditTimes(list,order,end,hz=30){
 const t=[];let count=0;
 for(let f=0;f<=end;f+=.5){
  const q=order.filter(x=>x[0]<=f);const should=q[q.length-1][1];
  const a=list.filter(n=>heldTime(n,f/hz)>.5);
  if(a.length!==1||a[0].id!==list[should].id)t.push([f,should,a.map(n=>n.id)]);
  count++;
 }
 return {checks:count,fail:t};
}
