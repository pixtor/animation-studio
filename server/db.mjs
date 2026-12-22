import {readFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {z} from 'zod'
import {HttpError} from './errors.mjs'

const key=z.string().regex(/^[A-Za-z0-9][A-Za-z0-9_-]{0,95}$/).refine(k=>!Object.hasOwn(Object.prototype,k))
const record=z.looseObject({id:key})
const frame=record.extend({ticks:z.int().min(1).max(3600),bg:z.object({source:key}).passthrough(),layers:z.array(record.extend({kind:z.enum(['actor','image','decor','shape','text','stroke'])})).max(1000)})
const scene=record.extend({name:z.string().max(300),frames:z.array(frame).min(1).max(5000)})
const media=record.extend({kind:z.enum(['image','audio']),data:z.string().startsWith('data:')})
const project=record.extend({version:z.literal(1),title:z.string().max(300),fps:z.int().min(1).max(60),format:z.enum(['16:9','9:16','1:1','4:3','4:5','21:9']),scenes:z.array(scene).min(1).max(1000),sounds:z.array(record).max(300),media:z.record(key,media)})
const validRevision=n=>Number.isSafeInteger(n)&&n>=0&&n<=2147483647
const queryOne=async(q,sql,args=[])=>(await q.query(sql,args)).rows[0]
const details='id,title,format,revision,scene_count AS "sceneCount",frame_count AS "frameCount",changed_at AS "changedAt",archived'
function conflict(){return new HttpError(409,'На сервере уже есть другая версия. Откройте её или сохраните свою отдельным проектом.')}
function ensureId(id){if(!key.safeParse(id).success)throw new HttpError(400,'Некорректный идентификатор.')}
function ensureUnique(array){if(new Set(array.map(a=>a.id)).size!==array.length)throw new HttpError(400,'В проекте совпадают идентификаторы.')}
const notFound=()=>new HttpError(404,'Проект или версия не найдены.')
async function openDb({directory,url}){
 if(url){
  const {Pool}=await import('pg')
  const pool=new Pool({connectionString:url,max:5,connectionTimeoutMillis:8000,statement_timeout:20000})
  pool.on('error',()=>console.error('Соединение с PostgreSQL прервано.'))
  return {
    driver:'PostgreSQL',query:(sql,args)=>pool.query(sql,args),close:()=>pool.end(),
    async transaction(fn){
      const db=await pool.connect()
      try{await db.query('BEGIN');const value=await fn(db);await db.query('COMMIT');return value}
      catch(e){await db.query('ROLLBACK').catch(()=>{});throw e}
      finally{db.release()}
    }
  }
 }
 const {PGlite}=await import('@electric-sql/pglite')
 const db=await PGlite.create(directory||'memory://')
 return {driver:'PGlite',query:(q,a)=>db.query(q,a),transaction:fn=>db.transaction(fn),close:()=>db.close()}
}
async function putObject(q,table,id,data) {
 const json=JSON.stringify(data)
 const h=createHash('sha256').update(json).digest('hex')
 const exists=await queryOne(q,'SELECT hash FROM '+table+' WHERE project_id=$1 AND hash=$2',[id,h])
 if(!exists)await q.query('INSERT INTO '+table+'(project_id,hash,data) VALUES ($1,$2,$3::jsonb) ON CONFLICT DO NOTHING',[id,h,json])
 return h
}
export async function makeRepository({directory,url}={}){
 const db=await openDb({directory,url})
 try{
  const ddl=await readFile(new URL('./schema.sql',import.meta.url),'utf8')
  await db.transaction(async q=>{for(const sql of ddl.split(';').map(x=>x.trim()).filter(Boolean))await q.query(sql)})
 }catch(err){await db.close();throw err}
 return {
  driver:db.driver,
  close:db.close,
  async ping(){await db.query('SELECT 1')},
  async list(archived=false){return (await db.query('SELECT '+details+' FROM studio_project WHERE archived=$1 ORDER BY changed_at DESC,id',[archived])).rows},
  async save(id,doc,expected){
   ensureId(id)
   if(doc?.id!==id||!validRevision(expected)||!project.safeParse(doc).success)throw new HttpError(400,'Проверьте структуру проекта и номер версии.')
   const {scenes,media,...rest}=doc
   ensureUnique(scenes);ensureUnique(doc.sounds)
   let n=0
   for(const scene of scenes){n+=scene.frames.length;if(n>5000)throw new HttpError(413,'В проекте больше 5000 кадров.');ensureUnique(scene.frames);for(const frame of scene.frames)ensureUnique(frame.layers)}
   for(const [k,v] of Object.entries(media))if(k!==v.id)throw new HttpError(400,'Проверьте идентификаторы материалов.')
   return db.transaction(async q=>{
    if(!expected)await q.query("INSERT INTO studio_project(id,title,format,revision,scene_count,frame_count) VALUES($1,$2,$3,0,0,0) ON CONFLICT DO NOTHING",[id,doc.title,doc.format])
    const row=await queryOne(q,'UPDATE studio_project SET title=$2,format=$3,scene_count=$4,frame_count=$5,revision=revision+1,changed_at=clock_timestamp() WHERE id=$1 AND revision=$6 AND archived=false RETURNING '+details,[id,doc.title,doc.format,scenes.length,n,expected])
    if(!row)throw conflict()
    const snapshot={header:rest,scenes:[],assets:{}}
    for(const scene of scenes)snapshot.scenes.push(await putObject(q,'studio_scene',id,scene))
    for(const [key,data] of Object.entries(media))snapshot.assets[key]=await putObject(q,'studio_asset',id,data)
    await q.query('INSERT INTO studio_revision(project_id,revision,title,format,frame_count,snapshot) VALUES($1,$2,$3,$4,$5,$6::jsonb)',[id,row.revision,doc.title,doc.format,n,JSON.stringify(snapshot)])
    return row
   })
  },
  async load(id,rev){
    ensureId(id)
    if(rev!==undefined&&(!validRevision(rev)||!rev))throw new HttpError(400,'Некорректная версия.')
    const row=await queryOne(db,'SELECT r.snapshot,r.revision,p.revision AS "latest",p.archived FROM studio_revision r JOIN studio_project p ON p.id=r.project_id WHERE r.project_id=$1 AND r.revision=COALESCE($2::integer,p.revision)',[id,rev??null])
    if(!row)throw notFound()
    const {snapshot,revision,latest,archived}=row
    const get=async(table,hashes)=>{
      const map=new Map()
      if(hashes.length)for(const v of (await db.query('SELECT hash,data FROM '+table+' WHERE project_id=$1 AND hash=ANY($2::text[])',[id,hashes])).rows)map.set(v.hash,v.data)
      if(hashes.some(h=>!map.has(h)))throw Error('Missing version objects')
      return map
    }
    const sceneMap=await get('studio_scene',snapshot.scenes),mediaMap=await get('studio_asset',Object.values(snapshot.assets))
    const doc={...snapshot.header,scenes:snapshot.scenes.map(x=>sceneMap.get(x)),media:Object.fromEntries(Object.entries(snapshot.assets).map(([k,h])=>[k,mediaMap.get(h)]))}
    return {doc,revision,latest,archived}
  },
  async history(id){
    ensureId(id)
    const result=(await db.query('SELECT title,revision,format,frame_count AS "frameCount",created_at AS "changedAt" FROM studio_revision WHERE project_id=$1 ORDER BY revision DESC',[id])).rows
    if(!result.length)throw notFound()
    return result
  },
  async archive(id,archived,expected){
    ensureId(id)
    if(typeof archived!=='boolean'||!validRevision(expected))throw new HttpError(400,'Проверьте параметры архивирования.')
    const row=await queryOne(db,'UPDATE studio_project SET archived=$2,changed_at=clock_timestamp() WHERE id=$1 AND revision=$3 RETURNING '+details,[id,archived,expected])
    if(!row)throw conflict()
    return row
  }
 }
}
