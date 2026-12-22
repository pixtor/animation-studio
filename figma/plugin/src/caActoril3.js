// Повороты. Системы координат связаны с основанием черепа, а не с рамкой рисунка.
const ilHeadK=.803,ilHeadOrigin=[110,185],ilHeadPin=238
// Вершины сопоставлены по анатомическим участкам, включая промежуточные повороты.
const ilShell={
 crown:[
  'M -68 170 C -70 123 -83 79 -65 60 C -63 44 -54 38 -38 34 L -45 34 C -37 28 -12 23 8 27 L 1 23 C 27 21 51 39 59 51 L 57 43 C 68 51 69 60 70 66 C 76 74 77 84 74 91 L 72 88 C 78 109 68 142 65 175 C 40 170 -37 187 -68 170 Z',
  'M -70 169 C -76 119 -88 74 -70 60 C -66 43 -52 38 -38 34 L -45 34 C -36 28 -17 23 4 27 L -2 23 C 20 21 45 39 53 51 L 51 44 C 61 49 64 58 66 66 C 74 74 75 84 72 91 L 70 88 C 77 110 65 147 61 168 C 34 190 -55 193 -70 169 Z',
  'M -60 130 C -68 102 -79 75 -67 60 C -61 45 -47 38 -34 34 L -41 34 C -30 28 -10 23 10 27 L 4 23 C 27 21 55 38 62 51 L 60 43 C 71 52 72 58 74 66 C 85 72 88 84 87 90 L 84 87 C 105 129 77 185 33 226 C -3 211 27 137 -60 130 Z'
 ],
 sheen:[
  'M -66 70 C -64 51 -43 40 -32 38 L -37 36 C -24 29 -5 26 17 31 L 11 27 C 25 29 44 39 48 45 C 32 35 25 34 22 34 L 27 38 C 7 32 -17 33 -27 37 L -23 39 C -40 43 -61 53 -66 70 Z',
  'M -73 72 C -66 50 -46 40 -32 38 L -37 36 C -24 29 -5 26 14 31 L 8 27 C 22 29 41 39 45 45 C 29 35 22 34 19 34 L 24 38 C 4 32 -19 33 -29 37 L -25 39 C -43 44 -64 53 -73 72 Z',
  'M -71 73 C -63 51 -42 40 -29 38 L -34 36 C -22 29 -1 26 21 31 L 15 27 C 29 29 50 39 54 45 C 39 35 30 34 27 34 L 32 38 C 13 32 -12 33 -23 37 L -19 39 C -38 43 -60 53 -71 73 Z'
 ],
 face:[
  'M -62 60 C -66 75 -64 88 -63 96 C -62 111 -65 120 -64 140 C -64 159 -66 179 -61 203 C -56 235 -30 246 -7 248 C 38 244 60 225 64 184 C 66 163 63 141 63 121 C 63 109 59 101 61 90 C 61 80 59 64 55 60 Z',
  'M -63 61 C -71 75 -75 89 -76 96 C -77 111 -77 121 -79 140 C -80 159 -82 179 -79 199 C -73 232 -46 251 -19 249 C 29 242 48 219 49 181 C 50 162 47 144 46 122 C 45 109 40 103 41 90 C 43 79 41 66 36 61 Z',
  'M -65 62 C -70 82 -72 95 -73 109 C -74 126 -73 137 -76 145 C -81 161 -90 177 -90 194 C -89 229 -76 246 -50 246 C -23 241 -4 216 -3 169 C -2 150 -3 139 -10 120 C -14 107 -11 103 -8 91 C -5 82 -6 68 -7 62 Z'
 ],
 fringe:[
  'M -68 57 C -69 73 -64 77 -56 79 L -58 72 C -52 78 -48 79 -41 79 L -41 68 C -39 78 -37 79 -34 80 C -19 82 0 83 11 80 L 21 65 L 17 81 C 32 82 43 78 52 68 L 49 80 C 54 81 62 78 66 76',
  'M -73 57 C -74 75 -69 77 -64 78 L -66 72 C -64 78 -62 79 -57 79 L -54 68 C -53 78 -51 79 -48 80 C -34 82 -18 82 -8 80 L 1 66 L -2 81 C 13 82 24 78 31 68 L 28 80 C 35 81 41 78 45 76',
  'M -65 55 C -74 60 -76 71 -76 76 L -76 75 C -76 79 -75 81 -72 81 L -67 81 C -61 81 -53 79 -50 78 C -47 77 -43 74 -40 71 L -45 79 L -42 81 C -28 81 -18 77 -11 68 L -15 80 C -10 81 -6 79 0 77'
 ],
 beard:[
  'M -64 181 C -64 187 -63 191 -59 194 L -58 191 L -49 203 C -44 189 -26 183 -2 183 C 23 182 40 188 46 203 L 55 192 L 56 194 C 61 189 63 184 64 178 C 66 205 64 223 52 238 C 40 254 18 265 0 265 C -16 265 -34 259 -46 244 C -58 230 -66 211 -64 181 Z',
  'M -80 172 C -80 184 -78 189 -75 193 L -74 191 L -69 202 C -65 188 -50 183 -39 183 C -14 182 3 188 8 203 L 15 193 L 16 195 C 33 181 43 171 46 153 C 50 182 50 214 36 230 C 23 246 0 263 -27 265 C -46 266 -59 257 -69 242 C -79 227 -87 201 -80 172 Z',
  'M -88 182 C -91 188 -90 190 -90 193 L -88 191 L -88 196 C -83 186 -75 184 -68 185 C -53 185 -43 191 -40 202 L -33 194 L -32 195 C -19 184 -11 172 -8 158 C -8 180 1 210 -8 227 C -15 244 -38 264 -59 266 C -78 268 -86 254 -86 238 C -85 223 -95 204 -88 182 Z'
 ],
 nose:[
  'M -11 176 C -10 181 -5 184 -1 184 C 4 184 8 182 10 176',
  'M -45 142 C -47 158 -59 178 -53 182 C -49 186 -40 183 -31 177',
  'M -73 144 C -84 155 -107 179 -103 184 C -101 188 -90 186 -77 183'
 ]
}
function ilSubShape(list,v){return v===0||v===1||v===2?list[v]:v<1?ilBetween(list[0],list[1],v):ilBetween(list[1],list[2],v-1)}
function ilEar(side,x,y,sx=1,sy=1,back=false){
 const c=ilColor,L=ilLayer(side>0?'earL':'earR',side>0?'Левое ухо':'Правое ухо')
 ilP(L,'Ухо','M -8 -9 C -3 -20 11 -24 14 -9 C 17 4 10 20 -4 19 C -10 18 -13 10 -12 3',c.skin,c.ink,1.96)
 ilSolid(L,'Тень внизу','M -6 13 C 1 18 12 7 13 0 C 11 17 1 19 -6 17 Z',c.skinDim)
 if(!back){
  ilLine(L,'Завиток','M -4 -2 C -1 -7 2 -11 6 -10 M -2 -5 C 1 -3 1 3 -2 6',1.45)
  ilSolid(L,'Тень завитка','M -0.4 -5 C 1 -7 4 -8 5 -8 C 1 -5 2 0 0 0 Z',c.skinDim)
 }
 return ilMapLayer(L,([a,b])=>[x+a*sx*side,y+b*sy])
}
function ilBackFace(v){
 const c=ilColor,H=ilLayer('hair','Волосы · затылок'),B=ilLayer('jaw','Борода · задний край')
 const a=ilClip(v-3)
 const ears=[]
 if(a>.28)ears.push(ilEar(-1,-63,176,.96,1,true))
 ears.push(ilEar(1,ilMix(-48,63,a),176,1,1,a>.55))
 const jaw=ilBetween(
  'M -73 133 C -84 171 -76 214 -56 234 C -49 242 -38 250 -29 248 C -21 240 -13 219 -11 209 C -1 186 14 173 16 151 Z',
  'M -65 157 C -66 197 -60 222 -51 236 C -46 244 -39 249 -29 253 C -17 218 19 218 30 252 C 56 241 65 212 65 157 Z',a)
 ilP(B,'Нижний край бороды',jaw,c.beard,c.ink,2.1)
 if(a<.5)ilP(B,'Висок','M -41 166 C -65 162 -76 153 -76 137 C -84 150 -77 183 -72 191 L -68 185 L -62 196 C -56 186 -50 180 -41 179 Z',c.skin,c.line,1.58)
 const head=ilBetween(
 'M -51 182 C -72 161 -90 116 -78 70 C -74 51 -60 41 -42 35 L -49 34 C -35 27 -12 23 8 27 L 2 23 C 25 21 57 39 63 51 L 61 44 C 72 51 74 60 75 66 C 84 75 86 83 84 91 L 81 88 C 96 138 69 202 33 230 L 25 224 L 28 233 C 17 231 3 221 -5 213 L -2 219 C -12 211 -35 204 -51 182 Z',
 'M -67 169 C -70 141 -87 100 -73 64 C -67 50 -56 41 -42 35 L -49 34 C -35 27 -15 23 5 27 L -1 23 C 25 21 51 39 57 51 L 55 44 C 65 51 69 60 70 66 C 76 75 77 83 75 91 L 73 88 C 78 138 65 195 31 228 L 26 222 L 28 231 C 18 229 9 236 0 238 L 3 233 C -15 243 -60 207 -67 169 Z',a)
 ilP(H,'Затылок',head,c.hair,c.ink,2.2)
 ilSolid(H,'Свет на прядях',ilSubShape(ilShell.sheen,ilMix(2,0,a)),c.hairLight)
 if(a<.5)return [B,H,ears[0]]
 return [B,...ears,H]
}
function ilHead(view=0,q={},pins=null){
 const {depth,dir}=ilPlane(view),c=ilColor,v=ilClip(depth,0,2),pitch=ilPerc(q.pitch)
 const jaw=ilArticulation(q).jaw
 let groups=[]
 if(depth>2.49)groups=ilBackFace(depth)
 else{
  const path=k=>ilSubShape(ilShell[k],v)
  const skin=ilLayer('face','Лицо'),hair=ilLayer('hair','Волосы'),fringe=ilLayer('fringe','Чёлка')
  const beard=ilLayer('jaw','Челюсть и борода'),nose=ilLayer('nose','Нос')
  ilP(hair,'Волосы',path('crown'),c.hair,c.ink,2.16)
  ilSolid(hair,'Свет по макушке',path('sheen'),c.hairLight)
  ilP(skin,'Контур лица',path('face'),c.skin,c.ink,1.93)
  const bangs=path('fringe')
  const cap=ilMix(ilMix(66,45,ilClip(v)),0,ilClip(v-1))
  const top=ilD('C',cap-.5,63,cap-5,53,cap-16,46,'C',-7,37,-51,45,-60,54,'L',-64,58,'Z')
  const fillCap=ilD('L',cap-7,63,'L',-60,61,'Z')
  ilSolid(fringe,'Тень от чёлки',ilWarp(bangs,([x,y])=>[x,y+3.1])+' '+fillCap,c.cheek)
  ilSolid(fringe,'Чёлка',bangs+' '+top,c.hair)
  ilLine(fringe,'Край чёлки',bangs,2)
  const earX=ilMix(ilMix(66,56,ilClip(v)),13,ilClip(v-1))
  const ears=[]
  if(v<.7)ears.push(ilEar(-1,-66-v*5,176,1-v*.85))
  ears.push(ilEar(1,earX,ilMix(176,175,ilClip(v)),1.035,1.02))
  const beardPath=path('beard')
  ilP(beard,'Контур бороды',beardPath,c.beard,c.ink,1.95)
  // Нижняя тень остаётся на краю движущегося подбородка.
  const contour=beardPath.split(' C').slice(-4).join(' C')
  const values=contour.match(/-?\d+(?:\.\d+)?/g).map(Number)
  const a=values[4],b=values[5],mid=values[10]
  const shade=ilD('M',a,b,'C',values[6],values[7],values[8],values[9],mid,values[11],
     'C',values[12],values[13],values[14],values[15],values[16],values[17],
     'C',values[14]+1.8,values[15]-3.2,values[12]+1,values[13]-4.9,mid,values[11]-5,
     'C',values[8]-1,values[9]-4,values[6]-2.2,values[7]-3,a,b,'Z')
  ilSolid(beard,'Полутень под челюстью',shade,c.beardDim)
  ilLine(beard,'Подбородок',ilD('M',a,b,'C',values.slice(6,8),values.slice(8,10),values.slice(10,12),'C',values.slice(12,14),values.slice(14,16),values.slice(16,18)),2.2)
  const bridge=path('nose')
  if(v>.08){
   const bases=['M -11 176 C -10 181 -5 184 -1 184 C 4 184 8 182 10 176 Z','M -53 174 C -53 182 -51 185 -43 184 C -38 183 -34 179 -31 177 Z','M -102 182 C -104 188 -92 187 -87 186 C -82 185 -78 183 -76 182 Z']
   ilSolid(nose,'Тень носа',ilWarp(ilSubShape(bases,v),([x,y])=>[x,y+1.6]),c.cheek)
   const tip=ilMix(ilMix(-3,-34,ilClip(v)),-57,ilClip(v-1))
   ilSolid(nose,'Переносица',bridge+ilD(' L',tip,160,'Z'),c.skin)
  }
  ilLine(nose,'Нос',bridge,1.96)
  const lifted=ilMapLayer(beard,([x,y])=>[x-4*jaw*ilSmooth(y,201,269)*ilSmooth(v,1,2),y+jaw*13.4*ilSmooth(y,191,263)])
  const lips=ilSpeak(null,q,v)
  groups=[hair,...ears,skin,lifted,...lips,nose,...ilEyeGroup(v,-1,dir,q),...ilEyeGroup(v,1,dir,q),fringe]
 }
 const project=(g,pt)=>{
  let [x,y]=pt
  const ear=g.key.startsWith('ear'),back=depth>2.49
  const k=ear?.12:back?-.22:1
  const l=ilSmooth(y,34,112)*(1-ilSmooth(y,201,267))
  const shift=13*pitch*k*l
  y+=shift
  if(v>1&&!back&&!ear)x+=pitch*ilSmooth(v,1,2)*ilSmooth(y,122,265)*6
  return [ilHeadOrigin[0]+x*ilHeadK*dir,ilHeadOrigin[1]+(y-ilHeadPin)*ilHeadK]
 }
 if(pins){
  pins.root=ilHeadOrigin.slice()
  pins.crown=project({key:'hair'},[0,25])
  const back=depth>2.49
  const headPin=(k,p)=>{pins[k]=project({key:k},p)}
  if(!back){
   for(const side of [-1,1]){
    const lr=dir*side>0?'L':'R'
    const [x,y,rx,ry,bx,by,bw,orient]=ilEyeFrame(v,side)
    if(rx<1.4||v>1.82&&side===-1)continue
    headPin('eye'+lr,[x,y+3])
    const rise=ilPerc(q['brow'+lr]),tilt=ilPerc(q['tilt'+lr])
    const low=ilMix(.9,.48,ilClip(-ilPerc(q['blink'+lr])))
    const bh=ilClip(by-rise*(rise>=0?11.8:6.4*low),95.8,115)
    headPin('brow'+lr,[bx-orient*1.22*(rise+tilt),bh-1.6-ilPerc(q.arch)*2.65])
   }
   const turn=(f,a,b)=>ilMix(ilMix(f,a,ilClip(v)),b,ilClip(v-1))
   headPin('nose',[turn(0,-48,-99),182])
   headPin('mouth',[turn(0,-33,-78.5),201+ilArticulation(q).h*.42])
   headPin('jaw',[turn(0,-27,-59-jaw*4),263+jaw*13.4])
   headPin('hinge',[turn(57,44,-6),178])
  }else if(depth<3.51){
   headPin('jaw',[-32,244])
   headPin('hinge',[-54,182])
  }
 }
 const output=groups.map(g=>ilMapLayer(g,t=>project(g,t),ilHeadK))
 if(dir<0)for(const g of output)if(g.key.startsWith('ear')){const a=g.key==='earR';g.key=a?'earL':'earR';g.name=a?'Левое ухо':'Правое ухо'}
 return output
}

function ilPins(view=0,q={}){const p={};ilHead(view,q,p);return p}
