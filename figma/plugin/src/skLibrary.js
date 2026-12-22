const skPartsSect=[25200,26900,25640,8950];
const skDir=['Анфас','Три четверти','Профиль','Сзади ¾','Сзади','Три четверти · дальняя','Профиль · дальняя','Сзади ¾ · дальняя'];
const skOpts=[['Опущена','Мягкий сгиб','Вперёд','Прямой угол','К груди','Назад','В сторону','Вверх','На поясе','На колене','К лицу','Несёт','С бутылкой','К уху','Ладонь вверх'],['Прямая','Полусогнута','Сгиб 45°','Сгиб 90°','Захлёст','Колено вверх','Сидя','Шаг вперёд','Толчок']];
function skSlotName(leg,r,i){return 'Ракурс='+skDir[r]+', Сгиб='+skOpts[leg?1:0][i]}
function skShelf(page,make=false){
 let t=skFind(page,'partShelf');if(!t&&make){skSpace(page,...skPartsSect);t=skSection(page,'partShelf','Эмиль · Детали скелета',...skPartsSect,'#EEF3F9')}
 check(t,'Нет раздела с деталями');return t
}
function skBin(t,leg,i,make=false){
 const key=leg?1:0,tag='rack-'+key+'-'+i,w=6200,h=leg?4850:3520,y=leg?3890:180,cellX=leg?616:372,cellY=leg?558:384,anchorX=leg?518:482,anchorY=252;
 const name=skPartKeys[key][i],opts=skOpts[key];
 let p=skFind(t,tag);
 if(!p&&make){
 p=skMark(skRect(t,(leg?'Нога':'Рука')+'   /   '+name,192+6330*i,y,w,h,'paper',true),tag);
 skHead(p,(i+1<10?'0':'')+(i+1)+'    '+name,(leg?'Нога     /     72 варианта':'Рука     /     120 вариантов')+'     ·     8 ракурсов',44);
 for(let j=0;j<8;j++){
 const y0=anchorY+cellY*j;
 if(j%2===0)skBox(p,'Ряд '+(j+1),32,y0,w-64,cellY-4,'tint');
 const title=skDir[j].replace(' · дальняя','\nдальняя');skText(p,title,64,y0+cellY/2-(j>4?39:19),30,'bold','ink')
 }
 for(const [j,l] of opts.entries())skText(p,l,anchorX+(j+.5)*cellX,161,29,'medium','slate','center');
 skLink(p,'Сборка персонажа','23:91711',44,h-105,30);
 skLink(p,leg?'Нога целиком':'Рука целиком',leg?'23:91720':'23:91719',w-44,h-105,30,'right');
 }
 check(p,'Нет рамы '+tag);return {p,cellX,cellY,anchorX,anchorY,opts,tag,ss:skFind(p,'pieceSet')};
}
function skSeats(b,n,local=false){const [turn,bend]=n.name.replace('Ракурс=','').split(', Сгиб='),row=skDir.indexOf(turn),col=b.opts.indexOf(bend);
 check(row>=0&&col>=0,'Ракурс или сгиб '+n.name);n.x=(local?0:b.anchorX)+b.cellX*(col+.5)-n.width*.5;n.y=(local?0:b.anchorY)+b.cellY*(row+.5)-n.height*.5
}
function skPack(p,leg,i,nsize){
 const b=skBin(p,leg,i,true);if(b.ss){check(b.ss.children.length===nsize,'Неполный набор');return b.ss}
 const bits=b.p.children.filter(q=>q.type==='COMPONENT');check(bits.length===nsize,'Не все детали '+i+' '+bits.length+' из '+nsize);
 for(const q of bits)skSeats(b,q);
 const set=figma.combineAsVariants(bits,b.p);set.name='Эмиль / '+(leg?'Нога':'Рука')+' / '+skPartKeys[leg?1:0][i];set.strokes=[];set.fills=[];set.clipsContent=false;
 set.resizeWithoutConstraints(b.cellX*b.opts.length,b.cellY*8);set.x=b.anchorX;set.y=b.anchorY;
 for(const n of set.children)skSeats(b,n,true);skMark(set,'pieceSet');return set
}
async function skBuildShelf(page,z,leg,info){
 const shelf=skShelf(page,true),name=leg?'leg':'arm',rows=z[name].children,lists=[0,1,2,3].map(i=>skBin(shelf,leg,i,true));
 const catalog=lists.map(l=>refMap(l.ss||l.p));info.section=shelf.id;
 const report=info[name]={rows:[],sets:[],sizes:[],skipped:0};
 for(const [j,n] of rows.entries()){
   if(j%8===0){skProgress((leg?'Таз и ноги':'Руки и плечи')+' · '+j+' из '+rows.length);await new Promise(ok=>setTimeout(ok,10))}
   if(catalog.every(a=>a[n.name])){report.skipped++;continue}
   check(n.getPluginData('skel26').indexOf('rigged-')!==0,'Уже разделено '+n.id);
   let bits;
   try{
    check(!lists.some(l=>l.ss),'Набор закрыт '+j);
    const plan=skOriginal(n,leg);
    const link=[];
    for(const [i,l] of lists.entries()){
     let m=catalog[i][n.name];
     if(!m){
       const w=skPartSizes[leg?1:0][i];m=skComp(l.p,n.name,0,0,w,w);skSeats(l,m);
       const entry=skDrawPiece(m,plan,i);
       if(entry[1]===0){m.remove();throw Error('Пустой элемент '+i)}
       skMark(m,'art-'+n.id+'-'+i);skSetMeta(m,'anchor',[name,i,plan.joints.map(round2),plan.split,plan.behind]);
       m.description=skPartKeys[leg?1:0][i]+'. '+n.name.replace('Ракурс=','').replace(', Сгиб=',', ')+'. Центр вращения находится в центре рамки.';
     }
     link.push(m.id);
    }
    report.rows.push([j,n.id,link,plan.split,plan.behind]);
   }catch(e){info.error=[name,j,n.name,skError(e)];throw e}
 }
 for(let i=0;i<4;i++){const m=skPack(shelf,leg,i,rows.length); const properties=m.componentPropertyDefinitions;
 report.sets.push([m.id,m.name,m.children.length,m.parent.id,boxOf(m)]);check(properties['Ракурс'].variantOptions.length===8&&properties['Сгиб'].variantOptions.length===skOpts[leg?1:0].length,'Ошибка параметров '+i)}
 return shelf;
}
function skGetShelf(page,leg){
 const sc=skShelf(page),bins=[0,1,2,3].map(i=>skBin(sc,leg,i)),sources=bins.map(b=>refMap(b.ss));
 return {sc,bins,sources,design(name){
 const parts=sources.map(a=>a[name]);check(parts.every(x=>!!x),'Нет тканей '+name);const data=skGetMeta(parts[0],'anchor');check(data&&data[0]===(leg?'leg':'arm'),'Потеря опоры '+name);
 return {parts,plan:{id:parts[0].getPluginData('skel26').split('-')[1],name,joints:data[2],leg,split:data[3],behind:data[4]}}
 }}
}