// Номера хранятся в записях поз. Новые предметы добавляются после имеющихся.
const PK_ITEMS=[
 ['Смартфон в бирюзовом чехле','Телефон','phone',pkPhone],
 ['Кошелёк','Хват','upright',pkWallet],
 ['Стопка купюр','Хват','upright',pkCash],
 ['Ключи с брелоком','Щепоть','pinch',pkKeys],
 ['Карманный фонарик','Гриф','upright',pkTorch],
 ['Мороженое в рожке','Гриф','upright',pkCone],
 ['Кофе с собой','Хват','upright',pkCoffee],
 ['Банка газировки','Хват','upright',pkSoda],
 ['Микрофон','Гриф','upright',pkMic],
 ['Красная роза','Щепоть','pinch',pkRose]
]
function uniPocketItem(code,view=2){
 if(!Number.isInteger(code)||code<10||code>=10+PK_ITEMS.length)return null
 const [name,gesture,preset,draw]=PK_ITEMS[code-10]
 const B=ilLayer('base',name),F=ilLayer('gloss',name)
 const shape=draw(B,F,pkView(view))
 return {name,gesture,preset,...shape}
}
