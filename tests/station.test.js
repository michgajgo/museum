import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {slide} from '../src/walk.js'

const base='Museum/Assets/StreamingAssets/Hall/'
const data=JSON.parse(readFileSync(base+'station.json'))
const spawn=()=>({x:0,y:0,z:13.129})
function to(p,x,z,y=null){
 const count=Math.max(1,Math.ceil(Math.hypot(p.x-x,p.z-z)/.04))
 const dx=(x-p.x)/count, dz=(z-p.z)/count
 for(let i=0;i<count;i++) {
   const old=p.y
   slide(data,p,dx,dz)
   assert.ok(Math.abs(old-p.y)<.14)
 }
 if(y!==null){
   assert.ok(Math.hypot(p.x-x,p.z-z)<.14,'Failed to reach '+JSON.stringify([x,z])+' from '+JSON.stringify(p))
   assert.ok(Math.abs(y-p.y)<.01)
 }
}
test('The packed mesh has valid surfaces and indices',()=>{
 const bin=gunzipSync(readFileSync(base+'station.bin.gz'))
 const v=bin.readUInt32LE(0),n=bin.readUInt32LE(4)
 assert.equal(bin.length,8+20*v+4*n)
 let start=0
 for(const batch of data.groups){
  assert.equal(batch.start,start)
  assert.equal(batch.count%3,0)
  assert.ok(data.types[batch.material])
  start+=batch.count
 }
 assert.equal(start,n)
 for(let i=0;i<n;i++)assert.ok(bin.readUInt32LE(8+20*v+4*i)<v)
 for(const {map} of data.types)if(map){
  assert.ok(existsSync(base+map+'.jpg'))
  if(map!=='print')assert.ok(existsSync(base+map+'-n.jpg'))
 }
})
test('The player cannot clip through the desk or the elevated gallery',()=>{
 const p=spawn()
 slide(data,p,0,-18)
 assert.ok(p.z>6.6 && p.z<7.25)
 const g={x:8.7,z:0,y:4.851}
 slide(data,g,-5,0)
 assert.ok(g.x>=7.6 && g.y>4.8)
})
test('Exit via the steps and open gate, then walk back in',()=>{
 const p=spawn()
 to(p,0,31,-.9);to(p,0,12,0)
})
for(const s of [-1,1]){
 test('Climb the ramp, stairs and side gallery '+s,()=>{
  const p=spawn()
  to(p,5.01*s,9.3)
  to(p,4.96*s,.827,.78)
  to(p,4.96*s,-11,4.85);to(p,6*s,-11.84,4.85)
  to(p,8.68*s,-11.84,4.851);to(p,8.68*s,11,4.851)
  to(p,8.68*s,-11.84,4.851);to(p,5*s,-11.84,4.85);to(p,5*s,1,.78)
 })
 test('Both entrances connect to the wing '+s,()=>{
  const p=spawn()
  to(p,9*s,9.12);to(p,9*s,7.74);to(p,18*s,7.74,0)
  to(p,13*s,7.74,0);to(p,13*s,-5.36,0);to(p,16.82*s,-5.36,0)
  to(p,9*s,-5.36,0)
 })
}
