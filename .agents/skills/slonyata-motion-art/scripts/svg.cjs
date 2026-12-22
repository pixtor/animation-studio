'use strict';
// Конвертер команд рисования проекта в редактируемые примитивы SVG.
// Координаты кривых остаются в системе соответствующей детали.
const {Path2D}=require('@napi-rs/canvas');
const n=v=>{
  if(!Number.isFinite(v))throw Error('Некорректная координата SVG');
  return Math.round(v*100000)/100000;
};
const list=row=>row.map(n).join(' ');
const d=path=>(typeof path==='string'?path:path.toSVGString())
  .replace(/-?\d+\.\d+(?:e[+-]?\d+)?/gi,v=>String(n(+v)))
  .replace(/\s+/g,' ').trim();
const paint=(key,v)=>{
  if(!v)return key+'="none"';
  const rgba=typeof v==='string'&&v.match(/^rgba\((\d+),(\d+),(\d+),([.\d]+)\)$/);
  if(rgba)return key+'="rgb('+rgba.slice(1,4).join(',')+')" '+key+'-opacity="'+n(+rgba[4])+'"';
  return key+'="'+v+'"';
};
class SvgPen{
  constructor(prefix){
    this.prefix=prefix;this.count=0;this.layers=new Map();
    this.defs=[];this.items=[];this.stack=[];
    this.matrix=[1,0,0,1,0,0];this.clips=[];
    this.lineCap='round';this.lineJoin='round';this.lineWidth=1;
    this.fillStyle=this.strokeStyle='#000';this.globalAlpha=1;
    this.skip=new WeakSet();
  }
  save(){
    const {matrix,clips,fillStyle,strokeStyle,lineWidth,lineJoin,lineCap,globalAlpha}=this;
    this.stack.push({matrix,clips,fillStyle,strokeStyle,lineWidth,lineJoin,lineCap,globalAlpha});
  }
  restore(){
    if(!this.stack.length)throw Error('Лишний restore');
    Object.assign(this,this.stack.pop());
  }
  translate(x,y){
    const [a,b,c,d,e,f]=this.matrix;
    this.matrix=[a,b,c,d,e+a*x+c*y,f+b*x+d*y];
  }
  rotate(t){
    const [a,b,c,d,e,f]=this.matrix,k=Math.cos(t),l=Math.sin(t);
    this.matrix=[a*k+c*l,b*k+d*l,c*k-a*l,d*k-b*l,e,f];
  }
  scale(x,y){
    const [a,b,c,d,e,f]=this.matrix;
    this.matrix=[a*x,b*x,c*y,d*y,e,f];
  }
  transformAttr(){return ' transform="matrix('+list(this.matrix)+')"'}
  beginPath(){this.path=new Path2D()}
  moveTo(...p){this.path.moveTo(...p)}
  lineTo(...p){this.path.lineTo(...p)}
  ellipse(...p){this.path.ellipse(...p)}
  closePath(){this.path.closePath()}
  fillRect(...p){const path=new Path2D();path.rect(...p);this.fill(path)}
  clip(path=this.path){
    const clip={path,data:d(path),transform:this.transformAttr()};
    this.clips=[...this.clips,clip];
  }
  createLinearGradient(x,y,u,v){
    const id=this.prefix+'-light-'+(++this.count),stops=[];
    const attrs=' gradientUnits="userSpaceOnUse" x1="'+n(x)+'" y1="'+n(y)+'" x2="'+n(u)+'" y2="'+n(v)+'"';
    this.defs.push({toString:()=>'<linearGradient id="'+id+'"'+attrs+'>'+stops.join('')+'</linearGradient>'});
    return {
      addColorStop:(offset,color)=>stops.push('<stop offset="'+n(offset)+'" stop-color="'+color+'"/>'),
      toString:()=>'url(#'+id+')'
    };
  }
  add(path,stroke){
    if(this.skip.has(path))return;
    if(this.globalAlpha<=0)return;
    const transform=this.transformAttr();
    const last=this.items.at(-1),data=d(path);
    const line=stroke?' '+paint('stroke',this.strokeStyle)+' stroke-width="'+n(this.lineWidth)+
      '" stroke-linecap="'+this.lineCap+'" stroke-linejoin="'+this.lineJoin+'"':'';
    if(stroke&&last?.path===path&&last.data===data&&!last.line&&last.transform===transform&&last.clips===this.clips&&last.alpha===1){
      last.line=line;return;
    }
    const fill=paint('fill',stroke?null:this.fillStyle);
    this.items.push({path,data,fill,line,transform,alpha:this.globalAlpha,clips:this.clips});
  }
  fill(path=this.path){this.add(path,false)}
  stroke(path=this.path){this.add(path,true)}
  group(name,fn){
    const copy=(this.layers.get(name)||0)+1;
    this.layers.set(name,copy);
    this.items.push('<g id="'+this.prefix+'-'+name+(copy>1?'-'+copy:'')+'">');
    fn();this.items.push('</g>');
  }
  finish(){
    if(this.stack.length)throw Error('Незакрытая группа');
    const art=this.items.map(item=>{
      if(typeof item==='string')return item;
      const {data,fill,line,transform,alpha,clips}=item;
      const opacity=alpha<1?' opacity="'+n(alpha)+'"':'';
      let part='<path '+fill+line+transform+opacity+' d="'+data+'"/>';
      for(const clip of clips){
        if(!clip.id){
          clip.id=this.prefix+'-clip-'+(++this.count);
          this.defs.push('<clipPath id="'+clip.id+'" clipPathUnits="userSpaceOnUse"><path'+clip.transform+
            ' d="'+clip.data+'"/></clipPath>');
        }
        part='<g clip-path="url(#'+clip.id+')">'+part+'</g>';
      }
      return part;
    }).join('\n');
    return {defs:this.defs.join('\n'),art,id:this.prefix};
  }
}
function svg(frames,w,h,cols=1){
  const W=w*cols,H=h*Math.ceil(frames.length/cols);
  const defs=frames.map(f=>f.defs).join('\n');
  const body=frames.map(({art,id},i)=>'<g id="'+id+'" transform="translate('+i%cols*w+' '+
    Math.floor(i/cols)*h+')">\n'+art+'\n</g>').join('\n');
  return '<svg xmlns="http://www.w3.org/2000/svg" width="'+W+'" height="'+H+'" viewBox="0 0 '+W+' '+H+'">\n'+
    '<defs>\n'+defs+'\n</defs>\n<rect id="paper" width="'+W+'" height="'+H+'" fill="#fff"/>\n'+body+'\n</svg>\n';
}
module.exports={SvgPen,Path2D,svg};
