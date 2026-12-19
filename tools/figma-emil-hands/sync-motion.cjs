'use strict';
// Копия контуров двух локальных плагинов в исходных SVG движения.
// Сначала пишем в отдельный каталог. Файлы во входном каталоге не меняются.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const input=path.resolve(process.argv[2]||'characters/emil/svg');
if(!process.argv[3])throw Error('Укажи новый каталог для готовых SVG.');
const out=path.resolve(process.argv[3]);
const dir=__dirname;
function readSource(file,stop,api){
  const code=fs.readFileSync(file,'utf8');
  const end=code.indexOf(stop);
  if(end<0)throw Error('Изменилась структура '+file);
  return vm.runInNewContext(code.slice(0,end)+'\n;({'+api+'});',{}, {timeout:3000});
}
const faces=readSource(path.join(dir,'..','figma-emil-faces','code.js'),'// Документ.', 'INKS,partsOfFace,drawPart');
const kit=readSource(path.join(dir,'code.js'),'// Оформление библиотеки','INKS,hand,nape,pen,KEYS,SHEETS,geometry');
const round=v=>Math.round(v*100000)/100000;
function matrix(t,sx=1,sy=1){return [t[0][0]*sx,t[1][0]*sx,t[0][1]*sy,t[1][1]*sy,t[0][2],t[1][2]];}
function mult([a,b,c,d,x,y],[u,v,l,k,s,t]){
  return [a*u+c*v,b*u+d*v,a*l+c*k,b*l+d*k,a*s+c*t+x,b*s+d*t+y];
}
function drawWith(target,inks,m){
  return (name,p,fill,weight,stroke)=>{
    const color=k=>k?'#'+(inks[k]||k):'none';
    const line=weight?' stroke="'+color(stroke)+'" stroke-width="'+round(weight)+'" stroke-linecap="round" stroke-linejoin="round"':'';
    target.push('<path fill="'+color(fill)+'"'+line+' transform="matrix('+m.map(round).join(' ')+')" d="'+p+'"/>');
  };
}
function group(id,s,f,k){
  const p=kit.geometry(s,f,k),m=matrix(p.t,p.w/(k===0?220:148),p.h/(k===0?p.view===3?224:272:150));
  const attr=p.hidden?' visibility="hidden"':'';
  const lines=['<g id="'+id+'"'+attr+'>'];
  if(k!==0){
    kit.hand(p.index,drawWith(lines,kit.INKS,m),()=>{throw Error('Неожиданный реквизит')});
  }else if(p.view===3){
    kit.nape(kit.pen(drawWith(lines,kit.INKS,m),(x,y)=>[x+5,y-19]));
  }else{
    const a=2-p.view;
    const prefix=id.slice(0,-5);
    for(const {k:part,i,t} of faces.partsOfFace(a,s<4?1:0,p.frontRun?{eyes:0}:{})){
      if(part==='collar')continue;
      lines.push('<g id="'+prefix+'-'+part+'">');
      faces.drawPart(part,a,i,drawWith(lines,faces.INKS,mult(m,matrix(t))));
      lines.push('</g>');
    }
  }
  lines.push('</g>');return lines.join('\n');
}
function replaceGroup(src,id,draw,parent,hidden){
  const start=src.indexOf('<g id="'+id+'"');
  if(start<0){
    if(!hidden)throw Error('В исходном SVG нет '+id);
    const anchor='<g id="'+parent+'" transform=';
    const at=src.indexOf(anchor);
    if(at<0)throw Error('Не найдена поза '+parent);
    const nl=src.indexOf('\n',at);
    return src.slice(0,nl)+'\n'+draw+src.slice(nl);
  }
  const matcher=/<\/?g\b[^>]*>/g;matcher.lastIndex=start;
  let depth=0,match;
  while((match=matcher.exec(src))){
    depth+=match[0].startsWith('</')?-1:1;
    if(depth===0)return src.slice(0,start)+draw+src.slice(matcher.lastIndex);
  }
  throw Error('Не закрыта группа '+id);
}
if(input===out)throw Error('Нужен отдельный каталог для копий.');
fs.mkdirSync(out,{recursive:true});
for(const [s,[name]] of kit.SHEETS.entries()){
  let art=fs.readFileSync(path.join(input,name+'.svg'),'utf8');
  const stem=name.includes('-')?name:name+'-profile';
  for(let f=0;f<8;f++){
    const parent=stem+'-0'+(f+1);
    for(const [k,suffix] of ['head','hand-left','hand-right'].entries()){
      const id=parent+'-'+suffix;
      art=replaceGroup(art,id,group(id,s,f,k),parent,kit.geometry(s,f,k).hidden);
    }
  }
  const ids=[...art.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
  if(ids.length!==new Set(ids).size||/NaN|undefined/.test(art))throw Error('Проверьте '+name);
  fs.writeFileSync(path.join(out,name+'.svg'),art,{flag:'wx'});
  console.log(name,ids.filter(x=>/-hand-(left|right)$/.test(x)).length,'кистей');
}
