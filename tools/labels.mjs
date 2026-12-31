import {createCanvas} from '@napi-rs/canvas'
import fs from 'node:fs'
const canvas=createCanvas(2048,2048), c=canvas.getContext('2d'), tau=2*Math.PI
function frame(x,y,w,h,bg,fg,l=3){
 c.fillStyle=bg;c.fillRect(x,y,w,h); c.strokeStyle=fg;c.lineWidth=l;c.strokeRect(x+10,y+10,w-20,h-20);c.strokeRect(x+18,y+18,w-36,h-36)
}
function label(str,x,y,h,col='#e9dcb9',face='Liberation Serif',width=1000){
 c.fillStyle=col;c.textAlign='center';c.textBaseline='middle';c.font='bold '+h+'px "'+face+'"';c.fillText(str,x,y,width)
}
function tile(i,fn){
 c.save();c.translate(i%4*512,Math.floor(i/4)*512);c.beginPath();c.rect(0,0,512,512);c.clip();fn();c.restore()
}
function badge(){
 c.save();c.translate(256,256)
 function circle(r,col){c.fillStyle=col;c.beginPath();c.arc(0,0,r,0,tau);c.fill()}
 const g='#aa8948',k='#222925',p='#ead6a4'
 circle(254,k);circle(249,g);circle(245,k);circle(240,p);circle(236,k)
 for(let i=0;i<96;i++){c.rotate(tau/96);c.fillStyle=g;c.fillRect(-2,224,4,9)}
 circle(171,g);circle(168,p);circle(161,k);circle(155,g);circle(153,k)
 for(const [str,step,st,rev] of [['RACCOON',.275,-.825,1],['POLICE',.249,.6225,-1]]) {
  c.save();c.rotate(st+(rev<0?Math.PI:0))
  for(let ch of str){c.save();c.translate(0,-197);if(rev<0)c.rotate(Math.PI);label(ch,0,3,52,p);c.restore();c.rotate(step*rev)}
  c.restore()
 }
 for(let s of [-1,1]){c.save();c.translate(193*s,0);circle(10,p);c.restore()}
 for(let i=0;i<5;i++) {
  c.rotate(tau/5)
  for(let s of [-1,1]){c.beginPath();c.moveTo(0,-148);c.lineTo(48*s,-66);c.lineTo(0,0);c.fillStyle=s===1?g:p;c.fill()}
 }
 circle(39,k);circle(36,g);circle(31,k);label('R',0,3,40,p);c.restore()
}
tile(0,()=>{c.fillStyle='#b6a577';c.fillRect(0,0,512,512);badge()})
const signs=['POLICE DESK','WEST OFFICE','EAST OFFICE','RECORDS','R . P . D .','RACCOON POLICE','MAIN HALL','LIBRARY','OPERATIONS','PRESS ROOM','EXIT']
for(let i=0;i<signs.length;i++)tile(i+1,()=>{
 frame(0,0,512,512,i===10?'#153b32':'#24231d','#b69962',5)
 c.scale(1,3.8)
 label(signs[i],256,71,i===4?112:79,i===4?'#fff7cb':'#efe0b7',i>3?'Liberation Sans':'Liberation Serif',438)
})
tile(12,()=>{
 c.fillStyle='#c3b99f';c.fillRect(0,0,512,512)
 label('RACCOON POLICE DEPARTMENT',256,42,26,'#36302a')
 c.fillStyle='#514b41'
 for(let i=0;i<28;i++){
   if(i%6===0)continue
   c.fillRect(40,70+i*14,i%6===5?257:423,1.8)
   for(let j=0;j<16;j++)c.fillRect(40+j*26,66+i*14,12+(i*j*7%13),3)
 }
 label('CONFIDENTIAL',345,460,31,'#80351a')
})
tile(13,()=>{
 for(let i=0;i<13;i++){c.fillStyle=i%2?'#d6cbb4':'#9d3528';c.fillRect(0,i*40,512,41)}
 c.fillStyle='#242c41';c.fillRect(0,0,231,280)
 for(let i=0;i<9;i++)for(let j=0;j<6-i%2;j++)label('★',19+j*38+19*(i%2),18+i*30,18,'#edeada','DejaVu Sans')
})
tile(14,()=>{
 c.fillStyle='#15252b';c.fillRect(0,0,512,512);c.strokeStyle='#b59a5e';c.lineWidth=14;c.strokeRect(14,14,484,484)
 c.save();c.translate(39,25);c.scale(.85,.85);badge();c.restore()
})
tile(15,()=>{
 c.fillStyle='#af8d49';c.fillRect(0,0,512,512)
 for(let i=-1;i<5;i++){c.beginPath();c.moveTo(i*130,0);c.lineTo(i*130+70,0);c.lineTo(i*130+165,512);c.lineTo(i*130+95,512);c.fillStyle='#20211f';c.fill()}
})
fs.writeFileSync('Museum/Assets/StreamingAssets/Hall/print.jpg',canvas.toBuffer('image/jpeg',96))
