const HD_IDS=[["60:926093",["16:1729",[[1,0,49],[0,1,83]]],["16:2018",[[1,0,49],[0,1,54]]],["16:1289",[[1,0,67],[0,1,146]]]],["60:1249913",["60:1248927",[[1,0,32],[0,1,83]]],["60:1248953",[[1,0,32],[0,1,54]]],["16:1418",[[0.9999653100967407,-0.008329903706908226,50.15599822998047],[0.008329903706908226,0.9999653100967407,145.6699981689453]]]],["60:926130",["16:1878",[[1,0,17],[0,1,83]]],["16:2054",[[1,0,17],[0,1,54]]],["16:1418",[[1,0,32],[0,1,146]]]],["60:1249969",["60:1249102",[[1,0,16],[0,1,83]]],["60:1249128",[[1,0,16],[0,1,54]]],["60:1249237",[[1,0,18],[0,1,146]]]],["60:926165",["16:1983",[[1,0,26],[0,1,83]]],["16:2081",[[1,0,24],[0,1,54]]],["16:1579",[[1,0,4],[0,1,147]]]],["60:926196",null,null,null],["60:926206",null,null,null]];
const hdShelf={main:null,views:[],art:{},masters:{},source:{},cache:{},guide:{},list:{}};
function hdCapture(t,extra=false){
 const out=[];
 function read(n,label){
   if(n.type==='VECTOR'){
     const tr=toParent(t,n),p=n.vectorPaths.map(v=>[v.windingRule,cData(cPath(v.data,tr))]);
     out.push([n.name,true,foRgb(n.fills),foRgb(n.strokes),r(n.strokeWeight||0),p,n.strokeCap,n.strokeJoin,n.opacity,label]);return
   }
   for(const c of n.children||[])if(c.visible)read(c,label+'/'+c.name)
 }
 if(extra){
  const inner=t.children[0];
  for(const n of inner.children||[])if(n.visible&&/пота|Напряжение/.test(n.name))read(n,'/Метки/'+n.name)
 }else read(t,'');
 return out
}
async function hdLoad(z){
 if(hdShelf.main&&!hdShelf.main.removed)return;
 const root=z.head;check(root&&root.id===SID.head,'Проверьте исходные ракурсы лица');
 hdShelf.masters={};hdShelf.source={};hdShelf.art={};hdShelf.cache={};
 for(const n of root.children){
  const p=n.variantProperties;if(p)hdShelf.masters[hdDir(p['Поворот'])+'/'+hdId(p['Эмоция'],HD_MOODS)]=n
 }
 for(const [j,row] of HD_IDS.entries()){
   const n=hdShelf.masters[j+'/0'];
   check(n&&!n.removed,'Не найден исходный ракурс головы '+HD_D[j]);
   hdShelf.views[j]=n;
   for(const meta of row.slice(1))if(meta&&!hdShelf.source[meta[0]]){
     const t=await node(meta[0]);check(t&&t.type==='COMPONENT_SET','Не найден компонент мимики Эмиля');
     const by={};for(const c of t.children){const p=c.variantProperties;if(p)by[Object.values(p)[0]]=c}
     hdShelf.source[meta[0]]=by
   }
 }
 hdShelf.main=root
}
function hdInk(t,m){
 const [name,,fill,stroke,w,raw,cap,join,opacity,layer]=t,vectors=[];
 for(const a of raw)for(const path of cPath(a[1],m))if(path.s.length)vectors.push(path);
 const bounds=cBounds(vectors),mid=centroid2(bounds[0],bounds[1]);return {name,fill,stroke,w,cap,join,opacity,layer,rule:raw[0]?.[0],v:vectors,bounds,mid}
}
function hdGet(j,slot,index=0){
 const addr=[j,slot,index].join('/');if(hdShelf.cache[addr])return hdShelf.cache[addr];
 let rows,m=offset(0,0);
 if(!slot){
   if(!hdShelf.art[j])hdShelf.art[j]=hdCapture(hdShelf.views[j]);
   rows=hdShelf.art[j].filter(t=>t[1]&&(j>=5||t[9].includes('/Основа/')))
 }else if(slot===4){
   const f=hdShelf.masters[j+'/3'];rows=f?hdCapture(f,true):hdShelf.extra?.[j]||[]
 }else{
   const [id,matrix]=HD_IDS[j][slot],name=[[],HD_EYE,HD_BROW,HD_MOUTH][slot][index],src=hdShelf.source[id][name];
   check(src,'Форма '+name+' не найдена в '+HD_D[j]);m=matrix;
   rows=Array.isArray(src)?src:hdCapture(src)
 }
 return hdShelf.cache[addr]=rows.filter(t=>t[1]&&t[5].length).map(t=>hdInk(t,m)).filter(t=>t.v.length)
}
function hdMain(t,e){const m=hdShelf.masters[hdDir(t)+'/'+hdId(e,HD_MOODS)];check(m&&!m.removed,'Проверьте поворот головы');return m}
