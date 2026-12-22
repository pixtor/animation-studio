function haTokenPoint(h){
 const a=h.hand[0].screen,b=h.hand[4].screen,at=centroid2(a[3],b[3]);
 const u=toUnit(centroid2(a[2],b[2]),at);
 const dir=unit([clamp2(u[0],-.68,.68),Math.max(.66,u[1])]);
 return pointM(at,dir,12.25)
}
function haPivot(t,mirrored=false){
 if(!t.prop||t.prop===7)return [74,65];
 return hfSocket(t,mirrored)
}
function haBarY(t){
 const z=[0,0,0,0,0,0,0,0,-10,-15,-4,-9,-10,1,-1,-5,-5,2];
 return 65+(z[t.v-1]||0)
}