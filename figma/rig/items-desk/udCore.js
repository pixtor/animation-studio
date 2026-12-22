// The base of a flat object is on the palm. A long handle crosses (0,0).
// Yaw, elevation and hand reflection are applied exactly once.
const UD_EDGE='#191B2A'
const UD_SET=[
 ['Механическая клавиатура',udKeyboard],['Беспроводная мышь',udMouse],
 ['Геймпад',udPad],['Планшет',udTablet],['Блокнот на пружине',udNotes],
 ['Книга',udBook],['Карандаш',udPencil],['Фотоаппарат',udCamera],
 ['Кисть',udBrush],['Синтезатор',udSynth]
]
function udBody(g,name,x,y,w,h,r,fill,edge=UD_EDGE,sw=2.15){
 return ilP(g,name,pkBox(x,y,w,h,r),fill,edge,sw)
}
function udKey(g,name,x,y,w,h,r,c){
 return ilSolid(g,name,pkBox(x,y,w,h,r),c)
}
function udProjection(g,yaw,sx,sy,dx=0){
 return ilMapLayer(g,([x,y])=>[x*sx+y*yaw+dx,y*sy+x*yaw*.2])
}
function uniDeskItem(code,view=2){
 if(!Number.isInteger(code)||code<30||code>39)return null
 const [name,paint]=UD_SET[code-30],tool=code===36||code===38
 const body=ilLayer('base',name),front=ilLayer('edge',name)
 const v=pkView(view),yaw={1:-.29,2:-.065,8:.34,4:-.34,5:.29,6:.065}[view]||0
 const aspect=1-Math.abs(yaw)*.47
 paint(body,front,v)
 const map=g=>udProjection(g,yaw*(tool?.065:.59),tool?.98:aspect,1+v.pitch*.44).paths
 return {name,gesture:tool?'Гриф':'Предлагает',preset:tool?'upright':'offer',back:map(body),front:map(front)}
}
function udWheel(g,x,y,w,h,tint){
 ilP(g,'Колесо',ilOval(x,y,w,h),tint,UD_EDGE,1.8)
 ilSolid(g,'Блик колеса',ilOval(x-w*.18,y-h*.25,w*.6,h*.4),'#EDE6D7')
}
