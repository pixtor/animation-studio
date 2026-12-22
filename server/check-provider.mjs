// Opt-in only. This sends a single short fictional prompt to DeepSeek.
import {config} from './config.mjs'
import {makePlan} from './plan.mjs'
const {apiKey,model}=config()
if(!apiKey){console.error('Ключ не сконфигурирован');process.exitCode=1}
else{
 try{
 const result=await makePlan({provider:'deepseek',prompt:'Герой бежит по парку, останавливается и кивает.',location:'park-track',cast:['emil']},{apiKey,model})
 console.log(JSON.stringify({ok:true,count:result.beats.length,actions:result.beats.map(b=>b.action),seconds:result.beats.reduce((s,b)=>s+b.seconds,0)}))
 }catch(err){
 console.error(err.status||500,err.status?err.message:'Ошибка выполнения')
 process.exitCode=1
 }
}
