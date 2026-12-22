// Bind the local exporter to a development plugin ID without touching Figma's
// original project folder or the character drawing tools.
import fs from 'node:fs/promises'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
const here=fileURLToPath(new URL('./',import.meta.url))
const input=process.argv[2]?.trim()
if(!input)throw Error('Укажите ID своего локального плагина или путь к его manifest.json.')
const id=/^\d+$/.test(input)?input:JSON.parse(await fs.readFile(input,'utf8')).id
if(typeof id!=='string'||!/^\d+$/.test(id))throw Error('Проверьте ID локального плагина')
const template=JSON.parse(await fs.readFile(path.join(here,'manifest.template.json'),'utf8'))
const file=path.join(here,'manifest.json')
await fs.writeFile(file,JSON.stringify({...template,id},null,2)+'\n')
console.log('Готово для импорта в Figma Desktop · '+file)
