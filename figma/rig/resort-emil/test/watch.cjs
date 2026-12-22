'use strict';
const fs=require('node:fs'),path=require('node:path');
const assert=require('node:assert/strict');
const {assets,kernel}=require('../../../plugin/source.cjs');
const render=require('../../feet/test/render.cjs');
const src=[assets(),kernel(),'uniEmLoad();',fs.readFileSync(path.join(__dirname,'watch.js'),'utf8')].join('\n');
new Function('assert','render',src)(assert,render);
