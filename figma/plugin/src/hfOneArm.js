function hfPoseGrip(g,e,app){
 const k=e.k,prop=e.prop,code=['','weight','weight','cup','bottle','phone','mouth','token'][prop];
 check(g.meta.view===0&&skHands.includes(k)&&HF_ACTIONS[code]&&!skLightMask(g)&&!g.state.pair,'Готовое положение руки доступно у свободной позы анфас.');
 const u=skCopyData(g.state),d=HF_ACTIONS[code],mirror=k!==d.k?-1:1;
 const art=hfFigureInfo(g)[k];check(art,'Кисть не подключена к рукаву.');
 const q=hfHeldChoice(prop,d.v,art.ref['Рука'],art.q);
 const [swing,fold,roll]=d.pose.map(n=>mirror*n);
 const p=skNeutral(0)[k];
 Object.assign(p,{swing,fold,roll,layer:'over',hfPreset:code});
 u[k]=p;if(!u.fingers)u.fingers={};u.fingers[k]=q;
 const sol=skRunState(g,u,app);
 return (k==='ra'?'Правая':'Левая')+' рука настроена. Остальные части позы сохранены.'
}