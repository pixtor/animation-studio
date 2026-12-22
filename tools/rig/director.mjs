import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'
const absWorkingDir=fileURLToPath(new URL('../..',import.meta.url))
await build({absWorkingDir,entryPoints:['tools/rig/rehearse.ts'],platform:'node',target:'node24',format:'esm',
 treeShaking:true,bundle:true,packages:'external',minify:true,charset:'utf8',outfile:'server/compiled/rig.mjs'})
