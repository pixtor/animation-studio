// Compile an offline, editable motion sample. Running the script never calls
// a remote provider. Passing --save-local writes only a new local project.
import {mkdir,writeFile} from 'node:fs/promises'
import {buildScene} from '../../src/rig/storyboard'
import {duet} from '../../src/rig/choreo/duet'
import {project} from '../../src/core/model'
import {validate} from '../../src/core/validation'
import type {Format} from '../../src/core/model'

const format:Format=process.argv.includes('--portrait')?'9:16':'16:9'
const isPortrait=format==='9:16'
const source=duet(format)
const title='Пример · '+source.title+(isPortrait?' · вертикально':'')
const sample=project(title,format,24,false)
sample.id='studio-demo-duet-'+(isPortrait?'9x16':'16x9')+'-v1'
const scene=buildScene(source,{format,fps:sample.fps})
scene.id='duet'
scene.frames.forEach((f,i)=>{
 f.id='key-'+(i+1)
 f.layers.forEach(l=>{if(l.kind==='actor')l.id='duet-'+l.character})
})
sample.scenes=[scene]
const doc=validate(JSON.parse(JSON.stringify(sample)))
if(!doc.scenes[0].story)throw Error('Missing source board')
const output=new URL('../../release/',import.meta.url)
if(!process.argv.includes('--check-local')){
 await mkdir(output,{recursive:true})
 await writeFile(new URL((isPortrait?'duet-portrait':'duet')+'.slon',output),JSON.stringify(doc))
 console.log(doc.title,doc.format,scene.frames.length,'кадров')
}
if(process.argv.includes('--save-local')||process.argv.includes('--check-local')){
 const port=Number(process.env.STUDIO_PORT||8080)
 if(!Number.isInteger(port)||port<1||port>65535)throw Error('Invalid local port')
 const address='http://127.0.0.1:'+port+'/api/projects/'+doc.id
 let data=await fetch(address,{redirect:'error'})
 if(data.status===404&&process.argv.includes('--save-local')&&!process.argv.includes('--check-local')){
   const resp=await fetch(address,{redirect:'error',method:'PUT',headers:{'X-Studio':'1','Content-type':'application/json'},body:JSON.stringify({doc,expected:0})})
   if(!resp.ok)throw Error('Cannot save a new local project · '+resp.status)
   console.log('Создана отдельная версия примера')
   data=await fetch(address,{redirect:'error'})
 }
 if(!data.ok)throw Error('Cannot read example · '+data.status)
 const result=await data.json()
 if(result.revision>1)console.log('Есть новая авторская версия. Изменения сохранены.')
 else {
  const saved=validate(result.doc)
  if(saved.id!==doc.id||saved.scenes[0].frames.length!==doc.scenes[0].frames.length||!saved.scenes[0].story)throw Error('Incomplete example')
  const board=saved.scenes[0].story
  const regenerated=buildScene(board.plan,{format:saved.format,fps:saved.fps,summer:board.summer,subtitles:board.subtitles})
  const keys=regenerated.frames.length
  if(keys!==saved.scenes[0].frames.length)throw Error('Duration mismatch')
  console.log('Проверено чтение из базы и повторная сборка · '+keys+' кадров')
 }
}
