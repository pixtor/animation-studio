import {createServer} from 'node:http'
import {HttpError} from './errors.mjs'
import {makePlan} from './plan.mjs'
import {makePerformance,parseDirection} from './direction.mjs'

const MAX_DOC=128*1024*1024
const methods=new Set(['GET','PUT','PATCH','POST'])
const loopback=/^(?:127\.0\.0\.1|localhost|\[::1\])(?::\d{1,5})?$/i
function guard(req,staticRequest) {
 const host=req.headers.host||''
 if(!loopback.test(host))throw new HttpError(403,'Сервер доступен только на этом устройстве.')
 if(staticRequest)return
 const origin=req.headers.origin
 // The Vite proxy preserves Host. Never give other local web apps access to the studio API.
 if((origin&&origin!=='http://'+host&&origin!=='https://'+host)||['cross-site','same-site'].includes(req.headers['sec-fetch-site']))throw new HttpError(403,'Запрос возможен только из студии.')
 if(!methods.has(req.method))throw new HttpError(405,'Этот метод недоступен.')
 if(req.method!=='GET'){
  if(req.headers['x-studio']!=='1')throw new HttpError(403,'Откройте редактор заново.')
  if(req.headers['content-type']?.split(';')[0].trim().toLowerCase()!=='application/json')throw new HttpError(415,'Отправьте данные в формате JSON.')
 }
}
function checkTree(v) {
 const todo=[[v,0]]
 let count=0
 while(todo.length){
  const [obj,level]=todo.pop()
  if(level>80||++count>2600000)throw new HttpError(413,'Слишком сложная структура проекта.')
  if(Array.isArray(obj)){
   for(const item of obj)todo.push([item,level+1])
  }else if(obj&&typeof obj==='object'){
   for(const key of Object.keys(obj)){
    if(key==='__proto__'||key==='prototype'||key==='constructor'||key.includes('\0'))throw new HttpError(400,'Недопустимый ключ в проекте.')
    todo.push([obj[key],level+1])
   }
  }else if((typeof obj==='string'&&obj.includes('\0'))||(typeof obj==='number'&&!Number.isFinite(obj)))throw new HttpError(400,'Некорректное значение в проекте.')
 }
}
async function json(req,max=64*1024){
 const fail=()=>new HttpError(413,max===MAX_DOC?'Проект больше 128 МБ. Сохраните локальную копию в файл.':'Описание слишком большое.')
 if(+req.headers['content-length']>max)throw fail()
 const chunks=[]
 let size=0
 for await(const part of req){
  size+=part.byteLength
  if(size>max)throw fail()
  chunks.push(part)
 }
 let value
 try{value=JSON.parse(Buffer.concat(chunks).toString('utf8'))}catch{throw new HttpError(400,'Не удалось прочитать JSON.')}
 if(!value||typeof value!=='object'||Array.isArray(value))throw new HttpError(400,'Ожидается объект JSON.')
 checkTree(value)
 return value
}
function send(res,code,body){
 if(res.destroyed||res.writableEnded||res.headersSent)return
 const data=JSON.stringify(body)
 res.writeHead(code,{'Content-Type':'application/json; charset=utf-8','Content-Length':Buffer.byteLength(data),'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Cross-Origin-Resource-Policy':'same-origin'})
 res.end(data)
}
export function createApi(repo,config={}){
 let busy=false,requests=[]
 const serve=async (req,res)=>{
  const {pathname,searchParams}=new URL(req.url,'http://127.0.0.1')
  const m=req.method
  const files=(m==='GET'||m==='HEAD')&&config.files&&!pathname.startsWith('/api/')
  guard(req,files)
  if(files)return config.files(req,res,pathname)
  if(pathname==='/api/status'&&m==='GET'){
   await repo.ping()
   return {version:1,database:repo.driver,deepseek:!!config.apiKey,...(busy?{working:true}:{})}
  }
  if(pathname==='/api/projects'&&m==='GET')return {projects:await repo.list(searchParams.get('archived')==='1')}
  const project=pathname.match(/^\/api\/projects\/([a-z0-9_-]{1,96})(?:\/(versions)(?:\/(\d+))?)?$/i)
  if(project){
   const [,id,versions,rev]=project
   if(m==='GET'){
    if(versions&&!rev)return {versions:await repo.history(id)}
    return repo.load(id,rev?Number(rev):undefined)
   }
   if(!versions&&m==='PUT'){
    const {doc,expected}=await json(req,MAX_DOC)
    return repo.save(id,doc,expected)
   }
   if(!versions&&m==='PATCH'){
    const {archived,expected}=await json(req)
    return repo.archive(id,archived,expected)
   }
  }
  if(m==='POST'&&(pathname==='/api/generate'||pathname==='/api/director')){
   const direct=pathname==='/api/director'
   const body=await json(req,direct?1024*1024:64*1024)
   if(direct)parseDirection(body)
   if(body.provider!=='deepseek')return makePlan(body,{})
   const now=Date.now()
   requests=requests.filter(t=>now-t<60000)
   if(busy||requests.length>=6)throw new HttpError(429,'Слишком много запросов. Дождитесь окончания генерации.')
   busy=true;requests.push(now)
   const ctrl=new AbortController()
   res.once('close',()=>{if(!res.writableFinished)ctrl.abort()})
   try{
    if(!direct)return await makePlan(body,{...config,signal:ctrl.signal})
    if(!config.apiKey)throw new HttpError(503,'На сервере не настроен ключ DeepSeek.')
    res.writeHead(200,{'Content-Type':'application/x-ndjson; charset=utf-8','Cache-Control':'no-store, no-transform',
     'X-Accel-Buffering':'no','X-Content-Type-Options':'nosniff','Cross-Origin-Resource-Policy':'same-origin'})
    function notify(event){
     if(!res.destroyed&&!res.writableEnded)res.write(JSON.stringify(event)+'\n')
    }
    const timer=setInterval(()=>notify({type:'ping'}),10000)
    try{
     const reply=await makePerformance(body,{...config,notify,signal:ctrl.signal})
     notify({type:'complete',...reply})
    }catch(err){
     notify({type:'error',error:err instanceof HttpError?err.message:'Не удалось собрать движение. Уточните описание позы.'})
    }finally{clearInterval(timer);res.end()}
   }finally{busy=false}
  }
  throw new HttpError(404,'Здесь нет такого раздела.')
 }
 return createServer(async(req,res)=>{
  try{send(res,200,await serve(req,res))}
  catch(e){
   // Do not put database details, project data, or provider responses into the client or logs.
   if(e instanceof HttpError)send(res,e.status,{error:e.message})
   else send(res,500,{error:'Сервер не смог обработать запрос. Проверьте доступность базы.'})
  }
 })
}
