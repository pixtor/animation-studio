'use strict';
const PAGE='0:1',KEY='emilsuit';
const PAGES={"foPage":"0:1","foRoom":"76:533377","foMotion":"76:533378","foCatalog":"76:533379","foRunSource":"16:2","foStart":"76:533380","foNear":"76:533381","foTurn":"76:533382","foShoes":"76:533383","foGround":"76:533384","foActions":"76:533385","foRoll":"76:533386","foBend":"76:533387","foWalk":"76:533388","foRun":"76:533389","foJump":"76:533390","foPress":"76:533391","foCourt":"76:533392","foSquat":"76:533393","foCourtSet":"76:534691","foSoloDemo":"76:534742","foBaseSet":"76:536045","foInst":"76:536098","foExample":"76:536324","foSquatSrc":"76:536759","foPressSrc":"76:537439","foWalkSrc":"76:538022","foRunSrc":"76:538534","foJumpSrc":"76:539279","haExtra":"72:2761279","haControls":"75:3048813","haTurn":"75:3048814","hfRoom":"72:2534082","hfLab":"72:2534083","hfFold":"72:2534084","hfHold":"72:2534085","hfSport":"72:2534086","hfSet":"72:2534087","hfProps":"72:2534088","hfPoses":"72:2534089","hfActors":"72:2534090","hfPair":"72:2534091","hfKey":"72:2534092","hfStart":"72:2535192","hfCup":"72:2535702","hfExWelcome":"72:2536854","hfExCup":"72:2537324","hfExBottle":"72:2537835","hfExWeight":"72:2538351","hfExPhone":"72:2538855","hfExMouth":"72:2539344","hfExRail":"72:2539834","hfExBar":"72:2540471","hfFingerKey":"72:2542223","hfModels":"72:2546239",supports:'72:2348998',runQ:'72:2187655',walkQ:'72:2211460',run26:"72:2035887",walk26:"72:2046806","home":"23:91711","rig":"72:664953","figures":"72:590405","work26":"72:1102098","example26":"72:1102099","keys26":"72:1115744","anim26":"60:409816","allposes":"23:91718","show26":"72:788716","details26":"72:844103","squat26":"72:1118010","clip26":"72:1271113","parts":"72:1632731","bank":"72:1581716","joint":"72:593109","hands":"75:3048812","accessories":"72:1633202","shoulders":"72:341059","neck":"72:518393"};
const note=message=>figma.ui.postMessage({type:'done',result:{note:message}});
async function readOnly(page){
 const miss=[];let cnt=0;
 const cast=caAvailable(),people=cast.filter(a=>a.id!=='aa');
 const movies=new Set(['hdCall','hdNod','hdBlink','hdLine','hdWink','hdLaugh']);
 const home=skGetMeta(page,'castHome')||{};
 const required=['caSheet1','caSheet2','caAndrey','hdMap','hdModel','hdSet','hdFull','hdRoom','hdLive'];
 for(const a of cast){
  if(a.id!=='em'){
   const base='ca'+a.id;
   for(const k of ['Walk','Run','Talk'])movies.add(base+k);
   for(const k of ['Home','Body','Poses','Face','Lips','Model','Base'])required.push(base+k)
  }
  for(const kind of a.id==='em'?['Head']:['Head','Body']){
   const sid=home.refs?.[a.id+kind],s=sid?await node(sid):null;
   const size=kind==='Head'?12:8;
   if(!s||s.removed||s.type!=='COMPONENT_SET'||s.children.length!==size||!s.children.every(n=>n.type==='COMPONENT'&&skGetMeta(n,'caRecord')?.actor===a.id))miss.push(a.title+' · '+(size===12?'голова':'корпус'))
  }
 }
 for(const k of [...movies,...required])if(!home.nav?.[k]||PAGES[k]!==home.nav[k])miss.push(k);

 for(const k of Object.keys(PAGES)){
   const n=await node(PAGES[k]);if(!n||n.removed){miss.push(k);continue}
   if(movies.has(k)){
    const m=skGetMeta(n,'motion'),data=skGetMeta(n,'caData');
    const tracks=n.children&&n.children.filter(z=>skId(z).startsWith('track-')&&z.manualKeyframeTracks?.OPACITY);
    if(m?.seq&&data?.chunks&&n.timelines?.length&&tracks?.length&&n.visible)cnt++;else miss.push(k);
    continue
   }
   if(['show26','details26','squat26','clip26','run26','walk26','runQ','walkQ','hfFold','hfHold','hfSport','haTurn','foRoll','foBend','foWalk','foRun','foJump','foPress','foSquat'].includes(k)){
    const meta=skGetMeta(n,'motion'),ok=n.children.some(z=>z.manualKeyframeTracks&&z.manualKeyframeTracks.OPACITY);
    if(meta&&meta.seq&&ok)cnt++;else miss.push(k)
   }
 }
 const app=await skPanelInit();if(!app.spine||!app.rope)miss.push('корпус или рукоятки');
 const countShoes=Object.keys(foCache.map).length;
 const base=await node(PAGES.foBaseSet);if(!base||base.children.length<32||!base.children.every(foNativeRole))miss.push('сборка стопы');
 if(countShoes<150||!foCache.sets.court||!foCache.sets.run||foCache.sets.run.children.some(n=>!foCache.map['court/'+foPair(n.variantProperties)]))miss.push('ракурсы обуви');
 const assets=Object.keys(hfProps).length+Object.keys(hfDual).length;if(assets!==78)miss.push('точки хвата предметов');
 note(miss.length?'Проверьте в макете — '+[...new Set(miss)].join(', ')+'.':'Всё на месте. Героев — '+people.length+', анимаций — '+cnt+', вариантов обуви — '+countShoes+', вариантов предметов — '+assets+'.')
}