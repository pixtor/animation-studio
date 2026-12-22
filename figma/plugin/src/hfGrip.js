function hfObject(h,emit,front=false){
 const g='Предмет',k=h.t.prop,proj=h.t.v;
 if(!k)return;
 if(k>=3){if(!front)emit(g,HF_PROP_NAMES[k],'item');return}
 const Y=haBarY(h.t),X=74,ink='#151216',shell='#3F3D40',mid='#504D50';
 function path(n,d,c,s='',w=0){emit(g,n,d,c,s,w)}
 if(k===2&&(proj===5||proj===1||proj===9||proj===10)&&!front){emit(g,'Гантель · связанный экземпляр','hook');return}
 if(h.side){
   if(!front)return;
   const C=h.s<0?[63,Y]:[85,Y],R=k===2?40:10;
   if(k===2){
    path('Дальний диск',hfDisk(hfOff(C,5*h.s,1),41.8),shell,ink,2.38);
    path('Ближний диск',hfDisk(C,41), '#302E32',ink,2.34);
    path('Кант',hfDisk(C,35.9),'',mid,1.56)
   }
   path('Торец грифа',hfDisk(C,10.22),'#59575A',ink,2.2);
   path('Стык',hfDisk(C,6.2),shell,'#292729',1.33);
   path('Блик',hfSmooth([hfOff(C,-6,-2),hfOff(C,-4.1,-5),hfOff(C,-1.7,-6)],false),'','#878688',1.3);
   return
 }
 const half=64*Math.abs(h.c)+2,L=X-half,R=X+half,W=9.7;
 function barrel(n,a,b,rr,z){
   const el=1+h.l*rr*.22;
   path(n,'M '+hfX([a,Y-rr])+' L '+hfX([b,Y-rr])+' C '+[[b+el,Y-rr],[b+el,Y+rr],[b,Y+rr]].map(hfX).join(' ')+' L '+hfX([a,Y+rr])+' C '+[[a-el,Y+rr],[a-el,Y-rr],[a,Y-rr]].map(hfX).join(' ')+' Z',z,ink,1.85);
   path(n+' · свет',hfLine([[a+.6,Y-rr*.60],[b-.6,Y-rr*.60]],false),'','#777477',1.4)
 }
 if(!front){
  barrel('Гриф',L,R,W,'#555255');
  path('Нижняя грань',hfLine([[L+1,Y+4.8],[R-1,Y+4.8],[R-1,Y+8.1],[L+1,Y+8.1]]),shell);
 }
 function plate(dir,near){
  const pt=[dir<0?L:R,Y],r=44,b=Math.max(9,Math.abs(h.s)*r);
  const a=hfOff(pt,-dir*7,0),d=hfOff(pt,dir*8,0);
  const oval=(n,p,rx,ry,col,edge='',w=0)=>path(n,hfSmooth(HF_UNIT.filter((z,i)=>!(i%2)).map(q=>hfOff(p,q[0]*rx,q[1]*ry))),col,edge,w);
  const side=near?d:a,other=near?a:d;
  const ring=hfHull([a,d].flatMap(c=>HF_UNIT.map(q=>hfOff(c,b*q[0],r*q[1]))));
  path('Диск',hfSmooth(ring),shell,ink,2.1);
  oval('Торец',side,b,r,'#302D31',ink,1.93);
  if(near){
   oval('Втулка',side,b*.24,10.5,mid,ink,1.85);
   oval('Кант диска',side,b*.84,37.4,'',mid,1.2)
  }
 }
 for(const sign of [-1,1]){
  const near=sign*h.s<0,yes=!!(near&&h.l>.1);
  if(k===2){if(yes===front)plate(sign,near)}
  else if(!front){const x=sign<0?L:R;barrel('Упор',x-4.1,x+4.1,13.3,'#353337')}
 }
}
function hfProfileGrip(h){
 if(!h.side||!['Гриф','Хват'].includes(h.t.p))return;
 const full=h.t.p==='Гриф',m=h.s<0?1:-1,r=full?10.2:16.5;
 const x=74-11*m,y=65;
 for(const f of h.hand){
  const a=f.i,T=a===4,B=f.B,v=(HF_GEST[h.t.p][a])*.01,alpha=hfRamp(.16,v,B);

  const scroll=T?[[.65,-1.15],[-.26,-1.02],[-.93,-.62],[-1.02,.16]]:[[1.13,0],[.62,1.01],[-.38,1.02],[-1,.42]];
  const twist=T?0:a*.047;
  for(let k=0;k<4;k++){
   const K=scroll[k],D=rot2(K,twist*45),z=f.w[k]+r+.77;
   const target=[x+m*D[0]*z,y+D[1]*z];
   let u=f.screen[k];
   const offset=(k>0?h.t.j[a].slice(0,k).reduce((sum,q)=>sum+q,0)+h.t.a[a]:0)*.26;
   u[0]=mix1(u[0],target[0]+offset*m,alpha);
   u[1]=mix1(u[1],target[1]-offset*.38,alpha)
  }
 }
 h.aperture=[x,y,r];h.minGrip=Math.min(...h.hand.map(f=>f.B/(HF_GEST[h.t.p][f.i]*.01)))
}