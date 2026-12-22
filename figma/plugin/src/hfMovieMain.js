const skPixels=()=>({w:Math.round(figma.viewport.bounds.width*figma.viewport.zoom),h:Math.round(figma.viewport.bounds.height*figma.viewport.zoom)});
const skDevice=skPixels(),skHPanel=Math.max(450,Math.min(789,skDevice.h-122));
function skRetarget(){
 const view=skPixels();let x=view.w-446,y=Math.max(24,Math.round((view.h-skHPanel-50)/2));
 if(typeof figma.ui.reposition==='function')try{figma.ui.reposition(figma.viewport.bounds.x+Math.max(8,x)/figma.viewport.zoom,figma.viewport.bounds.y+y/figma.viewport.zoom)}catch(e){}
}
function skFramePlayer(t,extra=true){
 if(!t)return;
 figma.viewport.scrollAndZoomIntoView([t]);
 const view=skPixels(),side=Math.min(458,view.w*.58),room=Math.max(130,view.w-side-40);
 const size=t.absoluteBoundingBox||{x:t.x,y:t.y,width:t.width,height:t.height};
 let z=Math.min(room/Math.max(1,size.width),Math.max(250,view.h-180)/Math.max(size.height,1),extra?1.06:1)*.92;
 const castIndex=!extra&&(t.id===PAGES.caSheet1||t.id===PAGES.caSheet2);
 const duo=castIndex&&t.id===PAGES.caSheet2&&figma.currentPage.children.find(n=>n.id===PAGES.caAndrey);
 const span=duo?Math.max(size.height,duo.y+duo.height-size.y):0;
 if(castIndex)z=Math.min(room*.985/Math.max(1,size.width),span?Math.max(260,view.h-155)/span:1);
 z=Math.max(.012,Math.min(1.45,z));
 figma.viewport.zoom=z;
 z=figma.viewport.zoom;
 const top=span?Math.max(56,Math.min(view.h*.19,(view.h-span*z)*.5)):Math.max(54,Math.min(view.h*.095,112));
 figma.viewport.center={x:size.x+size.width*.5+side*.5/z,y:castIndex?size.y+(view.h*.5-top)/z:size.y+size.height*.5+15/z}
}
let skApp,skBusy=false,skShifted=false,skLastId='',skOpened=false;
const skQueue=[];
function skHere(){
 const a=figma.currentPage.selection;return a.length===1?skPanelFocus(a[0]):null
}
async function skGoto(id){
 const t=await node(id);check(t,'Лист не найден');
 let p=t;while(p&&p.type!=='PAGE')p=p.parent;check(p,'Лист не найден');
 if(p.id!==figma.currentPage.id)await figma.setCurrentPageAsync(p);
 figma.currentPage.selection=[];skFramePlayer(t,false);return t
}
function skShowData(data,message='',seq=-1){
 skLastId=data.id;figma.ui.postMessage({type:'state',data,message,seq});
}
function skInspectSelection(){
 if(!skApp)return;
 if(skBusy){skShifted=true;return}
 try{const x=skPanelState(skHere());skShowData(x,'',-1)}catch(err){skShowData({kind:'none',id:'',view:1},String(err.message||err))}
}
function skPanelWarning(e,q){figma.ui.postMessage({type:'error',note:String(e.message||e),seq:q})}
async function skTaskLoop(){
 if(skBusy)return;skBusy=true;
 try{
  if(!skApp)skApp=await skPanelInit();
  if(!skOpened){figma.ui.postMessage({type:'boot',config:skApp.info});skOpened=true}
  while(skQueue.length){
   const e=skQueue.shift();
   try{
    if(e.type==='center'){
     const f=skHere();if(f&&f.kind!=='library'){skRetarget();skFramePlayer(f.node);skShowData(skPanelState(f),'Фигура в центре рабочей области.',e.seq)}else{await skGoto(skMenuIds.homepage);skShowData(skPanelState(null),'Выберите один из трёх примеров.',e.seq)}continue
    }
    if(e.type==='go'){
     if(e.key==='check'){await readOnly(skApp.page);continue}
     const tag=skNewLinks[e.key]||PAGES[e.key];check(typeof tag==='string','Нет такого листа');
     const t=await skGoto(tag);
     if(e.key.startsWith('ca')||e.key.startsWith('hd')){const snap=skPanelFocus(t);if(snap&&[...CA_KINDS,'free'].includes(snap.kind))figma.currentPage.selection=[t];skShowData(skPanelState(skHere()),t.name,e.seq)}else if(e.key.startsWith('fo')||e.key.startsWith('hf')||e.key.startsWith('ha')){
      const snap=skPanelFocus(t);if(snap&&['hand','handSource','handMotion','handProp','handLibrary','free','foot','footSource','footMotion'].includes(snap.kind))figma.currentPage.selection=[t];
      skShowData(skPanelState(skHere()),t.name,e.seq)
     }else if(e.key==='example26'){figma.currentPage.selection=[t];skShowData(skPanelState(skPanelFocus(t)),'Выберите ключ 01 или 02.',e.seq)}
     else{if(e.key==='squat26'||e.key==='show26'||e.key==='details26'||e.key==='clip26'||e.key==='run26'||e.key==='walk26'||e.key==='runQ'||e.key==='walkQ')figma.currentPage.selection=[t];skShowData(skPanelState(skHere()),t.name,e.seq)}
     continue
    }
    const f=skHere(),cur=f?f.node.id:'';
    if(e.type!=='refresh'&&e.type!=='new'&&cur!==e.id){skShowData(skPanelState(f),'Выбор изменился. Настройки обновлены.',e.seq);continue}
    if(e.type==='caExport'){
     figma.ui.postMessage({type:'motionDownload',seq:e.seq,clip:uniExportMotion(f)})
     continue
    }
    const result=await skPanelDispatch(skApp,f,e);
    if(result.select){
     let page=result.select;while(page&&page.type!=='PAGE')page=page.parent;check(page,'Не найдена страница результата.');
     if(figma.currentPage.id!==page.id)await figma.setCurrentPageAsync(page);
     const t=result.select;figma.currentPage.selection=[t];skFramePlayer(t)
    }
    if(e.type!=='refresh'&&typeof figma.commitUndo==='function')figma.commitUndo();
    skShowData(result.data,result.message||'',e.seq)
   }catch(err){skPanelWarning(err,e.seq)}
  }
 }catch(err){skQueue.length=0;skPanelWarning(err,-1)}
 finally{skBusy=false;if(skShifted){skShifted=false;const f=skHere();if((f?f.node.id:'')!==skLastId)skInspectSelection()}}
}
if(figma.command==='askar-sheet')akBoardCommand();
else if(figma.command==='timer-sheet')akBoardCommand('tm');
else if(figma.command==='koresh-sheet')akBoardCommand('kr');
else{
figma.showUI(__html__,{width:428,height:skHPanel,title:TITLE,themeColors:true});
skRetarget();
figma.on('selectionchange',skInspectSelection);
figma.on('currentpagechange',skInspectSelection);
figma.ui.onmessage=e=>{
 if(!e||!e.type)return;
 if(e.type==='hfArt'){if(skApp)hfSendArt(e);return}
 if(e.type==='cancel'){if(skApp)skApp.cancelled=true;return}
 const a=skQueue[skQueue.length-1];
 if(a&&(e.type==='caBody'||e.type==='hdEdit'||e.type==='hdAll'||e.type==='point'||e.type==='axis'||e.type==='foChange'||e.type==='foot'||e.type==='fingers'||e.type==='pair')&&a.type===e.type&&a.id===e.id&&a.key===e.key&&a.k===e.k)skQueue.pop();
 skQueue.push(e);skTaskLoop()
};
}
