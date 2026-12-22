// Восемь фаз. Продольное смещение опорной ноги определяет шаг, затем проекция под нужным ракурсом.
function vlCycle(name,view) {
  const running=name==='run',{a,sign,depth,face}=vlAxis(view);
  const ra=running?[10,0,-17,-52,-68,-53,-24,5]:[10,0,0,-2,-16,-34,-19,2];
  const high=running?[0,0,0,36,125,124,86,68]:[0,0,0,0,0,12,42,27];
  const forward=running?[101,5,-91,-174,-152,-82,35,111]:[110,55,0,-55,-110,-85,-19,68];
  const bob=running?[15,33,19,-4]:[12,19,3,2];
  const upper=running?[-62,-39,-10,17,28,18,-9,-41]:[-19,-14,-2,12,22,17,5,-8];
  const lower=running?[10,32,63,94,105,93,67,37]:[-11,-5,8,24,34,27,12,-4];
  const meta=vlMeta(view),frames=[];
  for(let i=0;i<8;i++){
    const u=skNeutral(view),p=i%4,turn=Math.sin((i+1)*Math.PI/4);
    u.dy=bob[p];u.dx=face*turn*(running?6:5);
    u.waist=-(running?6:1.6)*depth;u.chest=-(running?3:1.2)*depth+face*turn*1.6;
    u.head=(running?6.6:2.6)*depth-u.chest*.12-face*turn*.8;
    const opt={headView:view,face:{mouth:16,jaw:15,smile:running?3:0,tiltL:running?9:0,tiltR:running?9:0},
      hands:{ra:running?'run':'free',la:running?'run':'free'},layers:{},step:{name,phase:i+1,pitch:{}}};
    const roots=skKinematics(meta,u).limbs;
    for(const side of ['r','l']){
      const k=side+'l',arm=side+'a',j=(i+(side==='l'?0:4))%8;
      const feet=meta.limbs[k],contact=ra[j]>0?2:ra[j]<0?3:1;
      const roll=ra[j]*depth,F=forward[j],planted=high[j]===0;
      const s=roots[k].s,n=feet.points,X=n[2][0]-n[0][0];
      const sole=feet.contacts[contact],tip=rot2(sole,roll);
      const plane=997+(n[2][1]-939)+F*face*.10-Math.abs(face)*(running?14:10);
      let h=high[j]*(.86+.14*Math.abs(depth));
      const w=[s[0]+X-u.dx-depth*F+(planted?sole[0]-tip[0]:0),plane-h-tip[1]];
      // Сначала решаем сгиб в плоскости движения, потом переносим колено в план камеры.
      const ideal=rot2([ra[j]>0?44:-96,ra[j]===0?58:54],ra[j]);
      const sagY=997-high[j]-ideal[1]-s[1],sagX=F-(planted?((ra[j]>0?44:-96)-ideal[0]):0);
      const d=Math.min(Math.hypot(sagX,sagY),372.93);
      const projA=(d*d+196*196-177*177)/(2*d),lift=Math.sqrt(Math.max(0,196*196-projA*projA));
      const eF=(sagX*projA+sagY*lift)/d,eY=(sagY*projA-sagX*lift)/d;
      const e=[s[0]+(n[1][0]-n[0][0])*.65-depth*eF+face*(side==='r'?-1:1)*lift*.063,
        s[1]+eY+eF*face*.072+(w[1]-s[1]-sagY-F*face*.1)*.43];
      vlSetLimb(meta,u,k,e,w,roll);opt.step.pitch[k]=ra[j];
      if(planted){
        const c=u[k];c.pin=true;c.anchor=contact;c.roll=roll;c.aim=add2(w,tip);
        c.projLock=true;c.pole=Math.sign(cross2(sub2(e,s),sub2(w,e)))||feet.side;
      }
      const root=roots[arm].s,dir=side==='r'?-1:1,A=upper[j]*Math.PI/180,B=lower[j]*Math.PI/180;
      const elbow=[root[0]-126*Math.sin(A)*depth+dir*face*(running?38:29),root[1]+126*Math.cos(A)+face*Math.sin(A)*8];
      const drift=dir*face*(running?(-14-28*Math.sin(B)):3-35*Math.sin(B));
      const wrist=[elbow[0]-125*Math.sin(B)*depth+drift,elbow[1]+125*Math.cos(B)+face*9*Math.sin(B)];
      const orient=lower[j]*depth*(running?.95:.85)+dir*face*(running?23:6)*Math.sin(B);
      const handAngle=keepAngle(orient,ang(sub2(wrist,elbow))-90,running?.29:.12);
      vlSetLimb(meta,u,arm,elbow,wrist,handAngle);
      const near=side===(sign===1?'l':'r');
      let fore=near;
      if(a===0)fore=Math.sin(A)+Math.sin(B)>(running?.15:0);
      if(a===4)fore=Math.sin(A)+Math.sin(B)<(running?.28:0);
      opt.layers[arm]=fore?'front':'back';
    }
    const label=(running?'Бег':'Ходьба')+' · 0'+(i+1);
    frames.push({id:name+'-'+view+'-'+(i+1),name:label,view,u,opt});
  }
  return frames;
}