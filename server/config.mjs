import {parseEnv} from 'node:util'
import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
export const root=fileURLToPath(new URL('../',import.meta.url))
export function config(){
 let file={}
 try{file=parseEnv(readFileSync(process.env.STUDIO_CONFIG_FILE||new URL('../.env.local',import.meta.url),'utf8'))}
 catch(error){if(error.code!=='ENOENT')throw error}
 const value=k=>(process.env[k]??file[k]??'').trim()
 const model=value('DEEPSEEK_MODEL')
 const passwordFile=process.env.STUDIO_DB_PASSWORD_FILE
 const url=passwordFile
  ? 'postgresql://studio:'+encodeURIComponent(readFileSync(passwordFile,'utf8').trim())+'@db:5432/studio'
  : value('DATABASE_URL')
 return {apiKey:value('DEEPSEEK_API_KEY'),model:/^[\w.-]{1,80}$/.test(model)?model:undefined,url}
}
