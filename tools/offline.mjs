import {readFileSync,writeFileSync,readdirSync,mkdirSync} from 'node:fs'
import {build} from 'esbuild'

const path='Museum/Assets/StreamingAssets/Hall/'
const bundle={}
for(const file of readdirSync(path)){
 if(file.endsWith('.meta'))continue
 const mime=file.endsWith('.jpg')?'image/jpeg':file.endsWith('.json')?'application/json':'application/octet-stream'
 bundle[file]='data:'+mime+';base64,'+readFileSync(path+file).toString('base64')
}
const entry=readFileSync('src/main.js','utf8')
  .replace('fetch(root+file)','fetch(globalThis.hallAssets[file])')
  .replace("loader.loadAsync(root+name+'.jpg')","loader.loadAsync(globalThis.hallAssets[name+'.jpg'])")
const js=await build({stdin:{contents:entry,resolveDir:'src'},format:'iife',bundle:true,minify:true,write:false})
const license=readFileSync('docs/three-license.txt','utf8')
const tag='<script>/* '+license+' */\nglobalThis.hallAssets='+JSON.stringify(bundle)+';\n'+js.outputFiles[0].text.replaceAll('</script','<\\/script')+'</script>'
const html=readFileSync('index.html','utf8').replace('<script type="module" src="./station.js"></script>',()=>tag)
mkdirSync('work',{recursive:true})
writeFileSync('work/Museum.html',html)
