const anJaws=[0,0,85,24,49,31,16,46,30,11,0,82,0,18,0,62,18,46];
// Горизонтальные срезы зрачка следуют за веками. В закрытом глазу остаётся только линия ресниц.
function anPupil(x,y,r,upper,lower){
 const a=anLimit((upper-y)/r,-1,1),b=anLimit((lower-y)/r,-1,1);
 if(b-a<.025)return '';
 if(a===-1&&b===1)return anOval(x,y,r);
 let d='';const lo=Math.asin(a),hi=Math.asin(b);
 for(const side of [1,-1]){
  const n=6;
  for(let i=0;i<=n;i++){
   const k=side>0?i/n:1-i/n,t=lo+(hi-lo)*k;
   d+=(d?' L ':'M ')+anCoord([x+side*r*Math.cos(t),y+r*Math.sin(t)])
  }
 }
 return d+' Z'
}
function anEye(s,near){
 const i=s.i,q=s.q,dir=near?1:-1,c=anColor;
 const side=dir*s.m>0?'L':'R',eyeName=side==='L'?'Левый глаз':'Правый глаз',browName=side==='L'?'Левая бровь':'Правая бровь';
 const blink=anPercent(q,'blink'+side),brow=anPercent(q,'brow'+side),tilt=anPercent(q,'tilt'+side),arch=anPercent(q,'arch');
 const shut=Math.max(blink,0),wide=Math.max(-blink,0);
 const x=(near?[43,26,3,-34,-66]:[-39,-57,-74,-90])[i],y=201+11*s.pitch+(near?0:-.5);
 const width=(near?[28,28.5,29,28,26]:[28,27,24,14])[i];
 const sx=width/28,outer=28*(1-.18*shut),a=Math.max(0,1-shut);
 const top=-12+17*shut-13*wide,bottom=11-6*shut+8*wide,curve=4+3.4*wide;
 const local=(d)=>anTranslatePath(d,x,y,sx,1),paths=[];
 if(shut<.98){
  const u=outer,l=outer-1.6;
  const white='M '+(-u)+' '+top+' C '+[-u*.5,top-5*a-wide*3,u*.5,top-5*a-wide*3,u,top].join(' ')+
   ' Q '+[u+2.6*a,top+(bottom-top)*.5,l,bottom].join(' ')+' C '+[l*.5,bottom+curve,-l*.5,bottom+curve,-l,bottom].join(' ')+
   ' Q '+[-u-2.6*a,top+(bottom-top)*.5,-u,top].join(' ')+' Z';
  if(wide>.001){
   const f=wide;
   const expanded='M -26 -4 C -24 -34 24 -34 26 -4 Q 29 10 20 18 C 9 29 -9 29 -20 18 Q -29 10 -26 -4 Z';
   const goal=expanded.split(' ');const blend=white.split(' ').map((v,j)=>isNaN(Number(v))?v:+v*(1-f)+goal[j]*f).join(' ');
   paths.push(anFill(local(blend),c.white,2.7,'Белок и веки'));
  }else paths.push(anFill(local(white),c.white,2.65,'Белок и веки'));
  const r=4.25+.8*wide+1.6*anPercent(q,'pupil');
  const gx=anPercent(q,'gazeX')*s.m,gy=anPercent(q,'gazeY');
  const dflt=(near?[-3,-5,-9,-14,-19]:[5,0,-10,-11])[i];
  const bound=sx*(u-1)-r;
  const px=dflt*(1-Math.abs(gx))+gx*bound;
  const py=-2-2*s.pitch+gy*(11+wide*6)*(1-.32*Math.abs(gx));
  const px1=anLimit(px,-bound,bound),v=Math.abs(px1/(u*sx));
  const maskTop=(top-3.75*a*(1-v*v))*(1-wide)+(-25+12*v*v)*wide;
  const maskLow=(bottom+curve*.75*(1-v*v))*(1-wide)+(24-13*v*v)*wide;
  const pupil=anPupil(x+px1,y+py,r,maskTop+y-.3,maskLow+y+.25);
  if(pupil)paths.push(anPaint(pupil,c.ink,'Зрачок'));
  if(wide<.58&&shut<.72){
   const u=outer,d='M '+(-u)+' '+top+' Q '+[-u+3,top-7,-u+8,top-10].join(' ')+' M '+u+' '+top+' Q '+[u-2,top-8,u-7,top-11].join(' ')+
    ' M '+(-l)+' '+bottom+' Q '+[-l+4,bottom+8,-l+13,bottom+12].join(' ')+' M '+l+' '+bottom+' Q '+[l-4,bottom+8,l-13,bottom+12].join(' ');
   paths.push(anLine(local(d),1.55,'Складки век'));
  }
 }else{
  const laugh=s.mouth===11;
  paths.push(anLine(local(laugh?'M -25 4 C -15 -10 12 -16 25 0':'M -25 2 Q 0 10 25 2'),4.1,'Сомкнутые веки'));
 }
 const bag='M -24 23 C -16 34 1 39 15 34 Q -7 44 -24 23 Z';
 paths.push(anPaint(anTranslatePath(bag,x,y-3.5*shut,sx*dir,1),c.ink,'Складка под глазом'));
 const bx=x+dir*1.6,by=y-24-19*brow-5*wide;
 const ix=6+8*tilt-3*brow,ox=-7-6*tilt,am=7*arch;
 const d='M -28 '+(ix-6)+' C -24 '+(ix+2)+' 10 '+(ox-6-am)+' 18 '+(ox-3)+' Q 25 '+(ox-2)+' 30 '+(ox+9)+' C 15 '+(ox+4-am)+' -15 '+(ix+11)+' -25 '+(ix+6)+' Q -31 '+(ix+4)+' -28 '+(ix-6)+' Z';
 const br=[anFill(anTranslatePath(d,bx,by,dir*(near?1.03:.99)*sx,1),c.hair,2.2,'Густая бровь')];
 if(near&&s.v<2){
  br.push(anPaint(anTranslatePath('M -39 -7 Q -35 2 -40 9 Q -32 5 -39 -7 Z',bx,by,sx,1),c.ink,'Межбровная складка'))
 }
 s.pins['eye'+side]=s.pos(x,y);s.pins['brow'+side]=s.pos(bx,by);
 return [anLayer('eye'+side,eyeName,...paths),anLayer('brow'+side,browName,...br)]
}
function anNose(s){
 const i=s.i,c=anColor;
 const paths=[
  'M 10 191 C 22 207 30 242 31 258 C 33 283 7 261 -4 255 C -15 255 -17 242 -10 240',
  'M -8 191 C -21 207 -32 242 -33 258 C -35 282 -9 262 3 255 C 15 255 16 243 10 240',
  'M -47 191 C -61 202 -72 245 -74 258 C -79 283 -52 260 -39 255 C -28 254 -24 248 -30 240',
  'M -75 193 C -89 208 -103 243 -107 259 C -113 282 -89 263 -80 256 C -69 254 -64 247 -69 240',
  'M -91 204 C -107 224 -121 251 -127 262 C -131 278 -107 265 -98 263'
 ];
 const d=anTranslatePath(paths[i],0,10*s.pitch);
 const path=anFill(d,c.skin,i===4?3.4:3,'Длинная переносица и кончик');
 const bridge=i===4&&anPaint(anTranslatePath('M -91 204 C -107 224 -121 251 -127 262 C -131 278 -107 265 -98 263 L -79 250 L -80 221 Z',0,s.pitch*10),c.skin,'Переход к щеке');
 const tip=[30,-32,-73,-105,-124][i];
 s.pins.nose=s.pos(tip,265+10*s.pitch);
 return anLayer('nose','Нос',bridge,path,i===4&&anPaint(anTranslatePath('M -92 246 Q -86 254 -92 261 Q -84 256 -92 246 Z',0,s.pitch*10),c.ink,'Ноздря'))
}
function anExpression(s){
 const l=[];
 if(s.i<4)l.push(...anEye(s,false));
 if(s.i===4)l.push(anNose(s),...anEye(s,true),anMouth(s));
 else l.push(...anEye(s,true),anNose(s),anMouth(s));
 return l
}
function anMouth(s){
 const q=s.q,id=s.mouth,c=anColor,j=s.jaw,profile=s.i===4;
 const smile=anPercent(q,'smile'),wide=anPercent(q,'wide'),smirk=anPercent(q,'smirk')*s.m,cheeks=anPercent(q,'cheeks');
 const width=[32,26,34,41,20,11,33,33,22,36,35,43,32,41,34,31,34,18][id];
 const limit=[49,49,44,32,31][s.i],w=Math.min(limit,width*(1+.29*wide-.18*Math.max(0,cheeks))*[1,1,.97,.85,.66][s.i]);
 const center=profile?-106+w:s.mx,x0=profile?-106:center-w;
 const y=s.my+(id===11?-1:0),height=49*j+(j>0?Math.max(0,1-j*1.6)*Math.min(1,j/.12)*6:0);
 const asymmetric=(id===14?11:id===16?8:0)+10*smirk;
 const curl=12*smile+(id===10?13:id===11?7:id===12?-8:id===14?6:id===16?7:-1.6);
 const left=profile?0:anLimit(-curl+asymmetric,-12,13),right=anLimit(-curl-asymmetric,-12,13);
 const top=-Math.min(11,12*j),bot=top+height;
 const paths=[];
 const tx=(u,v)=>[profile?x0+(u+40)*w/40:center+u*w/40,y+v+anLimit((u/40)**2,0,1)*(u<0?left:right)];
 const draw=d=>anMapPath(d,tx);
 const shut=j<.04;
 if(shut){
  if(id===1){
   paths.push(anLine(draw('M -40 0 Q -11 -4 0 0 Q 7 -4 40 0 M -43 -6 Q -35 0 -43 6 M 43 -6 Q 35 0 43 6'),2.3,'Смыкание губ'));
  }else{
   paths.push(anLine(draw(curl>0&&!profile?'M -40 0 C -24 7 28 7 40 0':'M -40 0 C -31 -4 29 -4 40 0'),2.65,'Линия губ'));
  }
 }else if(id===4||id===5||id===15||id===17){
  const h=height*(id===5?.49:.56),cy=top+h;
  const d=anOval(0,cy,40,h);
  paths.push(anFill(draw(d),c.mouth,2.7,'Округлённые губы'));
  if(j>.57){
   const tongue='M -29 '+(cy+h*.67)+' C '+[-19,cy-h*.06,19,cy-h*.06,29,cy+h*.67].join(' ')+' C '+[15,cy+h*1.08,-15,cy+h*1.08,-29,cy+h*.67].join(' ')+' Z';
   paths.push(anFill(draw(tongue),c.tongue,1.9,'Язык'));
  }
 }else{
  const clench=[3,6,8,9,13,16].includes(id),laugh=id===11;
  const map=(d)=>draw(anMapPath(d,(u,v)=>[u,top+height*v/40]));
  const first=laugh?'M -40 0 Q 0 11 40 0':id===6?'M -40 20 Q 0 -20 40 20':'M -40 7 C -37 -3 37 -3 40 7';
  const last=laugh?' C 32 53 -32 53 -40 0 Z':id===6?' Q 0 48 -40 20 Z':' C 41 13 42 27 36 34 C 30 42 -30 42 -36 34 C -42 27 -41 13 -40 7 Z';
  const full=map(first+last);
  const teeth=clench&&j<.32;
  paths.push(anPaint(full,teeth?c.teeth:c.mouth,teeth?'Зубы':'Внутренняя полость'));
  if(teeth){
   if(id!==6)paths.push(anLine(map(id===3?'M -39 17 L -15 20 M 16 20 L 39 17':'M -39 20 Q 0 22 39 20'),1.8,'Линия зубов'));
  }else{
   if(laugh||clench||id===7||id===2){
    const back=laugh?' L 37 10 Q 0 23 -37 10 Z':id===6?' Q 0 27 -40 20 Z':' L 40 12 Q 0 10 -40 12 Z';
    paths.push(anFill(map(first+back),c.teeth,1.8,'Верхние зубы'));
   }
   if(!clench){
    const d=laugh?'M -25 28 C -20 20 -8 19 0 24 C 8 20 20 22 25 28 Q 0 50 -25 28 Z':
     id===7?'M -26 38 Q -25 13 0 13 Q 22 13 26 38 Q 0 40 -26 38 Z':
     'M -33 36 Q -6 7 30 36 Q 0 42 -33 36 Z';
    paths.push(anFill(map(d),c.tongue,1.7,'Язык'));
   }else paths.push(anFill(map('M -36 30 Q 0 32 36 30 L 36 34 C 30 42 -30 42 -36 34 Z'),c.teeth,1.5,'Нижние зубы'));
  }
  paths.push(anLine(full,2.8,'Контур губ'));
 }
 if(!profile&&[10,11,14,16].includes(id)){
  paths.push(anLine(draw('M 34 -5 Q 46 -8 47 4'),1.9,'Складка улыбки'));
 }
 if(!profile&&id===0&&s.i<3)paths.push(anLine(draw('M -44 -3 Q -50 2 -44 9'),1.55,'Складка у губ'));
 if(!profile&&Math.abs(cheeks)>.22){
  const d=cheeks<0?'M 46 -13 Q 55 0 51 9 M -46 -13 Q -55 0 -51 9':'M 57 -13 Q 39 0 57 13 M -57 -13 Q -39 0 -57 13';
  paths.push(anLine(draw(d),2.1,'Щёки'));
 }
 if((!profile||shut)&&j<.66){
  const ly=y+Math.min(39,bot+(curl>3?17:11));
  paths.push(anPaint(anTranslatePath('M -13 1 Q 0 -3 13 1 Q 0 2 -13 1 Z',center,ly,profile?.58:1,1),c.ink,'Тень под губой'));
 }
 s.pins.mouth=s.pos(center,y+top+height*.5);
 return anLayer('mouth','Рот',...paths)
}
