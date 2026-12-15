import {build} from 'esbuild'
import {mkdirSync,readFileSync as file,writeFileSync as save} from 'node:fs'
const js=(await build({entryPoints:['main.js'],bundle:true,minify:true,write:false,format:'iife',target:'es2022',legalComments:'inline'})).outputFiles[0].text
const font=file('node_modules/@fontsource-variable/nunito-sans/files/nunito-sans-latin-wght-normal.woff2').toString('base64')
const page=file('index.html','utf8').replace('STYLE',()=>file('style.css','utf8').replace('FONTDATA',font)).replace('SCRIPT',()=>js.replace(/<\/script/gi,'<\\/script'))
const licenses=['three','lucide','@fontsource-variable/nunito-sans',...['supabase-js','auth-js','functions-js','postgrest-js','realtime-js','storage-js','phoenix'].map(n=>'@supabase/'+n),'tslib'].map(name=>name+'\n'+file('node_modules/'+name+'/'+(name==='tslib'?'LICENSE.txt':name==='@supabase/phoenix'?'LICENSE.md':'LICENSE'),'utf8')).join('\n\n')+'\nRapier 3D\n'+file('Apache-2.0.txt','utf8')
const output=process.argv.includes('--pages')?'docs':'dist'
mkdirSync(output,{recursive:true})
save(output+'/index.html',page.replace('</body>',()=>'<template id="licences">'+licenses.replaceAll('&','&amp;').replaceAll('<','&lt;')+'</template></body>'))
