// В проекции «ладонь наружу» запястье проходит перед лицом.
// Окат и манжета остаются прежними. Изгиб рукава покрывает верхнюю часть
// руки, поэтому поперечная складка прерывает лампасы у внутренней стороны.
function uniMotionStroke(points){
 return points.map(p=>typeof p==='string'?p:hfX(p)).join(' ')
}
function uniMotionOverlap(d,k){
 const {e,w}=d.sol.limbs[k],u=unit(sub2(w,e)),v=[-u[1],u[0]]
 const length=dist2(w,e)
 const point=(x,y)=>add2(add2(e,mul2(u,x)),mul2(v,y))
 return {length,point}
}
function uniMotionEmilArm(d,k){
 const j=d.sol.limbs[k],{length:L,point:fore}=uniMotionOverlap(d,k)
 const top=d.parts.find(p=>p.key===k+'-cap')?.paths
 const curl=k==='ra'
 const sign=curl&&j.w[1]<j.e[1]?-1:1
 const P=(x,y)=>fore(x,sign*y)
 if(!top||!curl&&(L<80||j.fold>-72)||dist2(j.s,j.e)<31)return d
 const edge=p=>cPath(p.d,offset(0,0))[0].s.filter(s=>s.length===2)
   .sort((a,b)=>dist2(a[0],j.e)-dist2(b[0],j.e))[0]
 const hem=edge(top[0])
 if(!hem)return d
 const [R,B]=hem,U=unit(sub2(j.e,j.s)),N=curl?[-U[1],U[0]]:[U[1],-U[0]]
 const A=(x,y)=>add2(add2(j.e,mul2(U,x)),mul2(N,y))
 const mat=top[0].fill,line=top[top.length-1].stroke
 const path=uniMotionStroke
 const fill=(name,d,color=mat)=>({name,d,fill:color,stroke:'none',w:0})
 const ink=(name,d,width=2.32)=>({name,d,fill:'none',stroke:line,w:width})
 const make=(key,paths)=>({key:k+'-'+key,paths})
 const Lm=dist2(mix2(R,B,.5),j.e)
 const upper=path(['M',R,'C',add2(R,mul2(U,Lm*.42)),A(-Lm*.37,24.5),A(0,25),
  'C',A(32,25),A(33,-25),A(0,-25),'C',A(-Lm*.34,-25.1),add2(B,mul2(U,Lm*.42)),B])
 const cloth=path(['L',add2(B,mul2(U,-.65)),'L',add2(R,mul2(U,-.65)),'Z'])
 const stripes=[]
 for(const orig of top.filter(p=>p.name.startsWith('Лампас'))){
   const stroke=edge(orig)
   if(!stroke)return d
   const x0=add2(stroke[0],mul2(U,-.55)),x1=add2(stroke[1],mul2(U,-.55))
   const t0=dp(sub2(x0,mix2(R,B,.5)),N),t1=dp(sub2(x1,mix2(R,B,.5)),N)
   const dst=path(['M',x0,'C',add2(x0,mul2(U,Lm*.44)),A(-Lm*.36,t0*.86),A(0,t0*.76),
     'L',A(0,t1*.76),'C',A(-Lm*.36,t1*.86),add2(x1,mul2(U,Lm*.44)),x1,'Z'])
   stripes.push(fill(orig.name,dst,orig.fill))
 }
 const span=curl?Math.max(3,L-10):L-14
 const endR=22
 const dist=span*.43
 const outline=path(['M',P(span,-endR),'C',P(.78*span,-endR),P(dist,-27),P(0,-27),
    'C',P(-15.8,-27),P(-26,-15),P(-26,0),'C',P(-26,15),P(-15.5,26.8),P(0,26.8),
    'C',P(dist,26.6),P(.78*span,endR),P(span,endR)])
 const panel=outline+' Z'
 const trims=[]
 for(const [x,y]of [[3.5,9.3],[11.8,16.3],[18.8,21.8]]){
   const near=z=>{
     const h=z*.81-2.7
     return P(-Math.sqrt(26*26-h*h),h)
   }
   const far=z=>P(span,z*.75)
   const trim=path(['M',near(x),'C',P(-8,x),P(.09*span,x),P(.33*span,x),
      'C',P(.56*span,x),P(.6*span,.8*x),far(x),'L',far(y),
      'C',P(.6*span,.8*y),P(.56*span,y),P(.33*span,y),
      'C',P(.09*span,y),P(-8,y),near(y),'Z'])
   trims.push(fill('Лампас '+(trims.length+1),trim,stripes[0].fill))
 }
 const crease=fill('Складка на сгибе',path(['M',P(5,-26),'C',P(-1,-18),P(-1,-7),P(8,-1),
  'C',P(1,-8),P(1,-18),P(7,-26),'Z']),'#0f1123')
 const layers=[make('upper',[fill('Крой рукава',upper+' '+cloth),...stripes,ink('Силуэт рукава',upper)]),
   make('seam',[fill('Крой локтя',panel),...trims,crease]),make('lower',[ink('Силуэт предплечья',outline)])]
 return {...d,parts:d.parts.map(p=>{const a=layers.find(l=>l.key===p.key);return a?{...p,paths:a.paths}:p})}
}
// У Ивана исходный короткий рукав закрывает бицепс. При подъёме вперёд
// предплечье выходит перед рукавом, затем запястье перед подбородком.
function uniMotionIvanArm(d,k){
 const {length:L,point:P}=uniMotionOverlap(d,k)
 const j=d.sol.limbs[k],u=unit(sub2(j.e,j.s)),v=[-u[1],u[0]]
 const height=dist2(j.s,j.e),A=(x,y)=>add2(add2(j.e,mul2(u,x)),mul2(v,y))
 const old=d.parts.find(p=>p.key==='arm'+k)
 if(!old||L<28||d.parts.some(p=>p.key==='forearm'+k))return d
 const U=uniMotionStroke(['M',A(-.57*height,-30),'L',A(0,-27),
   'C',A(35,-27),A(35,27),A(0,27),'L',A(-.57*height,30),'Z'])
 const B=uniMotionStroke(['M',P(L,-20.2),'C',P(.69*L,-21),P(.42*L,-29),P(0,-29),
   'C',P(-16,-29),P(-29,-16),P(-29,0),'C',P(-29,16),P(-16,29),P(0,29),
   'C',P(.44*L,29),P(.7*L,21),P(L,20.2)])
 const upper={...old,paths:[ivPath('Плечо',U,ivSkin,ivInk,4)]}
 const lower=ivLayer('forearm'+k,'Предплечье',[ivFill('Кожа',B+' Z',ivSkin),ivLine('Контур предплечья',B,4)])
 const wrist=d.parts.find(p=>p.key==='wrist'+k)
 const parts=d.parts.filter(p=>p!==wrist).map(p=>p===old?upper:p)
 const hand=parts.findIndex(p=>p.handPart===k)
 if(hand<0)return d
 parts.splice(hand,0,...(wrist?[wrist,lower]:[lower]))
 const first=parts.findIndex(p=>p.headPart)
 let last=first
 if(first>=0)while(parts[last+1]?.headPart)last++
 return {...d,parts,first,last}
}
function uniMotionFrontCurl(rec,d){
 const h=d.hands.ra,j=d.sol.limbs.ra
 if(h.prop!==2||d.u.ra.layer!=='over'||![9,1].includes(h.q.v))return d
 const view=h.q.v,L=dist2(j.e,j.w)
 if(rec.actor==='em'&&rec.outfit!=='resort')return uniMotionEmilArm(d,'ra')
 if(rec.actor==='iv'){
   // Серебряные звенья на предплечье уходят за пальцы при проекции в торец.
   const heading=view===1?unit(sub2(j.w,j.e)):rot2([0,1],j.thetaEnd)
   const w=view===1?add2(j.w,mul2(heading,-7)):mix2(j.w,h.socket,.56)
   const chain=ivChain({...j,w,e:sub2(w,mul2(heading,35)),thetaEnd:ang(heading)-90})
   d={...d,parts:d.parts.map(p=>p.key==='chain'?chain:p)}
 }
 if(view===9&&L<65&&(rec.actor==='aa'||rec.actor==='an')){
   const fur=rec.actor==='aa'
   // Внутренний край манжеты в торец скрыт ладонью. Рисуем рукав
   // до самого запястья, иначе короткая проекция даёт петлю у локтя.
   const parts=d.parts.map(p=>{
     if(p.key!=='raSleeve')return p
     const tube=anTube([j.s,j.e,j.w],fur?[35,33,27]:[35,31,25],false,p.key,p.paths[0].fill,false)
     if(fur){
       tube.paths[0].d=aaPuff(tube.paths[0].d,1,4.15)
       const texture=p.paths.find(z=>z.name==='Завитки букле')
       if(texture)tube.paths.push(texture)
     }
     return {...p,paths:tube.paths}
   })
   d={...d,parts}
 }
 return d
}
function uniMotionArmLayers(rec,d){
 if(rec?.view!==0||!d?.hands)return d
 if(rec.actor==='tm'&&rec.outfit!=='resort'&&d.hands.la?.prop===4&&d.u.la.layer==='over'){
   // При высоком локте складка толстовки продолжается ниже старого среза.
   // Замыкаем окат самой кривой складки до бокового шва.
   const s=d.sol.limbs.la.s
   const adjust=p=>{
     if(p.key!=='laShoulder')return p
     const crease=p.paths.find(q=>q.name==='Складка рукава')
     if(!crease)return p
     const fold=cPath(crease.d,offset(0,0))[0].s[0]
     if(fold.length!==4||fold[0][0]<s[0]-1)return p
     const paths=p.paths.map(q=>{
       if(q.name!=='Окат')return q
       const [cap,hem,body]=cPath(q.d,offset(0,0))[0].s
       const join=[Math.min(s[0]-2,fold[3][0]-1),fold[3][1]+1]
       const d=uniMotionStroke(['M',cap[0],'C',...cap.slice(1),'L',hem[1],
         'C',...fold.slice(1),'L',join,'L',body[1],'Z'])
       return {...q,d}
     })
     return {...p,paths}
   }
   return {...d,parts:d.parts.map(adjust)}
 }
 if(rec.actor==='em'&&rec.outfit!=='resort'&&d.hands.la?.prop===4&&d.hands.la.q.v===4)
   return uniMotionEmilArm(d,'la')
 if(d.hands.ra?.prop===2)d=uniMotionFrontCurl(rec,d)
 if(rec.actor==='iv'){
   for(const k of skHands){
    if(d.u[k]?.layer!=='over')continue
    const n=d.hands[k]?.prop
    if(n===4||n===10||n===2&&d.hands[k].q.v===1)
       d=uniMotionIvanArm(d,k)
   }
 }
 return d
}
