const TAU=Math.PI*2,DEG=Math.PI/180;
function add2(a,b){return [a[0]+b[0],a[1]+b[1]]}
function sub2(a,b){return [a[0]-b[0],a[1]-b[1]]}
function mul2(a,k){return [a[0]*k,a[1]*k]}
function dp(a,b){return a[0]*b[0]+a[1]*b[1]}
function vlen(a){return Math.sqrt(dp(a,a))}
function unit(a){const l=vlen(a);return l>1e-8?mul2(a,1/l):[0,0]}
function toUnit(a,b){return unit(sub2(b,a))}
function left2(v){return [-v[1],v[0]]}
function rot2(v,angle){const c=Math.cos(angle*DEG),s=Math.sin(angle*DEG);return [c*v[0]-s*v[1],s*v[0]+c*v[1]]}
function ang(v){return Math.atan2(v[1],v[0])/DEG}
function clamp2(x,a=0,b=1){return Math.max(a,Math.min(x,b))}
function mix1(a,b,t){return a+(b-a)*t}
function mix2(a,b,t){return [mix1(a[0],b[0],t),mix1(a[1],b[1],t)]}
function cross2(a,b){return a[0]*b[1]-a[1]*b[0]}
function pointM(a,b,z){return add2(a,mul2(b,z))}
function near2(a,b,t=1e-5){return Math.abs(a[0]-b[0])<t&&Math.abs(a[1]-b[1])<t}
function round2(a){return a.map(r)}
function spinM(p,a,target=null){const c=Math.cos(a*DEG),s=Math.sin(a*DEG),q=target||p;return [[c,-s,q[0]-c*p[0]+s*p[1]],[s,c,q[1]-s*p[0]-c*p[1]]]}
function normalizeDeg(a){return ((a+540)%360+360)%360-180}
function keepAngle(a,b,w){return a+normalizeDeg(b-a)*w}
function jointGuide(n,rx=/^Суставы (руки|ноги)$/){const t=n.children.find(z=>rx.test(z.name)),v=t&&child(t,'Оси');check(v,'Нет осей '+n.id);return v.vectorNetwork.vertices.map(p=>inSpace(n,v,[p.x,p.y]))}
function centroid2(a,b){return mul2(add2(a,b),.5)}
function skPivot(p,name,at,w,h=w){return skRect(p,name,at[0]-w/2,at[1]-h/2,w,h)}
function setPolar(n,pos,degrees){n.relativeTransform=spinM([n.width/2,n.height/2],degrees,pos);return n}
function rotateSelf(n,degrees){const p=proj(n.relativeTransform,[n.width/2,n.height/2]);return setPolar(n,p,degrees)}
function jointMark(n,label,loc){skSetMeta(n,'joint',{name:label,p:round2(loc)});return n}
function mkDir(a,b){const u=toUnit(a,b);return [u,left2(u)]}