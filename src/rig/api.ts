export interface ServiceState {version:number;database:string;deepseek:boolean}
export async function api<T>(path:string,method:'GET'|'PUT'|'POST'|'PATCH'='GET',body?:unknown,signal?:AbortSignal):Promise<T>{
 const timeout=AbortSignal.timeout(95000)
 try{
  const result=await fetch('/api/'+path,{method,signal:signal?AbortSignal.any([timeout,signal]):timeout,cache:'no-store',headers:method==='GET'?{}:{'content-type':'application/json','x-studio':'1'},body:body===undefined?undefined:JSON.stringify(body)})
  if(!result.headers.get('content-type')?.includes('application/json'))throw new TypeError('Offline')
  const data=await result.json()
  if(!result.ok)throw Error(data.error||'Сервер отклонил запрос')
  return data as T
 }catch(err){
  if(signal?.aborted)throw err
  if(timeout.aborted)throw Error('Сервер не ответил вовремя. Проверьте подключение.')
  if(err instanceof TypeError||err instanceof SyntaxError)throw Error('Сервер студии недоступен. Проверьте контейнер студии или локальный сервер.')
  throw err
 }
}
export const describe=(e:unknown)=>e instanceof Error?e.message:'Попробуйте ещё раз.'
