import {createReadStream, statSync, readdirSync} from 'node:fs'
import {join,extname} from 'node:path'
import {pipeline} from 'node:stream/promises'
import {HttpError} from './errors.mjs'

const mime=new Map(Object.entries({
 '.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8',
 '.html':'text/html; charset=utf-8','.svg':'image/svg+xml','.bin':'application/octet-stream',
 '.webp':'image/webp','.woff2':'font/woff2','.woff':'font/woff','.png':'image/png','.wasm':'application/wasm',
 '.mp3':'audio/mpeg'
}))

// Resolve only files discovered in the finished Vite bundle. Never turn URL strings into filesystem paths.
export function studioFiles(directory){
 const files=new Map()
 function add(folder,prefix){
  for(const entry of readdirSync(folder,{withFileTypes:true})){
   if(entry.name.startsWith('.'))continue
   const file=join(folder,entry.name),key=prefix+'/'+encodeURIComponent(entry.name)
   if(entry.isDirectory()){add(file,key);continue}
   const type=mime.get(extname(entry.name))
   if(entry.isFile()&&type){
    const headers={'Content-Type':type,'Content-Length':statSync(file).size,
     'Cache-Control':key.startsWith('/assets/')?'public, max-age=31536000, immutable':'no-cache',
     'X-Content-Type-Options':'nosniff','Cross-Origin-Resource-Policy':'same-origin',
     'X-Frame-Options':'DENY','Referrer-Policy':'no-referrer'}
    files.set(key,{file,headers})
   }
  }
 }
 add(directory,'')
 if(!files.has('/index.html'))throw Error('Сначала соберите сайт командой npm run build.')
 files.set('/',files.get('/index.html'))
 return async function serve(req,res,pathname){
  const found=files.get(pathname)
  if(!found)throw new HttpError(404,'Файл не найден.')
  res.writeHead(200,found.headers)
  if(req.method==='HEAD')return res.end()
  await pipeline(createReadStream(found.file),res)
 }
}
