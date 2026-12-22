import {HttpError} from './errors.mjs'

const errors={
 401:'DeepSeek отклонил ключ. Проверьте конфигурацию сервера.',
 402:'На счёте DeepSeek недостаточно средств.',
 429:'Провайдер ограничил частоту запросов. Повторите позже.'
}

// Both routes use a fixed provider. Never forward cookies, user headers or a
// provider's raw error/trace. Only parse the final JSON response.
export async function askForJSON({apiKey,model,transport=fetch,signal,system,content,pro=false,detailed=false}){
 if(!apiKey)throw new HttpError(503,'На сервере не настроен ключ DeepSeek. Доступен локальный разбор.')
 const abort=AbortSignal.timeout(pro?300000:detailed?180000:85000)
 const deadline=signal?AbortSignal.any([signal,abort]):abort
 try{
  const result=await transport('https://api.deepseek.com/chat/completions',{
   method:'POST',redirect:'error',signal:deadline,
   headers:{'Content-Type':'application/json',Authorization:'Bearer '+apiKey},
   body:JSON.stringify({model,stream:false,max_tokens:pro?24576:detailed?16384:6000,
    ...(pro?{thinking:{type:'enabled'},reasoning_effort:'high'}:{thinking:{type:'disabled'}}),
    response_format:{type:'json_object'},messages:[{role:'system',content:system},{role:'user',content}]})
  })
  if(!result.ok)throw new HttpError(502,errors[result.status]||'DeepSeek сейчас недоступен. Попробуйте локальный разбор.')
  const data=await result.json(),msg=data.choices?.[0]
  if(msg?.finish_reason!=='stop'||!msg.message?.content?.trim())throw new HttpError(502,'Ответ DeepSeek пуст или обрезан. Сократите запрос.')
  const count=n=>Number.isSafeInteger(n)&&n>=0?n:0
  return {value:JSON.parse(msg.message.content),input:count(data.usage?.prompt_tokens),output:count(data.usage?.completion_tokens)}
 }catch(err){
  if(err instanceof HttpError)throw err
  if(deadline.aborted)throw new HttpError(504,'Ожидание DeepSeek прервано. Можно продолжить локально.')
  if(err instanceof SyntaxError)throw new HttpError(502,'Не удалось разобрать сцену. Попробуйте более короткое описание.')
  throw new HttpError(502,'Не удалось связаться с DeepSeek. Проверьте подключение.')
 }
}
