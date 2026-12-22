// Тимер. Контуры идут от анфаса через ¾ к профилю. Число сегментов
// одинаково для промежуточных поворотов. Рот и шея сохраняют опоры парного скелета.
const timerInk={hair:'#493127',side:'#654537',light:'#805948',beard:'#A36932',shade:'#86502B',gold:'#C38546'}
const timerCut={
 top:[
  'M -80 105 C -80 57 -62 35 -33 29 C -6 22 18 29 36 38 C 67 44 82 69 80 110',
  'M -91 100 C -90 54 -78 32 -51 28 C -28 24 1 32 19 42 C 54 46 77 73 76 112',
  'M -89 108 C -93 65 -81 36 -55 32 C -36 28 -12 34 8 41 C 54 40 95 70 95 113'
 ],
 line:[
  'M 80 110 C 68 108 61 95 53 89 C 42 79 26 81 4 82 C -25 83 -43 78 -56 88 C -65 95 -69 104 -80 105',
  'M 76 112 C 57 112 39 104 21 93 C 11 80 -6 81 -26 83 C -48 84 -67 78 -77 88 C -82 94 -86 99 -91 100',
  'M 95 113 C 63 123 26 104 -18 94 C -28 83 -36 81 -49 85 C -61 89 -70 85 -76 95 C -80 100 -84 105 -89 108'
 ],
 locks:[
  'M -51 85 C -53 61 -37 39 -16 35 M -28 81 C -30 54 -7 33 30 39 M 3 81 C 4 57 28 44 55 54 M 33 81 C 42 70 55 67 69 74',
  'M -69 83 C -70 59 -59 38 -44 34 M -51 83 C -52 55 -27 33 12 41 M -25 82 C -21 58 11 48 41 54 M 6 83 C 21 69 39 68 59 79',
  'M -77 94 C -77 63 -66 43 -49 38 M -63 87 C -60 59 -35 40 1 42 M -44 84 C -32 63 -2 48 34 55 M -21 91 C 3 75 37 74 61 83'
 ],
 jaw:[
  'M 68 176 C 66 212 66 237 49 252 C 31 268 13 278 0 278 C -17 278 -32 268 -49 252 C -65 237 -67 211 -69 174',
  'M 45 174 C 46 204 44 227 24 244 C 7 258 -18 272 -37 278 C -54 283 -68 265 -78 251 C -88 237 -92 212 -90 184',
  'M -4 176 C -4 199 -2 222 -15 241 C -32 255 -56 271 -72 278 C -88 282 -98 273 -96 249 C -94 233 -98 213 -92 189'
 ],
 beard:[
  'M -69 174 C -64 196 -64 210 -41 225 C -29 206 -20 209 0 210 C 19 209 31 207 41 225 C 62 211 63 197 68 176',
  'M -90 184 C -88 201 -87 219 -77 227 C -70 208 -61 210 -41 209 C -21 210 -9 206 0 223 C 31 211 39 196 45 174',
  'M -92 189 C -92 198 -94 209 -94 221 C -94 213 -92 211 -88 210 C -71 211 -59 209 -53 222 C -23 210 -12 199 -4 176'
 ],
 nose:[
  'M -10 167 C -12 181 -21 195 -15 202 C -9 209 6 210 14 202',
  'M -52 166 C -55 179 -67 192 -62 200 C -58 207 -44 210 -36 204',
  'M -85 168 C -96 181 -115 193 -111 201 C -107 210 -94 211 -85 205'
 ]
}
function timerFringe(v){
 const L=ilLayer('fringe','Тимер · тёмный зачёс'),c=timerInk
 const top=ilSubShape(timerCut.top,v),line=ilSubShape(timerCut.line,v)
 ilP(L,'Линия роста',top+' '+line.slice(line.indexOf('C'))+' Z',c.hair,tmC.stroke,2)
 const locks=ilSubShape(timerCut.locks,v)
 ilLine(L,'Свет на прядях',ilWarp(locks,([x,y])=>[x+3,y]),2.1,c.side)
 ilLine(L,'Зачёс',locks,1.8,'#281D19')
 return L
}
function timerFace(v,q){
 const c=timerInk,J=ilLayer('jaw','Тимер · борода и усы'),skin=ilLayer('face','Лицо'),N=ilLayer('nose','Нос')
 const jaw=ilSubShape(timerCut.jaw,v),edge=jaw.slice(jaw.indexOf('C'))+' Z'
 ilSolid(skin,'Кожа',ilSubShape(tmOutline.upper,v)+' '+edge,tmC.skin)
 ilLine(skin,'Висок и лоб',ilSubShape(tmOutline.side,v),2)
 ilSolid(J,'Борода',ilSubShape(timerCut.beard,v)+' '+edge,c.beard)
 // Просвет между усами и бородой следует за шириной и раскрытием рта.
 const {w,jaw:open}=tmMouthShape(q),center=tmTween(v,0,-38,-81),scale=tmTween(v,1,.98,.545)
 const local=d=>ilWarp(d,([x,y])=>[center+x*scale,y])
 const a=Math.max(26,w+4),bottom=246+open*10
 ilSolid(J,'Вокруг губ',local(ilD('M',-a,225,'C',-a,217,-13,217,0,218,
  'C',12,217,a,216,a,226,'C',a,bottom-4,9,bottom+4,7,bottom-1,
  'L',9,bottom-7,'L',-9,bottom-7,'L',-7,bottom-1,'C',-9,bottom+5,-a,bottom-5,-a,225,'Z')),tmC.skin)
 ilSolid(J,'Усы',local('M -31 222 C -26 210 -9 208 0 211 C 11 207 27 211 32 222 C 21 217 9 221 0 217 C -9 221 -21 217 -31 222 Z'),c.shade)
 const bristles=d=>local(ilWarp(d,([x,y])=>[x,y+open*Math.max(0,272-y)*.5]))
 ilLine(J,'Пряди бороды',bristles('M -22 248 L -20 256 M -13 257 L -11 266 M 3 254 L 2 266 M 15 254 L 13 261 M 26 242 L 24 250'),1.8,c.shade)
 ilLine(J,'Свет на бороде',bristles('M -16 247 L -15 252 M -5 254 L -4 262 M 19 246 L 18 252'),2.1,c.gold)
 ilLine(J,'Подбородок',jaw,2.1)
 // Небольшие пряди по краю челюсти, в том числе в профиль.
 for(const [x,y] of [[tmTween(v,-26,-55,-88),270],[tmTween(v,-12,-43,-78),276],[tmTween(v,14,-23,-58),274]]){
  ilP(J,'Край бороды',ilD('M',x-4,y-2,'L',x,y+5,'L',x+4,y-3),c.beard,tmC.stroke,1.7)
 }
 const nose=ilSubShape(timerCut.nose,v)
 ilSolid(N,'Переносица',nose+ilD(' L',tmTween(v,1,-34,-56),176,'Z'),tmC.skin)
 ilLine(N,'Нос',nose,2)
 return {skin,J,N}
}
function timerBack(v){
 const layers=tmBackHead(v)
 for(const g of layers){
  if(g.key==='jaw'){
   g.name='Тимер · край бороды'
   g.paths[0].fill=timerInk.beard
  }
  if(g.key==='hair')for(const p of g.paths){
   if(!p.fill)continue
   p.fill=p.name==='Свет'?timerInk.light:p.name==='Укладка'?timerInk.hair:timerInk.side
   delete p.grad
  }
 }
 return layers
}
