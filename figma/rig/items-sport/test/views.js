const rows=[],codes=(params[0]||'20,21,22,23,28,29').split(',').map(Number),vs=(params[1]||'2').split(',').map(Number);
const ball=codes.every(c=>c>=24&&c<=27);
for(const v of vs)for(const code of codes){
 const z=uniSportItem(code,v),layers=[{paths:z.back},{paths:z.front}];
 rows.push({label:z.name+' · '+v,layers,x:ball?104:116,y:ball?203:465,floor:ball?203:undefined})
}
render(rows,codes.length,{width:ball?208:232,height:ball?220:569,scale:+params[2]||.87})
