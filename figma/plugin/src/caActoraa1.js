function aaEye(s,near){
 const i=s.i,q=s.q,c=aaColor,dir=near?1:-1,side=dir*s.m>0?'L':'R';
 const shut=anPercent(q,'blink'+side),brow=anPercent(q,'brow'+side),tilt=anPercent(q,'tilt'+side),arch=anPercent(q,'arch');
 const blink=Math.max(0,shut),wide=Math.max(0,-shut);
 const x=(near?[35,14,-8,-41,-68]:[-36,-57,-75,-88])[i],y=184+s.pitch*9+(near?0:-.3);
 const w=(near?[25,25,25.5,25,23.5]:[25,23,21.5,13])[i],sx=w/24;
 const local=d=>anTranslatePath(d,x,y,sx,1),paths=[];
 const crease=anPaint(anTranslatePath('M -22 11 Q -9 27 9 23 Q -9 30 -22 11 Z',x,y-3*blink,sx*dir,1),c.ink,'Складка под глазом');
 if(blink<.975){
  const upper=-9+15*blink-7*wide,lower=13-7*blink+5*wide;
  const h=lower-upper,rise=3.4+5.4*wide-2.7*blink;
  const d='M -24 '+upper+' C '+[-16,upper-rise,15,upper-rise,24,upper].join(' ')+
   ' C '+[25,upper+.72*h,15,lower+2,0,lower+2].join(' ')+
   ' C '+[-15,lower+2,-25,upper+.72*h,-24,upper].join(' ')+' Z';
  paths.push(anFill(local(d),'#FFFDFC',2.55,'Глазное яблоко и ресницы'));
  if(blink<.6){
   const line='M -23 '+(upper+.7)+' C '+[-14,upper-rise+1,15,upper-rise+1,23,upper+.7].join(' ')+
    ' C '+[12,upper-rise+4,-13,upper-rise+4,-23,upper+.7].join(' ')+' Z';
   paths.push(anPaint(local(line),'#EDE2DC','Тень от века'));
   paths.push(anLine(anTranslatePath('M -23 '+upper+' Q -24 '+(upper-5)+' -20 '+(upper-10),x,y,sx*(near?1:-1),1),1.7,'Складка века'))
  }
  const gx=s.m*anPercent(q,'gazeX'),gy=anPercent(q,'gazeY');
  const radius=3.25+1.4*anPercent(q,'pupil')+.5*wide;
  const limit=w-radius-1.6-Math.max(0,gy)*3.2;
  const ref=(near?[-10,-12,-15,-16,-18]:[-12,-14,-13,-7])[i];
  const px=anLimit(ref*(1-Math.abs(gx))+gx*limit,-limit,limit),t=Math.abs(px/w);
  const py=-2+(gy*(10+wide*4))*(1-.23*t);
  const pupil=anPupil(x+px,y+py,radius,y+upper-.75*rise*(1-t*t)-.2,y+lower+1.8-8*t*t*t);
  if(pupil)paths.push(anPaint(pupil,c.ink,'Зрачок'));
 }else{
  paths.push(anLine(local('M -23 2 Q -3 -5 23 0'),3.2,'Сомкнутое веко'));
  paths.push(anPaint(anTranslatePath('M 17 -2 Q 25 -8 29 -6 Q 25 -6 17 -2 Z M 17 2 Q 24 2 28 6 Q 22 3 17 2 Z',x,y,sx*dir,1),c.crease,'Прищур'))
 }
 paths.push(crease);
 const bx=x+dir*1.1,by=y-22-17*brow-3*wide,up=-6*arch;
 const iy=1.6+7.5*tilt-1.8*brow,oy=-1-5*tilt;
 const d='M -26 '+(iy-6)+' Q -21 '+(iy-2)+' 10 '+(oy-6+up)+' Q 23 '+(oy-8+up)+' 27 '+(oy+5)+' C '+[16,oy+1+up,-10,iy+7,-22,iy+5].join(' ')+' Q -28 '+(iy+5)+' -26 '+(iy-6)+' Z';
 const br=[anFill(anTranslatePath(d,bx,by,dir*sx,1),c.brow,2.1,'Прямая бровь')];
 if(near&&i<4)br.push(anPaint(anTranslatePath('M -31 -7 Q -35 1 -31 8 Q -33 1 -31 -7 Z',bx,by,sx,1),c.crease,'Складка между бровями'));
 s.pins['eye'+side]=s.pos(x,y);s.pins['brow'+side]=s.pos(bx,by);
 return [anLayer('eye'+side,side==='L'?'Левый глаз':'Правый глаз',...paths),anLayer('brow'+side,side==='L'?'Левая бровь':'Правая бровь',...br)]
}
function aaNose(s){
 const c=aaColor,i=s.i;
 const d=[
  'M -16 216 Q -23 220 -18 228 Q -16 230 -11 229 Q 0 237 11 229 Q 21 232 19 222 Q 18 218 15 216',
  'M -24 190 Q -28 207 -37 217 C -45 231 -28 235 -18 230 C -13 226 -10 228 -7 228 Q 1 227 -6 217',
  'M -52 181 Q -55 198 -67 215 C -76 229 -61 235 -49 230 C -43 227 -41 227 -36 228 Q -27 228 -34 217',
  'M -75 181 Q -87 201 -96 215 C -105 230 -94 236 -80 231 Q -75 229 -71 230 Q -64 228 -69 219',
  'M -90 182 C -103 199 -115 221 -119 230 C -122 239 -113 240 -105 236 Q -101 232 -96 233'
 ][i];
 const local=d=>anTranslatePath(d,0,s.pitch*8);
 const tip=[0,-29,-60,-89,-114][i];
 s.pins.nose=s.pos(tip,232+8*s.pitch);
 return anLayer('nose','Нос',
  i===4&&anPaint(local(d+' L -77 220 L -86 185 Z'),c.skin,'Переход к щеке'),
  i<4&&anPaint(anTranslatePath('M -10 0 Q -1 11 18 -1 L 14 -6 Z',tip,231+8*s.pitch),c.shade,'Тень под носом'),
  anFill(local(d),c.skin,i===4?3.2:2.6,'Переносица и кончик'),
  i===4&&anPaint(local('M -92 220 Q -86 225 -90 232 Q -83 227 -92 220 Z'),c.ink,'Ноздря'))
}
function aaMouth(s){
 const q=s.q,c=aaColor,id=s.mouth,i=s.i;
 if(s.jaw<.04&&[0,1,10,12,14].includes(id)){
  const scale=[1,.98,.92,.78,.62][i]*(1+.23*anPercent(q,'wide'));
  const smile=anPercent(q,'smile')*10+(id===10?9:id===12?-8:id===14?4:0);
  const bevel=anPercent(q,'smirk')*6+(id===14?4:0);
  const w=(id===1?23:29)*scale,center=i===4?-106+w:s.mx;
  const d='M '+(-w)+' '+(i===4?0:-smile+bevel)+' C '+[-w*.78,-3+smile*.55,w*.65,-2+smile*.35,w,1-smile-bevel].join(' ');
  const grin=id===14||smile+bevel>5;
  s.pins.mouth=s.pos(center,s.my);
  return anLayer('mouth','Рот',
   anLine(anTranslatePath(d,center,s.my),2.3,'Линия губ'),
   grin&&anLine(anTranslatePath('M -2 -3 Q 4 0 2 4',center+w,s.my-smile-bevel),1.7,'Ямочка у рта'),
   !grin&&anPaint(anTranslatePath('M -10 0 Q 0 -1 10 0 Q 2 3 -10 0 Z',center,s.my+10),c.ink,'Тень под нижней губой'))
 }
 const mouth=anMouth(s),mx=s.mx,my=s.my;
 const factor=i===4?1:.86;
 const layers=anMapLayers([mouth],(x,y)=>[mx+(x-mx)*factor,my+(y-my)*.79]);
 s.pins.mouth=s.pos(mx,my+13*s.jaw);
 return layers[0]
}
function aaExpression(s){
 const i=s.i,p=s.pitch,c=aaColor,out=[];
 const skin=[];
 skin.push(anPaint(anTranslatePath('M -24 -2 Q -6 2 22 -2 Q 1 4 -24 -2 Z',[0,-18,-41,-58,-77][i],141+8*p,i===4?.42:.95,1),c.crease,'Горизонтальная складка'));
 skin.push(anPaint(anTranslatePath('M 8 -20 C 9 -6 -11 -7 -12 23 C -12 -9 4 -4 8 -20 Z',[44,35,20,-7,-37][i],240+6*p),c.crease,'Скула'));
 if(i<=2)skin.push(anPaint(anTranslatePath('M 2 -12 Q -4 -2 0 9 Q -7 1 2 -12 Z',s.mx-37,253+6*p),c.crease,'Угол щеки'));
 out.push(anLayer('features','Черты лица',...skin));
 if(i<4)out.push(...aaEye(s,false));
 if(i===4)out.push(aaNose(s),...aaEye(s,true));
 else out.push(...aaEye(s,true),aaNose(s));
 out.push(aaMouth(s));
 return out
}
