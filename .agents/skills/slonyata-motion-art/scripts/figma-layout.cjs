'use strict';
// Подготовить код для MCP use_figma. Скрипт сам к Figma не подключается.
const {names}=require('./render.cjs');
const source=String.raw`const page=await figma.getNodeByIdAsync(__PAGE__);
if(!page||page.type!=="PAGE")throw Error("Page not available");
await figma.setCurrentPageAsync(page);
const sheet=async id=>{const n=await figma.getNodeByIdAsync(id);if(!n||n.parent?.id!==page.id||!('children' in n))throw Error('Missing sheet '+id);return n};
const spec=__SHEETS__;
const russian={
  'hand-left':'Левая кисть','hand-right':'Правая кисть',
  'cuff-watch-left':'Часы и левая манжета','cuff-right':'Правая манжета',
  'sleeve-left':'Левый рукав','sleeve-right':'Правый рукав',
  'leg-left':'Левая нога','leg-right':'Правая нога','shoe-left':'Левый кроссовок','shoe-right':'Правый кроссовок',
  'shoe-front':'Кроссовок','shoe-front-2':'Кроссовок','shoe-sole':'Подошва','shoe-sole-2':'Подошва',
  'head':'Голова','eyes':'Глаза','brows':'Брови','mouth':'Губы','collar':'Воротник и молния'
};
const own=new Set(spec.map(([id])=>id));
const offset=page.children.reduce((x,n)=>own.has(n.id)?x:Math.max(x,Math.ceil(n.x+n.width)),0);
const jobs=[],mutatedNodeIds=[],createdNodeIds=[],summary=[];
for(const [id,name] of spec){
 const root=await sheet(id);
 const [action,view='profile']=name.split('-'),w=action==='run'?740:556,h=992;
 const index=['quarter','profile','front','back'].indexOf(view);
 if(root.type!=='FRAME'||root.name!==name||root.width!==w*4||root.height!==h*2||index<0||root.layoutMode!=='NONE')throw Error('Неожиданный лист '+id);
 const paper=root.children.filter(n=>n.name==='paper'&&n.type==='VECTOR');
 const groups=root.children.filter(n=>n.type==='GROUP');
 if(groups.length!==8||paper.length!==1||root.children.length!==9)throw Error('Проверьте слой '+id);
 const art=groups.map((g,i)=>{
   const num=String(i+1).padStart(2,'0');
   const frameName=action+'-'+view+'-'+num;
   if(g.name!==frameName)throw Error('Изменён порядок '+g.id);
   const x=g.x-w*(i%4),y=g.y-h*Math.floor(i/4);
   if(x< -2||y< -2||x+g.width>w+2||y+g.height>h+2)throw Error('Поля '+g.id+' '+[x,y,g.width,g.height].join(' '));
   const parts=g.findAll(n=>n.type==='GROUP'&&n.name.indexOf(frameName+'-')===0);
   return {g,num,frameName,name:name+'-'+num,x,y,parts};
 });
 const x=offset+(action==='run'?160:3280),y=160+2144*index;
 jobs.push({root,art,paper:paper[0],x,y,w,h});
}
const exports1x=[{format:'PNG',suffix:'',constraint:{type:'SCALE',value:1}}];
for(const {root,art,paper,x,y,w,h} of jobs){
 root.x=x;root.y=y;root.exportSettings=exports1x;
 const fids=[],hands=[],centers=[];
 mutatedNodeIds.push(root.id,paper.id);
 for(const a of art){
   const cell=figma.createFrame();
   cell.name=a.name;cell.resize(w,h);cell.clipsContent=true;
   cell.fills=[{type:'SOLID',color:{r:1,g:1,b:1}}];cell.exportSettings=exports1x;
   root.appendChild(cell);cell.appendChild(a.g);a.g.x=a.x;a.g.y=a.y;
   a.g.name='Эмиль · '+a.num;createdNodeIds.push(cell.id);fids.push(cell.id);
   mutatedNodeIds.push(a.g.id);
   for(const p of a.parts){
     const key=p.name.slice(a.frameName.length+1),newName=russian[key];
     if(!newName)continue;
     if(key.startsWith('hand-'))hands.push(p.id);
     p.name=newName;mutatedNodeIds.push(p.id);
   }
 }
 root.layoutMode='HORIZONTAL';root.layoutWrap='WRAP';root.itemSpacing=0;root.counterAxisSpacing=0;
 root.paddingLeft=0;root.paddingRight=0;root.paddingTop=0;root.paddingBottom=0;
 root.primaryAxisSizingMode='FIXED';root.counterAxisSizingMode='FIXED';
 paper.layoutPositioning='ABSOLUTE';paper.x=0;paper.y=0;paper.name='Белый фон';paper.locked=true;
 root.resize(w*4,h*2);
 root.clipsContent=true;
 const cells=root.children.filter(n=>n.type==='FRAME');
 const layout=cells.map((c,i)=>Math.abs(c.x-w*(i%4))+Math.abs(c.y-h*Math.floor(i/4))+Math.abs(c.width-w)+Math.abs(c.height-h));
 summary.push({sheet:root.id,name:root.name,x:root.x,y:root.y,w:root.width,h:root.height,frames:fids,hands:hands.length,gridError:Math.max(...layout)});
}
return {summary,createdNodeIds,mutatedNodeIds};`;
const [page,...entries]=process.argv.slice(2);
const valid=id=>/^\d+:\d+$/.test(id);
if(!valid(page)||!entries.length)throw Error('Нужны id страницы и пары имя=идентификатор');
const spec=entries.map(item=>{
 const [stem,id,...extra]=item.split('=');
 if(!names.includes(stem)||!valid(id)||extra.length)throw Error('Ожидается имя листа и id фрейма');
 return [id,stem];
});
for(const k of [0,1])if(new Set(spec.map(p=>p[k])).size!==spec.length)throw Error('Повторяющийся лист');
const body=source.replace('__PAGE__',JSON.stringify(page)).replace('__SHEETS__',JSON.stringify(spec));
const AsyncFunction=Object.getPrototypeOf(async()=>{}).constructor;
new AsyncFunction('figma',body);
process.stdout.write(body+'\n');
