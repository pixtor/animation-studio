function hfSaveDraft(q){
 const t=q&&HFR.hfClean(q);hfDraft=t;
 send({type:'fingers',k:S.kind==='free'?segment:undefined,q:t})
}
function hfPairMove(k,level=0,show=false){
 send({type:'pair',which:k==='none'?null:k,value:level,show})
}
function hfInput(el,save){
 const key=el.dataset.hf.slice(3);
 if(el.value===''||!Number.isFinite(+el.value))return;
 const value=HFR.clamp2(+el.value,+el.min,+el.max);
 const set=(k,n)=>{const a=$('range-hf-'+k),b=$('num-hf-'+k);if(a&&b){a.value=n;b.value=n}};
 set(key,value);
 if(key==='level'){
   if(save)hfPairMove(S.p.pair.kind,value,S.p.pair.show);
   else queue({type:'pair',which:S.p.pair.kind,value,show:S.p.pair.show});
   return
 }
 const q=hfWorking();if(!q)return;
 if(key==='all'){q.b=q.b.map(()=>value);set('bend',value)}
 else if(key==='spread')q.s=value;
 else if(key==='wing')q.a[hfDigit]=value;
 else if(key==='bend'){q.b[hfDigit]=value;set('all',hfAverage(q))}
 else if(/^joint[0-2]$/.test(key)){hfPickedJoint=Number(key.slice(-1));q.j[hfDigit][hfPickedJoint]=value}
 hfDraft=q;hfRedraw();
 if(save)hfSaveDraft(q)
}
function hfFormChange(el,key,ck,value,checked){
 if((key||ck||'').startsWith('hf-pick-')){haEditChoice(key||ck,value,checked);return}
 const q=hfWorking(),code=(key||ck).slice(3);
 if(code==='show'){hfPairMove(S.p.pair.kind,S.p.pair.level,checked);return}
 if(!q)return;
 let t=q;
 if(code==='guides'||code==='pin'||code==='flat')t[code]=checked;
 else if(code==='prop'){
   if(+value)t=HFR.hfHeldChoice(+value,q.v,q.side,q);
   else{t.prop=0}
 }else if(code==='view')t.v=+value;
 else if(code==='form'){
  t=HFR.hfBasePose(value,q.v,q.side);t.guides=q.guides;t.pin=q.pin;t.prop=q.prop
 }
 hfSaveDraft(t)
}
function hfAction(action,arg,i){
 const q=hfWorking();
 if(action==='hfPickSide'){haPick().side=i?'Левая':'Правая';view(false);return}
 if(action==='hfPickMotion'){tab='pose';send({type:action,idx:i},true);return}
 if(action==='hfPickCopy'||action==='hfPickShow'){tab='pose';send({type:action,q:{...haPick()}},true);return}
 if(action==='hfEdit'){hfEdit=true;hfDraft=null;hfDigit=hfCurrent().q.prop===5?4:0;hfFoldMode=false;view(true);return}
 if(action==='hfBack'){hfEdit=false;hfDraft=null;view(true);return}
 if(action==='hfCopy'){tab='pose';send({type:'hfCopy',side:arg},true);return}
 if(action==='hfPair'){const a=S.p.pair;segment='body';hfPairMove(arg,a?a.level:0,a&&a.show);return}
 if(action==='hfWidth'){const a=S.p.pair;send({type:'pair',which:a.kind,value:a.level,show:a.show,gap:i});return}
 if(action==='hfLevel'){hfPairMove(S.p.pair.kind,i,S.p.pair.show);return}
 if(action==='hfBuild'){send({type:'fingerBuild',opts:{...opts,way:opts.way==='one'?'once':opts.way}},true);return}
 if(action==='hfSaveBody'){idx=S.keys.length;send({type:'save'});return}
 if(['hfRecall','hfReplace','hfSave','hfDrop','hfUp','hfDown'].includes(action)){
  const act={hfRecall:'restore',hfReplace:'replace',hfSave:'save',hfDrop:'drop',hfUp:'shift',hfDown:'shift'}[action];
  const dir=action==='hfUp'?-1:1;
  const index=action==='hfReplace'?hfKeyIndex:action==='hfSave'?S.marks.length:i;
  hfKeyIndex=act==='drop'?-1:act==='shift'?index+dir:index;
  send({type:'fingerKey',action:act,idx:index,dir});return
 }
 if(action==='hfArm'){send({type:'hfArm',k:segment,prop:q.prop},true);return}
 if(action==='hfFix'){
    const c=S.p[segment];send({type:'pin',k:segment,on:!(c.pin&&c.anchor===2),a:2});return
 }
 if(action==='hfReset'){hfDraft=null;send({type:'fingerReset'});return}
 if(!q)return;
 if(action==='hfSide'){q.side=i===0?'Правая':'Левая';hfSaveDraft(q)}
 if(action==='hfOff')hfSaveDraft(null);
 if(action==='hfOn')hfSaveDraft(q);
 if(action==='hfZoom'){hfClosed=!hfClosed;view(false)}
 if(action==='hfFit'){hfSaveDraft(HFR.hfHeldChoice(q.prop,q.v,q.side,q))}
 if(action==='hfFold'){hfFoldMode=!hfFoldMode;view(false)}
 if(action==='hfDigit'){hfDigit=i;hfPickedJoint=null;view(false)}
 if(action==='hfZero'){
  const base=q.prop?HFR.hfHeldChoice(q.prop,q.v,q.side):HFR.hfBasePose(q.p,q.v,q.side);
  q.b[hfDigit]=base.b[hfDigit];q.a[hfDigit]=base.a[hfDigit];q.j[hfDigit]=[0,0,0];hfSaveDraft(q)
 }
}
function hfPointer(e){
 const el=e.target;
 if(el.dataset.hf&&el.type==='range'){
  range=el.dataset.hf;
  return true
 }
 if(!el.dataset.digit||!hfEditorOn())return false;
 e.preventDefault();hfDigit=Number(el.dataset.digit);hfPickedJoint=null;
 const q=hfWorking();hfEditingDrag={idx:hfDigit,step:e.clientY,val:q.b[hfDigit],pid:e.pointerId,moved:false};
 root.setPointerCapture(e.pointerId);view(false);return true
}
function hfMove(e){
 const d=hfEditingDrag;if(!d||e.pointerId!==d.pid)return false;
 const shift=d.step-e.clientY;if(Math.abs(shift)<2&&!d.moved)return true;
 d.moved=true;
 const inp=$('range-hf-bend');
 if(inp){inp.value=HFR.clamp2(d.val+shift,0,100);hfInput(inp,false)}
 return true
}
function hfFinish(e){
 const d=hfEditingDrag;
 if(d&&d.pid===e.pointerId){
   hfEditingDrag=null;
   const q=hfDraft;
   if(d.moved&&e.type!=='pointercancel'&&q)hfSaveDraft(q);else{hfDraft=null;view(false)}
   return true
 }
 if(range&&String(range).startsWith('hf-')){
  const key=range,o=$('range-'+key);range=null;
  if(frameId){clearTimeout(frameId);frameId=0;batch=null}
  if(o&&e.type!=='pointercancel'){o.dataset.flushed=o.value;hfInput(o,true)}else{hfDraft=null;view(false)}
  return true
 }
 return false
}