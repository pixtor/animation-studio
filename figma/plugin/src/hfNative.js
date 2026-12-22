function hfWire(parent,h,visible=true,detail=true){
 const pane=skRect(parent,'Суставы пальцев',0,0,148,150);
 pane.setPluginData('hfPart','guides');
 if(!visible&&!detail){pane.visible=false;return pane}
 const aqua='#22D5DA',orange='#FFB34B',snow='#FFFFFF',ink='#15314C';
 const draw=(p,n,d,f='',s='',w=0)=>skVector(p,n,d,f?skPaint(f):[],s?skPaint(s):[],w);
 const bases=h.hand.map(b=>b.screen[0]);
 const path=bases.map(p=>hfLine([HF_PIN,p],false)).join(' ');
 draw(pane,'Лучевые оси',path,'',ink,2.55);
 draw(pane,'Пясть',path,'',aqua,1.17);
 for(const f of h.hand){
  const seg=f.screen,thumb=f.i===4,cc=thumb?orange:aqua;
  if(!detail){
    const l=hfLine(seg,false),ds=seg.map((p,i)=>hfDisk(p,i?1.98:2.55)).join(' ');
    draw(pane,f.name,l,'',ink,3.25);draw(pane,f.name+' · ось',l,'',cc,1.68);
    draw(pane,f.name+' · точки',ds,snow,ink,.98);
    continue
  }
  let host=skRect(pane,f.name,0,0,148,150),base=[0,0];
  host.setPluginData('hfPart','chain-'+f.i);
  const names=thumb?['Основание','Ближняя фаланга','Ногтевая фаланга']:['Ближняя фаланга','Средняя фаланга','Ногтевая фаланга'];
  for(let k=0;k<3;k++){
   const p=seg[k],q=seg[k+1],D=sub2(q,p),pt=[2.5,2.5],end=add2(pt,D);
   const bone=skRect(host,names[k],p[0]-base[0]-2.5,p[1]-base[1]-2.5,5,5);
   bone.setPluginData('hfPart','bone-'+f.i+'-'+k);
   skSetMeta(bone,'bone',{f:f.i,j:k,origin:p.map(hfF),end:q.map(hfF),bend:hfF(f.angs[k]),len:hfF(Math.sqrt(f.ps[k+1].reduce((z,x,j)=>z+(x-f.ps[k][j])**2,0)))});
   if(vlen(D)>.05){
    const l=hfLine([pt,end],false);draw(bone,'Оправа',l,'',ink,3.15);draw(bone,'Ось',l,'',cc,1.6)
   }
   draw(bone,k===0?'Костяшка':'Сгиб',hfDisk(pt,k?1.93:2.55),k?snow:cc,ink,1.02);
   if(k===2)draw(bone,'Кончик',hfDisk(end,1.9),snow,ink,1);
   host=bone;base=hfOff(p,-2.5,-2.5)
  }
 }
 draw(pane,'Запястье · 74 × 22',hfDisk(HF_PIN,3.2),orange,ink,1.25);
 pane.visible=visible;return pane
}
let hfDumbbell=null;
async function hfLoadBar(){if(!hfDumbbell||hfDumbbell.removed)hfDumbbell=await node('60:381000');return hfDumbbell}
function hfDraw(parent,t,detail=true,extra=null){
 const data=hfDesign(t),{stack,h}=data;
 const root=skRect(parent,'Кисть · '+h.t.p,0,0,148,150);
 root.setPluginData('hfPart','live');skSetMeta(root,'fingers',h.t);
 const art=skRect(root,'Ладонь и пальцы',0,0,148,150);
 if(h.t.side==='Правая')art.relativeTransform=[[-1,0,148],[0,1,0]];
 let g=null,host=art;
 if(h.aperture&&!h.t.prop){
   host=skRect(art,'Профиль · свободное отверстие',0,0,148,150);
   const p=h.aperture;
   const mask=skVector(host,'Просвет под предмет',[{windingRule:'EVENODD',data:'M -80 -80 L 230 -80 L 230 230 L -80 230 Z '+hfDisk(p,p[2]+.32)}],skPaint('paper'));
   mask.isMask=true;mask.maskType='ALPHA'
 }
 const seen={};
 for(const z of stack){
  if(z.plate&&hfPropMount(host,h.t,z.plate,seen)){g=null;continue}
  if(z.g!==g?.name){g=detail?skRect(host,z.g,0,0,148,150):host}
  if(z.hook){
    if(extra)extra(g,z,h);
    else {check(hfDumbbell&&!hfDumbbell.removed,'Откройте компонент гантели');const prop=skClone(g,hfDumbbell);prop.name='Гантель'}
    continue
  }
  const a=skVector(g,detail?z.n:z.g+' · '+z.n,z.d,z.f?skPaint(z.f):[],z.s?skPaint(z.s):[],z.w);
  if(z.opacity!=null)a.opacity=z.opacity;
 }
 if(h.t.guides||detail)hfWire(art,h,h.t.guides,detail);
 if(h.t.pin||detail)hfMarkSocket(art,hfSocket(h.t),h.t.pin);
 return root
}