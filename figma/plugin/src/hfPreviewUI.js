let hfEdit=false,hfFoldMode=false,hfDigit=0,hfClosed=false,hfKeyIndex=-1,hfDraft=null,hfEditingDrag=null,hfPickedJoint=null;
const hfCache={},hfWait=new Set();
function hfEditReset(){
 hfEdit=false;hfFoldMode=false;hfKeyIndex=-1;hfClosed=false;hfDigit=0;hfDraft=null;hfEditingDrag=null;hfPickedJoint=null
}
function hfCurrent(){return S.kind==='hand'?S.solo:S.kind==='free'&&S.handsLive?S.handsLive[segment]:null}
function hfWorking(){const d=hfCurrent();return d?HFR.hfClean(hfDraft||d.q):null}
function hfEditorOn(){return !!(S.kind==='hand'||S.kind==='free'&&!S.shield&&hfEdit&&hfCurrent())&&tab==='pose'}
function hfPill(q){return (q.prop?HFR.HF_PROP_NAMES[q.prop]:q.p)+' · '+fmt(q.v)}
function hfLoadView(q){
 const id=q.prop+'_'+q.v;
 if(!q.prop||hfCache[id]!==undefined||hfWait.has(id))return;
 hfWait.add(id);parent.postMessage({pluginMessage:{type:'hfArt',prop:q.prop,v:q.v}},'*')
}
function hfReceive(m){
 hfCache[m.id]=m.thumb||null;hfWait.delete(m.id);
 if(hfEditorOn())hfRedraw();
 else if(S.kind==='handProp'&&$('hf-prop'))$('hf-prop').innerHTML=hfPropThumbnail(S.prop)
}
function hfPropThumbnail(a){
 if(!a.part)return '';
 hfLoadView({prop:a.part,v:a.view});
 const m=hfCache[a.part+'_'+a.view];if(!m)return '';
 const layers=Object.values(m.parts);if(!layers.length)return '';
 const x=Math.min(...layers.map(l=>l.x)),y=Math.min(...layers.map(l=>l.y)),w=Math.max(...layers.map(l=>l.x+l.w))-x,h=Math.max(...layers.map(l=>l.y+l.h))-y;
 return '<svg viewBox="'+[x-12,y-12,w+24,h+24].join(' ')+'">'+layers.map(hfTinyImg).join('')+'<circle cx="0" cy="0" r="6" fill="#ff9519" stroke="#132043" stroke-width="1.8"/><circle cx="0" cy="0" r="2" fill="#fff"/></svg>'
}
function hfTinyImg(o){
 return '<image href="data:image/png;base64,'+o.src+'" x="'+o.x+'" y="'+o.y+'" width="'+o.w+'" height="'+o.h+'" preserveAspectRatio="none" pointer-events="none"/>'
}
function hfHandPicture(q,edit=true){
 if(!q)return '';
 const {h,stack}=HFR.hfDesign(q),pt=HFR.hfSocket(q),rot=q.prop>=3?HFR.hfPairAngle(q):0,close=edit&&hfClosed;
 if(edit&&q.prop)hfLoadView(q);
 const view=hfCache[q.prop+'_'+q.v],face=q.side==='Правая',seen={};
 const x=74-(!close&&q.prop===3?Math.sign(rot)*39:0),y=q.prop===7?69:q.prop?pt[1]:71;
 const box=close?96:(q.prop===1||q.prop===2||q.prop===3?209:q.prop===6?177:q.prop?160:141),height=box*1.04;
 const z=(v)=>HFR.hfF(v),xy=(p)=>z(p[0])+' '+z(p[1]);
 let s='<svg viewBox="'+[z(x-box/2),z(y-height/2),box,z(height)].join(' ')+'" aria-label="Кисть. '+esc(hfPill(q))+'" xmlns="http://www.w3.org/2000/svg"><g transform="rotate('+rot+' '+xy(pt)+')'+(face?' translate(148 0) scale(-1 1)':'')+'">';
 if(h.aperture&&!q.prop){const a=h.aperture;
  s+='<defs><mask id="hf-void" maskUnits="userSpaceOnUse" x="-60" y="-60" width="270" height="270"><rect x="-60" y="-60" width="270" height="270" fill="white"/><circle cx="'+a[0]+'" cy="'+a[1]+'" r="'+a[2]+'" fill="black"/></mask></defs><g mask="url(#hf-void)">';
 }
 const tag=i=>edit&&i>=0?' data-digit="'+i+'"':'';
 for(const a of stack){
  if(a.plate&&view&&view.parts[a.plate]){
   const k=a.plate;
   if(!seen[k])s+='<g transform="translate('+xy(pt)+') rotate('+((q.prop>=3?-HFR.hfNormal(q):0)-view.rot)+')">'+hfTinyImg(view.parts[k])+'</g>';
   seen[k]=true;continue
  }
  if(a.hook)continue;
  const i=HFR.HF_NAMES.indexOf(a.g);
  s+='<path d="'+a.d+'" fill="'+(a.f||'none')+'" stroke="'+(a.s||'none')+'" stroke-width="'+(a.w||0)+'" stroke-linecap="round" stroke-linejoin="round" opacity="'+(a.opacity==null?1:a.opacity)+'"'+tag(i)+'/>'
 }
 if(h.aperture&&!q.prop)s+='</g>';
 if(edit){
  const stroke=(pts,c,w,i,opacity=1)=>'<polyline points="'+pts.map(xy).join(' ')+'" stroke="'+c+'" stroke-width="'+w+'" opacity="'+opacity+'" stroke-linecap="round" stroke-linejoin="round" fill="none"'+tag(i)+'/>';
  if(q.guides)for(const b of h.hand)s+=stroke([HFR.HF_PIN,b.screen[0]],'#062940',2,-1)+stroke([HFR.HF_PIN,b.screen[0]],'#31ddd9',1,-1);
  for(const a of h.hand.slice().sort((x,y)=>x.i===hfDigit?1:y.i===hfDigit?-1:0)){
   const active=a.i===hfDigit,clr=active?'#ffad38':'#4ee5db';
   if(!q.guides&&!active)continue;
   s+=stroke(a.screen,'#102941',active?4:2.1,a.i)+stroke(a.screen,clr,active?2:1.12,a.i);
   for(const [j,p] of a.screen.entries()){
    s+='<circle cx="'+p[0]+'" cy="'+p[1]+'" r="'+(active?2.8:1.84)+'" fill="'+(j===0||active&&j-1===hfPickedJoint?clr:'white')+'" stroke="#051e37" stroke-width="1.12"'+tag(a.i)+'/>'
   }
  }
  if(q.pin)s+='<g transform="translate('+xy(pt)+')" pointer-events="none"><path d="M-17 0H17M0-9V9" stroke="#172943" stroke-width="2.6"/><path d="M-17 0H17M0-9V9" stroke="#ffb940" stroke-width="1"/><circle r="4.3" fill="#ff9519" stroke="#132043" stroke-width="1.5"/><circle r="1.9" fill="#fff"/></g>';
 }
 return s+'</g></svg>'
}
function hfRedraw(){const o=$('hf-svg');if(o&&hfEditorOn())o.innerHTML=hfHandPicture(hfWorking())}