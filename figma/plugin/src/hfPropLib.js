
let hfProps={};
function hfMarkSocket(p,center,show=true,master=false){
 const [x,y]=center;
 const n=hfMark(skRect(p,master?'Точка хвата':'Хват · ось и центр',x-11,y-11,22,22),master?'socket':'contact');
 const wire='M -8 11 L 30 11 M 11 3 L 11 19';
 skVector(n,'Поперечная ось',wire,[],skPaint('night'),3.1);
 skVector(n,'Направление',wire,[],skPaint('#FFBA43'),1.47);
 skVector(n,'Опора',hfDisk([11,11],5.2),skPaint('#FF953D'),skPaint('night'),1.4);
 skVector(n,'Центр',hfDisk([11,11],1.95),skPaint('paper'));
 n.visible=!!show;return n
}
function hfSlot(m){
 const pin=hfFind(m,'socket'),a=skGetMeta(m,'socket');
 if(!a)return null;
 const pt=pin?proj(pin.relativeTransform,[pin.width*.5,pin.height*.5]):a.point;
 const rot=pin?ang([pin.relativeTransform[0][0],pin.relativeTransform[1][0]]):0;
 return {pt,rot,depth:a.depth,part:a.part,v:a.v,width:a.width}
}
function hfDiscoverProps(bank){
 if(!bank||bank.removed)return;
 hfProps={};
 const list=bank.findAllWithCriteria({types:['COMPONENT']});
 for(const c of list){if(hfTag(c)!=='gripMaster')continue;const a=hfSlot(c);if(a)hfProps[a.part+'_'+a.v]=c}
}
async function hfLoadAssets(){
 await hfLoadBar();const board=PAGES.hfProps&&await node(PAGES.hfProps);if(board){hfDiscoverProps(board);hfPairIndex(board)}
 const extra=PAGES.haExtra?await node(PAGES.haExtra):null;if(extra)haDiscoverMore(extra)
}
function haDiscoverMore(root){
 const list=root.findAllWithCriteria({types:['COMPONENT']});
 for(const c of list){if(hfTag(c)!=='gripMaster')continue;const a=hfSlot(c);if(a&&a.part)hfProps[a.part+'_'+a.v]=c}
}
function hfPropMount(host,t,key,seen){
 const m=hfProps[t.prop+'_'+t.v];
 if(!m||m.removed)return false;
 if(seen[key])return true;
 const slot=hfSlot(m);if(!slot||!slot.depth.includes(key))return false;
 const a=hfSocket(t),adj=skAt(host,m,HF_PROP_NAMES[t.prop]+(key==='near'?' · перед кистью':' · в ладони'),a[0],a[1],1,(t.prop>2?-hfNormal(t):0)-slot.rot,slot.pt[0],slot.pt[1]);
 for(const x of adj.children)if(x.name==='Точка хвата')x.visible=false;
 else if(x.name==='Перед пальцами')x.visible=key==='near';else if(x.name==='За пальцами')x.visible=key==='far';
 hfMark(adj,'mounted-'+key);skSetMeta(adj,'mounted',{v:t.v,kind:t.prop,point:slot.pt,key});
 seen[key]=true;
 return true
}
function hfGripMaster(parent,type,v,x,y){
 if(type>=3)return hfProductMaster(parent,type,v,x,y);
 const t=hfBasePose('Гриф',v),label=HF_PROP_NAMES[type],size=[208,150],center=[104,75];t.prop=type;
 const m=hfMark(skComp(parent,label+' / '+HF_VIEWS[v-1],x,y,size[0],size[1]),'gripMaster');
 const data=hfDesign(t),pt=hfSocket(t),hit=[];
 for(const plate of ['far','near']){
   const paths=data.stack.filter(z=>z.plate===plate);if(!paths.length)continue;
   const cell=skRect(m,plate==='near'?'Перед пальцами':'За пальцами',center[0]-pt[0],center[1]-pt[1],148,150);
   for(const z of paths){
    if(z.hook){
     const n=skClone(cell,hfDumbbell);
     const anchor=[n.width*.5,n.height*.5];n.relativeTransform=spinM(anchor,0,pt);
     continue
    }
    skVector(cell,z.n,z.d,z.f?skPaint(z.f):[],z.s?skPaint(z.s):[],z.w)
   }
   hit.push(plate)
 }
 hfMarkSocket(m,center,false,true);
 skSetMeta(m,'socket',{point:center,width:19.4,part:type,v,depth:hit});
 m.description='Привязка по центру слоя «Точка хвата». Угол слоя задаёт ось грифа. Ракурс '+HF_VIEWS[v-1]+'.';
 return m
}
function hfContactVector(lm,u,k,anchor){
 if(lm.uniHand)return uniHandContact(lm,u,k,anchor);
 if(lm.leg&&u.feet&&u.feet[k]&&u.feet[k].pts)return u.feet[k].pts[anchor]||[0,0];
 const t=u.fingers&&u.fingers[k];
 if(!t||anchor!==2||!lm.contacts||!lm.contacts[1])return lm.contacts&&lm.contacts[anchor]||[0,0];
 const d=unit(lm.contacts[1]),q=hfSocket(t,true),side=[d[1],-d[0]];
 return add2(mul2(d,q[1]-22),mul2(side,q[0]-74))
}