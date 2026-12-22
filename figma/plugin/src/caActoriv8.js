// Восемь фаз. Продольное смещение опорной ноги определяет шаг, затем проекция под нужным ракурсом.
function ivCycle(name,view) {
  const running=name==='run',{a,sign,depth,face}=ivAxis(view);
  const ra=running?[6,0,-15,-39,-53,-52,-27,-5]:[10,0,0,-1,-13,-31,-21,-3];
  const high=running?[0,0,0,9,58,77,51,29]:[0,0,0,0,0,10,37,29];
  const forward=running?[101,24,-53,-129,-143,-87,4,77]:[88,44,0,-44,-88,-68,-17,52];
  const bob=running?[14,34,17,-4]:[9,20,2,1];
  const upper=running?[-52,-34,-9,16,27,16,-8,-34]:[-19,-14,-2,12,22,17,5,-8];
  const lower=running?[22,36,67,92,98,91,70,43]:[-11,-5,8,24,34,27,12,-4];
  const meta=ivMeta(view),frames=[];
  for(let i=0;i<8;i++){
    const u=skNeutral(view),p=i%4,turn=Math.sin((i+1)*Math.PI/4);
    u.dy=bob[p];u.dx=face*turn*(running?6:5);
    u.waist=-(running?6:1.6)*depth;u.chest=-(running?3:1.2)*depth+face*turn*1.6;
    u.head=(running?6.6:2.6)*depth-u.chest*.12-face*turn*.8;
    const opt={headView:view,face:{mouth:0,smile:running?-28:-3,tiltL:running?27:4,tiltR:running?27:4},
      hands:{ra:running?'fist':'free',la:running?'fist':'free'},layers:{},step:{name,phase:i+1,pitch:{}}};
    const roots=skKinematics(meta,u).limbs;
    for(const side of ['r','l']){
      const k=side+'l',arm=side+'a',j=(i+(side==='l'?0:4))%8;
      const feet=meta.limbs[k],contact=ra[j]>0?2:ra[j]<0?3:1;
      const roll=ra[j]*depth,F=forward[j],planted=high[j]===0;
      const s=roots[k].s,n=feet.points,X=n[2][0]-n[0][0];
      const sole=feet.contacts[contact],tip=rot2(sole,roll);
      const plane=997+(n[2][1]-944)+F*face*.10-Math.abs(face)*(running?14:10);
      let h=high[j]*(.86+.14*Math.abs(depth));
      const w=[s[0]+X-u.dx-depth*F+(planted?sole[0]-tip[0]:0),plane-h-tip[1]];
      // Сначала решаем сгиб в плоскости движения, потом переносим колено в план камеры.
      const ideal=rot2([ra[j]>0?53:-106,ra[j]===0?53:50],ra[j]);
      const sagY=997-high[j]-ideal[1]-s[1],sagX=F-(planted?((ra[j]>0?53:-106)-ideal[0]):0);
      const d=Math.min(Math.hypot(sagX,sagY),333.93);
      const projA=(d*d+166*166-168*168)/(2*d),lift=Math.sqrt(Math.max(0,166*166-projA*projA));
      const eF=(sagX*projA+sagY*lift)/d,eY=(sagY*projA-sagX*lift)/d;
      const e=[s[0]+(n[1][0]-n[0][0])*.65-depth*eF+face*(side==='r'?-1:1)*lift*.063,
        s[1]+eY+eF*face*.072+(w[1]-s[1]-sagY-F*face*.1)*.43];
      ivSetLimb(meta,u,k,e,w,roll);opt.step.pitch[k]=ra[j];
      if(planted){
        const c=u[k];c.pin=true;c.anchor=contact;c.roll=roll;c.aim=add2(w,tip);
        c.projLock=true;c.pole=Math.sign(cross2(sub2(e,s),sub2(w,e)))||feet.side;
      }
      const root=roots[arm].s,dir=side==='r'?-1:1,A=upper[j]*Math.PI/180,B=lower[j]*Math.PI/180;
      const elbow=[root[0]-123*Math.sin(A)*depth+dir*face*(running?38:29),root[1]+123*Math.cos(A)+face*Math.sin(A)*8];
      const drift=dir*face*(running?(-14-28*Math.sin(B)):3-35*Math.sin(B));
      const wrist=[elbow[0]-106*Math.sin(B)*depth+drift,elbow[1]+106*Math.cos(B)+face*9*Math.sin(B)];
      const orient=lower[j]*depth*(running?.95:.85)+dir*face*(running?23:6)*Math.sin(B);
      const handAngle=keepAngle(orient,ang(sub2(wrist,elbow))-90,running?.29:.12);
      ivSetLimb(meta,u,arm,elbow,wrist,handAngle);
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