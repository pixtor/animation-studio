const SID={arm:'23:93366',left:'60:1861346',right:'60:1852991',leg:'23:95848',torso:'23:92082',poses:'23:105965',shoes:'16:209',watch:'23:91758',hands:'57:1030587',head:'60:928500'};
function child(n,name){return n.children.find(z=>z.name===name)}
function rootOf(n){while(n&&n.parent&&n.parent.type!=='PAGE')n=n.parent;return n}
function boxOf(n){return [n.x,n.y,n.width,n.height].map(r)}
function comp(n){return n.type==='INSTANCE'?n.variantProperties:null}
function desc(n,d=0){const t={n:n.name,id:n.id,t:n.type,m:n.relativeTransform,b:boxOf(n),z:n.itemReverseZIndex,vis:n.visible,crop:n.clipsContent,ex:n.isExposedInstance,mask:n.isMask,pr:comp(n),data:n.getPluginDataKeys().map(k=>[k,n.getPluginData(k).slice(0,200)])};if(n.type==='INSTANCE'){t.refs=n.componentPropertyReferences;t.ov=n.overrides;t.ex=n.isExposedInstance}
if(n.children&&d>0)t.c=n.children.map(z=>desc(z,d-1));return t}
function vrec(n){const z=desc(n);delete z.data;if(n.type==='VECTOR'){z.v=n.vectorPaths;z.f=n.fills;z.s=n.strokes;z.weight=n.strokeWeight;z.cap=n.strokeCap;z.join=n.strokeJoin;z.align=n.strokeAlign;z.opacity=n.opacity;z.net=n.vectorNetwork.vertices.map(v=>[v.x,v.y])}else if(n.type!=='INSTANCE'&&n.children)z.c=n.children.map(vrec); return z}
async function getids(map){const res={};for(const k of Object.keys(map))res[k]=await node(map[k]);return res}
async function skPage(){await prepare();const pg=await node("0:1");check(pg&&pg.name.split(' · ')[0]==='Эмиль'&&await node(SID.left)&&await node(SID.leg),'Сверьте макет Эмиля');return pg}
async function getAssembly(){const z=await getids(SID);const a=z.poses.children[0]; const top=await child(a,'Верх').getMainComponentAsync(),pants=await child(a,'Брюки').getMainComponentAsync(),belt=await child(pants,'Пояс брюк').getMainComponentAsync();return Object.assign(z,{top:top.parent,bottom:pants.parent,belt:belt.parent})}
function props(n){return n.type==='COMPONENT_SET'?n.componentPropertyDefinitions:n.type==='INSTANCE'?n.componentProperties:{}}
function shortRec(n){return [n.id,n.name,n.type,n.visible,n.x,n.y,n.width,n.height]}
async function selfInfo(n){ const src=await n.getMainComponentAsync();return [n.id,n.name,n.visible,src&&src.id,src&&src.parent.id,n.isExposedInstance,n.overrides.length] }
async function partList(n){const a=[];for(const z of n.children||[]){if(z.type==='INSTANCE')a.push(await selfInfo(z));else if(z.children)a.push(...await partList(z))}return a}
function skError(e){return String(e)+' '+String(e.stack||'').slice(0,420)}
function alist(n,name){return n.children.filter(z=>name.test(z.name))}
function skProgress(n){feedback(n)}
function relMatrix(a,b){return [[a[0][0]*b[0][0]+a[0][1]*b[1][0],a[0][0]*b[0][1]+a[0][1]*b[1][1],a[0][0]*b[0][2]+a[0][1]*b[1][2]+a[0][2]],[a[1][0]*b[0][0]+a[1][1]*b[1][0],a[1][0]*b[0][1]+a[1][1]*b[1][1],a[1][0]*b[0][2]+a[1][1]*b[1][2]+a[1][2]]]}
function offset(x,y){return [[1,0,x],[0,1,y]]}
function proj(m,p){return [m[0][0]*p[0]+m[0][1]*p[1]+m[0][2],m[1][0]*p[0]+m[1][1]*p[1]+m[1][2]]}
function wrapInv(m){const d=m[0][0]*m[1][1]-m[0][1]*m[1][0],a=m[1][1]/d,b=-m[0][1]/d,c=-m[1][0]/d,e=m[0][0]/d;return [[a,b,-a*m[0][2]-b*m[1][2]],[c,e,-c*m[0][2]-e*m[1][2]]]}
function toParent(parent,n){let m=n.relativeTransform;for(let p=n.parent;p&&p!==parent&&p.type!=='PAGE';p=p.parent){if(p.type!=='GROUP'&&p.type!=='BOOLEAN_OPERATION')m=relMatrix(p.relativeTransform,m)}return m}
function inSpace(parent,n,p){return proj(toParent(parent,n),p)}
function dist2(a,b){return Math.hypot(a[0]-b[0],a[1]-b[1])}