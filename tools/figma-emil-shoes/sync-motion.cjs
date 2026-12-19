'use strict';
// Подстановка обуви в именованные SVG Эмиля. Исходные файлы не изменяются.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const source=fs.readFileSync(path.join(__dirname,'code.js'),'utf8');
const end=source.indexOf('// Работа с документом');
if(end<0)throw Error('Не найдена граница векторной библиотеки.');
const lib=vm.runInNewContext(source.slice(0,end)+'\n;({SHEETS,PROJECTIONS,PHASES,VIEWS,shoe,inks,geometry,A,SIDE,camera})',{}, {timeout:3000});
const round=x=>Math.round(x*1e5)/1e5;
function color(key,far=false){
 if(!key)return 'none';
 const hex=lib.inks[key]||key;
 if(!far)return '#'+hex;
 return '#'+[0,2,4].map(ch=>Math.round(parseInt(hex.slice(ch,ch+2),16)*(ch===4 ? .92 : .9)).toString(16).padStart(2,'0')).join('');
}
function draw(index,far,m,worn=false){
 const transform=' transform="matrix('+m.map(round).join(' ')+')"';
 const lines=[];
 lib.shoe(index,(name,d,f,s,w)=>{
  let style='fill="'+color(f,far)+'"';
  if(s)style+=' stroke="'+color(s)+'" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round"';
  lines.push('<path aria-label="'+name+'" '+style+transform+' d="'+d+'"/>');
 },worn);
 return lines.join('\n');
}
function art(s,f,k,id){
 const {index,far,t,worn}=lib.geometry(s,f,k);
 const m=[t[0][0],t[1][0],t[0][1],t[1][1],t[0][2],t[1][2]];
 return '<g id="'+id+'">\n'+draw(index,far,m,worn)+'\n</g>';
}
function extent(svg,start){
 const re=/<\/?g\b[^>]*>/g;re.lastIndex=start;
 let depth=0,match;
 while((match=re.exec(svg))){
   depth+=match[0].startsWith('</')?-1:1;
   if(depth===0)return re.lastIndex;
 }
 throw Error('Незамкнутая группа '+svg.slice(start,start+40));
}
function update(svg,s){
 const name=lib.SHEETS[s][0],stem=name.includes('-')?name:name+'-profile';
 for(let f=0;f<8;f++){
  const prefix=stem+'-0'+(f+1),shoe=prefix+'-shoe-';
  // В изначальном виде сзади протектор в шести позах лежал без группы.
  if(s===7&&f%4!==3){
   const side=f<4?'right':'left',id=shoe+side;
   if(!svg.includes('<g id="'+id+'"')){
    const root=svg.indexOf('<g id="'+prefix+'-leg-'+side+'">');
    if(root<0)throw Error('Нет ноги '+prefix);
    const start=extent(svg,root)+1,n=f%4===1?7:6;
    const block=svg.slice(start).split('\n',n).join('\n');
    if(!/^<path fill="#3679bd"/.test(block)||!block.split('\n').every(l=>l.startsWith('<path ')))throw Error('Проверьте протектор '+prefix);
    svg=svg.slice(0,start)+'<g id="'+id+'">\n'+block+'\n</g>'+svg.slice(start+block.length);
   }
  }
  const matches=[...svg.matchAll(new RegExp('<g id="('+shoe+'[^"]+)">','g'))];
  if(matches.length!==2)throw Error('Проверьте обувь '+prefix);
  for(let k=1;k>=0;k--){
   const {index:start,1:id}=matches[k],stop=extent(svg,start),before=svg.slice(start,stop);
   let after=art(s,f,k,id);
   // На ходьбе сбоку переносим носок под штанину, язычок идёт перед ней.
   if((s===4||s===5)&&before.includes('fill="#e7e5df"')){
    const sock=before.split('\n')[1],leg='<g id="'+prefix+'-leg-'+(k?'left':'right')+'">';
    if(!sock.startsWith('<path fill="#e7e5df"')||!svg.startsWith('\n'+leg,stop))throw Error('Проверьте носок '+prefix);
    const last=extent(svg,stop+1);
    svg=svg.slice(0,start)+sock+svg.slice(stop,last)+'\n'+after+svg.slice(last);
   }else svg=svg.slice(0,start)+after+svg.slice(stop);
  }
 }
 const ids=[...svg.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
 if(ids.length!==new Set(ids).size||/NaN|undefined|Infinity/.test(svg))throw Error('Проверьте файл '+name);
 return svg;
}
function build(input,out){
 const results=lib.SHEETS.map(([name],s)=>{
  const file=name+'.svg',original=fs.readFileSync(path.join(input,file),'utf8');
  const revision=update(original,s);
  if(update(revision,s)!==revision)throw Error('Нестабильная сборка '+name);
  return [file,revision];
 });
 fs.mkdirSync(out,{recursive:false});
 for(const [file,svg] of results){
   fs.writeFileSync(path.join(out,file),svg,{flag:'wx'});
   console.log(file,'16 кроссовок');
 }
}
if(require.main===module){
 if(!process.argv[3])throw Error('Укажите входную папку SVG и новый каталог для готовых файлов.');
 build(path.resolve(process.argv[2]),path.resolve(process.argv[3]));
}
module.exports={lib,build,draw,update};
