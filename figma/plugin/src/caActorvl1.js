// Лицо Влада. Размеры взяты с поворотного листа относительно макушки.
function vlFaceLayout(view,q={}) {
  const {a,sign}=vlAxis(view),id=[0,.5,1,1.5,2,3,4].indexOf(a);
  const mouth=clamp2(Math.round(+q.mouth||0),0,17),open=[0,0,85,24,49,31,16,46,30,11,0,82,0,18,0,62,18,46];
  const jaw=q.jaw==null?open[mouth]/100:clamp2(+q.jaw/100),pitch=vlQ(q,'pitch');
  const shift=9*pitch,cheeks=vlQ(q,'cheeks'),m=vlTm([110,185],0,sign*.925,.925,[0,200]);
  const cfg=[
    [[-34,21],[31,21],-2,-1,-1],
    [[-45,21],[16,21],-16,-14,-9],
    [[-58,20],[3,21],-32,-26,-19],
    [[-65,12],[-22,21],-57,-46,-32],
    [null,[-56,19],-86,-62,-54],
    [null,null,null,null,-15],
    [null,null,null,null,0]
  ][id];
  const eyes=[];
  for(let i=0;i<2;++i){
    if(!cfg[i])continue;
    const side=sign===1?(i?'L':'R'):(i?'R':'L');
    const [x,w]=cfg[i],y=113+shift+(i?0:-.5*a);
    const browY=87+shift-vlQ(q,'brow'+side)*13+Math.max(0,vlQ(q,'tilt'+side))*3;
    const browX=x+(i?0:1)+(a===2?4:0)+(!i&&a===1.5?4:0);
    eyes.push({x,y,w,side,near:!!i,browX,browY});
  }
  const nose=[cfg[2],149+shift],lip=[cfg[3]+(a>=1.5&&a<=2?jaw*6:0),168+shift*.9],chin=[cfg[4],225+5*jaw+pitch*2];
  return {a,sign,id,m,eyes,nose,lip,chin,shift,pitch,cheeks,mouth,jaw};
}
function vlPins(view,q={}) {
  const f=vlFaceLayout(view,q),map=p=>proj(f.m,p);
  const pins={root:[110,185],hinge:map([0,179]),crown:map([0,2])};
  if(f.a<=2){
    pins.jaw=map(f.chin);pins.nose=map(f.nose);pins.mouth=map(f.lip);
    for(const eye of f.eyes){pins['eye'+eye.side]=map([eye.x,eye.y]);pins['brow'+eye.side]=map([eye.browX,eye.browY]);}
  }
  return pins;
}
function vlHairBack(f){
  const paths=[
    'M -68 128 C -72 84 -95 40 -54 31 C -34 11 31 16 53 34 C 91 37 74 88 71 126 L 65 152 L -62 154 Z',
    'M -70 125 C -78 87 -90 39 -56 32 C -36 14 29 16 54 34 C 94 36 78 87 72 125 L 62 153 L -64 154 Z',
    'M -65 121 C -70 87 -90 40 -56 30 C -37 18 28 16 60 34 C 96 40 77 91 73 125 L 62 155 L -62 150 Z',
    'M -52 127 C -62 95 -80 35 -47 31 C -12 7 34 18 65 36 C 102 44 87 85 77 112 C 71 135 59 170 48 183 L -52 157 Z',
    'M -49 63 C -17 29 28 21 75 37 C 102 46 99 78 90 107 C 77 139 63 165 49 186 C 37 176 27 161 18 142 L -34 102 Z',
    'M -67 120 C -83 73 -83 43 -60 34 C -59 5 -19 -3 13 0 C 46 1 77 17 74 46 C 94 63 75 120 62 146 L 26 181 L -27 175 Z',
    'M -68 119 C -80 73 -79 42 -57 34 C -55 6 -21 -3 10 0 C 45 2 71 15 71 41 C 87 58 74 103 68 123 C 59 147 47 163 34 177 C 20 182 -20 183 -36 177 C -48 162 -60 145 -68 119 Z'
  ];
  const out=[vlPath('Волосы на висках',paths[f.id],vlHair,vlInk,2.1)];
  if(f.a===2){
    out.push(vlFill('Пряди за ухом','M 15 41 C 48 43 70 56 77 78 C 66 57 47 48 15 41 Z M 50 39 C 69 44 82 59 86 83 C 81 65 70 47 50 39 Z','#49372E'));
  }else if(f.a>=3){
    out.push(vlFill('Пробор на затылке','M -57 34 C -54 52 -43 58 -34 71 C -41 60 -49 52 -50 39 C -51 22 -32 6 4 5 C -34 3 -51 21 -53 37 Z M -40 63 C -51 32 -16 3 29 11 C -9 8 -45 31 -40 63 Z M -14 99 C -25 45 9 10 59 21 C 17 16 -21 44 -14 99 Z M 2 100 C 4 62 32 40 68 51 C 29 44 8 71 2 100 Z M 4 57 C 20 31 50 25 68 39 C 48 27 19 36 4 57 Z M 26 95 C 36 77 60 80 71 62 C 60 83 39 79 26 95 Z M -37 98 C -56 87 -61 63 -57 49 C -59 67 -53 86 -37 98 Z','#49372E'));
  }else{
    out.push(vlFill('Пробор','M -73 65 C -64 47 -52 43 -32 44 C -55 46 -65 54 -73 65 Z M 48 40 C 57 35 65 36 69 42 C 64 38 55 38 48 40 Z','#49372E'));
  }
  return out;
}
function vlQuiff(f){
  const tuft='M -68 50 C -67 21 -35 0 0 0 C 34 0 57 15 55 35 L 49 43 C 29 36 21 50 0 49 C -20 49 -38 31 -68 50 Z';
  const lines='M -65 39 C -51 7 -3 11 10 49 C 7 50 8 49 7 47 C -5 16 -49 9 -65 39 Z M -49 19 C -18 -3 16 8 22 45 L 20 46 C 16 12 -18 0 -49 19 Z M -31 5 C 4 -5 39 16 36 41 L 34 42 C 36 15 3 -3 -31 5 Z M 2 1 C 27 3 51 24 46 42 L 44 41 C 50 23 25 2 2 1 Z M -54 38 C -36 25 -15 32 -4 48 L -8 48 C -19 33 -35 28 -54 38 Z M -35 22 C -23 20 -15 21 -7 27 C -14 23 -26 22 -35 22 Z';
  const p='M -55 44 C -75 18 -38 0 4 0 C 40 0 72 13 75 39 C 56 35 21 31 -5 43 C -23 35 -42 35 -55 44 Z';
  const pl='M -52 42 C -57 22 -41 19 -27 38 C -43 25 -54 23 -50 42 Z M -61 30 C -61 4 -16 7 -5 43 L -7 43 C -21 8 -58 8 -61 30 Z M -47 13 C -33 5 -7 14 -1 30 C -13 14 -36 8 -47 13 Z M -37 8 C -7 -1 13 15 20 35 L 18 36 C 9 11 -9 2 -37 8 Z M -22 3 C 10 -6 36 14 41 35 L 39 35 C 35 14 9 -4 -22 3 Z M 6 0 C 36 -2 58 16 59 36 L 57 36 C 56 18 37 2 6 0 Z';
  let paths;
  if(f.a<2){
    const t=[0,.5,1,1.5][f.id];
    const transform=([x,y])=>[x-5*t+Math.max(0,t-1)*11+(x/64)*t*5,y+f.shift*.37-1.6*t*clamp2(y/50)];
    paths=[vlPath('Зачёс',vlMap(tuft,transform),vlHair,vlInk,2.1),vlFill('Пряди',vlMap(lines,transform),'#463329')];
  }else{
    paths=[vlPath('Зачёс',p,vlHair,vlInk,2.1),vlFill('Пряди',pl,'#463329')];
  }
  return paths;
}
function vlJaw(f) {
  const {a,id,shift,cheeks,jaw}=f;
  const shapes=[
    'M -65 130 C -64 116 -68 104 -59 84 C -68 45 -44 30 -9 33 C 36 34 67 34 57 83 C 66 96 64 111 64 129 L 65 156 C 63 178 59 198 30 215 C 18 232 -18 231 -31 215 C -57 198 -62 178 -64 154 Z',
    'M -66 129 C -66 110 -70 103 -63 84 C -69 51 -46 30 -17 33 C 24 34 64 31 52 83 C 61 96 60 111 59 129 L 60 156 C 59 178 44 202 20 214 C 4 233 -26 229 -38 215 C -60 203 -66 176 -66 154 Z',
    'M -71 126 C -74 111 -78 101 -74 85 C -75 49 -55 31 -27 31 C 16 31 55 32 41 82 C 52 96 50 109 50 126 L 56 155 C 53 179 41 198 11 211 C -8 232 -42 232 -53 212 C -78 192 -79 150 -71 126 Z',
    'M -74 123 C -76 105 -77 98 -74 83 C -76 49 -56 30 -28 30 C 14 31 33 33 20 81 C 32 98 32 108 31 126 L 38 158 C 32 180 13 202 -8 213 C -22 230 -58 231 -63 211 C -73 199 -81 153 -74 123 Z',
    'M -72 95 C -68 55 -64 35 -29 34 C 13 34 -5 58 -13 79 C -1 97 -1 99 -1 123 L 12 124 L 25 152 C 14 183 3 201 -34 221 C -61 232 -84 226 -78 201 C -73 192 -84 197 -80 184 L -77 182 L -78 171 C -90 171 -83 166 -81 158 C -104 159 -106 155 -87 130 L -73 113 Z'
  ];
  const move=([x,y])=>{
    const lip=x<-61&&a===2;
    const b=lip?clamp2((y-176)/17):clamp2((y-159)/58);
    return [x+Math.sign(x)*cheeks*2*clamp2((y-120)/21)*clamp2((208-y)/45),y+shift*clamp2((y-45)/43)*clamp2((220-y)/35)+b*jaw*5];
  };
  const path=vlMap(shapes[id],move);
  const out=[vlPath('Лицо и подбородок',path,vlSkin,vlInk,2.1)];
  if(a>=1&&a<=2){
    const f0=a===2?4:a===1?38:22;
    out.push(vlFill('Изгиб скулы',vlMap('M 11 155 C 14 169 4 188 0 190 C 5 182 11 167 11 155 Z',([x,y])=>[x+f0,y+shift]),'#A65E44'));
  }
  return out;
}
function vlEars(f) {
  const out=[],d='M -3 8 C 0 -4 11 -8 17 1 C 24 11 20 33 9 38 C 4 40 -1 40 -3 37';
  function ear(x,y,s,w=1){out.push(...vlXf([vlPath('Ухо',d,vlSkin,vlInk,2.1)],vlTm([x,y],0,s*w,1)))}
  if(f.a===0)ear(-66,122,-1,.91);
  if(f.a===.5)ear(-67,122,-1,.54);
  if(f.a<2)ear([66,63,59,48][f.id],121,1,f.a>=1?1.2:.94);
  if(f.a===2)out.push(vlPath('Ухо','M 9 124 C 16 101 45 105 44 130 C 43 148 34 162 19 158',vlSkin,vlInk,2));
  if(f.a===3)ear(-49,120,-1,1.16);
  if(f.a===4){ear(-63,123,-1,.93);ear(63,123,1,.93)}
  return out;
}
function vlHead(view,q={}) {
  const f=vlFaceLayout(view,q),out=[vlLayer('hairBack','Волосы · виски и затылок',vlHairBack(f))];
  if(f.a<=2){
    out.push(vlLayer('jaw','Щёки и подбородок',vlJaw(f)),vlLayer('hair','Укладка',vlQuiff(f)),vlLayer('ears','Уши',vlEars(f)));
    out.push(vlLayer('nose','Нос',vlNose(f)));
    for(const e of f.eyes)out.push(...vlEye(f,e,q));
    out.push(vlLayer('mouth','Рот и мимические складки',vlMouth(f,q)));
  }else {
    const nape=f.a===4?'M -64 122 C -66 151 -60 181 -42 202 L 42 202 C 59 184 65 152 65 122 Z':'M -69 113 C -79 147 -72 185 -43 206 L 36 201 C 53 181 62 151 59 123 Z';
    const rim=f.a===4?'M -64 122 C -66 151 -60 181 -42 202 M 42 202 C 59 184 65 152 65 122':'M -69 113 C -79 147 -72 185 -43 206 M 36 201 C 53 181 62 151 59 123';
    out.unshift(vlLayer('nape','Затылок',[vlFill('Линия шеи',nape,vlSkin),vlLine('Под ухом',rim,2.1)]),vlLayer('ears','Уши',vlEars(f)));
  }
  return vlLayers(out,f.m,.925);
}