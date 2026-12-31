import sharp from 'sharp'
import fs from 'node:fs'
import {gzipSync} from 'node:zlib'
await sharp(fs.readFileSync('work/atlas'),{raw:{width:4096,height:4096,channels:3}}).blur(.67).jpeg({quality:94,chromaSubsampling:'4:4:4'}).toFile('Museum/Assets/StreamingAssets/Hall/light.jpg')
fs.writeFileSync('Museum/Assets/StreamingAssets/Hall/station.bin.gz',gzipSync(fs.readFileSync('work/station.bin'),{level:8}))
