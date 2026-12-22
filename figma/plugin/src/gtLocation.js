const gtKnown={};
async function gtRefreshSources(page){
 const map={'sk-room':'72:590404','anim-room':'60:409816','edit-room':'72:1102098','rig-assets':'72:1581716',partShelf:'72:341059',spineRack:'72:518393','control-sources':'72:593109','sk-poses':'72:599901','rope-grid':'72:687221','rope-handles':'72:671784','gait-grid':'72:1841137'};
 for(const [key,id] of Object.entries(map)){
  const found=await node(id);
  if(!found||found.removed||skId(found)!==key){delete gtKnown[key];continue}
  let source=found;while(source&&source.type!=='PAGE')source=source.parent;
  if(source&&source.id===page.id)gtKnown[key]=found;else delete gtKnown[key]
 }
}
function gtSource(root,key){
 const found=gtKnown[key];if(found&&!found.removed){
  if(root.type==='PAGE'){let page=found.parent;while(page&&page.type!=='PAGE')page=page.parent;if(page&&page.id===root.id)return found}
  if(root.type==='SECTION'&&key==='rope-handles'&&skId(root)==='sk-room')return found
 }
 return null
}