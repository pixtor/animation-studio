function haKnown(n){
 return n&&['INSTANCE','COMPONENT'].includes(n.type)&&n.variantProperties&&HF_GEST[n.variantProperties['Жест']]&&HF_VIEWS.includes(n.variantProperties['Ракурс'])
}
function haDirectSource(n){
 if(!haKnown(n)&&!(n&&n.type==='INSTANCE'&&hfTag(n)==='handSource'&&skGetMeta(n,'hfModel')?.q?.flat))return false;
 if(n.type==='COMPONENT')return true;
 if(hfTag(n)==='source'||skId(n).length)return false;
 for(let p=n.parent;p&&p.type!=='PAGE';p=p.parent){
   if(['INSTANCE','COMPONENT','COMPONENT_SET'].includes(p.type)||['figure','hand'].includes(skId(p))||hfTag(p)==='widget')return false
 }
 return true
}
function haModel(n){
 const ref=n.variantProperties;
 if(ref&&ref['Жест']&&ref['Ракурс']){
   const q=hfFromVariant(ref);
   if(haCanRest(q)&&haInContact(n))q.flat=true;
   if(q.p==='Щепоть'&&n.type==='INSTANCE'&&n.findOne(x=>x.type==='INSTANCE'&&x.name==='Предмет'&&x.visible))q.prop=7;
   return {q}
 }
 return skGetMeta(n,'hfModel')
}
function haInContact(n){
 return !!(n&&n.children&&n.children.some(z=>z.name==='Опора на плоскость'&&z.visible))
}
function haSetContact(n,t){
 if(!n||!n.children||!haCanRest(t))return;
 const ordinary=n.children.find(z=>z.name==='Прямая ладонь'),pad=n.children.find(z=>z.name==='Опора на плоскость');
 if(!ordinary||!pad)return;
 if(pad.visible!==!!t.flat)pad.visible=!!t.flat;
 if(ordinary.visible===!!t.flat)ordinary.visible=!t.flat
}
function haHoldVariant(hand,pose){
 const prev=comp(hand),before=hand.relativeTransform;
 const patch={'Жест':pose.p,'Ракурс':HF_VIEWS[pose.v-1]};
 if(prev['Жест']!==patch['Жест']||prev['Ракурс']!==patch['Ракурс']){
   hand.setProperties(patch);
   hand.relativeTransform=before;
 }
 haSetContact(hand,pose)
}