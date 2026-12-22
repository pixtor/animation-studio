function haShelf(n){
 if(!n)return '';
 if(n.id===PAGES.haControls)return 'actions';
 if(n.id===PAGES.hands||n.id===SID.hands)return 'pair';
 if(n.id===PAGES.hfPoses||n.id===PAGES.hfModels)return 'models';
 return ''
}
async function haFromShelf(app,f,e){
 if(e.type==='hfPickMotion'){
   const ctl=await node(PAGES.haControls),m=skGetMeta(ctl,'haEditable');
   const ref=m&&m.target&&m.target[e.idx];
   check(ref,'Не найдена кисть движения.');
   const x=await node(ref),t=x&&skPanelFocus(x);
   check(t&&t.kind==='hand','Кисть не найдена. Откройте «Кисти и глубина».');
   return {select:x,data:skPanelState(t),message:'Откройте «Ключи», чтобы изменить это движение.'}
 }
 check(f.kind==='handLibrary'&&e.q&&HA_GESTURES.includes(e.q.p)&&Number.isInteger(e.q.v)&&HF_VIEWS[e.q.v-1]&&['Правая','Левая'].includes(e.q.side),'Выберите жест, ракурс и сторону в библиотеке кистей.');
 const t=hfBasePose(e.q.p,e.q.v,e.q.side);
 if(e.q.flat&&haCanRest(t))t.flat=true;
 const main=hfHandInstance(app,t);
 if(e.type==='hfPickCopy')return await hfWorkCopy(app,t,[]);
 check(e.type==='hfPickShow','Выберите вариант кисти');
 let x=main;
 if(f.node.id===PAGES.hfPoses||f.node.id===PAGES.hfModels){
    const deck=await node(PAGES.hfModels);
    x=deck.children.find(n=>n.variantProperties['Жест']===t.p&&n.variantProperties['Ракурс']===HF_VIEWS[t.v-1]);
    check(x,'Не найден исходный скелет для выбранного ракурса.');
 }
 if(t.flat){
    const pad=main.children.find(c=>c.name==='Опора на плоскость');
    if(pad&&pad.type==='INSTANCE')x=await pad.getMainComponentAsync()
 }
 const source=x&&skPanelFocus(x);check(source&&source.kind==='handSource','Нет компонента в библиотеке');
 return {select:x,data:skPanelState(source),message:'Выбран исходный компонент. Настраивайте пальцы в рабочей копии.'}
}