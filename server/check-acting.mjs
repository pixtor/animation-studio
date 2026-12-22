// Standalone provider smoke test with no workspace data or character rig.
// Paid opt-in only. This sends just the literal public prompt below.
import {mkdir,access,writeFile} from 'node:fs/promises'
import {config} from './config.mjs'
import {askForJSON} from './provider.mjs'
if(!process.argv.includes('--paid-example'))throw Error('Для платного примера нужен параметр --paid-example.')
const system='Ты аниматор. Предложи живую хореографию для двух условных актёров A (слева) и B (справа) на пустой сцене. Верни только JSON. У каждого актёра ближняя рука в профиль. Придумай 7–10 выразительных ключевых положений на актёра. Передай смену жестов отдельными пальцами, ритм, небольшие асимметрии реакции. Движения актёров идут по одной шкале времени. Формат JSON {"duration":4,"A":[{"second":0,"upperArm":80,"forearm":30,"palmDirection":-20,"bend":[0,0,0,0,0],"incline":0,"smile":0}],"B":[]}. Начало в 0 и последний ключ в duration. Направление плечевой кости upperArm, предплечья forearm, а также линии от запястья к кончикам вытянутых пальцев palmDirection в градусах экрана: 0 вправо, 90 вниз, -90 вверх, 180 влево. bend — пять чисел от 0 (прямой) до 100 (согнут), от большого пальца до мизинца. incline наклон головы в градусах и smile улыбка от 0 до 100. Угол запястья держи естественным. В ответе только данные об A и B, без имён и текста.'
const content='Эмиль с Ильей стоят лицом к другу другу и делают распальцовки'
const dest='.studio-checks/rig/acting/duet-actors.json'
await mkdir('.studio-checks/rig/acting',{recursive:true})
if(await access(dest).then(()=>true,()=>false))throw Error('Пример уже получен.')
try{
 const {value,input,output}=await askForJSON({apiKey:config().apiKey,model:'deepseek-v4-pro',system,content,pro:true})
 await writeFile(dest,JSON.stringify(value,null,2),{flag:'wx'})
 console.log('deepseek-v4-pro',input,output,'A',value?.A?.length,'B',value?.B?.length)
}catch(e){
 console.error(e.status?e.message:'Результат не записан')
 process.exitCode=1
}
