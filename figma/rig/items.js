// Item numbers are part of saved projects. Append new codes, keeping 0 to 7 compatible.
const UNI_PROP_LABELS=["Кокос","Стакан со льдом","Смартфон","Кошелёк","Купюры","Связка ключей","Фонарик","Мороженое","Кофе с собой","Банка газировки","Микрофон","Роза","Рыцарский меч","Сабля","Лазерный меч","Деревянный меч","Баскетбольный мяч","Футбольный мяч","Волейбольный мяч","Теннисный мяч","Ракетка","Бита","Клавиатура","Мышь","Геймпад","Планшет","Блокнот","Книга","Карандаш","Фотоаппарат","Кисть","Синтезатор"]
function uniPropNames(){
 return HF_PROP_NAMES.concat(UNI_PROP_LABELS)
}
function uniPropMode(n){
 if([13,19].includes(n))return 'pinch'
 if([24,25,26,27,30,31,32,33,34,35,37,39].includes(n))return 'offer'
 if(n===10)return 'phone'
 return 'upright'
}
function uniPropGesture(n){
 if(n<8)return HF_FORMS[n]
 const form=uniPropMode(n)
 if(form==='offer')return 'Предлагает'
 if(form==='pinch')return 'Щепоть'
 if(form==='phone')return 'Телефон'
 return [8,9,11,12,16,17].includes(n)?'Хват':'Гриф'
}
function uniPropProxy(n){
 if(n<=7)return n
 return ({'Гриф':1,'Хват':4,'Телефон':5,'Щепоть':7,'Предлагает':0})[uniPropGesture(n)]
}
function uniPropViews(n){
 if(n<=7)return hfAllowed(n)
 if(n===8||n===9)return [1,2,8]
 return [1,2,4,5,6,8]
}
function uniPropView(n,v){
 const options=uniPropViews(n)
 if(options.includes(v))return v
 return options.filter(q=>hfDorsal({v:q})===hfDorsal({v}))[0]||2
}
function uniPropClean(t){
 if(!(t?.prop>7))return hfClean(t)
 const prop=Math.round(hfQ(t.prop,uniPropNames().length-1))
 const q=hfClean({...t,prop:0,p:uniPropGesture(prop),flat:false})
 q.v=uniPropView(prop,q.v);q.prop=prop
 return q
}
function uniPropStart(n,v,side,keep={}){
 if(n<=7)return hfHeldChoice(n,v,side,keep)
 const q=hfBasePose(uniPropGesture(n),uniPropView(n,v),side)
 q.prop=n;q.guides=!!keep.guides;q.pin=!!keep.pin
 return uniPropClean(q)
}
function uniPropShape(t){
 const proxy=uniPropProxy(t.prop)
 const {h,stack}=hfDesign({...t,prop:proxy})
 // Preserve the near/far finger ordering chosen by the base grip. A glass rim
 // or a glint on a blade can be in front of the fingers while its body stays behind.
 const fixed=stack.filter(z=>!z.plate)
 const index=stack.findIndex(z=>z.plate==='far')
 fixed.splice(index<0?0:index,0,{plate:'far'})
 fixed.push({plate:'near'})
 return {h,stack:fixed}
}
function uniPropSocket(t,reflect=false){
 const proxy=uniPropProxy(t.prop)
 if(proxy!==0)return hfSocket({...t,prop:proxy},reflect)
 const v=hfDorsal(t)?-1:1,side=reflect&&t.side==='Правая'?-1:1
 return [74+v*side*(t.prop===27?23:13),76]
}
const UNI_ITEMS_CACHE=new Map()
function uniItemArt(n,v=2){
 const key=n+'_'+v
 if(!UNI_ITEMS_CACHE.has(key)){
  const item=n<10?{gesture:'Хват',name:uniPropNames()[n],preset:'upright',...uniDrinkProp(n,v)}
   :n<20?uniPocketItem(n,v):n<30?uniSportItem(n,v):uniDeskItem(n,v)
  check(item&&item.gesture===uniPropGesture(n)&&item.back?.length,'Проверьте жест и графику предмета '+n)
  if(UNI_ITEMS_CACHE.size>=96)UNI_ITEMS_CACHE.delete(UNI_ITEMS_CACHE.keys().next().value)
  UNI_ITEMS_CACHE.set(key,item)
 }
 return UNI_ITEMS_CACHE.get(key)
}
function uniItemLayers(st,key){
 const {t,k,m}=st,item=uniItemArt(t.prop,t.v)
 const move=relMatrix(m,spinM([0,0],-hfNormal(t),uniPropSocket(t)))
 const list=key==='near'?item.front:item.back
 if(!list?.length)return []
 return [{name:item.name+(key==='near'?' · перед пальцами':' · в хвате'),key:k+'Item'+key,handPart:k,propPart:t.prop,itemDepth:key,asset40:{code:t.prop,view:t.v,depth:key,mat:move},
  paths:list.map(p=>uniHandPath(p,move))}]
}
function uniPropPose(rec,k,n){
 const out=skCopyData(rec)
 check(!out.u?.pair,'Освободите руки от снаряда.')
 const side=k==='la'?1:-1,mode=uniPropMode(n)
 const extended=[20,21,22,23,24,25,26,27,28,29,30,32,33,34,35,36,37,38,39].includes(n)
 const t=uniPropStart(n,extended?6:2,uniHandSide(k),uniHandPose(out,k))
 if(!out.u[k].pin){
   const upper=extended?n>=30?20:26:18
   const lower=extended?n>=30?60:65:mode==='phone'?126:112
   uniAngleBone(out,k,90-side*upper,90+side*(extended?-lower:lower),hfPairAngle(t),1,extended?n>=30?.73:.82:.97)
   uniHandFront(out,k)
 }
 out.label=uniPropNames()[n]
 return uniSetHand(out,k,t)
}