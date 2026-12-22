'use strict';
const {createCanvas,Path2D}=require('@napi-rs/canvas');
module.exports=function render(items,cols,opts={}){
 const width=opts.width||210,height=opts.height||140,scale=opts.scale||1,pad=opts.pad||0,ss=opts.ss||2;
 const rows=Math.ceil(items.length/cols),W=Math.round(width*cols*scale),H=Math.round(height*rows*scale);
 const full=createCanvas(W*ss,H*ss),g=full.getContext('2d');
 g.scale(ss*scale,ss*scale);g.fillStyle='#F9F9F8';g.fillRect(0,0,width*cols,height*rows);
 for(const [i,t] of items.entries()){
  const x=i%cols*width,y=Math.floor(i/cols)*height;
  g.save();g.translate(x,y);g.beginPath();g.rect(0,0,width-1,height-1);g.clip();
  g.fillStyle='#FFFFFF';g.fillRect(0,0,width,height);
  if(t.label){g.fillStyle='#373445';g.font='12px Arial';g.fillText(t.label,5,14)}
  if(t.floor!=null){g.strokeStyle='#E96772';g.lineWidth=.85;g.beginPath();g.moveTo(0,t.floor);g.lineTo(width,t.floor);g.stroke()}
  g.translate(t.x??width/2-120,t.y??height/2-120+pad);
  for(const z of t.layers)for(const p of z.paths){
   const path=new Path2D(p.d);
   g.globalAlpha=p.opacity??1;
   if(p.fill&&p.fill!=='none'){g.fillStyle=p.fill;g.fill(path,p.rule==='EVENODD'?'evenodd':'nonzero')}
   if(p.stroke&&p.stroke!=='none'&&p.w){g.lineCap=p.cap==='NONE'?'butt':'round';g.lineJoin=p.join==='MITER'?'miter':'round';g.strokeStyle=p.stroke;g.lineWidth=p.w;g.stroke(path)}
  }
  g.restore()
 }
 const small=createCanvas(W,H),q=small.getContext('2d');
 q.imageSmoothingQuality='high';q.drawImage(full,0,0,W,H);
 const png=small.toDataURL('image/png');
 console.log(png.length<450000?png:small.toDataURL('image/jpeg',.94));
}
