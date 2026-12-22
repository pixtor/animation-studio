function skAxis(a,b,c,leg){
 const u=toUnit(a,b),v=toUnit(b,c),sum=unit(add2(u,v)),bend=Math.abs(normalizeDeg(ang(u)-ang(v))),al=dist2(a,b),bl=dist2(b,c),zoom=dp(u,sum);
 return {a,b,c,u,v,sum,bend,al,bl,leg,sep:Math.min(al*(leg ? .22 : .19),leg?42:24),band:Math.min(leg?52:38,Math.min(al*.47,bl*.58)*zoom),zoom}
}
function skZones(j,part,split,distal){
 const {a,b,c,u,v,sum,al,bl,leg,sep}=j;const axis=split?u:sum,band=split?(leg?37:25):Math.max(7,j.band);
 const hp=(uv,point,off,flip=false)=>cPlane(point,uv,off,flip);
 if(split&&distal)return part===3?[]:null;
 if(split&&part===3)return null;
 if(part===0)return [hp(u,a,sep+1.5),hp(axis,b,-band)];
 if(part===1)return [hp(u,a,sep-2,true),hp(axis,b,-band)];
 if(part===2)return split?[hp(axis,b,-band,true)]:[hp(axis,b,-band,true),hp(axis,b,band)];
 return [hp(axis,b,band,true)]
}
function rawV(parent,n){
 const m=toParent(parent,n);const paths=n.vectorPaths.map(v=>({rule:v.windingRule,sub:cPath(v.data,m)}));return {name:n.name,paths,paints:n.fills,strokes:n.strokes,weight:n.strokeWeight,join:n.strokeJoin,cap:n.strokeCap,alpha:n.opacity,mask:n.isMask,maskType:n.isMask?n.maskType:'',blend:n.blendMode}
}
function rawGroup(parent,n){if(n.type==='VECTOR')return rawV(parent,n);
 return {name:n.name,group:n.children.filter(x=>x.visible).map(q=>rawGroup(parent,q)),alpha:n.opacity}
}
function skVector(p,name,paths,paints=[],lines=[],w=0,cap='ROUND',join='ROUND'){
 const n=figma.createVector();p.appendChild(n);n.name=name;n.x=0;n.y=0;
 try{n.vectorPaths=typeof paths==='string'?[{windingRule:'NONZERO',data:paths}]:paths}catch(e){n.remove();throw Error('Кривая '+name+' '+e.message+' '+JSON.stringify(paths).slice(0,100))}
 n.fills=paints;n.strokes=lines;if(lines.length){n.strokeWeight=w;n.strokeCap=typeof cap==='string'?cap:'ROUND';n.strokeJoin=typeof join==='string'?join:'ROUND';n.strokeAlign='CENTER'}
 n.constraints={horizontal:'SCALE',vertical:'SCALE'};return n;
}
function skVectorCut(owner,raw,planes,delta,adj=0,options={}){
 const out=[],pad=options.pad===undefined?1.55:options.pad;
 function part(solid,bleed){
   const lines=[];
   for(const v of raw.paths){
    const paths=cClip(v.sub,planes,solid,bleed);
    if(paths.length===0)continue;const [low,high,len]=cBounds(paths);
    if(len<.02||solid&&(high[0]-low[0]<.006||high[1]-low[1]<.006))continue;
    const d=cData(paths,delta);if(d)lines.push({windingRule:v.rule,data:d})
   }
   return lines
 }
 const both=raw.paints.length&&raw.strokes.length;
 let fills=raw.paints.length?part(true,pad+adj):[],lines=raw.strokes.length?part(false,pad+adj+(raw.name.includes('Лампас')?Math.max(3,raw.weight):0)):[];
 function make(name,d,f,s){const v=skVector(owner,name,d,f,s,raw.weight,raw.cap,raw.join);v.opacity=raw.alpha;
 if(raw.mask){v.isMask=true;v.maskType=raw.maskType}out.push(v);return v}
 if(fills.length&&lines.length&&JSON.stringify(fills)===JSON.stringify(lines))make(raw.name,fills,raw.paints,raw.strokes);
 else{if(fills.length)make(raw.name,fills,raw.paints,[]);
 if(lines.length)make(both?'Обводка · '+raw.name:raw.name,lines,[],raw.strokes)}
 return out;
}
function skClipTree(p,raw,planes,delta,options){
 if(!raw.group)return skVectorCut(p,raw,planes,delta,0,options);
 const parts=[],hasMask=raw.group.some(z=>z.mask);let madeMask=false;
 for(const entry of raw.group){
   if(hasMask&&!entry.mask&&!madeMask)continue;
   const n=skClipTree(p,entry,planes,delta,options);parts.push(...n);if(entry.mask&&n.length)madeMask=true;
 }
 if(!parts.length)return [];if(parts.length===1&&parts[0].isMask){parts[0].remove();return []}
 const group=figma.group(parts,p);group.name=raw.name;group.opacity=raw.alpha;return [group]
}
function skOriginal(n,leg){
 const joints=jointGuide(n),j=skAxis(joints[0],joints[1],joints[2],leg),src=n.children.filter(v=>!v.name.startsWith('Суставы')&&!/^Кисть|^Манжета|^Часы|^Кроссовок|^Носок$|^Резинка и носок/.test(v.name));
 let list=src.slice();
 if(list.length===1&&list[0].type==='INSTANCE')list=list[0].children.filter(q=>q.visible&&!/^Суставы|^Кисть|^Манжета|^Часы/.test(q.name));
 const startUpper=list.findIndex(v=>leg?v.name==='Бедро':v.name==='Крой рукава');
 const startLower=list.findIndex(v=>leg?/^Голень/.test(v.name):v.name==='Предплечье');
 const split=startUpper>=0&&startLower>=0,behind=split&&startLower<startUpper;
 const entries=list.map((q,i)=>({n:q.name,raw:rawGroup(n,q),distal:split&&(behind?i<startUpper:i>=startLower)}));
 const set={joint:j,joints,entries,leg,name:n.name,id:n.id,behind,split,src:src.map(z=>z.name),special:src.length===1&&src[0].type==='INSTANCE'};
 return set;
}
const skPartKeys=[['Плечевой сустав','Верх руки','Локоть','Предплечье'],['Тазобедренный сустав','Бедро','Колено','Голень']];
const skPartSizes=[[220,350,196,356],[266,532,268,542]];
function skDrawPiece(p,plan,ix,options={}){
 const j=plan.joint,base=ix<2?j.a:j.b,delta=sub2([p.width/2,p.height/2],base),nodes=[];
 for(const a of plan.entries){
  const planes=skZones(j,ix,plan.split,a.distal);if(!planes)continue;
  const set=skClipTree(p,a.raw,planes,delta,options);nodes.push(...set);
 }
 const bounds=nodes.map(a=>[a.x,a.y,a.width,a.height]);
 return [ix,nodes.length,bounds]
}
function skDesign(temp,n,leg,options={}){
 const plan=skOriginal(n,leg),parts=[],layout=[];
 for(let ix=0;ix<4;ix++){
 const size=skPartSizes[leg?1:0][ix],par=Array.isArray(temp)?temp[ix]:temp;
 const p=skComp(par,n.name,ix*460,0,size,size);
 p.description=skPartKeys[leg?1:0][ix]+'. '+n.name.replace('Ракурс=','').replace(', Сгиб=',', ').toLowerCase()+'. Центр рамки совпадает с осью сустава.';
 skMark(p,'art-'+n.id+'-'+ix);skSetMeta(p,'anchor',[leg?'leg':'arm',ix,plan.joints.map(round2),plan.split,plan.behind]);
 const data=skDrawPiece(p,plan,ix,options);check(data[1]>0,'Пустая деталь '+n.name+' '+ix);
 layout.push(data);parts.push(p);
 }
 return {parts,layout,plan}
}