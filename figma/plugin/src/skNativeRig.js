function skJointStrings(a){return a.exposedInstances.map(t=>[t.name,comp(t),t.visible])}
function skMakeKnobs(g,sets){
 const {reg}=g;
 for(const k of skLimbs){const src=reg[k];const main=skDF(sets[k+'root']);const p=src.parent,ix=p.children.indexOf(src);
 const a=skPlacedOrigin(p,src,main,skWords[k]);p.insertChild(ix,a);src.remove();reg[k]=a;
 }
 skExposeNode(reg.face);return g
}
function skNativePose(bank,g,sets,v,wa=0){
 const q='pose-'+v+'-'+wa;
 let m=skFind(bank,q);
 if(m)return m;
 const n=skComp(bank,'Ракурс='+skDirs8[v]+', Наклон='+skParam(wa),50+v*884,100,854,1012);
 try{
  const side=v>4?-1:1,u=skNeutral(v);u.waist=wa*side*.73;u.chest=wa*side*.27;u.neck=-wa*.2*side;
  skRotateParts(g,u);
  const a=skClone(n,g.reg.hip);
  const fig={reg:skAllKeys(a)};skMakeKnobs(fig,sets);
  skMark(n,q);skSetMeta(n,'view',{v,wa});n.description='Выберите всю фигуру. Для каждой руки и ноги можно изменить три угла. Углы указаны от исходного положения.';
  return n
 }catch(e){if(!n.removed)n.remove();throw e}
}
function skNestedAngle(n,k,d,angle){
 const limb=n.findOne(x=>x.type==='INSTANCE'&&x.name===skWords[k]);check(limb,'Нет '+k+' у '+n.name);
 const p=skPropAngle(k,d),ctl=d==='root'?limb:limb.findOne(x=>x.type==='INSTANCE'&&comp(x)&&Object.prototype.hasOwnProperty.call(comp(x),p));
 check(ctl&&comp(ctl)[p]!==undefined,'Нет '+p+' '+k);
 const o={};o[p]=skParam(angle);ctl.setProperties(o);
 check(comp(ctl)[p]===o[p],'Не выбран угол '+p);return ctl
}
async function skNativeTest(temp,v,n,files,info){
 const cell=skRect(temp,'Проба',230,190,854,1110,'ice',true);
 try{
 const e=skAt(cell,n,'Эмиль',0,50);info.pre=skJointStrings(e);
 await shot(files,cell,'initial',600);
 for(const k of ['la','rl']){
  skNestedAngle(e,k,'end',15);skNestedAngle(e,k,'mid',60);skNestedAngle(e,k,'root',30)
 }
 info.post=skJointStrings(e);await shot(files,cell,'turns',600);
 for(const k of ['la','rl']){
 const c=skNestedAngle(e,k,'mid',90);const id=Object.keys(c.componentProperties).find(a=>a.startsWith('Оси '));if(id){const z={};z[id]=true;c.setProperties(z)}
 }
 info.next=skJointStrings(e);await shot(files,cell,'bones',600);
 }finally{cell.remove()}
}
async function skNativeTry(page,z,v,temp,info,files){
 const kit=skBackbone(page),g=await skBuildFree(temp,z.poses.children[skFacePose[v]],kit,v);
 const section=skNativeDept(page),host=skNatBank(section,v);
 info.section=section.id;info.test=host.id;
 const sets=await skBuildControls(host,g,v,info);const m=skNativePose(temp,g,sets,v,0);
 await skNativeTest(temp,v,m,files,info)
}