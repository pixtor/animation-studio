import {gunzipSync} from 'fflate'
import {setLibrary} from './vector'
import type {Frame,Media,Project} from '../core/model'
import {byLocation} from '../core/model'

declare global {
 interface Window {__STUDIO_ASSETS__?:Record<string,string>;__STUDIO_PORTABLE__?:boolean}
}
export function localFile(path:string){
 return window.__STUDIO_ASSETS__?.[path]??new URL('./'+path,document.baseURI).href
}
export function sceneUrl(id:string,thumb=false){
 return byLocation.has(id)?localFile('scenes/'+id+(thumb?'.thumb':'')+'.webp'):''
}
export async function initArt(){
 const response=await fetch(localFile('actors/emil.v1.bin'))
 if(!response.ok)throw Error('Не удалось загрузить библиотеку Эмиля')
 let bytes=new Uint8Array(await response.arrayBuffer())
 if(bytes[0]===31&&bytes[1]===139){
  if(typeof DecompressionStream!=='undefined'){
   const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
   bytes=new Uint8Array(await new Response(stream).arrayBuffer())
  }else bytes=new Uint8Array(gunzipSync(bytes))
 }
 setLibrary(JSON.parse(new TextDecoder().decode(bytes)))
}

const cache=new Map<string,HTMLImageElement>()
const pending=new Map<string,Promise<HTMLImageElement>>()
let version=0
const listeners=new Set<()=>void>()
export const artVersion=()=>version
export function onArt(listener:()=>void){listeners.add(listener);return ()=>{listeners.delete(listener)}}
export function peekImage(id:string){return cache.get(id)}
// Thumbnails don't cause the 55 full-sized originals to be decoded at once.
export async function loadImage(id:string,url:string):Promise<HTMLImageElement>{
 const img=cache.get(id)
 if(img){cache.delete(id);cache.set(id,img);return img}
 if(!url)throw Error('Не найден файл изображения')
 if(!pending.has(id)){
  const request=new Promise<HTMLImageElement>((ok,fail)=>{
   const pic=new Image()
   pic.onload=()=>{
    if(cache.size>=20)cache.delete(cache.keys().next().value!)
    cache.set(id,pic);version++;listeners.forEach(f=>f())
    ok(pic)
   }
   pic.onerror=()=>fail(new Error('Не удалось открыть изображение'))
   pic.src=url
  }).finally(()=>pending.delete(id))
  pending.set(id,request)
 }
 return pending.get(id)!
}
export function frameImages(f: Frame){
 const keys=new Set<string>()
 if(f.bg.source!=='solid'&&f.bg.source!=='transparent')keys.add(f.bg.source)
 for(const x of f.layers)if(x.kind==='image'&&!x.hidden)keys.add(x.source)
 return keys
}
export function ensureFrame(p:Project,f:Frame){
 return Promise.all(Array.from(frameImages(f),k=>loadImage(k,imageUrl(p.media,k))))
}
export function imageUrl(media:Record<string,Media>,k:string,small=false){
 return media[k]?.kind==='image'?media[k].data:sceneUrl(k,small)
}
export function readURL(file:Blob):Promise<string>{
 return new Promise((ok,fail)=>{
  const reader=new FileReader()
  reader.onload=()=>ok(String(reader.result))
  reader.onerror=()=>fail(new Error('Не удалось прочитать файл'))
  reader.readAsDataURL(file)
 })
}
