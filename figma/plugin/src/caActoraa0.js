// Альфа-Андрей. Локальная вертикаль проходит через шею. На листе поворотов эта опора стоит на высоте 278.
const aaColor={
 ink:'#140F12',skin:'#FFBF95',jaw:'#F7B58A',shade:'#E3976E',crease:'#E59B74',
 hair:'#302523',glint:'#59433B',fade:'#826D60',brow:'#302422',
 cotton:'#918D94',light:'#A39FA4',dark:'#79757B',tuft:'#59545B',rib:'#656166',ribLine:'#3F3A41',
 shirt:'#2C3959',blue:'#23304B',denim:'#4D6484',jeans:'#415874',indigo:'#324967',
 bag:'#29272A',leather:'#3A3638',buckle:'#D0CECA',tape:'#FAF8F3',liner:'#3E3739',
 sole:'#F6F5F2',shoe:'#FBFAF7',lace:'#DBD8D5'
};
const aaHeadScale=.765;
function aaState(view,q){
 const turn=anSelect(view),v=turn.mode,m=turn.mirror,i=Math.round(v*2);
 const pitch=anPercent(q,'pitch'),cheeks=anPercent(q,'cheeks');
 const mouth=anLimit(Math.round(+q.mouth||0),0,17),jaw=anLimit(q.jaw==null?anJaws[mouth]:+q.jaw||0,0,100)/100;
 const pos=(x,y)=>[anRound(110+m*aaHeadScale*x),anRound(185+aaHeadScale*(y-278))];
 const s={v,m,i,q,pitch,cheeks,mouth,jaw,pos,pins:{root:[110,185],hinge:pos(-v*4,231),crown:pos(-5,50)}};
 s.chin=[0,-20,-42,-61,-78,0,-38,0,0][i];s.low=300+jaw*15+pitch*3.5;
 s.mx=[0,-19,-42,-66,-90][i];s.my=[254,254,254,254,254][i]+pitch*8;
 return s
}
function aaEar(x,y,sign,size,far=false){
 const c=aaColor,put=d=>anTranslatePath(d,x,y,size*sign,size);
 return anLayer(far?'earFar':'ear',far?'Дальнее ухо':'Ухо',
  anFill(put('M 0 0 C 6 -23 28 -21 29 -6 C 33 12 16 41 -1 28'),c.skin,3.2,'Ушная раковина'),
  anPaint(put('M 5 7 Q 10 -9 19 -5 Q 11 -3 9 2 Q 19 3 11 13 Q 15 3 5 7 Z'),c.shade,'Внутренняя тень'),
  anPaint(put('M 5 8 Q 10 -10 20 -5 Q 13 -5 8 3 Q 17 2 11 12 Q 14 2 5 8 Z'),c.ink,'Завиток'))
}
function aaFaceBase(s){
 const i=s.i,c=aaColor,h=s.low,p=s.pitch,j=s.jaw,n=s.chin,l=[];
 if(i===0||i===1)l.push(aaEar(i===0?-65:-76,204,-1,i===0?.81:.59,true));
 if(i===4){
  const y=s.my,drop=j*17;
  const front='M -89 '+(174+8*p)+' C -90 137 -77 85 -22 77 L 60 114 L 27 227 Q 24 249 26 266';
  const low='M -30 '+(286+13*j)+' C -46 '+(h-5)+' -77 '+(h+4)+' -94 '+(h-1)+' C -115 '+(h-6)+' -93 '+(h-29)+' -104 '+(h-33)+
   ' Q -113 '+(y+10+drop)+' -105 '+(y+drop)+' Q -116 '+y+' -107 '+(y-7)+' Q -100 '+(y-15)+' -99 '+(231+p*7)+' L -84 '+(204+p*7)+' L -89 '+(174+8*p);
  const d=front+' L -30 '+(286+13*j)+low.slice(low.indexOf(' C '))+' Z';
  l.push(anLayer('jaw','Челюсть и лицо · профиль',
   anPaint(d,c.skin,'Лицо'),
   anPaint('M -100 '+(h-6)+' Q -68 '+(h-12)+' -26 '+(278+5*j)+' L -30 '+(286+6*j)+' Q -85 '+(h+8)+' -100 '+(h-6)+' Z',c.jaw,'Плоскость подбородка'),
   anLine(front+' '+low,3.4,'Профиль'),
   anPaint('M -49 '+(h-7)+' Q -27 '+(h-16)+' -9 '+(h-26)+' Q -18 '+(h-15)+' -49 '+(h-6)+' Z',c.ink,'Скос челюсти')));
 }else{
  const left=[-65,-78,-89,-96][i],right=[66,61,45,35][i],hull=[34,34,32,28][i],puff=Math.max(s.cheeks,0)*15;
  const d='M '+left+' 211 C '+(left-2)+' 127 '+(left+8)+' 92 -22 83 C 51 79 74 105 '+right+' 215 '+
   'C '+(right+1+puff)+' 251 '+(right-3+puff)+' '+(270+j*4)+' '+(n+hull)+' '+(h-13)+
   ' C '+(n+hull-11)+' '+(h-1)+' '+(n+23)+' '+h+' '+n+' '+h+
   ' C '+(n-20)+' '+h+' '+(n-hull+8)+' '+(h-2)+' '+(n-hull)+' '+(h-13)+
   ' C '+(left+7-puff)+' '+(272+4*j)+' '+(left+2-puff)+' 266 '+left+' 211 Z';
  const shade='M '+(n-hull+7)+' '+(h-8)+' Q '+(n+6)+' '+(h-4)+' '+(right-2)+' 228 Q '+(right+4)+' '+(264+3*j)+' '+(n+hull)+' '+(h-13)+' Q '+n+' '+(h+6)+' '+(n-hull+7)+' '+(h-8)+' Z';
  const bridge=i<2?anPaint(i===0?'M -74 97 L 72 98 L 72 144 L 62 146 L -66 145 L -74 124 Z':'M -81 95 L -34 91 L -42 151 L -79 155 Z',c.skin,'Лоб за висками'):null;
  const outline=i<2?'M '+left+' 211 L '+(left-1)+' 148 M '+right+' 149 L '+right+' 215 '+d.slice(d.indexOf('C ',d.indexOf(' 215 ')),-2):d;
  l.push(anLayer('jaw','Скулы и подбородок',bridge,anPaint(d,c.skin,'Лицо'),
   i>0&&anPaint(shade,c.jaw,'Скос щеки'),anLine(outline,3.35,'Контур лица')));
 }
 s.pins.jaw=s.pos(n,h-4);
 return l
}
function aaQuiff(s){
 const c=aaColor;
 const silhouette='M -68 104 Q -79 95 -73 78 L -70 85 Q -73 71 -59 63 L -60 73 Q -54 60 -42 56 L -45 63 Q -32 49 -14 49 L -20 54 Q -7 50 10 54 L 5 49 Q 28 50 46 63 L 43 58 Q 57 62 68 81 L 67 75 Q 78 87 70 104 Q 56 105 53 109 C 25 103 8 117 -8 112 Q -40 106 -51 107 Z';
 const tresses='M -67 100 Q -63 78 -48 66 Q -59 80 -61 91 Q -59 73 -35 63 Q -60 88 -49 102 Z M -43 91 Q -38 67 -12 63 Q -31 74 -33 81 Q -26 73 -13 71 Q -35 83 -38 94 Z M -29 62 Q -7 48 20 62 Q -1 58 -12 62 L -6 58 Z M -20 99 Q -12 69 17 76 Q 1 77 -9 87 L 2 83 Q -13 90 -20 99 Z M 2 109 Q 21 89 47 97 Q 28 96 14 103 L 25 100 Q 15 102 2 109 Z M 10 63 Q 37 63 48 85 Q 33 72 28 73 Q 37 78 37 83 Q 26 70 10 63 Z M 39 61 Q 60 72 64 91 L 55 80 L 57 87 Q 49 69 39 61 Z M -6 96 Q 6 80 25 85 Q 12 86 -6 96 Z';
 const lines='M -71 81 Q -74 99 -56 106 Q -68 99 -71 81 Z M -61 72 Q -66 103 -42 107 Q -60 96 -61 72 Z M -34 59 Q -65 86 -35 108 Q -53 85 -34 59 Z M -15 59 C -36 66 -50 92 -21 109 C -40 90 -32 69 -15 59 Z M -10 111 Q -35 75 13 68 Q 0 62 -16 67 Q 5 58 22 68 Q -30 77 -10 111 Z M -1 112 Q -9 96 12 83 Q -6 86 -11 97 Q 0 74 28 81 Q -4 88 -1 112 Z M 2 110 Q 22 84 54 95 Q 32 74 7 76 Q 34 71 60 97 Q 31 88 2 110 Z M 10 111 Q 45 94 63 105 Q 49 101 10 111 Z M 20 56 Q 48 64 60 89 Q 44 59 20 56 Z M 58 74 Q 68 84 68 99 Q 70 85 58 74 Z';
 const cap=anLayer('hair','Волосы · приподнятая чёлка',anFill(silhouette,c.hair,3.3,'Взъерошенный силуэт'),anPaint(tresses,c.glint,'Блики на прядях'),anPaint(lines,c.ink,'Рисунок прядей'));
 const i=s.i;
 const scale=[1,1.025,1.075,1.11,1.15,1.1,1.07,1.04,1][i],tx=[0,-3,-5,-9,-14,-8,-2,0,0][i];
 return anMapLayers([cap],(x,y)=>[x*scale+tx,y+(i>=3&&i<=6?4:0)])[0]
}
function aaFade(kind){
 const tones=['#7C665A','#735F54','#69564C','#5E4D45','#53433D','#483935','#3B2E2C'];
 const layers=[],rear=kind==='rear',side=kind==='side';
 for(let row=0;row<tones.length;row++){
  const u=row/(tones.length-1);
  const left=rear?-64-14*u:side?-8-u:9.5-2.5*u;
  const right=rear?63+15*u:side?74+7*u:24+5*u;
  const n=rear?42:side?25:8;
  let d=rear?'M -77 116':side?'M -10 110':'M 7 110';
  for(let i=0;i<=n;i++){
   const t=i/n,f=i*3.89+row*2.31;
   const x=left+(right-left)*t;
   const base=rear?186-56*u+(32-u*3)*Math.sin(t*Math.PI):side?165-44*u+t*21:170-49*u+6*t;
   const y=base+Math.sin(f)*2.8+Math.cos(f*2.21)*1.3;
   if(i)d+=' L '+anCoord([x-(right-left)*.29/n,y+2.7+1.6*Math.cos(f*1.6)]);
   d+=' L '+anCoord([x,y]);
  }
  d+=rear?' L 78 116 Z':side?' L 78 115 Z':' L 27 111 Z';
  layers.push(anPaint(d,tones[row],'Переход тона '+(row+1)));
 }
 return layers
}
function aaTemple(shape,high,kind){
 const c=aaColor;
 return anLayer('temples','Короткие виски',
  anPaint(shape,c.fade,'Машинная стрижка'),...aaFade(kind),anPaint(high,c.hair,'Короткие пряди'),
  anLine(shape,3.1,'Силуэт виска'))
}
function aaHairFront(s){
 const c=aaColor,i=s.i;
 const edge=[56,46,29,6,-14][i];
 const shape='M 0 105 Q 10 110 5 146 Q 14 160 8 202 L 15 204 Q 24 185 21 188 Q 32 145 29 134 L 32 138 Q 34 125 29 118 L 34 120 Q 31 104 17 103 Z';
 const marks='M 2 108 L 8 124 L 8 115 L 13 126 L 13 117 L 19 131 L 18 123 L 24 136 L 21 119 L 30 129 L 29 117 L 33 119 Q 28 103 16 103 Z';
 const layers=[];
 if(i<2){
  const left=aaTemple(shape,marks,'front');
  left.key='templeFar';left.name='Дальний висок';
  layers.push(anMapLayers([left],(x,y)=>[-57-i*14-x*(1-i*.4),y])[0]);
 }else if(i===2){
  layers.push(anLayer('templeFar','Дальний висок',anFill('M -86 137 Q -89 116 -73 105 L -64 102 Q -81 116 -86 137 Z',c.hair,2.4,'Прядь')))
 }
 if(i<4){
  const side=aaTemple(shape,marks,'front');
  const edgeX=[66,56,38,19][i],outer=[83,83,82,86][i];
  const f=(x,y)=>{
   const u=anLimit((y-124)/78,0,1),base=edge*(1-u)+edgeX*u;
   const sc=(outer-base+4)/30,raw=base+(x-8*u)*sc;
   return [x<20?raw:anLimit(raw+u*5,base+9,outer+6),y]
  };
  layers.push(anMapLayers([side],f)[0]);
 }else{
  layers.push(aaTemple(
   'M -15 107 Q -4 120 -20 147 Q -1 161 -13 202 L -1 204 L 14 227 Q 15 254 26 266 C 57 224 89 166 86 135 Q 86 122 80 119 L 86 121 Q 81 105 68 105 Z',
   'M -7 116 L 4 129 L 3 117 L 17 136 L 14 118 L 27 136 L 24 118 L 41 136 L 38 124 L 56 143 L 53 126 L 72 147 L 69 128 L 84 143 Q 86 116 71 108 Z','side'))
 }
 layers.push(aaQuiff(s));
 return layers
}
function aaRear(s){
 const c=aaColor,side=s.v===3,l=[];
 if(!side)l.push(aaEar(-62,204,-1,1,true),aaEar(62,204,1,1));
 else l.push(anLayer('jaw','Скула со спины',
  anFill('M -57 122 Q -78 139 -83 196 Q -100 223 -85 225 Q -87 301 -50 294 C 8 287 38 225 66 138 Z',c.skin,3.4,'Угол челюсти')));
 const shape='M -75 104 C -102 123 -64 231 -45 253 C -30 271 30 271 45 253 C 67 225 100 118 74 104 L 1 72 Z';
 const high='M -81 105 L -79 130 L -73 125 L -60 143 L -61 134 L -45 151 L -47 141 L -30 156 L -32 146 L -17 156 L -17 148 L 1 160 L 13 148 L 12 155 L 24 145 L 22 151 L 36 141 L 35 149 L 57 132 L 56 140 L 69 127 L 69 136 L 80 116 L 73 102 Z';
 const hair=aaTemple(shape,high,'rear');
 l.push(side?anMapLayers([hair],(x,y)=>[x+8+anLimit((y-158)/110,0,1)*18,y])[0]:hair);
 const cap=aaQuiff(s);
 cap.paths.push(anPaint('M -70 101 Q -37 115 -3 106 Q 21 104 72 101 Q 77 121 58 132 L 62 120 Q 44 143 28 146 L 29 140 L 4 153 L 8 144 L -7 153 Q -47 139 -70 101 Z',c.hair,'Волосы на затылке'));
 cap.paths.push(anPaint('M -59 113 Q -56 124 -47 129 L -54 113 Z M -40 121 L -26 141 Q -32 138 -40 121 Z M -26 123 Q -22 135 -15 137 L -22 128 Z M 12 136 Q 24 132 27 124 L 22 126 Z M 42 131 Q 57 123 55 111 L 52 116 Z',c.ink,'Короткая стрижка'));
 l.push(cap);
 if(side)l.push(aaEar(-71,202,1,1));
 return l
}
function aaBuildHead(view,q={}){
 const s=aaState(view,q),layers=[];
 if(s.v>2)layers.push(...aaRear(s));
 else{
  layers.push(...aaFaceBase(s),...aaHairFront(s));
  layers.push(aaEar([66,61,46,24,-1][s.i],204,1,[.82,.9,1,1.1,1.18][s.i]));
  layers.push(...aaExpression(s))
 }
 return {layers:anMapLayers(layers,(x,y)=>s.pos(x,y+s.pitch*5*Math.max(0,1-Math.abs(y-107)/52)),aaHeadScale),pins:s.pins}
}
function aaHead(view,q={}){return aaBuildHead(view,q).layers}
function aaPins(view,q={}){return aaBuildHead(view,q).pins}
