function foDepthInk(v){
 return v.map(t=>t.type==='SOLID'?{...t,color:{r:t.color.r*.90,g:t.color.g*.90,b:t.color.b*.92}}:t)
}
function foHasShade(n){
 const data=n.getPluginData('footShade26');if(data)return data==='yes';
 const overrides=n.overrides.filter(s=>s.id!==n.id&&s.overriddenFields.includes('fills'));
 return overrides.length>=2
}
function foApplyShade(n,model,key){
 const source=foSkin(model,key),items=n.findAll(t=>t.type==='VECTOR');
 for(const [i,t] of items.entries()){
  const v=source[i];if(!v||v.name!==t.name||!v.f.length)continue;
  const paint=foDepthInk(v.f);
  const a=paint[0]?.color,b=t.fills[0]?.color;
  if(!a||!b||Math.max(Math.abs(a.r-b.r),Math.abs(a.g-b.g),Math.abs(a.b-b.b))>.001)t.fills=paint
 }
}