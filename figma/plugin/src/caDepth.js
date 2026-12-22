function caPlaceThigh(parts,opt,id){
 const side=opt.forwardLeg;
 if(!skFeet.includes(side)||id==='il'||id==='tm'||id==='kr'||id==='ak')return parts;
 const bone=/^(?:(?:rl|ll)(?:Leg|Hem|Shoe|Knee)|(?:shoe|leg)(?:rl|ll))$/;
 const match=t=>bone.test(t.key)&&(t.key.startsWith(side)||t.key.endsWith(side));
 const thigh=parts.filter(match),rest=parts.filter(t=>!match(t));
 const hip=rest.findIndex(t=>t.key==='hips'||t.key==='waist'||t.key==='hip');
 if(!thigh.length||hip<0)return parts;
 rest.splice(hip+1,0,...thigh);return rest
}
function caOptionsFor(rec){
 const opt=skCopyData(rec.opt||{});
 if(['an','aa'].includes(rec.actor)){
   opt.layers=opt.layers||{};
   for(const k of skHands){
    opt.layers[k]=opt.front?.[k]?'front':opt.behind?.[k]?'back':'auto'
   }
 }
 return opt
}