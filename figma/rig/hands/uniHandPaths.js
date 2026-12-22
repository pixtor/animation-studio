// Слои в абсолютных координатах сборки. Те же пути потребляют hdDrawLayers
// в Figma и отрисовщик сцены. Внутреннее отражение ладони применяется один раз.
const UH_MIRROR=[[-1,0,148],[0,1,0]],UH_HOT=[];
function uniHandCurve(d,m,warp){
 const a=m[0],b=m[1];
 return d.replace(/(-?(?:\d+\.?\d*|\.\d+))\s+(-?(?:\d+\.?\d*|\.\d+))/g,(raw,x,y)=>{
   x=+x;y=+y;
   if(warp){const q=warp(x,y);x=q[0];y=q[1]}
   return hfF(a[0]*x+a[1]*y+a[2])+' '+hfF(b[0]*x+b[1]*y+b[2])
 })
}
function uniHandPath(p,m,warp){
 const size=Math.hypot(m[0][0],m[1][0]);
 const fill=p.grad?.colors?.length&&(!p.fill||p.fill==='none')?p.grad.colors[0]:p.fill;
 return {...p,d:uniHandCurve(p.d,m,warp),fill:fill||'',w:hfF((p.w||0)*size)}
}
function uniHandMatrix(rec,d,k){
 const from=d.mat[k],w=proj(from,HF_PIN),c=UH_SKIN[rec.actor];
 const y=[from[0][1],from[1][1]],base=vlen(y);
 check(base>.03,'Нулевой масштаб кисти.');
 const size=rec.actor==='em'?base:c.size,axis=mul2(y,size/base);
 const a=axis[1],b=axis[0];
 return [[a,b,w[0]-74*a-22*b],[-b,a,w[1]+74*b-22*a]]
}
function uniHandShapes(t){
 // Кешируются локальные кривые, но не палитра, матрица, предметы или хват.
 const key=JSON.stringify({...t,side:'Левая',pin:false,guides:false});
 const i=UH_HOT.findIndex(x=>x.key===key);
 if(i>=0){const hit=UH_HOT.splice(i,1)[0];UH_HOT.push(hit);return hit.model}
 const model=t.prop>7?uniPropShape(t):hfDesign(t);
 if(UH_HOT.length>=32)UH_HOT.shift();
 UH_HOT.push({key,model});return model
}
function uniHandPalette(id,raw){
 const c=UH_SKIN[id]||UH_SKIN.em;
 const far=c.far&&raw.some(g=>g.paths.some(p=>p.fill===c.far));
 const skin=far?c.far:c.skin,shade=far?c.farDark:c.dark;
 const paint={[HF_SKIN]:skin,[HF_INK]:c.ink,[HF_DARK]:shade,[HF_DEEP]:shade};
 return {...c,skin,shade,paint}
}
function uniHandInk(state,z){
 const {id,m,c,model,t,size}=state;
 let d=z.d;
 const flat=t.flat&&haCanRest(t);
 const bare=id!=='em'&&!flat;
 const palm=z.g==='Ладонь';
 if(bare&&palm){
  if(z.n==='Край запястья')return null;
  if(d.startsWith('M 57 22 C 57 13.4')){
    // Ладонь продолжается из запястья. У открытой руки нет шва по линии сгиба.
    d=d.replace(/^M 57 22 C 57 13\.4 64\.5 8 74 8 C 83\.5 8 91 13\.4 91 22/,'M 91 22');
    d=d.replace(/57 22 Z/,'57 22');
  }
 }
 const align=bare&&palm?(x,y)=>{
  const w=1-hfRamp(22,46,y);
  const sx=1+w*(c.wrist/(17*size)-1);
  const dy=id==='il'||id==='tm'||id==='kr'||id==='ak'?-3.12*w/size:0;
  return [74+(x-74)*sx,y+dy]
 }:null;
 const path={name:z.g+' · '+z.n,d,fill:c.paint[z.f]||z.f||'',stroke:c.paint[z.s]||z.s||'',w:z.w||0};
 if(z.opacity!=null)path.opacity=z.opacity;
 if(id!=='em'){
   if(palm&&z.n==='Контур')path.w=c.line*(flat?1:2)/size;
   else if(z.n==='Контур пальца'&&c.line>2.5&&!model.h.reach){
     path.stroke=c.ink;path.w=(c.line-2.5)*.49
   }
 }
 return uniHandPath(path,m,align)
}
function uniHandObject(st,key,assets){
 if(st.t.prop>7)return uniItemLayers(st,key);
 const {k,m,t}=st,bank=uniHandAssetBank(assets),item=bank?.props?.[t.prop+'_'+t.v];
 if(!item?.[key]?.length)return [];
 const slot=item.slot,pt=hfSocket(t);
 const rot=(t.prop>2?-hfNormal(t):0)-(slot.rot||0);
 const move=relMatrix(m,spinM(slot.pt,rot,pt));
 const label=HF_PROP_NAMES[t.prop]+(key==='near'?' · перед пальцами':' · в хвате');
 const make=(paths,tail='')=>({key:k+'Item'+key+tail,name:label,handPart:k,propPart:t.prop,
    itemDepth:key,paths:paths.map(p=>uniHandPath(p,move))});
 const list=item[key];
 // Маска воды заканчивается у кромки, крышка остаётся отдельной группой.
 const end=t.prop===4&&list.some(p=>p.mask)?list.findIndex(p=>p.name==='Контур бутылки'):-1;
 if(end>0)return [make(list.slice(0,end)),make(list.slice(end),'Cap')];
 return [make(list)]
}
function uniHandWire(st){
 const {t,k,wrist,socket,fingers}=st,paths=[];
 const draw=(name,d,fill='',stroke='',w=0)=>paths.push({name,d,fill,stroke,w});
 if(t.guides){
   const axis=fingers.map(f=>hfLine([wrist,...f.points],false)).join(' ');
   draw('Обводка костей',axis,'','#15314C',3.65);
   for(const f of fingers){
     const pc=f.points;
     draw(f.name+' · фаланги',hfLine([wrist,...pc],false),'',f.index===4?'#FFB34B':'#22D5DA',1.85);
     draw(f.name+' · суставы',pc.map((p,i)=>hfDisk(p,i?2.08:2.66)).join(' '),'#FFFFFF','#15314C',1.05)
   }
   draw('Запястье',hfDisk(wrist,3.8),'#FFB34B','#15314C',1.35)
 }
 if(t.pin){
  const [x,y]=socket,axis=hfLine([[x-17,y],[x+17,y]],false)+' '+hfLine([[x,y-9],[x,y+9]],false);
  draw('Ось хвата',axis,'','#15314C',3.2);
  draw('Направление',axis,'','#FFB34B',1.62);
  draw('Хват',hfDisk(socket,5.25),'#FF953D','#15314C',1.47);
  draw('Центр',hfDisk(socket,1.9),'#FFFFFF')
 }
 return paths.length?{key:k+'FingerGuides',name:'Суставы пальцев · '+t.side.toLowerCase(),handPart:k,guidePart:true,paths}:null
}
function uniHandNative(st,assets){
 const {t,k,model,m}=st,{stack,h}=model;
 const out=[],seen={};
 let paths=[],index=0;
 function flush(){
   if(!paths.length)return;
   const suffix=index++?'Tips':'Hand';
   out.push({key:k+suffix,name:t.side+' кисть · '+t.p,handPart:k,paths});
   paths=[]
 }
 if(h.aperture&&!t.prop){
   const rect='M -12 -16 L 160 -16 L 160 170 L -12 170 Z ';
   const cut=rect+hfDisk(h.aperture,h.aperture[2]+.32);
   paths.push(uniHandPath({name:'Просвет под предмет',d:cut,mask:true,rule:'EVENODD',fill:'#FFFFFF'},m))
 }
 for(const z of stack){
   if(z.plate){
    if(seen[z.plate])continue;
    const groups=uniHandObject(st,z.plate,assets);
    if(!groups.length&&t.prop>7)continue;
    if(groups.length){
     flush();out.push(...groups);seen[z.plate]=true;continue
    }
    check(!z.hook,'Нет векторного предмета «'+HF_PROP_NAMES[t.prop]+'» в проекции '+t.v+'.')
   }
   const ink=uniHandInk(st,z);
   if(ink)paths.push(ink)
 }
 flush();
 // Узкая заливка пересекает стык по запястью, чтобы между совпадающими
 // векторными гранями при масштабировании не появлялся светлый шов.
 if(st.id!=='em'&&!t.flat){
   const hand=out.find(q=>q.key===k+'Hand');
   if(hand){
    const y=st.id==='il'||st.id==='tm'||st.id==='kr'||st.id==='ak'?-3.12:0;
    const r=st.c.wrist-.63;
    const cut=spinM([0,0],ang([st.mat[0][1],st.mat[1][1]])-90,st.wrist);
    const seam=hfLine([[-r,y+.8],[-r+.36,y-1.6],[r-.36,y-1.6],[r,y+.8]]);
    const path=uniHandPath({name:'Нахлёст у запястья',d:seam,fill:st.c.skin},cut);
    const root=hand.paths.findIndex(p=>p.name==='Ладонь · Запястье');
    hand.paths.splice(root>=0?root+1:hand.paths.length,0,path)
   }
 }
 return out
}
function uniHandFrame(rec,d,k,raw){
 const t=uniHandPose(rec,k),id=rec.actor;
 const mat=uniHandMatrix(rec,d,k),m=k==='ra'?relMatrix(mat,UH_MIRROR):mat;
 const model=uniHandShapes(t),size=Math.hypot(m[0][0],m[1][0]);
 const c=uniHandPalette(id,raw);
 const fingers=model.h.hand.map(f=>({index:f.i,name:HF_NAMES[f.i],angles:f.angs.slice(),points:f.screen.map(p=>proj(m,p))}));
 const wrist=proj(mat,HF_PIN),socket=proj(m,hfSocket(t));
 return {k,t,id,mat,m,model,raw,c,size,fingers,wrist,socket}
}
