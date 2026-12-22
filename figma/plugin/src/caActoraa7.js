function aaPresets(){
 const out=[];
 function pose(id,name,view,opt,setup){
  const u=skNeutral(view),meta=aaMeta(view);
  if(setup)setup(u,meta,(k,e,w,t)=>anSetPose(meta,u,k,e,w,t));
  out.push({id,name,view,u,opt})
 }
 pose('stand','Спокойный взгляд',1,{headView:1,face:{},hands:{ra:'free',la:'free'}});
 pose('wink','Подмигнул',1,{headView:1,face:{gazeX:-72,blinkL:100,browL:14,tiltL:42,arch:27,mouth:14,jaw:0,smirk:26},hands:{la:'strap',ra:'free'},front:{la:true}},(u,meta,arm)=>{
  u.waist=2;u.head=-8;
  const hand=aaWarp(skKinematics(meta,u),33,446);
  arm('la',aaWarp(skKinematics(meta,u),119,474),hand,110)
 });
 pose('lean','Что ты сказал?',0,{headView:1,face:{gazeX:-86,browL:55,tiltL:64,tiltR:43,arch:57,pitch:14},hands:{ra:'fist',la:'fist'},pockets:true,front:{ra:true,la:true}},(u,meta,arm)=>{
  u.dy=18;u.waist=-10;u.chest=-2;u.head=9;
  const z=skKinematics(meta,u);
  arm('ra',pointM(z.limbs.ra.s,[-.09,1],116),aaWarp(z,-73,579),-21);
  arm('la',pointM(z.limbs.la.s,[.69,.75],113),aaWarp(z,73,579),22);
  anPlant(meta,u,'rl',-36);anPlant(meta,u,'ll',25)
 });
 pose('coffee','Кофе на скамейке',7,{headView:1,face:{gazeX:-85,tiltL:26,tiltR:36,blinkL:7,blinkR:7},hands:{ra:'free',la:'coffee'},front:{la:true,ra:true},seat:true,steam:true},(u,meta,arm)=>{
  u.dy=157;u.dx=-42;u.waist=4;u.head=7;
  arm('rl',[398,779],[440,927],0);
  arm('ll',[559,774],[589,925],0);
  arm('ra',[294,642],[359,733],-45);
  arm('la',[549,618],[595,552],180)
 });
 pose('look','Взгляд в зеркало',7,{headView:7,face:{gazeX:91,gazeY:18,browL:29,tiltR:28,smirk:27,mouth:14},hands:{ra:'strap',la:'free'},front:{ra:true}},(u,meta,arm)=>{
  u.head=-5;
  arm('ra',[303,479],[385,451],-111)
 });
 pose('talk','Слушаю тебя',1,{headView:.5,face:{gazeX:-54,gazeY:18,browR:71,tiltR:17,tiltL:39,blinkL:17,mouth:4,jaw:34},hands:{ra:'offer',la:'free'},front:{ra:true}},(u,meta,arm)=>{
  u.head=6;
  arm('ra',[295,474],[214,406],112)
 });
 return out
}
function aaCycle(name,view){
 const run=name==='run',v=anSelect(view).view,meta=aaMeta(v);
 const d=[0,-.7071,-1,-.7071,0,.7071,1,.7071][v],front=[1,.7071,0,-.7071,-1,-.7071,0,.7071][v],frames=[];
 for(let i=0;i<8;i++){
  const u=skNeutral(v);
  u.dy=(run?[21,41,20,-2]:[19,25,2,7])[i%4]+(!run&&v%2===1?2:0);
  u.waist=d*(run?10:1.5);u.chest=d*(run?2:1);u.neck=-d*(run?4:1.5);u.head=d*(run?1:0);
  const opt={headView:v,hands:{ra:run?'fist':'free',la:run?'fist':'free'},face:{gazeX:d*56,tiltL:run?39:0,tiltR:run?39:0},soles:{},folded:{},front:{},behind:{}};
  for(const k of ['ll','rl'])anStepLeg(meta,u,k,(i+(k==='ll'?0:4))%8,d,front,run,opt);
  for(const k of ['ra','la'])anStepArm(meta,u,k,(i+(k==='ra'?0:4))%8,d,front,run,opt);
  frames.push({id:name+'-'+v+'-0'+(i+1),name:(run?'Бег':'Ходьба')+' · 0'+(i+1),view:v,u,opt})
 }
 return frames
}
