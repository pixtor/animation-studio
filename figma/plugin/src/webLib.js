'use strict';
const TITLE='Эмиль · Сборка костюма';
function check(ok,msg){if(!ok)throw new Error(msg)}
function feedback(note){figma.ui.postMessage({type:'note',note})}
async function node(id){return figma.getNodeByIdAsync(id)}
function r(n){return Math.round(n*1000)/1000}
function basic(n){return n?[n.id,n.name,n.type,r(n.width||0),r(n.height||0),n.children?n.children.length:0]:null}
async function shot(files,n,name,w){if(n)files.push({name:name+'.png',bytes:await n.exportAsync({format:'PNG',constraint:{type:'WIDTH',value:w},useAbsoluteBounds:true})})}
const ids={poses:'23:105965',walk:'61:3383542',head:'60:928500',hand:'57:1030587',right:'60:1852991',left:'60:1861346',shoes:'16:209',actions:'31:151921',sport:'30:59583',press:'61:3861375',curl:'60:536708',mug:'61:3953561',toast:'61:3953562',face:'16:1146',gaze:'16:1149',biceps:'60:533826',lift:'60:380892',anim:'60:542071',pants:'29:34429'};
async function prepare(){
 const p=await node('0:1');check(p&&p.type==='PAGE'&&p.id==='0:1'&&p.name.split(' · ')[0]==='Эмиль','Нужен файл Эмиля');await p.loadAsync();figma.skipInvisibleInstanceChildren=false;
}