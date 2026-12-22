'use strict'
const path = require('node:path')
const fs = require('node:fs')
const es = require('esbuild')
const kernel = require('./source.cjs')
const output = path.join(__dirname,'dist')
const html = kernel.ui()
const source = kernel.main()
const {code, warnings} = es.transformSync(source,{treeShaking:true,format:'iife',target:'es2018',charset:'utf8',legalComments:'none',minifySyntax:false,keepNames:false})
if(warnings.length)console.warn(warnings)
new Function(code)
new Function(html.split('<script>')[1].split('</script>')[0])
fs.mkdirSync(output,{recursive:true})
// Figma watches this folder. Replacing the manifest can break the saved path.
function saveIfChanged(name, content) {
  const file=path.join(output,name)
  if(fs.existsSync(file)&&fs.readFileSync(file,'utf8')===content)return
  fs.writeFileSync(file,content)
}
saveIfChanged('ui.html',html)
saveIfChanged('code.js',code)
saveIfChanged('manifest.json',fs.readFileSync(path.join(__dirname,'manifest.json'),'utf8'))
console.log('Готово. '+output)
