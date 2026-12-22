function skShadow(p,cx,cy,rx,ry,col,opacity,title='Тень'){
 const e=figma.createEllipse();p.appendChild(e);e.name=title;e.fills=skPaint(col);e.opacity=opacity;e.resize(rx*2,ry*2);e.x=cx-rx;e.y=cy-ry;return e
}
function skGround(p,g,t){
 const v=[0,1,2,1,0,1,2,1][g.meta.view]||0,dy=167,base=g.meta.limbs,level=[977.6,978,978.1][v]||978;
 const frame=skMark(skRect(p,'Тени',0,0,p.width,p.height),'shadow');
 const h=t[5],b=t[1],x=427+(g.meta.view>4?-1:1)*[0,-20,-25][v];
 skShadow(frame,x,dy+level+1,[168,169,132][v]*(1+h*.22),20+h*6,'night',.055-.028*h);
 for(const k of skFeet){const pt=base[k].points[2];const cx=pt[0]+(v===0?(k==='ll'?11:-11):(g.meta.view>4?-1:1)*(v===1?-20:-25));skShadow(frame,cx,dy+level-1,(v===0?57:82)*(1+.2*h),9+2*h,'night',.14-.125*h,'Тень под опорой')}
 p.insertChild(0,frame);return frame
}
function skGuidesFlag(q,value){return typeof q!=='undefined'&&q!==null?q:value}
function skNum(i){return ('0'+i).slice(-2)}
function skTitle(idx){return ['Анфас','Три четверти','Профиль'][idx]}