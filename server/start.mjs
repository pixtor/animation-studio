import {resolve} from 'node:path'
import {mkdir} from 'node:fs/promises'
import {once} from 'node:events'
import {makeRepository} from './db.mjs'
import {createApi} from './http.mjs'
import {studioFiles} from './static.mjs'
import {config,root} from './config.mjs'

const mode=process.argv[2]||'api'
let repo,server,web,ending=false
async function stop(code){
 if(ending)return
 ending=true
 process.exitCode=code
 await web?.close?.()
 if(server?.listening){
  const closed=once(server,'close')
  server.close()
  server.closeIdleConnections()
  await closed
 }
 await repo?.close()
}
async function run(){
 const {url,apiKey,model}=config()
 const directory=resolve(root,'.studio-data/postgres')
 if(!url)await mkdir(resolve(root,'.studio-data'),{recursive:true})
 repo=await makeRepository({directory,url})
 const production=mode==='production'
 const files=production?studioFiles(resolve(root,'dist')):undefined
 server=createApi(repo,{apiKey,model,files})
 server.listen(4891,production&&process.env.STUDIO_CONTAINER==='1'?'0.0.0.0':'127.0.0.1')
 await once(server,'listening')
 console.log('Сервер студии запущен · '+repo.driver)
 if(mode!=='api'&&!production){
   const vite=await import('vite')
   const options={root,server:{host:'127.0.0.1'},preview:{host:'127.0.0.1'}}
   if(mode==='preview')web=await vite.preview(options)
   else {web=await vite.createServer(options);await web.listen()}
   web.printUrls()
 }
 for(const event of ['SIGINT','SIGTERM'])process.once(event,()=>{void stop(0)})
}
run().catch(async err=>{
 console.error(err?.code==='EADDRINUSE'?'Порт занят. Закройте второй экземпляр студии.':!repo?'Не удалось открыть базу. Проверьте подключение и работу других экземпляров студии.':'Запуск студии прерван. Проверьте установку и сборку сайта.')
 await stop(1)
})
