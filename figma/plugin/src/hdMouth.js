function hdMouthRig(pack,space){
 const {j,q,flip,fn,cen}=space,profile=j===4;
 let base=q.mouth;
 if(!HD_JAW[base]&&q.jaw>7)base=[10,16].includes(base)?(q.jaw<42?12:17):2;
 if(q.jaw<5&&[2,3,4,5,6,7,12,14,17].includes(base))base=base===17||base===12?10:0;
 const set=hdGet(j,3,base),bw=hdBounds(set.filter(z=>!profile||!/челюсти|Щетина|Профиль/.test(z.name)).flatMap(t=>t.v));
 const cx=profile?29:bw.x,y0=profile?165:166;
 const wd=profile?24:Math.max(14,bw.w*.5),natural=HD_JAW[base],jdiff=q.jaw-natural,smile=q.smile*.01,smirk=q.smirk*.01*(flip?-1:1);
 const width=q.wide*.01,expand=natural>0?clamp2(1+jdiff/(natural+10),.22,1.52):1;
 const change=p=>{
  const [x,y]=p;
  const t=(x-cx)/wd;
  const w=profile?hdStep(y,150,159)*(1-hdStep(y,180,192))*(1-hdStep(x,52,68)):hdStep(y,145,154);
  let u=(profile?hdStep(x,13,51):hdStep(Math.abs(t),.13,.97));
  const ascent=7.6*smile*u+6.6*smirk*(profile?u:t)*u;
  const lift=natural?Math.max(-12,Math.min(11,(y-y0)*(expand-1)*.92)):0;
  let fx=cx+(x-cx)*(1+width*(profile?.22:.193));
  if(j===3)fx=Math.max(26.4,fx);if(j===2)fx=Math.max(33.8,fx);
  return [mix1(x,fx,w),y+(lift-ascent)*w]
 };
 const apply=p=>fn(change(p),'Губы');
 for(const z of set){
  const n=z.name;
  if(!q.teeth&&/Зубы|Прикус|Смыкание губ/.test(n)&&set.some(t=>t.name==='Полость рта'))continue;
  if(!q.tongue&&/зык/.test(n))continue;
  let type='lips',title='Губы';
  if(/челюсти|Щетина/.test(n)){type='outline';title='Челюсть · профиль'}
  else if(/Зубы|Прикус/.test(n)){type='teeth';title='Зубы'}
  else if(/зык/.test(n)){type='tongue';title='Язык'}
  else if(/рта/.test(n)){type='cavity';title='Полость рта'}
  else if(/щёки|Щёки|Ямочки/.test(n)){type='cheeks';title='Щёки'}
  const active=q.pitch||q.jaw||q.cheeks||smile||smirk||width||jdiff;
  pack.add('mouth-'+type,title,z,active?foWarpCurve(z.v,apply):hdMap(z.v,apply))
 }
 const a=apply([profile?17:cx-wd*.85,168]),b=apply([cx+wd*.85,168]);
 pack.points.mouth=apply([cx,y0+3]);
 pack.points.leftMouth=flip?b:a;pack.points.rightMouth=flip?a:b;
 pack.points.jaw=fn([[110,205],[87,205],[74,205],[57,205],[43,205]][j],'Челюсть');
}
function hdResolve(raw){
 const q=hdFrom(raw),j=hdPivot(q.turn),flip=q.turn>6;
 const sp=hdPlane(q,j,flip),art=hdPack(),points=art.points;
 hdFoundation(art,sp);points.root=HD_P.slice();
 points.crown=sp.fn([110,26]);
 if(j<5){
  points.hinge=sp.fn([[160,142],[158,141],[148,142],[132,143],[113,146]][j]);
  points.nose=sp.fn([[110,137],[86,137],[59,137],[39,137],[22,140]][j]);
  if(j<4)hdEyePart(art,sp,'R');
  hdEyePart(art,sp,'L');hdBrows(art,sp);hdMouthRig(art,sp);
  if(q.sweat)for(const z of hdGet(j,4))art.add('detail','Детали эмоции',z,hdMap(z.v,p=>sp.fn(p)));
 }else{
  points.hinge=sp.fn(j===5?[61,143]:[164,142]);points.nape=sp.fn([112,161])
 }
 const clean={};for(const [k,v]of Object.entries(points))clean[k]=round2(v);
 return {layers:art.layers,points:clean,q}
}
function hdScene(raw){
 const q=hdFrom(raw),id=JSON.stringify(q),keys=Object.keys(hdShelf.list);if(hdShelf.list[id])return hdShelf.list[id];
 if(keys.length>36)delete hdShelf.list[keys[0]];return hdShelf.list[id]=hdResolve(q)
}