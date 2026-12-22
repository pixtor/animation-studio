const foCache={sets:{},map:{},skin:{},cloud:{},memory:{}};
function foIndex(t,set){
 if(!set||set.type!=='COMPONENT_SET')return;
 foCache.sets[t]=set;
 for(const n of set.children){const p=n.variantProperties;if(p&&p['Ракурс']&&p['Фаза'])foCache.map[t+'/'+foPair(p)]=n}
 foCache.skin={};foCache.cloud={};foCache.memory={}
}
async function foInit(z){
 foIndex('run',z.shoes);
 if(PAGES.foCourtSet)foIndex('court',await node(PAGES.foCourtSet))
}
function foMaster(model,key){
 const n=foCache.map[model+'/'+key];check(n&&!n.removed,'Не найден рисунок обуви · '+key);
 return n
}
function foCapture(part){
 const nodes=part.findAll(t=>t.type==='VECTOR'),out=[];
 for(const n of nodes){
  let show=n.visible,p=n.parent;
  while(p&&p.id!==part.id){if(!p.visible)show=false;p=p.parent}
  const a=toParent(part,n),name=n.name,paths=n.vectorPaths.map(p=>({rule:p.windingRule,s:cPath(p.data,a)}));
  const f=n.fills,s=n.strokes,w=n.strokeWeight,join=n.strokeJoin,cap=n.strokeCap;
  out.push({name,visible:show,paths,f,s,w,o:n.opacity,cap,join,rim:s.length?w/2:0})
 }
 return out
}
function foSkin(model,key){
 const token=model+'/'+key;
 if(!foCache.skin[token])foCache.skin[token]=foCapture(foMaster(model,key));
 return foCache.skin[token]
}
function foCloud(model,key){
 const token=model+'/'+key;if(!foCache.cloud[token])foCache.cloud[token]=foSamples(foSkin(model,key));
 return foCache.cloud[token]
}
function foVector(parent,v,warp){
 const data=warp?foShapeData(v,warp):v.paths.map(p=>({windingRule:p.rule,data:cData(p.s)}));
 const t=skVector(parent,v.name,data,v.f,v.s,v.w,v.cap,v.join);
 if(v.o!==1)t.opacity=v.o;
 if(!v.visible)t.visible=false;
 return t
}
function foWires(layer,plan,z,active=0,compact=false){
 const {B,D,E,H,T}=plan,A=FO_A;
 const heel=mix2(A,H,.74),fore=mix2(D,E,.85),ink='#122238',line='#3FF4D4',amber='#FFB143';
 const pts=[A,heel,B,D,fore],body=skWire([heel,A,B,D,fore]),tie=skWire([heel,B]),ground=skWire([heel,z.h])+' '+skWire([fore,z.t]);
 skJointCurve(layer,'Связь с подошвой',tie+' '+ground,ink,3.8,.87);
 skJointCurve(layer,'Свод и контакты',tie+' '+ground,'#FFFFFF',1.55);
 skJointCurve(layer,'Контур костей',body,ink,6.1);
 skJointCurve(layer,'Голеностоп · плюсна · носок',body,line,2.9);
 skDots(layer,'Суставы',pts,line,ink,3.9,1.56);
 skDots(layer,'Сгиб у пальцев',[B],amber,ink,4.6,1.6);
 skDots(layer,'Голеностоп',[A],ink,'paper',5,1.6);
 skDots(layer,'Ось вращения',[A],'paper',ink,2,.8);
 skDots(layer,'Пятка и носок',[z.h,z.t],amber,ink,3,1.35);
 if(active){const p=active===1?z.c:active===2?z.h:z.t;skJointCurve(layer,'Фиксатор',skWire([add2(p,[-6,1.7]),add2(p,[6,1.7])]),'#D45917',2.4)}
 layer.locked=true
}
function foRenderVectors(p,q,plan,shade=false){
 const {pr,fn}=plan;for(const v of foSkin(q.model,plan.source)){
   if(!v.visible)continue;
   foVector(p,shade?{...v,f:foDepthInk(v.f)}:v,fn)
 }
}
function foBodyTag(n,q,key){
 const plan=foPlan(q,key),m=foModel(q);
 skSetMeta(n,'footForm',{name:m.name,model:m.id,view:key,ankle:FO_A,heel:round2(plan.H),ball:round2(plan.B),toes:round2(plan.D),end:round2(plan.E),base:round2(plan.T),flex:m.max});
 return n
}
function foCourtPalette(n,v){
 const white='#FFF9E9',liner='#284050',navy='#1B293F',teal='#087B7E',red='#EF732A',canvas='#EDE6D6',tan='#CB8950',gum='#99552F';
 let fill=canvas,stroke=navy;
 if(/^Шнуровка/.test(n)){fill=white;stroke=liner}
 else if(/Накладка на мыске|Мысок сверху|^Внутренняя сторона/.test(n))fill=white;
 else if(/Подошва под пяткой|Тень под пяткой|^Протектор$|Шов протектора|Защита мыска|^Подошва$/.test(n))fill=tan;
 else if(/Опора под|Подушечка|^Под пяткой|^Передняя опора|Протектор под пяткой|Опора на пятке/.test(n))fill=gum;
 else if(/Рант|рант|Ободок протектора|Подошва при|^Открытый край|Край протектора/.test(n))fill=white;
 else if(/канавка|Край протектора|Шов мыска|шов мыска|Шов у подъёма|Складка на перекате/.test(n)){fill=liner;stroke=liner}
 else if(/Вырез|Подкладка|Складка задника|^Дальний край|^Пятка|Накладка на пятке|Сгиб язычка/.test(n))fill=liner;
 else if(/Задник$/.test(n))fill=v==='Сзади'?canvas:teal;
 else if(/Боковая вставка|Накладка снаружи|Внутренний свод/.test(n)){fill=teal;stroke=teal}
 else if(/Накладка изнутри|Сгиб у пальцев/.test(n))fill=red;
 else if(/Язычок/.test(n))fill='#D4C8B2';
 else if(/Кант/.test(n))fill=navy;
 return [fill,stroke]
}
function foCourtSource(p,key){
 const [v,i]=foFields(key),o=foBones(v,i),z=foSkin('run',key),deep=foDeep(v);
 const low=deep?[0,1]:o.n,flank=!deep;
 function height(a){
  const u=dp(sub2(a,FO_A),low),d=foSmooth(u,5,45);
  return pointM(a,low,(u<0?-u*(deep?.037:.105):-d*2.15))
 }
 for(const v0 of z){
   const name=v0.name,lace=name.startsWith('Шнуровка'),insert=/Боковая вставка|Внутренний свод/.test(name);
   const [F,S]=foCourtPalette(name,v),f=v0.f.length?skPaint(F):[],s=v0.s.length?skPaint(S):[];
   const light=/Язычок|Круглый шов|Шов мыска/.test(name);
   const t={...v0,name,f,s,w:lace?1.54:light?Math.min(v0.w,1.65):v0.w};
   const [b0,b1]=cBounds(v0.paths[0].s),mid=centroid2(b0,b1);
   const tongue=z.find(t=>t.name==='Язычок'),tb=tongue?cBounds(tongue.paths[0].s):null;
   const cv=a=>{
     if(lace||insert||name==='Язычок'||name==='Сгиб язычка'){
       const axis=deep?[0,1]:o.n,proj0=dp(sub2(a,mid),axis);
       if(lace)a=pointM(a,axis,-proj0*.29);
       if(insert)a=mix2(mid,a,.87);
       if((name==='Язычок'||name==='Сгиб язычка')&&(v==='Профиль'||v==='Три четверти'||v==='Спереди'||v==='Ближе к профилю'||v==='Ближе к анфасу'))a=pointM(a,axis,Math.max(0,-dp(sub2(a,tb?centroid2(tb[0],tb[1]):mid),axis))*.22)
     }
     return height(a)
   };
   foVector(p,t,cv);
   if(name==='Накладка на пятке'||name==='Задник'&&flank){
     const n=low,d=deep?[-1,0]:o.d,P=height(mid),w=clamp2(dist2(b0,b1)*.14,3,7),h=1.6;
     if(!/Упор/.test(v)&&i<3){
       skJointCurve(p,'Петля · апельсин',skWire([pointM(P,d,-w),pointM(P,d,w)]),'#FF8B32',3.3)
     }
   }
   if(insert&&v0.visible&&flank&&dist2(b0,b1)>23){
     const a0=v0.paths[0].s[0].s[0],pos=cv(cvEval(a0,.4)),pos2=cv(cvEval(a0,.78));
     if(dist2(pos,pos2)>6)skJointCurve(p,'Кант · апельсин',skWire([pos,pos2]),'#FF9A33',2.15)
   }
   if(/^(Рант|Рант · опора на мысок|Рант на пятке|Рант на перекате)$/.test(name)){
      const path=v0.paths[0].s[0];
      if(path.s.length>1){
       let head=[path.s[0]];
       for(const co of path.s.slice(1)){
        const vec=toUnit(co[0],co[co.length-1]);
        if(dp(vec,deep?[1,0]:mul2(o.d,-1))<.28)break;
        head.push(co)
       }
       if(dist2(head[0][0],head[head.length-1][head[head.length-1].length-1])>32&&name==='Рант'&&i<3&&v!=='Сзади ¾'){
         const path=cData(foWarpCurve([{a:head[0][0],s:head,z:false}],a=>pointM(height(a),low,4.45)));
         skJointCurve(p,'Окантовка подошвы',path,linerColor(),1.72)
       }
      }
   }
 }
 function linerColor(){return '#285360'}
 foBodyTag(p,foConfig({model:'court'}),key)
}
