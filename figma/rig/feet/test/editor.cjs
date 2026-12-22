'use strict';
// node --import tsx test/editor.cjs
// Test the editor callbacks and the project codec without writing a project to disk.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {transformSync}=require('esbuild');
const src=path.resolve(__dirname,'../../../../src');
const model=require(path.join(src,'core/model.ts'));
const {validate}=require(path.join(src,'core/validation.ts'));
const P=require(path.join(src,'rig/places.ts'));
const R=require(path.join(src,'rig/index.ts'));
const roundTrip=doc=>validate(JSON.parse(JSON.stringify(doc)));
function editor(){
 // The callbacks aren't public. Compile just the component and the point math,
 // supplying an isolated state cell and the props of the actual input.
 const source=fs.readFileSync(path.join(src,'rig/Anchors.tsx'),'utf8');
 function section(a,b){
  const at=source.indexOf(a),end=source.indexOf(b,at);
  assert(at>=0&&end>at);
  return source.slice(at,end)
 }
 const code=[
  section('const kinds=','const verbs='),
  section('function shift(','function editSpot('),
  section('function relative(','function dragSpot('),
  section('function adjustType(','export function Anchors('),
  'return {relative,shift,adjustType,SpotLabel}'
 ].join('\n');
 const js=transformSync(code,{loader:'tsx',jsxFactory:'input'}).code;
 let value=null;
 return Function('input','useState','clamp',js)((type,props)=>props,()=>[value,v=>{value=v}],model.clamp)
}
function testEdit(){
 const {relative,adjustType,SpotLabel}=editor();
 const doc=model.project('Названия и опоры','9:16');
 const f=doc.scenes[0].frames[0],source='vlad-door';
 f.bg=model.makeBackground(source);f.bg.anchors=structuredClone(P.places[source].points);
 let p=f.bg.anchors.find(x=>x.type==='grip');
 const index=f.bg.anchors.indexOf(p);
 assert(p);assert(p.feet);
 let saves=0;
 function save(){
  f.bg.anchors[index]=p;
  const z=roundTrip(doc).scenes[0].frames[0].bg.anchors[index];
  assert(z.label.trim());assert.deepEqual(z,JSON.parse(JSON.stringify(p)));
  if(p.feet)assert.equal(z.floor,z.feet[1]);
  saves++
 }
 const invalid=structuredClone(doc);
 invalid.scenes[0].frames[0].bg.anchors[index].label='';
 assert.throws(()=>roundTrip(invalid));
 const field=()=>SpotLabel({point:p,change:label=>{p={...p,label};save()}});
 const previous=p.label;
 const text=value=>{field().onChange({currentTarget:{value}});save();assert.equal(field().value,value)};
 const blur=()=>{field().onBlur({currentTarget:{value:field().value}});save()};
 text('');assert.equal(p.label,previous);
 text('   ');assert.equal(p.label,previous);
 text('Новая точка ');blur();assert.equal(p.label,'Новая точка');
 text('');blur();assert.equal(p.label,'Опора руки');
 for(const [part,xy]of [['floor',[.31,.84]],['feet',[.22,.91]],['point',[.58,.7]],['point',[.41,.33]]]){
  p=relative(part,p,xy);save()
 }
 for(const type of ['stand','seat','bar','grip']){p=adjustType(p,type);save()}
 console.log('Valid autosaves after text, blur and drag:',saves)
}
function testFrames(){
 const names=R.characters.map(x=>x.id).concat('emil-r','timur-r');
 let n=0;
 for(const [source,location]of Object.entries(P.places)){
  if(!location.usable)continue;
  const desc=model.byLocation.get(source),format=desc.width>desc.height?'16:9':'9:16';
  const doc=model.project('Проверка опор',format);
  doc.scenes[0].frames=location.points.map(point=>{
   const bg=P.focusPoint({...model.makeBackground(source),anchors:location.points},format,point);
   const layers=names.map(name=>{
    const resort=name.endsWith('-r'),id=resort?name.slice(0,-2):name;
    const pose=R.neutral(id,point.view);if(resort)pose.outfit='resort';
    const a=P.snap(model.castActor(format,id,pose),point,bg,format);
    assert(P.dock.safeParse(a.dock).success);
    return a
   });
   return model.frame(bg,layers)
  });
  const result=roundTrip(doc);
  for(const [i,frame]of result.scenes[0].frames.entries()){
   const before=doc.scenes[0].frames[i];
   const restored=P.placeActors(frame,format);
   for(const [j,l]of restored.entries()){
    const a=before.layers[j];
    assert.deepEqual(l.dock,a.dock);
    assert.equal(l.rig.outfit,a.rig.outfit);
    assert.equal(l.x,a.x);assert.equal(l.y,a.y);assert.equal(l.scale,a.scale);
    n++
   }
  }
 }
 console.log('Saved and restored anchor bindings:',n);
}
testEdit();
testFrames();
