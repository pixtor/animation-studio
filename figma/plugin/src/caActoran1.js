// Начало локальной системы по горизонтали проходит через опору шеи.
// В анфас и трёхчетвертном виде сохранены линия чёлки, виски и угол нижней челюсти.
function anFaceState(view,q){
 const turn=anSelect(view),v=turn.mode,i=Math.round(2*v),m=turn.mirror;
 const mouth=anLimit(Math.round(+q.mouth||0),0,17),jaw=anLimit(q.jaw==null?anJaws[mouth]:+q.jaw||0,0,100)/100;
 const pitch=anPercent(q,'pitch'),cheeks=anPercent(q,'cheeks');
 const pos=(x,y)=>[anRound(110+anHeadScale*m*x),anRound(185+anHeadScale*(y-306))];
 const s={v,i,m,q,mouth,jaw,pitch,cheeks,pos,pins:{root:[110,185],crown:pos([1,1,1,4,8,7,10,5,0][i],52),hinge:pos([1,-7,-13,-23,-36,-18,-8,0,0][i],260)}};
 s.chin=[2,-15,-35,-58,-82,0,-36,0,0][i];
 s.low=340+14*jaw+3*pitch;
 s.mx=[3,-15,-35,-64,-89][i];s.my=[286,286,286,287,289][i]+9*pitch;
 return s
}
function anEar(x,y,dir,scale=1,far=false){
 const c=anColor,t=d=>anTranslatePath(d,x,y,dir*scale,scale);
 return anLayer(far?'earFar':'ear','Ухо'+(far?' · дальнее':''),
  anFill(t('M 0 0 C 6 -29 34 -30 36 -8 C 38 11 25 40 4 33 C 2 32 0 31 -1 30'),c.skin,3.35,'Ушная раковина'),
  anPaint(t('M 7 9 C 9 -3 15 -13 24 -9 C 18 -10 12 -3 7 9 Z'),c.ink,'Завиток'))
}
function anBeard(s){
 let d='';const profile=s.v===2,width=[33,33,31,27,22][s.i],center=s.chin+2;
 for(let row=0;row<3;row++){
  const n=[11,10,7][row];
  for(let j=0;j<n;j++){
   const t=(j/(n-1)-.5)*2;
   const x=center+t*width*(1-.18*row)+(row===1?.4:0)+Math.sin(4*j+row)*.9;
   const y=s.low-20+row*6.4-(row===2?2:0)*t*t+Math.cos(2.4*j+row)*1.6-(profile?3.7*t:0);
   d+=' M '+anCoord([x,y])+' L '+anCoord([x-.25+.35*Math.sin(j),y+1.3+.5*Math.cos(j)]);
  }
 }
 return anLayer('stubble','Щетина',anLine(d,1.35,'Короткие штрихи под губой','#342221'))
}
function anSkull(s){
 const i=s.i,c=anColor,dx=s.chin,y=s.low,p=s.pitch,a=s.jaw,h=18*Math.max(0,s.cheeks);
 const l=[];
 if(i<=1)l.push(anEar(i===0?-76:-84,226,-1,i===0?.85:.57,true));
 if(i===4){
  const lip=s.my+(s.mouth===11?-8:0),drop=a*19;
  const d='M -91 '+(188+9*p)+' C -90 135 -64 81 -19 78 C 43 75 82 106 75 190 L 35 296 C 15 299 -7 302 -24 '+(314+9*a)+
   ' C -47 '+(y-5)+' -69 '+(y+1)+' -81 '+y+' C -99 '+y+' -103 '+(y-9)+' -99 '+(y-24)+
   ' C -94 '+(y-44)+' -113 '+(lip+18+drop)+' -107 '+(lip+4+drop)+' L -104 '+(lip+drop)+' L -107 '+(lip+1)+
   ' Q -111 '+(lip-1)+' -107 '+(lip-6)+' Q -97 '+(lip-25)+' -99 '+(260+7*p)+' L -86 '+(233+10*p)+' L -91 '+(208+10*p)+' Z';
  const cut=d.indexOf(' L 35 296'),resume=d.indexOf(' C -47');
  l.push(anLayer('jaw','Челюсть и лицо · профиль',anPaint(d,c.skin,'Щека и подбородок'),
   anLine(d.slice(0,cut)+' M -24 '+(314+9*a)+d.slice(resume,-2),3.4,'Профиль'),
   anPaint('M -44 '+(326+7*a)+' C -31 '+(319+5*a)+' -18 '+(310+4*a)+' -6 '+(297+3*a)+' Q -16 '+(313+5*a)+' -44 '+(327+7*a)+' Z',c.ink,'Угол челюсти')));
 }else{
  const left=[-77,-90,-93,-102][i],right=[78,80,74,45][i],edge=[34,32,31,26][i],bottom=dx-edge;
  const d='M '+left+' 228 C '+(left-2)+' 157 '+(left+9)+' 78 -24 72 C 50 61 85 115 '+right+' 227 '+
   'C '+(right+1+h)+' 275 '+(right-6+h)+' '+(302+a*4)+' '+(dx+edge)+' '+(y-19)+' '+
   'C '+(dx+edge-7)+' '+(y-7)+' '+(dx+20)+' '+y+' '+dx+' '+y+' C '+(dx-18)+' '+y+' '+(bottom+4)+' '+(y-5)+' '+bottom+' '+(y-18)+
   ' C '+(left+6-h)+' '+(302+8*a)+' '+(left-1-h)+' 281 '+left+' 228 Z';
  l.push(anLayer('jaw','Челюсть и лицо',anFill(d,c.skin,3.45,'Щёки и подбородок')));
 }
 s.pins.jaw=s.pos(dx,y-5);
 return l
}
function anHairFront(s){
 const i=s.i,c=anColor;
 const side=[
  'M -80 226 C -91 194 -118 126 -81 106 L -49 93 L -50 107 C -66 111 -74 126 -67 155 C -83 180 -79 202 -76 226 Z M 52 106 L 77 103 C 112 121 91 190 79 226 L 74 226 C 78 198 82 181 69 155 C 72 133 66 116 52 106 Z',
  'M -89 218 C -102 176 -114 121 -83 106 L -55 104 C -74 111 -82 135 -80 154 Q -91 177 -86 218 Z M 46 106 L 80 103 C 118 130 90 188 78 227 L 69 225 C 75 197 73 179 60 154 C 67 132 59 114 46 106 Z',
  'M -87 165 C -97 129 -92 119 -79 105 L -53 98 C -73 102 -82 128 -87 165 Z M 31 106 L 89 107 C 122 131 103 184 73 228 L 55 226 C 60 197 62 180 42 154 C 52 130 49 116 31 106 Z',
  'M 2 105 L 94 109 C 126 130 113 206 57 253 L 37 248 L 39 230 L 25 226 C 32 194 29 177 10 154 C 23 130 21 117 2 105 Z'
 ][i];
 const marks=[
  'M -99 142 L -84 132 L -94 146 L -69 129 Q -66 113 -57 109 L -81 108 Q -98 119 -99 142 Z M 68 126 L 88 136 L 80 126 L 94 140 Q 93 118 77 105 L 54 106 Q 63 114 68 126 Z',
  'M -101 141 L -79 126 Q -75 112 -68 108 L -85 107 Q -99 116 -101 141 Z M 60 127 L 81 137 L 74 127 L 97 145 Q 95 120 79 105 L 49 107 Z',
  'M -90 137 L -80 130 Q -76 118 -66 105 L -81 107 Q -91 119 -90 137 Z M 47 128 L 65 134 L 55 126 L 90 144 L 80 130 L 104 144 Q 101 118 86 110 L 34 106 Q 48 118 47 128 Z',
  'M 19 127 L 52 139 L 42 129 L 87 147 L 77 132 L 107 149 Q 106 120 92 111 L 7 106 Q 17 111 19 127 Z'
 ][i];
 const l=[anLayer('temples','Седина на висках',anFill(side,c.ash,3.05,'Бакенбарды'),anPaint(marks,c.hair,'Переход цвета'))];
 const cap=anLayer('hair','Волосы · пробор',
  anFill('M -80 107 C -93 83 -54 55 -9 52 C 18 49 42 54 57 68 C 75 78 85 94 84 111 C 73 102 59 103 40 110 C 22 117 7 117 -14 110 C -34 104 -49 105 -60 114 Q -73 113 -80 107 Z',c.hair,3.35,'Чёлка'),
  anPaint('M -77 107 C -83 94 -65 77 -51 73 C -68 83 -74 98 -72 110 Z M -65 111 C -65 90 -40 70 -11 65 C -37 76 -56 93 -57 111 Z M -36 105 C -32 92 -22 81 -5 76 Q -25 90 -28 106 Z M 7 113 C 32 110 40 72 67 94 C 43 82 37 112 19 114 Z',c.silver,'Серебристые пряди'),
  anPaint('M -67 112 C -73 101 -65 86 -52 80 C -63 89 -68 101 -65 112 Z M -12 110 C 16 109 20 67 57 77 C 23 73 20 110 -8 112 Z M 8 72 Q 32 57 58 68 Q 27 61 8 72 Z M 21 114 C 36 106 43 84 70 95 C 46 87 37 112 23 115 Z M 39 110 Q 59 99 70 106 Q 60 104 39 112 Z',c.ink,'Расчёсанные пряди'));
 const tx=[0,-1,0,5][i],width=[1,1.04,1.07,1.11][i];
 const hair=anMapLayers([cap],(x,y)=>[tx+x*width-(i>0?i*4.8*Math.max(0,1-Math.abs(x+46)/42):0),y+(.5*i)],1)[0];
 l.push(hair);
 return l
}
function anHairSide(s){
 const c=anColor;
 return [anLayer('temples','Седина · висок и затылок',
  anFill('M -24 104 C -8 120 -9 135 -22 153 C -1 184 -2 193 -8 228 L 7 230 L 25 254 Q 27 281 36 296 C 83 274 142 154 100 118 L 72 97 Z',c.ash,3.3,'Висок и затылок'),
  anPaint('M -13 129 Q 22 137 46 151 L 27 131 L 79 156 L 66 138 L 115 165 Q 115 131 98 118 L 66 99 L -21 105 Q -13 116 -13 129 Z',c.hair,'Спуск от чёлки'),
  anPaint('M 30 234 Q 67 247 87 241 C 77 261 54 284 37 294 Q 27 273 30 234 Z',c.occiput,'Тень на затылке')),
  anLayer('hair','Волосы · зачёс в профиль',
   anFill('M -69 117 C -105 93 -68 61 -26 59 C 0 52 40 51 59 59 C 89 72 109 94 100 118 C 74 101 58 106 29 110 C 1 98 -49 123 -69 117 Z',c.hair,3.4,'Чёлка в профиль'),
   anPaint('M -74 113 C -81 100 -67 84 -53 78 Q -75 95 -70 116 Z M -55 115 C -36 93 -17 84 12 96 C -11 91 -27 96 -42 112 Z',c.silver,'Седина на чёлке'),
   anPaint('M -70 117 C -45 101 -39 72 5 82 C -31 69 -46 101 -70 115 Z M -47 77 C -19 61 2 65 37 104 C 8 75 -19 65 -47 77 Z M 13 69 Q 61 68 80 99 Q 57 73 13 69 Z M 39 104 Q 85 104 97 129 Q 85 111 39 104 Z M -27 107 Q 7 99 29 111 Q 7 105 -27 109 Z',c.ink,'Пробор и гребень'))]
}
function anHairBack(s){
 const c=anColor,side=s.v===3;
 const l=[];
 if(!side)l.push(anEar(-65,226,-1,1.14,true),anEar(65,226,1,1.14));
 else l.push(anLayer('jaw','Щека со спины',anFill('M -92 157 C -97 201 -96 208 -109 234 Q -115 248 -96 246 C -99 274 -85 307 -68 316 C -46 330 -12 318 17 280 L 65 111 Z',c.skin,3.5,'Скользящий профиль')));
 const sides=side?
 'M -90 114 C -106 141 -89 171 -81 193 Q -76 204 -74 229 L -57 226 C -28 275 1 302 40 291 C 82 274 126 148 89 109 L 13 77 Z':
 'M -85 108 C -121 137 -87 216 -69 245 C -37 309 38 309 70 245 C 92 209 121 136 85 108 L 6 76 Z';
 const hair=anLayer('hair','Волосы · затылок',
  anFill(sides,c.ash,3.5,'Седой затылок'),
  anPaint('M -97 139 L -74 156 Q -90 137 -88 124 C -74 152 -54 160 -40 166 L -60 148 C -11 183 32 176 65 152 L 55 169 Q 80 159 88 131 L 86 153 L 97 139 Q 95 117 85 108 L 6 75 L -85 108 Q -97 120 -97 139 Z',c.hair,'Пряди у висков'),
  anFill('M -85 109 C -87 75 -51 55 -25 53 C 20 43 80 60 86 101 Q 88 116 69 123 C 29 157 -51 145 -85 109',c.hair,3.25,'Макушка',c.ink),
  anPaint('M -85 105 C -56 119 35 142 81 109 C 76 164 -72 157 -85 105 Z',c.hair,'Объём затылка'),
  anPaint('M -60 79 Q -67 114 -26 124 Q 5 129 14 150 Q 9 128 -22 123 Q -59 116 -60 79 Z M -25 55 Q -24 82 11 98 Q 36 110 29 144 Q 39 117 13 98 Q -19 83 -25 55 Z M 30 142 Q 66 109 25 72 Q 57 109 28 144 Q 111 120 40 66 Q 100 117 30 142 Z M -70 88 Q -75 101 -69 114 Q -73 101 -70 88 Z',c.ink,'Зачёс на затылке'));
 l.push(side?anMapLayers([hair],(x,y)=>[x*.99+3+13*anLimit((y-160)/125,0,1),y])[0]:hair);
 if(side)l.push(anEar(-74,228,1,1));
 return l
}
function anBuildHead(view,q={}){
 const s=anFaceState(view,q),i=s.i,p=s.pitch;
 const out=[];
 if(s.v>2)out.push(...anHairBack(s));
 else{
  out.push(...anSkull(s),anBeard(s),...(s.v===2?anHairSide(s):anHairFront(s)));
  out.push(anEar([77,76,72,41,6][i],227,1,[.81,.9,1,1.07,1.16][i]));
  out.push(...anExpression(s));
 }
 const layers=anMapLayers(out,(x,y)=>s.pos(x,y+p*6*Math.max(0,1-Math.abs(y-113)/60)),anHeadScale);
 return {layers,pins:s.pins}
}

function anHead(view,q={}){return anBuildHead(view,q).layers}
function anPins(view,q={}){return anBuildHead(view,q).pins}
