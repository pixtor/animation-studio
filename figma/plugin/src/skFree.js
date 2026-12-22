const skDirs8=['Анфас','¾ влево','Профиль влево','Сзади ¾ влево','Сзади','Сзади ¾ вправо','Профиль вправо','¾ вправо'];
const skFacePose=[0,2,4,6,8,7,5,3],skHands=['ra','la'],skFeet=['rl','ll'],skLimbs=['ra','la','rl','ll'];
const skWords={ra:'Правая рука',la:'Левая рука',rl:'Правая нога',ll:'Левая нога'};
const skBodyKeys=['hip','waist','chest','neck','head'];
function skCenter(src,n){return inSpace(src,n,[n.width/2,n.height/2])}
function skId(n){return n.getPluginData('skel26')}
function skAllKeys(root,only=true){
 const out={};function walk(n){const k=skId(n);if(k){out[k]=n;if(k==='render'&&only)return}if(n.children&&n.type!=='INSTANCE'&&n.type!=='GROUP')for(const z of n.children)walk(z)}
 walk(root);return out
}
function skFrom(src,orig,ctx,p,tag,name=''){
 if(!orig)return null;const m=relMatrix(wrapInv(p===ctx?offset(0,0):toParent(ctx,p)),toParent(src,orig));
 const a=skClone(p,orig,m);if(name)a.name=name;if(tag)skMark(a,tag);return a;
}
function skJoin(ctx,p,q,tag,name,w){
 const f=skMark(skPivot(p,name,p===ctx?q:inLocal(ctx,p,q),w),tag);
 skSetMeta(f,'zero',f.relativeTransform);return f;
}
function skOn(parent,key){return parent.children.find(a=>skId(a)===key)}
function skCentreData(base){
 const t=child(base,'Верх'),b=child(base,'Брюки');check(t&&b,'Нужен Эмиль целиком');
 const garment=child(t,'Корпус'),coat=child(garment,'Олимпийка')||garment,hips=child(b,'Пояс брюк'),head=child(base,'Голова'),collar=child(base,'Край воротника');
 const all={};for(const k of skLimbs){const name=skWords[k];
 let port=child(k.endsWith('l')?b:base,name);let mask=null;
 if(!port&&k.endsWith('a')){mask=child(base,'Опора на пояс');port=mask&&mask.findOne(t=>t.name===name)}
 check(port&&port.type==='INSTANCE','Нет узла '+name+' '+base.name);
 const guide=jointGuide(port),m=toParent(base,port),joints=guide.map(v=>proj(m,v));
 all[k]={port,guide,m,joints,mask}
 }
 const hip=centroid2(all.rl.joints[0],all.ll.joints[0]);
 return {t,b,coat,hips,head,collar,all,hip}
}
function skNeutral(v=0){
 const obj={version:1,view:v,dx:0,dy:0,hip:0,waist:0,chest:0,neck:0,head:0,markers:false,contacts:false,emblem:true,keys:[]};
 for(const k of skLimbs)obj[k]={swing:0,fold:0,roll:0,aim:null,pin:false,reverse:false,anchor:0,layer:'auto'};
 return obj
}
function skHingeLayout(src,port,ctx,host,k,meta){
 const leg=k.endsWith('l'),l=leg?1:0,part=port.port,root=part.children.find(z=>z.type==='FRAME'&&z.name.includes(leg?'от таза':'поворот'));check(root,'Нужна новая конечность '+part.name);
 const names=skPartKeys[l];
 const tags={};tags[names[0]]='cap';tags[names[1]]='upper';tags[names[2]]='seam';tags[names[3]]='lower';
 const jointName=leg?'Колено · сгиб':'Локоть · сгиб',endName=leg?'Голеностоп':'Запястье';
 const ix=name=>{if(tags[name])return tags[name];if(/^Кисть/.test(name))return 'hand';if(name==='Манжета')return 'cuff';if(/^Часы/.test(name))return 'watch';if(name==='Кроссовок')return 'shoe';if(name==='Резинка и носок')return 'band';if(name==='Носок')return 'sock';return ''};
 const slot=skJoin(ctx,host,port.joints[0],k,skWords[k],leg?518:362);
 function descend(parent,f){
   for(const z of f.children){
    if(z.type==='FRAME'){const code=z.name===jointName?'bend':z.name===endName?'tip':'';check(code,'Лишний узел '+z.name);const g=skJoin(ctx,parent,skCenter(src,z),k+'-'+code,z.name,z.width);descend(g,z)}
    else if(z.type==='INSTANCE'){const code=ix(z.name);check(!!code,'Часть '+z.name);const t=skFrom(src,z,ctx,parent,k+'-'+code);if(code==='hand'||code==='watch'||code==='shoe'||code==='cuff'||code==='band')t.name=z.name}
   }
 }
 descend(slot,root);
 const reg=skAllKeys(slot),key=k+'-';check(reg[key+'tip']&&reg[key+'bend']&&reg[key+'seam']&&reg[key+'cap'],'Отсутствует стык '+k);
 const design=comp(reg[key+'seam']),pivots=port.joints;
 const turnAngle=normalizeDeg(ang(sub2(pivots[2],pivots[1]))-ang(sub2(pivots[1],pivots[0]))),side=Math.sign(turnAngle)||(k[0]==='l'?1:-1);
 const cap=reg[key+'cap'],mark=toParent(ctx,cap),reflection=mark[0][0]*mark[1][1]-mark[1][0]*mark[0][1]<0?-1:1;
 const role=comp(part);
 meta.limbs[k]={leg,points:pivots.map(round2),depth:host.name,side,reflection,role,design,turnAngle:r(turnAngle),tipCoupled:reg[key+'tip'].parent.id===slot.id};
 return slot;
}
async function skBuildFree(p,n,kit,v=0,config={}){
 const x=config.x||0,y=config.y||0;const top=skMark(skRect(p,config.name||'Эмиль · '+skDirs8[v],x,y,854,1012,null,false),'figure');
 try{
 const raw=skCentreData(n),{t,b,coat,hips,head,collar,all,hip}=raw;
 const cmp=await coat.getMainComponentAsync(),torso=kit.design(cmp.name);const M=toParent(n,coat);
 const coord=q=>proj(M,q),{parts,geom:g}=torso;
 const meta={pose:n.id,view:v,size:[854,1012],limbs:{},body:{hip:round2(hip),waist:round2(coord(g.pel)),chest:round2(coord(g.spine)),neck:round2(coord(g.neck)),head:round2(inSpace(n,head,[110,185]))},clothes:{part:cmp.name,sign:M[0][0]*M[1][1]-M[0][1]*M[1][0]<0?-1:1,band:g.band,up:g.up},poseMatch:n.name,at:[]};
 const body=meta.body,root=skJoin(top,top,hip,'hip','Таз · центр тяжести',976);
 function swing(host,depth){const wa=skJoin(top,host,body.waist,depth+'waist',depth?'Поясница · дальняя сторона':'Поясница',386),ch=skJoin(top,wa,body.chest,depth+'chest',depth?'Грудь · дальняя сторона':'Грудной отдел',532);return {wa,ch}}
 const drawOrder=n.itemReverseZIndex?n.children.slice().reverse():n.children.slice();
 const ranks=drawOrder.map(q=>q.name),farArms=[],midArms=[],nearArms=[],frontArms=[];
 for(const a of skHands){
  const q=all[a],ix=ranks.indexOf(q.mask?'Опора на пояс':skWords[a]);
  const lane=ix<ranks.indexOf('Брюки')?farArms:ix<ranks.indexOf('Верх')?midArms:ix<ranks.indexOf('Голова')?nearArms:frontArms;
  lane.push([ix,a]);
 }
 const drawArm=(host,pairs)=>{for(const [,k] of pairs.sort((a,b)=>a[0]-b[0])){
  const port=all[k];let group=host;
  if(port.mask){
    group=skMark(skRect(host,'Опора на пояс',0,0,854,1012),k+'-support');group.relativeTransform=relMatrix(wrapInv(toParent(top,host)),toParent(n,port.mask));
    for(const a of port.mask.children)if(a.isMask)skFrom(n,a,top,group,k+'-mask')
  }
  skHingeLayout(n,port,top,group,k,meta)
 }};
 if(farArms.length)drawArm(swing(root,'far-').ch,farArms);
 for(const q of (b.itemReverseZIndex?b.children.slice().reverse():b.children)){
   if(q.name==='Пояс брюк')skFrom(n,hips,top,root,'belt','Таз · пояс брюк');
   else{const name=q.name==='Правая нога'?'rl':'ll';skHingeLayout(n,all[name],top,root,name,meta)}
 }
 if(midArms.length)drawArm(swing(root,'mid-').ch,midArms);
 const {wa,ch}=swing(root,'');
 function mount(target,i,tag){const source=parts[i];if(!source)return;
   const shift=sub2(g.anchors[i],[source.width/2,source.height/2]),mat=relMatrix(M,offset(shift[0],shift[1]));
   const a=source.createInstance();target.appendChild(a);a.name=skChestNames[i];a.relativeTransform=relMatrix(wrapInv(toParent(top,target)),mat);skMark(a,tag);return a;
 }
 mount(wa,0,'low');mount(wa,1,'spinal');wa.appendChild(ch);mount(ch,2,'high');
 for(const [label,k] of [['Эмблема','logo'],['Дальняя эмблема','otherLogo']])skFrom(n,child(coat,label),top,ch,k);
 const neck=skJoin(top,ch,body.neck,'neck','Шея · основание',350);mount(neck,3,'neck-cloth');mount(ch,5,'undershirt');
 if(parts[5])skFrom(n,child(coat,'Цепочка'),top,ch,'pendant');
 mount(ch,4,'collar');
 if(!parts[5])skFrom(n,child(coat,'Цепочка'),top,ch,'pendant');
 drawArm(ch,nearArms);
 const headDriver=skJoin(top,ch,body.neck,'nod','Шея · наклон',366);
 const crown=skJoin(top,headDriver,body.head,'head','Голова · кивок',390);skFrom(n,head,top,crown,'face','Голова');
 if(collar)skFrom(n,collar,top,ch,'backCollar');
 drawArm(ch,frontArms);
 const reg=skAllKeys(top);
 for(const k of skLimbs){
  const tag=k+(meta.limbs[k].leg?'-shoe':'-hand');const pi=reg[tag];check(pi,'Нет '+tag);
  const a=meta.limbs[k].leg?[120,120]:[74,22],pt=inSpace(top,pi,a);check(dist2(pt,meta.limbs[k].points[2])<.2,'Стык '+k+' '+JSON.stringify([pt,meta.limbs[k].points]));
  const q=reg[k+'-seam'],origin=await q.getMainComponentAsync(),data=skGetMeta(origin,'anchor');check(data,'Нет схемы локтя/колена '+k);const d=meta.limbs[k];d.split=data[3];d.local=data[2];d.seamId=origin.id;d.capId=(await reg[k+'-cap'].getMainComponentAsync()).id;d.shoeAxis=meta.limbs[k].leg?comp(pi):null;d.contacts=d.leg?skShoeSupports(top,pi,d):skHandSupports(top,pi);
 }
 meta.spineId=parts[1].id;meta.neckId=parts[3].id;
 skSetMeta(top,'body',meta);skSetMeta(top,'state',skNeutral(v));
 return {top,reg,meta,state:skNeutral(v)}
 }catch(e){if(config.cleanup!==false)top.remove();throw e}
}