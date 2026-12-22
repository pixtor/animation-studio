import {AudioBufferSource,BufferTarget,CanvasSource,Mp4OutputFormat,Output,WebMOutputFormat,canEncodeAudio,canEncodeVideo} from 'mediabunny'
import {zipSync} from 'fflate'
import {GIFEncoder,quantize,applyPalette} from 'gifenc'
import type {Frame,Project} from './model'
import {formats,totalTicks} from './model'
import {ensureFrame} from '../art/resources'
import {drawFrame} from '../art/paint'
import {mixdown} from './audio'
import {projectFile,safeName} from './persistence'

export type ExportKind='mp4'|'webm'|'gif'|'png'|'zip'|'slon'
export interface Request {
 kind:ExportKind
 size:number
 frame:Frame
 audio:boolean
 scene:number|null
 quality:'share'|'high'
}
export type Result={file:Blob;name:string}
export function dimensions(doc:Project,height:number):[number,number]{
 const [w,h]=formats[doc.format],rate=height/1080
 return [Math.max(2,Math.round(w*rate/2)*2),Math.max(2,Math.round(h*rate/2)*2)]
}
const cancellation=()=>new DOMException('Экспорт отменён','AbortError')
const wait=(ms:number)=>new Promise<void>(ok=>setTimeout(ok,ms))
function check(signal:AbortSignal){if(signal.aborted)throw cancellation()}
function png(canvas:HTMLCanvasElement){
 return new Promise<Blob>((ok,fail)=>canvas.toBlob(f=>f?ok(f):fail(Error('Не удалось создать PNG')),'image/png'))
}
function partial(p:Project,s:number|null):Project{
 if(s===null)return p
 // Video uses just these frames. Audio keeps its original project clock.
 return {...p,sounds:[],scenes:[p.scenes[s]]}
}
function paint(canvas:HTMLCanvasElement,p:Project,f:Frame,flatten=false){
 drawFrame(canvas,f,formats[p.format])
 if(flatten&&f.bg.source==='transparent'){
  const ctx=canvas.getContext('2d')!
  ctx.save();ctx.resetTransform();ctx.globalCompositeOperation='destination-over';ctx.fillStyle='#fff'
  ctx.fillRect(0,0,canvas.width,canvas.height);ctx.restore()
 }
}

async function nativeVideo(canvas:HTMLCanvasElement,doc:Project,req:Request,signal:AbortSignal,progress:(v:number)=>void,audio?:AudioBuffer){
 const mp4=req.kind==='mp4'
 const {width,height}=canvas
 const bitrate=Math.floor((req.quality==='share'?2950000:7200000)*(width*height/(1280*720))**.78*(doc.fps/24)**.35)
 const codec=mp4?'avc':'vp9'
 const audioCodec=mp4?'aac':'opus'
 if(!await canEncodeVideo(codec,{width,height,bitrate,frameRate:doc.fps})
   ||(audio&&!await canEncodeAudio(audioCodec,{sampleRate:48000,numberOfChannels:2,bitrate:160000}))){
   return recordVideo(canvas,doc,req,signal,progress,audio)
 }
 const target=new BufferTarget()
 const output=new Output({format:mp4?new Mp4OutputFormat({fastStart:'in-memory'}):new WebMOutputFormat(),target})
 const video=new CanvasSource(canvas,{codec,bitrate,keyFrameInterval:1.5})
 output.addVideoTrack(video,{frameRate:doc.fps})
 const sound=audio?new AudioBufferSource({codec:audioCodec,bitrate:160000}):undefined
 if(sound)output.addAudioTrack(sound)
 let ticks=0,frameCount=0
 const total=totalTicks(doc)
 let audioError:unknown
 try{
  await output.start()
  const encoded=sound&&audio?sound.add(audio).then(()=>sound.close()).catch(e=>{audioError=e}):undefined
  for(const scene of doc.scenes)for(const f of scene.frames){
   check(signal)
   if(audioError)throw audioError
   await ensureFrame(doc,f)
   paint(canvas,doc,f,true)
   for(let j=0;j<f.ticks;j++){
    check(signal)
    await video.add(ticks/doc.fps,1/doc.fps)
    ticks++
   }
   progress(ticks/total)
   if(frameCount++%5===0)await wait(0)
  }
  video.close()
  await encoded
  if(audioError)throw audioError
  check(signal)
  await output.finalize()
  return new Blob([target.buffer!],{type:mp4?'video/mp4':'video/webm'})
 }catch(e){
  if(output.state==='started')await output.cancel().catch(()=>{})
  throw e
 }
}
async function recordVideo(canvas:HTMLCanvasElement,p:Project,req:Request,signal:AbortSignal,progress:(v:number)=>void,buf?:AudioBuffer){
 const candidates=req.kind==='mp4'?['video/mp4;codecs=avc1.42001f,mp4a.40.2','video/mp4']:['video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm']
 const type=typeof MediaRecorder!=='undefined'&&candidates.find(t=>MediaRecorder.isTypeSupported(t))
 if(!type||!canvas.captureStream)throw Error('Этот браузер не поддерживает выбранный видеокодек. Попробуйте другой формат или откройте редактор в Chrome.')
 const first=p.scenes[0].frames[0]
 await ensureFrame(p,first);paint(canvas,p,first,true)
 const stream=canvas.captureStream(Math.max(24,p.fps))
 let context:AudioContext|undefined,source:AudioBufferSourceNode|undefined
 if(buf){
  context=new AudioContext()
  await context.resume()
  const dest=context.createMediaStreamDestination()
  source=context.createBufferSource()
  source.buffer=buf;source.connect(dest)
  stream.addTrack(dest.stream.getAudioTracks()[0])
 }
 const blobs:Blob[]=[]
 let recorder:MediaRecorder|undefined
 try{
  const out=recorder=new MediaRecorder(stream,{mimeType:type,videoBitsPerSecond:req.quality==='share'?3500000:8500000})
  const done=new Promise<void>((ok,fail)=>{
   out.ondataavailable=e=>{if(e.data.size)blobs.push(e.data)}
   out.onstop=()=>ok()
   out.onerror=()=>fail(Error('Браузер прервал запись'))
  })
  out.start(500);source?.start()
  const start=performance.now(),len=totalTicks(p)
  let ticks=0
  for(const s of p.scenes)for(const f of s.frames){
   check(signal)
   await ensureFrame(p,f)
   paint(canvas,p,f,true)
   ticks+=f.ticks
   progress(ticks/len)
   const end=start+1000*ticks/p.fps
   do{
    check(signal)
    await wait(Math.max(0,Math.min(end-performance.now(),100)))
   }while(performance.now()+1<end)
  }
  out.stop()
  await done
  if(!blobs.length)throw Error('Браузер не создал видео')
  return new Blob(blobs,{type:type.split(';')[0]})
 }finally{
  if(recorder&&recorder.state==='recording')recorder.stop()
  stream.getTracks().forEach(t=>t.stop())
  if(context)await context.close()
 }
}
export async function renderFile(doc:Project,req:Request,signal:AbortSignal,onProgress:(v:number)=>void):Promise<Result>{
 const full=partial(doc,req.scene),kind=req.kind
 const fileName=safeName(doc.title+(req.scene!==null?' — '+doc.scenes[req.scene].name:''))
 const name=fileName+'.'+kind
 check(signal)
 if(kind==='slon')return {name:safeName(doc.title)+'.slon',file:projectFile(doc)}
 await document.fonts.ready
 const cv=document.createElement('canvas'),[w,h]=dimensions(doc,req.size)
 cv.width=w;cv.height=h
 if(kind==='png'){
  await ensureFrame(doc,req.frame);paint(cv,doc,req.frame)
  return {name:fileName+' — кадр.png',file:await png(cv)}
 }
 if(kind==='mp4'||kind==='webm'){
  const mix=req.audio?await mixdown(doc,req.scene):undefined
  check(signal)
  return {name,file:await nativeVideo(cv,full,req,signal,onProgress,mix)}
 }
 const all=full.scenes.flatMap(x=>x.frames)
 const gif=kind==='gif'?GIFEncoder():null
 const files:Record<string,Uint8Array>={}
 let ticks=0,elapsed=0
 const ctx=cv.getContext('2d',{willReadFrequently:true})!
 for(const [i,f] of all.entries()){
  check(signal)
  await ensureFrame(full,f)
  paint(cv,doc,f,!!gif)
  if(gif){
   const rgba=ctx.getImageData(0,0,w,h).data
   const palette=quantize(rgba,256)
   const pixels=applyPalette(rgba,palette)
   ticks+=f.ticks
   const end=Math.round(ticks*100/doc.fps)
   gif.writeFrame(pixels,w,h,{palette,delay:Math.max(1,end-elapsed)*10,repeat:0})
   elapsed=end
  }else{
   const blob=await png(cv)
   files['frame-'+String(i+1).padStart(4,'0')+'.png']=new Uint8Array(await blob.arrayBuffer())
  }
  onProgress((i+1)/all.length)
  if(gif||i%4===0)await wait(0)
 }
 if(gif){gif.finish();return {name,file:new Blob([new Uint8Array(gif.bytes())],{type:'image/gif'})}}
 files['timing.json']=new TextEncoder().encode(JSON.stringify({fps:full.fps,ticks:all.map(f=>f.ticks)}))
 return {name,file:new Blob([new Uint8Array(zipSync(files,{level:0}))],{type:'application/zip'})}
}
