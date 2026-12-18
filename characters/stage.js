// Измерения в координатах рисунка. В плеере и в PNG работают одна камера,
// общий расчёт опоры и одни и те же слои. Пол не зависит от номера кадра.
'use strict';
const Stage=(()=>{
 function runFrame(p,f){
   if(!p.pass)return f/p.tempo;
   if(p.run)return (f-p.keys[0])/p.tempo;
   return Math.max(-1,Math.min(4,(f-p.keys[0])/p.tempo));
 }

 const floorLine={
   'park/walk':.915,'garage/bay':.86,'restaurant/hall':.845,
   'forest/road':.85,'shore/beach':.794,'arena/sunset':.912
 };
 // Дальняя и ближняя границы пола в долях высоты каждого фона.
 const groundBands={
   'park/walk':[.831,.953],'garage/bay':[.658,.938],'restaurant/hall':[.655,.95],
   'forest/road':[.649,.872],'shore/beach':[.697,.838],'arena/sunset':[.835,.945]
 };
 function floorArea(w,h,landscape,world){
   if(!landscape||!landscape.naturalHeight)return {lo:h*.57,hi:h*.935};
   const {naturalHeight:ih,naturalWidth:iw}=landscape;
   const bgH=Math.max(h,w*ih/iw);
   const [a,b]=groundBands[world]||[.78,.925];
   const topY=Math.min(0,Math.max(h-bgH,.80*h-bgH*(a+b)*.5));
   return {lo:Math.max(h*.55,topY+bgH*a),hi:Math.min(h*.945,topY+bgH*b),topY};
 }
 function layout(session,w,h,landscape,world=''){
   const {id,page:p,view}=session;
   if(p.combo)return Combo.layout(w,h,p.variant);
   if(p.gesture)return Gestures.layout(p.type,w,h);
   let scale,ox=w*.5,oy=h*.92;
   if(p.gait){
     if(Angles.supports(session)&&Angles.active(view)){
       return Angles.layout(p,view,w,h,floorArea(w,h,landscape,world),pose);
     }
     const m=Gait.models[id];
     if(p.pass){
       // Бегущий целиком входит из-за края и успевает выйти до повтора.
       const distance=(p.total-1)*p.stride/p.tempo;
       // Кулак Эмиля на входе вынесен на 310 единиц вперёд от таза.
       const span=p.run?distance-(id==='emil'?660:580):4*m.step+430;
       if(landscape){
         // При полном вертикальном кадре у картинки нет запаса для сдвига.
         // Ставим персонажа на дорожку до травы и ракушек переднего плана.
         const ratio=Math.max(w/landscape.naturalWidth,h/landscape.naturalHeight);
         const target=landscape.naturalHeight*ratio*(floorLine[world]??.898);
         oy=Math.min(h*.898,target||Infinity);
       }
       scale=Math.min((oy-h*.018)/960,w/span);
       ox+=scale*(p.run?distance*.5-p.keys[0]*p.stride/p.tempo:m.step*1.5-Gait.stance);
     }else{
       scale=Math.min(h/1040,w/(p.run?792:666));
       ox+=scale*19;
     }
   }else if(p.kind==='sit'||p.kind==='squat'){
     const shift=p.approach?Gait.models[id].step:0;
     scale=Math.min(h/1040,w/(shift?2*shift+560:680));
     // В середине приседа дальняя кисть на 318 единиц левее стоп.
     ox+=scale*(shift?(p.kind==='squat'?72:0)-shift:p.kind==='sit'?-4:35);
   }else{
     let bw=0,bh=0;
     for(const [x,y,r,b] of p.bounds){bw=Math.max(bw,r-x);bh=Math.max(bh,b-y)}
     const rest=p.kind==='rests';
     scale=Math.min((h*(rest?.84:.77))/bh,w*.82/bw);
     oy=rest?h*.92:(h-bh*scale)/2+h*.032;
   }
   return {w,h,scale,ox,oy};
 }

 function pose(id,p,f) {
   if(p.combo)return [Combo.sample(f,p.variant,p.seatHands),0];
   if(p.gesture)return [Gestures.sample(id,p.type,f,p.side),0];
   if(p.gait){
     const m=Gait.sample(id,runFrame(p,f),p.run?'run':p.pass?'travel':'walk');
     return [m,p.pass?0:-m.x];
   }
   if(p.approach&&f<p.lead){
     const u=Math.max(-1,2+(f-p.lead)/p.tempo);
     const final=u>=1;
     const m=Gait.sample(id,u+(final?2:0),'travel');
     if(id==='emil')m.approach=true;
     return [m,(final?3.5:1.5)*m.m.step-Gait.stance];
   }
   return [Gait.lower(id,p.lowerAt(f),p.kind),0];
 }

 function paint(g,frame,profile,scene,guide=false,shadow=false){
   const {ox,oy,scale}=scene,[m,offset]=frame;
   if(m.combo)return Combo.draw(g,m,profile,scene,guide);
   if(m.hand)return Gestures.draw(g,m,scene,guide);
   if(scene.cam){
     g.save();g.translate(ox,oy);g.scale(scale,scale);
     Angles.paint(g,Angles.project(m,scene.cam),profile,guide,shadow);
     g.restore();return;
   }
   g.save();g.translate(ox+scale*offset,oy);g.scale(scale,scale);
   if(shadow){
     g.fillStyle=shadow;
     g.beginPath();g.ellipse(m.x+3,0,m.run?161:139,11,0,0,Math.PI*2);g.fill();
   }
   Gait.paint(g,m,profile,guide);
   g.restore();
 }

 // Зафиксированные на полу метки для проверки шага. При перекате
 // оранжевый или синий отрезок должен оставаться над своей меткой.
 function contacts(g,id,p,{ox,oy,scale,cam}){
   if(!p.pass&&!p.approach)return;
   const marks=new Map(),length=p.approach?p.lead+1:p.total;
   for(let f=0;f<length;f++){
     const [q,offset]=pose(id,p,f);
     for(const j of q.joints){
       if(!j.f.planted)continue;
       const x=Math.round(j.f.x+offset);
       if(!cam){if(!marks.has(x))marks.set(x,j.near);continue}
       const key=String(x)+j.near;
       if(marks.has(key))continue;
       const leg=Angles.project(q,cam).joints[+j.near];
       marks.set(key,leg);
     }
   }
   g.save();g.translate(ox,oy);
   if(cam){
     g.lineCap='round';
     for(const {near,f} of marks.values()){
       const color=near?'#b6450f':'#006e89';
       const [a,b]=f.mark;
       g.beginPath();g.moveTo(a[0]*scale,a[1]*scale);g.lineTo(b[0]*scale,b[1]*scale);
       g.strokeStyle='#fffd';g.lineWidth=7;g.stroke();
       g.strokeStyle=color;g.lineWidth=3.5;g.stroke();
       for(const [x,y] of [a,b]){
         g.beginPath();g.arc(x*scale,y*scale,3.8,0,Math.PI*2);
         g.fillStyle=color;g.fill();g.strokeStyle='#fff';g.lineWidth=1.5;g.stroke();
       }
     }
     g.restore();return;
   }
   const ratio=Gait.models[id].shoeW/145*scale;
   for(const [x,near] of marks){
     const l=scale*x-85*ratio, width=124*ratio;
     g.fillStyle='#fffc';g.fillRect(l-1,2,width+2,5);
     g.fillStyle=near?'#b6450f':'#006e89';
     g.fillRect(l,3,width,3);
   }
   g.restore();
 }

 function background(back,{id,page:p},scene,landscape,world,guide=false){
   const {w,h,ox,oy,scale}=scene;
   back.clearRect(0,0,w,h);back.fillStyle='#fff';back.fillRect(0,0,w,h);
   back.imageSmoothingQuality='high';
   if(p.combo){
     if(scene.detail)return;
     back.fillStyle='#f6f5f0';back.fillRect(0,oy-113*scale,w,h);
     back.fillStyle='#d5d4cb';back.fillRect(0,oy-113*scale,w,1);
     return;
   }
   if(p.pass&&landscape){
     const iw=landscape.naturalWidth,ih=landscape.naturalHeight;
     const a=Math.max(w/iw,h/ih);
     const floor=floorLine[world]??.898;
     const y=scene.topY??Math.min(0,Math.max(h-ih*a,oy-ih*a*floor));
     back.drawImage(landscape,(w-iw*a)/2,y,iw*a,ih*a);
     if(guide)contacts(back,id,p,scene);
     return;
   }
   if(!p.gait&&!['sit','squat','rests'].includes(p.kind))return;
   back.save();
   const floor=scene.floor??(scene.cam?oy-41*scale:oy);
   back.translate(ox,floor);back.scale(scale,scale);
   back.lineWidth=2;back.strokeStyle='#c2c2b9';back.fillStyle='#f6f5f0';
   back.fillRect(-w/scale,0,w*2/scale,h/scale);
   back.beginPath();back.moveTo(-w/scale,0);back.lineTo(w/scale,0);back.stroke();
   if(guide&&!scene.cam&&(p.gait||p.bend)){
     for(let i=-Math.floor(w/scale/60);i<w/scale/60;i++){
       back.fillStyle=i%5?'#bdbeb5':'#81847c';
       back.fillRect(i*60,4,2,i%5?7:14);
     }
   }
   if(p.kind==='sit'){
     const y=p.bend?-Gait.seatHeight(id)+2:-measured[id].seat+1;
     back.fillStyle='#ebeae4';back.strokeStyle='#99988f';back.lineWidth=2.7;
     [51,210].forEach(x=>{back.beginPath();back.roundRect(x,y+17,15,-y-18,3);back.fill();back.stroke()});
     back.fillStyle='#f2f1ec';back.beginPath();back.roundRect(33,y,214,21,5);back.fill();back.stroke();
   }
   back.restore();
   if(guide)contacts(back,id,p,scene);
 }

 return {pose,runFrame,layout,background,paint};
})();
