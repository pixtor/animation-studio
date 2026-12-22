// Скелет в координатах фигуры. Положение часов, руки и обуви берётся по анатомической стороне.
function anMeta(view){
 const a=anSelect(view),v=a.mode,m=a.mirror;
 const body={hip:[427,637],waist:[427,549],chest:[427,406],neck:[427,349],head:[427-m*[0,1,7,3,0][v],306]};
 const limbs={};
 const x=(dx)=>427+m*dx;
 for(const k of ['ra','la','rl','ll']){
  const leg=k[1]==='l',side=(k[0]==='l'?1:-1)*m;
  const near=side>0,depth=v===0||v===4?0:(near?1:-1);
  let p;
  if(leg){
   const h=[44,39,-6,-37,-44][v],knee=[49,45,-11,-42,-49][v],foot=[56,52,-15,-50,-56][v];
   p=[[x(h*side),637],[x(knee*side-(v===2?5:1)),782],[x(foot*side),929+(v===2?0:depth*3)]];
  }else{
   const h=[94,80,-3,-81,-94][v],e=[128,114,-4,-112,-128][v],w=[145,130,-9,-130,-145][v];
   p=[[x(h*side),393+depth*3],[x(e*side+(v===2?16:4)),501+depth*4],[x(w*side-(v===2?3:0)),621+depth*3]];
  }
  const turnAngle=normalizeDeg(ang(sub2(p[2],p[1]))-ang(sub2(p[1],p[0])));
  const pole=leg?(depth?-m:side*m*(v===4?-1:1)):(depth?m:-side*m*(v===4?-1:1));
  const role={'Ракурс':['Анфас','Три четверти','Профиль','Сзади ¾','Сзади'][v],'Сгиб':'Прямая'};
  const contacts=leg?anShoeContacts(v,m,side):[[0,0],[0,36],[0,43],[0,80]];
  limbs[k]={leg,points:p,side:pole,turnAngle,role,reflection:m,contacts,depth};
 }
 return {view:a.view,size:[854,1012],body,limbs}
}
function anHandID(opt,k){const v=opt&&opt.hands&&opt.hands[k];return typeof v==='string'?v:(v&&v.id)||'free'}
function anAttachments(view,solution,opt={}){
 const b=solution.body,mm=solution.m[4],face=anAt(b.head,Math.atan2(mm[1][0],mm[0][0])*180/Math.PI,[110,185],1/anHeadScale);
 const result={face};
 for(const k of ['ra','la','rl','ll']){
  const z=solution.limbs[k];
  result[k]=anAt(z.w,z.thetaEnd,k[1]==='l'?[120,120]:[74,22]);
 }
 return result
}
function anBody(view,solution,opt={}){
 const a=anSelect(view),v=a.mode,m=a.mirror;
 const meta=anMeta(view),attach=anAttachments(view,solution,opt),z=solution.limbs;
 const ra=m===1?'ra':'la',la=m===1?'la':'ra',rl=m===1?'rl':'ll',ll=m===1?'ll':'rl';
 const faceView=opt.headView==null?view:opt.headView;
 const head=anPlace(anHead(faceView,opt.face||{}),attach.face);
 for(const layer of head)layer.headPart=true;
 const leg=k=>anTrouser(k,a,z[k],meta.limbs[k],attach[k],opt);
 const arm=k=>anSleeve(k,a,z[k],meta.limbs[k],attach[k],opt);
 const t=anHoodie(a,solution,opt);
 const rear=v>2;
 const raised=k=>!!(opt.front&&opt.front[k])||(!rear&&z[k].w[1]<solution.body.chest[1]-25);
 const behind=k=>(opt.behind&&opt.behind[k])||(k===ra&&v>0&&v<4&&!(opt.front&&opt.front[k]));
 const out=[];
 for(const k of [ra,la])if(behind(k))out.push(...arm(k));
 out.push(...leg(rl),...leg(ll),...t.waist,...t.jacket);
 for(const k of [ra,la])if(!behind(k)&&!raised(k)){
  out.push(...arm(k));
  if(opt.pocket===k)out.push(...t.flap)
 }
 out.push(...t.neck);
 if(rear)out.push(...head,...t.hood);
 else out.push(...t.hood,...head);
 for(const k of [ra,la])if(!behind(k)&&raised(k))out.push(...arm(k));
 return out
}
