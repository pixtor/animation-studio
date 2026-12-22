// Package only the compiled plugin, its local guide and named public examples.
// Keep project saves and configuration out of the archive even on a developer machine.
import assert from 'node:assert/strict'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { strToU8, strFromU8, zipSync, unzipSync } from 'fflate'
import { motionFile } from '../../src/core/validation'

const root = new URL('../../', import.meta.url)
const read = (path: string) => readFile(new URL(path, root))
const files: Record<string, Uint8Array> = {}
for (const name of ['manifest.json', 'code.js', 'ui.html']) {
  const data = await read('figma/plugin/dist/' + name)
  assert(data.byteLength > 0)
  files['plugin/' + name] = data
}
const manifest = JSON.parse(strFromU8(files['plugin/manifest.json']))
assert.equal(manifest.main, 'code.js')
assert.equal(manifest.ui, 'ui.html')
assert.deepEqual(manifest.networkAccess.allowedDomains, ['none'])
const names = [
  'hello-emil',
  'hello-ilya',
  'hello-ivan',
  'hello-andrey',
  'hello-alpha-andrey',
  'hello-timur',
  'hello-koresh',
  'hello-vlad',
  'hello-askar',
  'emil-summer-run',
  'timur-summer-walk',
  'emil-iced-drink',
  'timur-coconut',
]
const list: string[] = []
let keys = 0
for (const name of names) {
  const filename = name + '.motion.json'
  const data = await read('figma/rig/examples/' + filename)
  const m = motionFile.parse(JSON.parse(strFromU8(data)))
  const id = name.startsWith('hello-') ? name.slice(6) : name.split('-')[0]
  assert.equal(m.character, id)
  keys += m.frames.length
  list.push(filename + ' — ' + m.title)
  files['motions/' + filename] = data
}
files['README.txt'] = strToU8(
  `Слонята · Движения из Figma

После распаковки откройте в Figma Desktop меню «Плагины» → «Разработка» → «Импортировать плагин из манифеста».
Выберите plugin/manifest.json. Оставьте файлы code.js и ui.html рядом с манифестом.
В макете персонажей запустите «${manifest.name}» → «Редактор персонажей». Выберите экземпляр сборки и откройте «Ключи».
У Аскара, Тимера и Кореша есть отдельные команды «Открыть или добавить секцию». Повторный запуск открывает ту же секцию на второй странице.
Для выгрузки используйте «Ключи для студии · JSON» или «Поза для студии · JSON».

В редакторе откройте «Движения» → «Движение из Figma» и выберите один файл из motions.
Он откроется в новой сцене. Для просмотра примеров плагин устанавливать необязательно.
Чтобы сгладить движение руки, назначьте две крайние позы и выберите «Между» → «Части тела».
Можно отметить сразу несколько частей. Выберите «Левая рука» и «Левая кисть» для одновременного изменения локтя, запястья и пальцев.
После «Выбрать всё» снимите галочку «Рот», чтобы сохранить движения губ. Кадры между ключами сохранят свою длительность.

В архиве ${names.length} примеров и ${keys} ключей

${list.join('\n')}
`.replaceAll('\n', '\r\n'),
)
const archive = zipSync(files, { level: 9 })
const output = new URL('release/', root)
await mkdir(output, { recursive: true })
const zip = new URL('Slonyata-Figma.zip', output)
await writeFile(zip, archive)
const reopened = unzipSync(await readFile(zip))
assert.deepEqual(Object.keys(reopened).sort(), Object.keys(files).sort())
for (const [path, bytes] of Object.entries(reopened))
  assert(Buffer.from(bytes).equals(files[path]), path)
console.log(
  'release/Slonyata-Figma.zip',
  names.length,
  'examples,',
  keys,
  'keys,',
  archive.length,
  'bytes verified',
)
