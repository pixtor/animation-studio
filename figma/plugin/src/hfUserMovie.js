async function hfUserClip(app,source,a,e){
 const o=e.opts||{},marks=(a.marks||[]).map(t=>hfClean(t));
 check(marks.length>=2&&marks.length<=12,'Для движения кисти нужны от 2 до 12 ключей.');
 const way=['once','back','loop'].includes(o.way)?o.way:'back',mode=['ease','linear','hold'].includes(o.mode)?o.mode:'ease';
 const hz=Math.round(hfQ(o.fps,60,24,6)),steps=Math.round(hfQ(o.steps,30,12,2));
 const nr=marks.length-(way==='loop'?0:1);
 check(nr*steps+(way==='loop'?0:1)<=96,'Выберите до '+Math.floor((way==='loop'?96:95)/nr)+' кадров на переход для этой последовательности.');
 const seq=skClipFrames(marks,steps,mode,way);seq.hz=hz;
 const {room,x,y,no}=await hfRoomSpace(app),st=skRect(room,'Кисть · Дубль '+skNum(no)+' · Play',x,y,1090,874,o.transparent?null:'paper',true);
 try{
  app.cancelled=false;
  const layers=[],z=Math.min(...marks.map(t=>hfStageScale(t)));
  const withMug=marks.some(t=>t.prop===3),constant=withMug&&marks.every(t=>t.prop===3&&hfAutoAngle(t)===hfAutoAngle(marks[0]));
  const scale=withMug&&!constant?Math.min(z,3.1):z;
  const x0=545+(constant?Math.sign(hfAutoAngle(marks[0]))*scale*38:0);
  for(const [i,[start,end,t]] of seq.frames.entries()){
   if(app.cancelled)throw Error('Сборка остановлена. Ключи сохранены.');
   const track=hfTrack(st,i),u=t>=1?1:mode==='hold'?0:(mode==='linear'?t:skEase(t));
   const q=hfBlend(marks[start],marks[end],u);
   q.guides=!!o.wires;q.pin=!!o.contacts;
   hfMotionPlate(track,q,x0,437,scale,hfAutoAngle(q),false);
   layers.push(track);
   if(i%4===0){feedback('Кисть · '+(i+1)+' из '+seq.frames.length);await new Promise(ok=>setTimeout(ok,9))}
  }
  const audit=hfTimeBind(st,layers,seq,'custom',source.id,{opts:o,marks});
  check(!audit.problems.length,'Не удалось связать фазы движения.');
  return {select:st,data:skPanelState({kind:'handMotion',node:st}),message:'Готово. '+hfCleanDuration(seq.end/hz)+' с. Запустите Play в Figma.'}
 }catch(err){if(!st.removed)st.remove();throw err}
}
function hfTagWidget(n){
 if(hfTag(n)==='selfDesk'){const w=hfFind(n,'widget');if(w)return {kind:'hand',node:w}}
 return null
}
function hfClipReadable(n){
 const a=skGetMeta(n,'hfMotion');
 if(!a)return null;
 return {mode:a.mode,src:a.src,n:a.n,count:a.seq.end,hz:a.seq.hz,keys:(a.marks||[]).length,opts:a.opts}
}