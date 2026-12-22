import {readFileSync as file,writeFileSync as write, mkdirSync,existsSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {resolve,dirname} from 'node:path'
import {fileURLToPath} from 'node:url'
import {transformSync} from 'esbuild'
import {createHash} from 'node:crypto'
import source from '../../figma/plugin/source.cjs'
const base = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
const text=p=>file(resolve(base,p),'utf8')
const test=process.argv.includes('--review')
const assets=source.assets(content=>"loadPacked('"+gzipSync(content,{level:9}).toString('base64')+"')")
const sources=[
 "import {gunzipSync,strFromU8} from 'fflate'",
 "function loadPacked(s){let b=atob(s),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return JSON.parse(strFromU8(gunzipSync(a)))}",
 assets,'const SHOW_CAST=true;',source.kernel(),text('tools/rig/web.js')
]
const result=transformSync(sources.join('\n'),{format:'esm',target:'es2022',charset:'utf8',treeShaking:true,minify:true,legalComments:'none'})
if(result.warnings.length)throw Error(JSON.stringify(result.warnings))
const path=resolve(base,test?'.studio-checks/rig/full.mjs':'src/rig/runtime.js')
mkdirSync(dirname(path),{recursive:true})
const content='// Generated from the Figma rig. Rebuild with npm run rig:build.\n'+result.code
const same=existsSync(path)&&file(path,'utf8')===content
if(!same)write(path,content)
console.log('Готов веб-модуль персонажей · '+(Buffer.byteLength(content)/1024).toFixed(0)+' КБ · '+createHash('sha256').update(content).digest('hex').slice(0,10))
