'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.dirname(__dirname),rig=path.dirname(root);
const read=file=>fs.readFileSync(file,'utf8').replace(/^\uFEFF/,'');
const list=dir=>JSON.parse(read(path.join(dir,'modules.json'))).map(f=>read(path.join(dir,f))).join('\n');
const test=process.argv[2]||'views',params=process.argv.slice(3);
const pluginRoot=path.resolve(rig,'../plugin');
process.argv[2]=process.env.FIGMA_SOURCE||pluginRoot;
const boot=require('../../hands/tests/engine.cjs');
const face=JSON.parse(read(path.join(rig,'data','emil.json'))),foot=JSON.parse(read(path.join(rig,'data','foot-skins.json')));
const render=require('../../feet/test/render.cjs');
const fragments=path.resolve(process.argv[2])===pluginRoot?[]:
 [read(path.join(rig,'emil.js')),list(path.join(rig,'feet')),list(root),read(path.join(rig,'common.js')),read(path.join(rig,'actions.js'))];
fragments.push('{',read(path.join(__dirname,'engine.js')),read(path.join(__dirname,test+'.js')),'}');
boot(fragments.join('\n'),face,foot,assert,render,params);
