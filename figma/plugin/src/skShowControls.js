function skLivePractice(page,set,flags,primary,detail,info){
 const room=skStudio(page);let board=skFind(room,'rope-lab');
 if(!board){
  board=skRect(room,'Скакалка / Выбор фазы и направления',4200,2212,3910,2326,'paper',true);
  try{
   skHead(board,'Скакалка   /   Редактируемые фазы','Выберите Эмиля целиком. В Design измените «Фазу» или «Ракурс».',43);
   const exs=[[0,0,'Шнур под стопами'],[1,5,'Амортизация'],[2,8,'Над головой'],[3,13,'Вперёд'],[4,17,'Вид со спины'],[5,3,'За спиной'],[6,11,'Мах вперёд'],[7,0,'Толчок завершён']];
   info.edits=[];
   for(const [i,[v,j,title]] of exs.entries()){
    const x=52+(i%4)*954,y=174+Math.floor(i/4)*969;
    const card=skRect(board,skDirs8[v],x,y,944,958,(i+Math.floor(i/4))%2?'tint':'ice',true);
    const scale=.582,bas=33+1207*scale,wx=472;
    skBox(card,'Пол',63,bas,818,1.9,'sep');
    const inst=skAt(card,skPhasesPick(set,v,j),'Эмиль · Скакалка',wx,33,scale,0,780,0);
    skWindowProps(inst,flags,'',v===1||v===5,v===1||v===5);
    skText(card,skNum(j+1),31,24,29,'bold','nav');
    skText(card,skDirs8[v],472,799,33,'bold','ink','center');skText(card,title,472,865,26,'base','slate','center');info.edits.push(inst.id)
   }
   skLink(board,'Смотреть три ракурса',primary.id,62,2188,29);
   skLink(board,'Хват и опора',detail.id,674,2188,29);
   skLink(board,'Исходные фазы',set.id,1124,2188,29);
   skLink(board,'Свободная поза','72:664953',1568,2188,29);
   skText(board,'01–18   /   Один оборот скакалки',3832,2189,28,'medium','slate','right');
   skMark(board,'rope-lab')
  }catch(e){if(!board.removed)board.remove();throw e}
 }
 const native=skFind(room,'native-board');
 skSubLink(native,board.id,'Скакалка',2770,2458,29,'jumpRope');
 skSubLink(native,primary.id,'Play · Три ракурса',3100,2458,29,'playRope');
 skSubLink(native,detail.id,'Детали',3605,2458,29,'detailRope');
 return board
}
async function skLoadShows(options={}){
 const page=await skPage(),info={audit:[],time:Date.now()},files=[];await skFonts();
 try{
 const source=skCableShelf(page,false),m=skFind(source,'rope-set');check(m,'Нет скакалки');
 const defs=props(m),ref=q=>Object.keys(defs).find(t=>t.startsWith(q+'#'));
 const flags={wires:ref('Скелет'),pins:ref('Опоры'),shadow:ref('Тень')};
 check(Object.values(flags).every(q=>q),'Проверьте флажки');
 const one=await skSkipPlay(page,m,flags,false,info,files);info.stage=one.id;
 const two=await skSkipPlay(page,m,flags,true,info,files);info.detail=two.id;
 const three=skLivePractice(page,m,flags,one,two,info);info.lab=three.id;await shot(files,three,'controls',1550);
 if(options.focus){
  if(figma.currentPage.id!==page.id)await figma.setCurrentPageAsync(page);figma.currentPage.selection=[one];figma.viewport.scrollAndZoomIntoView([one])
 }
 }catch(e){info.err=skError(e)}
 info.runtime=Date.now()-info.time;return {info,files,note:'Два плана скакалки'}
}