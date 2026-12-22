async function hfPreviewRead(prop,view){
 const id=String(prop)+'_'+view;
 const m=hfProps[id];check(m&&!m.removed,'Не найден исходный предмет.');
 const pos=hfSlot(m),src=m.absoluteTransform,parts={};
 for(const k of pos.depth){
  const n=m.children.find(q=>q.name===(k==='near'?'Перед пальцами':'За пальцами'));
  if(!n)continue;
  const box=n.absoluteRenderBounds;
  if(!box||box.width<1||box.height<1)continue;
  const px=await n.exportAsync({format:'PNG',constraint:{type:'WIDTH',value:Math.max(8,Math.min(422,Math.round(box.width*1.9)))}});
  parts[k]={x:hfF(box.x-src[0][2]-pos.pt[0]),y:hfF(box.y-src[1][2]-pos.pt[1]),w:hfF(box.width),h:hfF(box.height),src:figma.base64Encode(px)}
 }
 return {id,rot:pos.rot,parts}
}
async function hfSendArt(e){
 const p=e.prop,v=e.v;
 if(!Number.isInteger(p)||p<1||p>7||!Number.isInteger(v)||!hfAllowed(p).includes(v))return;
 let thumb=null;
 try{thumb=await hfPreviewRead(p,v)}catch(x){}
 figma.ui.postMessage({type:'hfArt',id:p+'_'+v,thumb})
}