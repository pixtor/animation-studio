// Web copies of the original backgrounds. Four lounge/seating shots include the whole cast.
import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const target = path.join(root, 'public/scenes')
const groups = {
  'Прогулка': [
    ['park/walk', 'Аллея в парке', .53],
    ['park/track', 'Беговая дорожка', .43],
    ['park/bench', 'Скамейка', .5],
    ['arena/sunset', 'Горы на закате'],
    ['city/avenue', 'Проспект', .33],
    ['playground/swings','Детская площадка', .4],
    ['shore/beach','Пляж', .57],
    ['vlad/street','Ночная улица', .58],
    ['vlad/house','Дом ночью', .46],
    ['vlad/door','У подъезда', .63],
  ],
  'В городе': [
    ['gym/weights', 'Тренажёрный зал', .5],
    ['cafe/booth', 'Кофейня', .34],
    ['restaurant/hall', 'Ресторан', .48],
    ['office/desk','Кабинет', .46],
    ['lift/open','Лифт открыт', .55],
    ['lift/closed','Лифт закрыт', .56],
    ['lift/mirror','Зеркало в лифте', .51],
    ['polling/booth','За ширмой', .56],
    ['store/bikes','Велосипеды'],
    ['store/bears','Магазин игрушек'],
    ['store/office','Доска объявлений'],
    ['store/tills','Кассы'],
  ],
  'Дома': [
    ['ilya/sofa','Зелёный диван', .51],
    ['ilya/entry','Прихожая', .6],
    ['timur/desk','Рабочий стол', .51],
    ['timur/monitor','Монитор', .39],
    ['lounge/wide','Гостиная'],
    ['lounge/wide-night','Гостиная ночью'],
    ['lounge/sofa','Диван'],
    ['lounge/sofa-night','Диван ночью'],
    ['lounge/screen','Экран', .44],
    ['lounge/tv-night','Домашний кинотеатр'],
    ['lounge/vertical','У окна', .48],
    ['lounge/vertical-night','Ночной свет', .48],
    ['lounge/armchair','Кресло', .48],
    ['tiny/kitchen','Кухня', .52],
    ['tiny/counter','На столе', .53],
    ['tiny/floor','Под столом', .43],
  ],
  'Природа': [
    ['forest/clearing','Поляна', .57],
    ['forest/canopy','Кроны деревьев', .29],
    ['forest/road','Ночной лес', .53],
    ['forest/car','В лесу', .56],
    ['forest/nest','Гнездо', .5],
  ],
  'Транспорт': [
    ['garage/bay','Гараж', .5],
    ['garage/golf','Машина в гараже', .53],
    ['focus/day','В машине', .38],
    ['focus/night','В машине ночью', .38],
    ['micro/pilot','Кабина пилота', .44],
    ['show/flight','Над городом', .36],
  ],
  'Сцена': [
    ['show/stage','Под софитами', .57],
    ['show/tower','В свете прожектора', .5],
  ],
}
await fs.mkdir(target,{ recursive: true })
const manifest=[]
for (const [category, rows] of Object.entries(groups)){
  for (const [key, name, offset=.5] of rows){
    const id=key.replaceAll('/', '-')
    const img=sharp(path.join(root,'locations', key+'.png'))
    const {width,height}=await img.metadata()
    await img.clone().webp({quality:94,smartSubsample:true}).toFile(path.join(target,id+'.webp'))
    await img.resize({width:284,height:300,fit:'inside'}).webp({quality:85}).toFile(path.join(target,id+'.thumb.webp'))
    manifest.push({id,name,category,width,height,offset})
  }
}
if(new Set(manifest.map(x=>x.id)).size!==manifest.length) throw Error('Два фона с одним ключом')
await fs.mkdir(path.join(root,'src/data'),{recursive:true})
await fs.writeFile(path.join(root,'src/data/locations.json'),JSON.stringify(manifest,null,2)+'\n')
console.log('Локаций в каталоге',manifest.length)
