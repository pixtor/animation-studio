const states=[];
for(const outfit of ['native','resort'])for(const watch of ['Узкий край','Три четверти','Прямо']){
 const rec=uniDrinkTestEmil();rec.outfit=outfit;rec.details.watch=watch;
 const draw=caDress(rec),layer=draw.parts.find(q=>q.key==='laWatch'||q.key==='la-watch');
 const hand=draw.hands.la;
 assert.equal(hand.q.v,2);
 assert.equal(layer.paths.some(q=>q.name==='Циферблат'),watch!=='Узкий край');
 states.push({label:outfit+' · '+watch,layers:draw.parts,x:184-hand.wrist[0],y:139-hand.wrist[1]})
}
render(states,3,{width:304,height:246,scale:1.04})
