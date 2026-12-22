const skNW=854,skNH=1012;
function skNativeDept(page,make=true){
 let s=skFind(page,'control-sources');if(!s&&make){const b=[52780,0,25480,28020];skSpace(page,...b);s=skSection(page,'control-sources','Эмиль · Углы суставов',...b,'#E7EFF5')}return s
}
const skDoF={end:[0,-30,-15,15,30],mid:[0,15,30,45,60,75,90,105,120],root:[0,-45,-30,-15,15,30,45,60,75,90]};
function skValues(v,k,depth){
 const a=skDoF[depth].slice(),leg=k.endsWith('l');
 if(depth==='root'&&leg)return [0,-45,-30,-15,15,30,45,60];
 if(depth==='mid'&&(v===0||v===4)&&leg)return [0,10,20,30,45,60,75,90];
 return a
}
function skPropAngle(k,q){
 const desc=skJointsID(k);
 return q==='end'?desc[3]:q==='mid'?desc[2]:desc[1]
}
function skParam(v){return (v>0?'+':'')+v+'°'}
function skViewFactor(v,k,depth){
 const left=k[0]==='l',leg=k.endsWith('l'),fr=v===0||v===4;
 const sign=fr?(v===0?1:-1)*(left?1:-1):v>4?-1:1;
 if(depth==='end')return sign;
 if(depth==='root')return fr?-sign:sign;
 return leg?-sign:sign
}
function skNatBank(sec,v){
 const tag='angle-'+v;let host=skFind(sec,tag);
 if(!host){
  host=skMark(skRect(sec,skDirs8[v]+'  /  Суставы',150,150+v*3470,25180,3320,'paper',true),tag);
  skHead(host,'0'+(v+1)+'   '+skDirs8[v], 'Углы отсчитываются от нейтральной позы. Выберите «Свободную позу» для настройки фигуры.',41)
  for(const [j,k] of skLimbs.entries()){
   const x=52+6270*j;
   skText(host,skWords[k],x,150,38,'bold','ink');
   for(const [q,y] of [['root',285],['mid',1220],['end',2155]]){
    const row=skMark(skRect(host,skPropAngle(k,q),x,y,6256,919,j%2?'ice':'tint',true),k+'-row-'+q);
    skText(row,skPropAngle(k,q),32,26,27,'bold','nav');
   }
  }
  skSubLink(host,'23:91711','Сборка персонажа',58,3190,29,'assembler');
 }
 return host
}
function skAtOrigin(target,orig,source,tag,expose=true){
 const m=orig.relativeTransform,inst=source.createInstance();target.appendChild(inst);inst.name=tag;
 inst.relativeTransform=relMatrix(m,offset((orig.width-inst.width)/2,(orig.height-inst.height)/2));if(expose)skExposeNode(inst);return inst
}
function skChildOrder(n,ns){const a=n.children.slice();return ns.slice().sort((x,y)=>a.indexOf(x)-a.indexOf(y))}
function skPrepToggle(parent,n,key){const v=n.componentPropertyReferences||{};n.componentPropertyReferences=Object.assign({},v,{visible:key});return n}
function skSetAngle(row,angle,degree,v,k,depth){
 const name=skPropAngle(k,depth),label=name+'='+skParam(angle);
 const w=depth==='end'?(k.endsWith('a')?242:252):k.endsWith('a')?362:518;
 const src=skComp(row,label,26,150,w,w);
 skSetMeta(src,'dof',{v,k,depth,angle,degree});return src
}
function skAppendAngle(root,k,depth,parts,v){
 const row=skFind(root,k+'-row-'+depth),w=6230;
 const ordered=parts.slice().sort((a,b)=>a[0]-b[0]),step=w/ordered.length;
 function place(c,raw=false){
  const pos=ordered.findIndex(a=>a[1].id===c.id);check(pos>=0,'Индекс сгиба '+c.name);
  c.x=step*(pos+.5)-c.width/2+(raw?13:0);c.y=(depth==='end'?385:depth==='mid'?348:294)-c.height*.5+(raw?90:0);
  if(raw)skText(row,skParam(ordered[pos][0]),13+step*(pos+.5),834,26,'bold','ink','center')
 }
 parts.forEach(z=>place(z[1],true));
 const comps=parts.map(z=>z[1]),s=figma.combineAsVariants(comps,row);
 s.name='Эмиль / Скелет / '+skDirs8[v]+' / '+skWords[k]+' / '+skPropAngle(k,depth);s.strokes=[];s.fills=[];s.clipsContent=false;
 s.resizeWithoutConstraints(w,702);s.x=13;s.y=90;for(const c of comps)place(c);
 skMark(s,'settings');check(s.componentPropertyDefinitions[skPropAngle(k,depth)].variantOptions.length===parts.length,'Параметр '+s.name);
 if(depth==='mid'){
  let field='Оси '+(k.endsWith('a')?'руки':'ноги');
  const ctrl=s.addComponentProperty(field,'BOOLEAN',false);
  for(const src of comps){const f=skFind(src,'bone-guide');if(f)skPrepToggle(src,f,ctrl)}
 }
 return s
}
function skDecline(old,id){const c=skGetMeta(old,'dof');return c&&c.angle===id}
function skDF(set,a=0){const inst=set.children.find(n=>skDecline(n,a));check(inst,'Нет угла '+a+' · '+set.name);return inst}
function skServed(input,k,depth){
 const line=skFind(input,k+'-row-'+depth);return skFind(line,'settings')
}
function skPlacedOrigin(m,orig,src,tag){return skAtOrigin(m,orig,src,tag)}
function skNativeWire(p,g,k,sol){
 const q=sol.limbs[k],host=g.reg[k],pts=[q.s,q.e,q.w].map(x=>inLocal(g.top,host,x));
 const r=skMark(skRect(p,'Оси · '+skWords[k].toLowerCase(),0,0,p.width,p.height),'bone-guide');
 const col=k[0]==='l'?'#FFB14D':'#40E4DC';
 skJointCurve(r,'Контур',skWire(pts),'night',10,.8);skJointCurve(r,'Ось',skWire(pts),col,5);skDots(r,'Суставы',pts,col,'night',8.4,2.4);skDots(r,'Центры',pts,'night',col,3,1);r.visible=false;r.locked=true
}
function skNativeClone(p,src,show=false){
 const v=skClone(p,src);if(show&&src.type==='INSTANCE'&&src.visible&&Object.keys(v.componentProperties).length)skExposeNode(v);return v
}
function skTierArt(m,g,k,depth,childSet,sol){
 const end=depth==='end',slot=g.reg[k],tip=g.reg[k+'-tip'],cap=g.reg[k+'-cap'];
 if(end){
  for(const a of tip.children)skNativeClone(m,a,true);return
 }
 const next=skDF(childSet);
 if(depth==='root'){
  const wrap=skRect(m,skPropAngle(k,depth)+' · поворот',0,0,slot.width,slot.height);
  setPolar(wrap,[m.width/2,m.height/2],sol.limbs[k].swing);
  for(const a of slot.children)if(a.id===cap.id||skId(a)==='render'&&a.name===cap.name+' · посадка')skNativeClone(wrap,a);
  const a=skAt(wrap,next,skPropAngle(k,'mid'),0,0);skExposeNode(a);
  return
 }
 const pivot=g.reg[k+'-bend'];
 for(const a of slot.children){
  if(a.id===cap.id||skId(a)==='render'&&a.name===cap.name+' · посадка')continue;
  if(a.id===pivot.id){
    const b=skRect(m,a.name,0,0,a.width,a.height);b.relativeTransform=a.relativeTransform;
    for(const z of a.children){
     if(z.id===tip.id)skAtOrigin(b,z,next,skPropAngle(k,'end'));
     else skNativeClone(b,z,z.visible&&z.type==='INSTANCE'&&(skId(z)===k+'-watch'||skId(z)===k+'-cuff'||skId(z)===k+'-band'))
    }
  }else if(a.id===tip.id)skAtOrigin(m,a,next,skPropAngle(k,'end'));
  else skNativeClone(m,a);
 }
 skNativeWire(m,g,k,sol)
}
async function skBuildControls(host,g,v,info){
 const sets={};
 for(const depth of ['end','mid','root']){
   const bins={},uncut=[];
   for(const k of skLimbs){const done=skServed(host,k,depth);if(done){sets[k+depth]=done;continue}
    const row=skFind(host,k+'-row-'+depth);for(const q of row.children.slice())if(q.type==='COMPONENT'&&skGetMeta(q,'dof'))q.remove();
    bins[k]=[];uncut.push(k)
   }
   if(!uncut.length)continue;
   const source=Array.from(new Set(uncut.flatMap(k=>skValues(v,k,depth))));
   for(const val of source){
    const u=skNeutral(v);for(const k of uncut){
     const key=depth==='end'?'roll':depth==='mid'?'fold':'swing';
     u[k][key]=val*skViewFactor(v,k,depth);
    }
    const sol=depth==='end'?skKinematics(g.meta,u):skRotateParts(g,u);
    for(const k of uncut){
     if(!skValues(v,k,depth).includes(val))continue;
     const row=skFind(host,k+'-row-'+depth),m=skSetAngle(row,val,val*skViewFactor(v,k,depth),v,k,depth);
     if(depth==='end'){
       const container=skRect(m,skPropAngle(k,depth)+' · поворот',0,0,m.width,m.height);
       setPolar(container,[m.width*.5,m.height*.5],u[k].roll);skTierArt(container,g,k,depth,null,sol)
     }else skTierArt(m,g,k,depth,sets[k+(depth==='mid'?'end':'mid')],sol);
     bins[k].push([val,m]);
    }
    if(val%30===0)await new Promise(ok=>setTimeout(ok,18))
   }
   for(const k of uncut){const set=skAppendAngle(host,k,depth,bins[k],v);sets[k+depth]=set;info.sets.push([v,k,depth,set.id,set.children.length])}
 }
 skRotateParts(g,skNeutral(v));return sets
}