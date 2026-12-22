function hfSequence(n,hz=30,step=2,ends=10,way='back'){
 const order=[];let t=0;
 for(let i=0;i<n;i++){order.push([t,i]);t+=i===0||i===n-1?ends:step}
 if(way==='back')for(let i=n-2;i>=0;i--){order.push([t,i]);t+=i===0?Math.ceil(ends*.5):step}
 return {order,hz,end:t}
}
function hfTimeBind(st,layers,seq,mode,src,more={}){
 const timeline=skTimeline(st,seq.end/seq.hz);
 for(const [j,l] of layers.entries())atTimes(l,j,seq.order,seq.hz);
 const audit=skRunChecks(st,layers,seq);check(audit.problems.length===0,'Одновременные кадры '+st.name);
 hfMark(st,'handMotion');skSetMeta(st,'hfMotion',{mode,src,seq,n:layers.length,...more});
 skSetMeta(st,'motion',{type:'hands26',src,seq});return audit
}
function hfTrack(st,idx){
 const f=skMark(skRect(st,'Фаза '+skNum(idx+1),0,0,st.width,st.height),'track-'+idx);
 f.opacity=idx===0?1:0;return f
}
function hfTimeAt(st){return st.children.filter(n=>/^track-\d+$/.test(skId(n))).sort((a,b)=>parseInt(skId(a).slice(6),10)-parseInt(skId(b).slice(6),10))}
function hfCleanDuration(d){return String(Math.round(d*100)/100).replace('.',',')}
function hfMotionPlate(p,t,x,y,scale,angle,detail=false){
 const n=hfDraw(p,t,detail);
 if(scale!==1)n.rescale(scale);
 n.relativeTransform=spinM(mul2(haPivot(t,true),scale),angle,[x,y]);
 return n
}