'use strict';
const sharp=require('sharp');
const {Resvg}=require('@resvg/resvg-js');
// Печать по одной ячейке. Фильтр сводит непрозрачный белый лист без
// ступенек на кистях и без просвета между заливкой и обводкой.
async function raster(svg,w,h,ss=4){
 const render=new Resvg(svg,{fitTo:{mode:'zoom',value:ss},font:{loadSystemFonts:false}}).render();
 if(render.width!==w*ss||render.height!==h*ss)throw Error('Размер ячейки SVG изменился');
 const raw={width:render.width,height:render.height,channels:4};
 return sharp(render.pixels,{raw}).resize(w,h,{kernel:'lanczos3'}).png({compressionLevel:9}).toBuffer();
}
async function compose(images,cols,w,h){
 const create={width:w*cols,height:h*Math.ceil(images.length/cols),channels:4,background:'#fff'};
 return sharp({create}).composite(images.map((input,i)=>({input,left:i%cols*w,top:Math.floor(i/cols)*h})))
   .png({compressionLevel:9}).toBuffer();
}
module.exports={raster,compose};
