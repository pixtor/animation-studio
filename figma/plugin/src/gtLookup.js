const skColors={paper:'#FFFFFF',ink:'#1A2541',body:'#26395B',slate:'#526887',line:'#DFE7F1',tint:'#F2F6FB',ice:'#E8F5F5',nav:'#007F86',orange:'#FF7F12',sand:'#FFF4E7',sep:'#B6CBD9',night:'#132043',mint:'#B1E2DD',green:'#218367',blue:'#3C68B2'};
function skPaint(col){const h=(skColors[col]||col).replace('#','');return [{type:'SOLID',color:{r:parseInt(h.slice(0,2),16)/255,g:parseInt(h.slice(2,4),16)/255,b:parseInt(h.slice(4),16)/255}}]}
function skRect(p,name,x,y,w,h,col=null,clip=false){const n=figma.createFrame();p.appendChild(n);n.name=name;n.clipsContent=clip;n.fills=col?skPaint(col):[];n.resizeWithoutConstraints(w,h);n.x=x;n.y=y;return n}
function skBox(p,name,x,y,w,h,col,rad=0){const n=figma.createRectangle();p.appendChild(n);n.name=name;n.fills=skPaint(col);n.resize(w,h);n.x=x;n.y=y;if(rad)n.cornerRadius=rad;return n}
function skMark(n,key){n.setPluginData('skel26',key);return n}
function skFind(root,key){
 const get=(p,id)=>p&&p.children.find(a=>a.getPluginData('skel26')===id);
 const known=gtSource(root,key);if(known)return known;
 const direct=get(root,key);if(direct)return direct;
 if(root.type==='PAGE'){
   if(key==='edit-room')return get(get(root,'sk-room'),key);
   if(['partShelf','spineRack','control-sources','sk-poses','rope-grid'].includes(key))return get(get(root,'rig-assets'),key)
 }
 if(root.type==='SECTION'&&skId(root)==='sk-room'&&key==='rope-handles')return get(get(root.parent,'anim-room'),key)||get(get(root.parent,'rig-assets'),key);
 return undefined
}
function skSection(page,key,name,x,y,w,h,fill='#F7F9FC'){let sc=skFind(page,key);if(!sc){sc=skMark(figma.createSection(),key);page.appendChild(sc);sc.name=name;sc.resizeWithoutConstraints(w,h);sc.x=x;sc.y=y;sc.fills=skPaint(fill)}return sc}
const skFont={base:{family:'Inter',style:'Regular'},bold:{family:'Inter',style:'Semi Bold'},heavy:{family:'Inter',style:'Bold'},medium:{family:'Inter',style:'Medium'}};
async function skFonts(){for(const k of Object.keys(skFont))await figma.loadFontAsync(skFont[k])}
function skText(p,t,x,y,size=23,weight='base',col='body',align='left',width=0){
 const n=figma.createText();p.appendChild(n);n.fontName=skFont[weight];n.fontSize=size;n.lineHeight={unit:'PERCENT',value:129};n.textAutoResize='WIDTH_AND_HEIGHT';n.fills=skPaint(col);n.characters=t;n.name=t.split('\n')[0].slice(0,60);if(width>0){n.textAutoResize='HEIGHT';n.resize(width,n.height)}n.textAlignHorizontal=align.toUpperCase();n.x=x-(align==='center'?n.width*.5:align==='right'?n.width:0);n.y=y;return n
}
function skLink(p,t,id,x,y,size=21,align='left',col='nav'){const n=skText(p,t,x,y,size,'bold',col,align);n.hyperlink={type:'NODE',value:id};n.textDecoration='UNDERLINE';return n}
function skHead(p,title,extra='',size=36){skBox(p,'Акцент',40,36,8,46,'orange');skText(p,title,64,34,size,'bold','ink');if(extra)skText(p,extra,p.width-42,42,21,'base','slate','right');skBox(p,'Линия',40,110,p.width-80,2,'line')}
function skNotice(p,message,x,y,w){return skText(p,message,x,y,23,'base','slate','left',w)}
function skComp(p,name,x,y,w,h){const m=figma.createComponent();p.appendChild(m);m.name=name;m.resizeWithoutConstraints(w,h);m.x=x;m.y=y;m.clipsContent=false;m.fills=[];return m}
function skClone(p,n,matrix=null){const a=n.clone();p.appendChild(a);a.relativeTransform=matrix||n.relativeTransform;return a}
function skAt(p,main,name,x,y,s=1,angle=0,u=0,v=0){const n=main.createInstance();p.appendChild(n);n.name=name;if(s!==1)n.rescale(s);const k=angle*Math.PI/180,c=Math.cos(k),a=Math.sin(k);n.relativeTransform=[[c,-a,x-s*(u*c-v*a)],[a,c,y-s*(u*a+v*c)]];return n}
function skPlace(p,n,x,y){p.appendChild(n);n.x=x;n.y=y;return n}
function refMap(n){return Object.fromEntries(n.children.map(a=>[a.name,a]))}
function skPages(page){const free=page.children.filter(n=>n.visible&&n.getPluginData('skel26')==='');return free.map(n=>[n.name,boxOf(n)])}
function skSpace(p,x,y,w,h){const clash=p.children.filter(z=>{if(!z.visible||z.getPluginData('skel26'))return false;return z.x+z.width>x&&z.x<x+w&&z.y+z.height>y&&z.y<y+h});check(!clash.length,'Участок занят '+clash.map(a=>a.name))}
function skDateTag(){return 'Сборка 01 · Эмиль'}
function skSetMeta(n,k,v){n.setPluginData('skel26-'+k,JSON.stringify(v))}
function skGetMeta(n,k){const v=n.getPluginData('skel26-'+k);return v?JSON.parse(v):null}