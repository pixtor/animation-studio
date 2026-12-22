function aaMeta(view){
 const a=anSelect(view),v=a.mode,m=a.mirror;
 const meta=anMeta(view);
 meta.body={hip:[427,621],waist:[427,530],chest:[427,384],neck:[427,321],head:[427-m*[0,1,6,2,0][v],278]};
 for(const k of ['ra','la','rl','ll']){
  const lm=meta.limbs[k],side=(k[0]==='l'?1:-1)*m,D=lm.depth;
  const x=dx=>427+dx*m;
  if(lm.leg){
   const h=[40,37,-6,-37,-41][v],knee=[45,40,-9,-41,-46][v],foot=[50,48,-12,-47,-52][v];
   lm.points=[[x(h*side),621],[x(knee*side-(v===2?5:1)),773],[x(foot*side),927+(v===2?0:D*3)]];
   lm.contacts=aaShoeContacts(v,m,side)
  }else{
   const h=[88,77,-1,-78,-88][v],e=[115,108,-1,-107,-117][v],w=[131,118,-6,-118,-132][v];
   lm.points=[[x(h*side),368+D*2],[x(e*side+(v===2?12:2)),488+D*3],[x(w*side-(v===2?4:0)),611+D*3]];
  }
  const p=lm.points;lm.turnAngle=normalizeDeg(ang(sub2(p[2],p[1]))-ang(sub2(p[1],p[0])));
 }
 return meta
}
function aaAttachments(view,solution,opt={}){
 const b=solution.body,mm=solution.m[4],m=anAttachments(view,solution,opt);
 m.face=anAt(b.head,Math.atan2(mm[1][0],mm[0][0])*180/Math.PI,[110,185],1/aaHeadScale);
 return m
}
function aaBody(view,solution,opt={}){
 const a=anSelect(view),v=a.mode,m=a.mirror,meta=aaMeta(view),attach=aaAttachments(view,solution,opt);
 const z=solution.limbs,ra=m===1?'ra':'la',la=m===1?'la':'ra',rl=m===1?'rl':'ll',ll=m===1?'ll':'rl';
 const faceView=opt.headView==null?view:opt.headView;
 const head=anPlace(aaHead(faceView,opt.face||{}),attach.face);
 for(const layer of head)layer.headPart=true;
 const leg=k=>aaTrousers(k,a,z[k],meta.limbs[k],attach[k],opt);
 const arm=k=>aaSleeve(k,a,z[k],meta.limbs[k],attach[k],opt);
 const t=aaJacket(a,solution,opt),rear=v>2;
 const raised=k=>!!(opt.front&&opt.front[k])||(!rear&&z[k].w[1]<solution.body.chest[1]-25);
 const behind=k=>(opt.behind&&opt.behind[k])||(k===ra&&v>0&&v<4&&!(opt.front&&opt.front[k]));
 const out=[];
 if(opt.seat)out.push(...aaSeat(solution));
 out.push(...t.bagBack);
 for(const k of [ra,la])if(behind(k))out.push(...arm(k));
 out.push(...leg(rl),...leg(ll),...t.waist,...t.coat,...t.neck);
 if(!rear)out.push(...t.collar);
 out.push(...t.strap,...t.bag);
 for(const k of [ra,la])if(!behind(k)&&!raised(k))out.push(...arm(k));
 if(rear)out.push(...head,...t.collar);
 else out.push(...head);
 for(const k of [ra,la])if(!behind(k)&&raised(k))out.push(...arm(k));
 if(opt.pockets)out.push(...t.pockets);
 return out
}
function aaSeat(solution){
 const x=solution.body.hip[0],y=solution.body.hip[1]+35;
 const seat=anLayer('bench','Сиденье',
  anFill('M -125 0 L 114 0 L 163 -30 L 166 130 L 112 168 L -125 168 Z','#F2F1F1',2.8,'Опора'),
  anFill('M -125 0 L -125 168 L 112 168 L 114 0 Z','#FCFBFA',2.7,'Передняя грань'),
  anFill('M -125 0 L -81 -30 L 163 -30 L 114 0 Z','#F6F5F5',2.8,'Сиденье'));
 return anPlace([seat],anAt([x,y],0,[0,0]))
}
