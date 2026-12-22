async function skInstallDials(views,finalize=false){
 const page=await skPage(),z=await getAssembly(),kit=skBackbone(page),temp=skRect(page,'Эмиль · сверка настроек',-9100,2900,4700,4500),info={sets:[],time:Date.now(),frames:[],issues:[]},files=[];await skFonts();
 try{
 const s=skNativeDept(page),bank=skNatSamples(page);
 info.bank=bank.id;info.section=s.id;
 if(!skFind(bank,'rig-sources'))for(const v of views){
  const g=await skBuildFree(temp,z.poses.children[skFacePose[v]],kit,v);
  try{
   skProgress('Суставы · '+skDirs8[v]);
   const host=skNatBank(s,v);const sets=await skBuildControls(host,g,v,info);
   for(const a of skLeans){
    const t=skNativePose(bank,g,sets,v,a);skNatSeat(t);info.frames.push([v,a,t.id])
   }
   const f=skFind(bank,'pose-'+v+'-0'),w=skAt(temp,f,'Поза',0,0);
   try{
    info.issues.push([v,'Объекты',w.exposedInstances.length]);
    await shot(files,w,'test'+v,425);
    for(const k of skLimbs){skNestedAngle(w,k,'end',15);skNestedAngle(w,k,'mid',60);skNestedAngle(w,k,'root',30)}
    await shot(files,w,'turn'+v,500)
   }finally{w.remove()}
  }finally{g.top.remove()}
  await new Promise(ok=>setTimeout(ok,35))
 }
 const current=z.poses.parent,legacy=skFind(page,'archive')||await node('72:278870');
 info.originals={parent:shortRec(current),frame:shortRec(z.poses),modes:[current.layoutMode,current.clipsContent,z.poses.layoutMode,z.poses.clipsContent],last:z.poses.children.slice(-7).map(a=>[...shortRec(a),a.layoutPositioning]),labels:current.children.filter(z=>z.y>10450).map(a=>shortRec(a)),legacy:shortRec(legacy)};
 if(finalize){const set=skNatPack(bank);info.component=set.id;info.props=props(set)}
 }catch(e){info.err=skError(e)}finally{temp.remove()}
 info.runtime=Date.now()-info.time;return {info,files,note:'Независимые настройки суставов'}
}