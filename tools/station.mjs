import {at,zone,block,slope,lamp,mat,plaster,ink,stone,light,dark,oak,walnut,wood,brass,gold,iron,black,print,cream,leather,paper,glow,cold,glass,metal,tile,road,quad,panel,box,floor,cyl,turn,ball,bar,ring,figure,finish,pi,cos,sin,rand} from './mesh.mjs'
const S=[-1,1], honey=0xffda96, sky=0xb2e4ff
const green=mat('grey_plaster_02',0x3b674c,1.7,.46), foliage=mat('grey_plaster_02',0x73834a,1.1,.08),boxboard=mat('concrete_floor_02',0xe4ac72,.9),brick=mat('brick_wall_001',0xdaccca,2.5),cement=mat('concrete_floor_02',0xded7c2,3,.16),blocks=mat('large_sandstone_blocks',0xe8e4df,4.6,.12),red=mat('brown_leather',0xf05846,.7,.4)
function trim(m,x,y,z,w,h,d=0.045){box(m,x,y,z,w,h,d)}
function frame(x,y,z,w,h,b=.05,m=walnut){
 for(const s of S){trim(m,x+s*w/2,y,z,b,h+b,b);trim(m,x,y+s*h/2,z,w,b,b)}
}
function carving(x,y,z,w,h,m=brass){
 frame(x,y,z,w,h,.025,m)
 for(let s of S)for(let t of S){
  ring(m,x+s*(w/2-.064),y+t*(h/2-.064),z,.062,.012,12)
  ball(m,x+s*(w/2-.064),y+t*(h/2-.064),z,.03,.03,.014,6)
 }
}
function lantern(x,y,z,yaw=0,power=2.45){
 at(x,y,z,yaw,()=>{
  cyl(brass,0,-.19,.16,.045,.21,10);ball(brass,0,-.196,.032,.107,.16,.047,8)
  bar(brass,[0,-.22,0],[0,-.22,.27],.032)
  turn(brass,0,0,.26,[[0,-.26],[.042,-.24],[.05,-.14],[.131,-.085],[.133,-.06]],16)
  cyl(glow,0,.049,.26,.103,.206,20,.156);cyl(glow,0,.156,.26,.151,.016)
  for(let j of [-1,1])cyl(brass,0,.044+j*.103,.26,.13+j*.028,.018)
  lamp(0,.08,.47,honey,power,5.8,.17,.65)
 })
}
function beam(m,x,y,z,w,h,d,slope){
 at(x,y,z,0,()=>box(m,0,0,0,w,h,d),0,slope)
}
function arch(r,y,d,t,m,n=22){
 for(let j=0;j<n;j++){
  const a=pi*(j+.5)/n
  const R=r+t/2
  at(cos(a)*R,y+sin(a)*R,0,0,()=>box(m,0,0,0,pi*(R+.015)/n+.008,t,d,false,0),a-pi/2)
 }
}
function arcade(z,s,y,w,h){
 at(s*7.48,y,z,-s*pi/2,()=>{
  let r=w/2-.34
  arch(r,h,.72,.325,stone)
  at(0,0,.376,0,()=>arch(r-.015,h,.09,.093,walnut,26))
  at(0,0,.374,0,()=>arch(r+.234,h,.113,.072,dark,24))
  for(let i=0;i<18;i++){
   let l=(i/9-1)*w*.5,r=l+w/18
   let H=x=>h+Math.sqrt(Math.max(0,w*w/4-x*x))
   quad(plaster,[l,H(l),.28],[r,H(r),.28],[r,4.78,.28],[l,4.78,.28],{two:true,density:0})
  }
  box(light,0,h+r+.175,.345,.24,.46,.18)
 })
}
function pier(x,y,z,H,kind=0){
 const w=kind===1?.74:.64, shaft=kind===1?walnut:stone
 box(shaft,x,y+H/2,z,w,H,w,true)
 for(let s of S){
  box(kind===1?wood:plaster,x+s*w*.519,y+H/2,z,.02,H-.63,w*.74)
  box(kind===1?wood:plaster,x,y+H/2,z+s*w*.519,w*.74,H-.63,.02)
 }
 for(const [b,h,t,m] of [[.12,.24,.24,dark],[.284,.08,.16,light],[.38,.11,.095,shaft],[.494,.054,.13,brass],[H-.32,.07,.077,dark],[H-.2,.135,.145,shaft],[H-.086,.095,.23,light],[H-.013,.062,.292,dark]]){
  box(m,x,y+b,z,w+t,h,w+t,false,.5)
 }
}
function railing(x,z,len,angle,y0,y1=y0,style=0){
 const h=y1-y0,l=Math.hypot(h,len),m=style?iron:walnut
 at(x,y0,z,angle,()=>{
  const n=Math.ceil(len/(style?.36:.307))
  for(let i=0;i<=n;i++){
   let t=i/n,yp=h*t
   if(i===0||i===n||i%14===0){
    box(m,0,yp+.55,t*len,.215,1.1,.215)
    for(let y of [.12,.95,1.083])box(y===.95?brass:m,0,yp+y,t*len,.275,.072,.275)
    ball(brass,0,yp+1.16,t*len,.072,.085,.072,8)
   }else if(!style){
    turn(walnut,0,yp,t*len,[[.08,.075],[.08,.215],[.058,.26],[.047,.34],[.077,.45],[.079,.51],[.046,.62],[.036,.74],[.068,.82],[.069,.94]],8)
   }else{cyl(m,0,yp+.515,t*len,.02,.88,6);cyl(brass,0,yp+.76,t*len,.038,.064,6)}
  }
  let ang=-Math.atan2(h,len)
  for(let [offset,w,t,M] of [[.09,.152,.13,m],[.921,.135,.076,m],[.978,.16,.035,brass],[1.02,.178,.061,walnut]]){
   beam(M,0,h*.5+offset,len/2,w,t,l,ang)
  }
  for(let j=0;j<Math.ceil(len);j++)block(0,(j+.5)*len/Math.ceil(len),.17,len/Math.ceil(len),h*(j+.5)/Math.ceil(len)-.27,1.45)
 })
}
function stairs(x,w,z0,z1,y0,y1,n,ramp=false){
 const dz=(z0-z1)/n,dy=(y1-y0)/n
 slope(x,w,z0,z1,y0,y1)
 if(ramp){
  const ang=Math.atan2(y1-y0,z0-z1)
  beam(light,x,(y0+y1)/2-.065,(z0+z1)/2,w,.12,Math.hypot(z0-z1,y1-y0),ang)
  for(let s of S)beam(dark,x+s*(w*.5-.18),(y0+y1)/2+.004,(z0+z1)/2,.068,.013,Math.hypot(z0-z1,y1-y0),ang)
  return
 }
 for(let i=0;i<n;i++){
  let y=y0+(i+1)*dy,z=z0-(i+.5)*dz
  box(stone,x,(y+y0)/2-.023,z,w,y-y0-.024,dz)
  box(i%3===1?stone:light,x,y-.036,z+.018,w+.04,.072,dz+.044)
  box(brass,x,y-.025,z+dz/2+.042,w,.033,.015)
 }
}
function door(x,y,z,ang,w,id,open=false){
 at(x,y,z,ang,()=>{
  for(let s of S){box(walnut,s*(w/2+.078),1.49,0,.178,2.98,.43,true)
   box(wood,s*(w/2+.06),1.55,.221,.054,2.89,.07)
   at(s*w/2,0,0,open?s*1.36:0,()=>{
    let dx=-s*w/4
    box(oak,dx,1.43,0,w/2,2.86,.114,true)
    for(let j of S){
     trim(ink,dx,1.934,j*.062,w*.39,1.26)
     frame(dx,1.934,j*.098,w*.398,1.256,.057)
     frame(dx,.693,j*.074,w*.401,.90,.049)
     for(let t of [-1,0,1])box(brass,dx+w*t*.105,1.94,j*.091,.016,1.223,.015)
     box(brass,dx*1.68,1.18,j*.096,.109,.42,.038)
     ball(gold,dx*1.68,1.13,j*.158,.057)
    }
   })
  }
  for(let a of [2.92,3.095])box(walnut,0,a,0,w+.56,.14,.54)
  if(id>0)panel(id,0,3.29,.264,Math.min(w,2.38),.502)
 })
}
function windows(x,y,z,ang,w,h){
 at(x,y,z,ang,()=>{
  box(black,0,0,0,w+.28,h+.34,.154)
  box(glass,0,0,.087,w,h,.046)
  frame(0,0,.137,w,h,.124,dark)
  for(let j=-2;j<=2;j++)box(iron,j*w/6,0,.171,.039,h,.045)
  for(let j of [-.34,0,.34])box(iron,0,h*j,.16,w,.064,.067)
  box(stone,0,-h*.5,.067,w+.44,.143,.48)
 })
}
function banner(x,y,z,a,id,w,h){
 at(x,y,z,a,()=>{
  bar(brass,[-w*.63,0,0],[w*.63,0,0],.04)
  for(let i=0;i<22;i++){
   function p(i,t){return [(i/22-.5)*w,-t*h+.105*sin(i*.31)*t,sin(i*.94)*.085+.14*t+.04*cos(i*2.34)]}
   let uv=(i,t)=>[(id%4+.01+.98*i/22)/4,(Math.floor(id/4)+.01+t*.98)/4]
   quad(print,p(i,1),p(i+1,1),p(i+1,0),p(i,0),{uv:[uv(i,1),uv(i+1,1),uv(i+1,0),uv(i,0)],density:0,two:true})
  }
 })
}
function hall(){
 floor(tile,0,.22,21.86,26.74,0,1.85)
 slope(0,21.7,13.68,-13.12,0,0)
 box(plaster,0,7.47,-13.26,22,14.94,.38,true)
 box(ink,0,14.86,0,22,.34,27.2)
 box(plaster,0,9.18,13.66,22,11.62,.38,true)
 for(let s of S){
  box(plaster,s*6.235,1.7,13.65,9.53,3.4,.38,true)
  frame(s*5.14,2.25,13.4,3.23,2.45,.112)
  windows(s*8.65,2.28,13.31,pi,2.4,3.57)
  lantern(s*2.14,2.53,13.42,pi,2.85)
  box(stone,s*9.076,4.654,0,3.64,.394,26.82,true)
  slope(s*9.076,3.64,13.2,-12.98,4.851,4.851)
  for(let [a,b] of [[-13,-6.56],[-4.16,6.54],[8.94,13.69]]){
   at(s*10.93,0,(a+b)/2,-s*pi/2,()=>{
    box(plaster,0,2.23,0,b-a,4.51,.346,true)
    box(walnut,0,.75,.209,b-a,1.506,.175)
    for(let y of [.128,1.426,1.524])box(wood,0,y,.312,b-a,.066,.128)
    for(let j=0;j<Math.floor((b-a)/1.28);j++)frame(-.5*(b-a)+.72+j*1.28,.78,.304,1.1,1.07)
   })
  }
  box(plaster,s*10.93,9.31,0,.35,10.72,27.22,true)
  for(let z of [-5.36,7.74]){
   box(stone,s*10.93,3.78,z,.35,1.58,2.408)
   door(s*10.93,0,z,-s*pi/2,2.39,z>0?(s<0?2:3):(s<0?4:10),true)
  }
  let positions=[-12.66,-7.48,-2.3,2.88,8.06,13.24]
  positions.forEach((z,i)=>{
   pier(s*7.48,0,z,2.84)
   pier(s*7.48,4.85,z,3.02)
   if(i<5){
    arcade(z+2.59,s,0,5.18,2.61)
    arcade(z+2.59,s,4.85,5.18,2.72)
    if(i>0)railing(s*7.5,z+.3,4.58,0,4.851)
    windows(s*10.66,10.78,z+2.59,-s*pi/2,2.46,5.56)
    at(0,10.205,z,pi/2,()=>arch(7.43,0,.33,.17,walnut,31))
   }
   if(i===2||i===4||i===1)lantern(s*7.098,2.65,z,-s*pi/2,i===4?3.95:3.35)
   if(i===3||i===1)lantern(s*7.098,7.62,z,-s*pi/2,2.14)
   if(i===1||i===3||i===4)banner(s*6.97,10.93,z+.65,-s*.8,s<0?13:14,1.38,3.11)
  })
  for(let y of [4.29,4.41,4.73,4.828,9.66,9.84,10.032])box(y===4.73?brass:walnut,s*7.46,y,0,.83,.108,26.84)
  for(let z of [-9.5,-.98,10.87])lantern(s*10.68,2.93,z,-s*pi/2,1.54)
  pier(s*3.92,0,5.86,14.41,1)
  pier(s*3.92,4.85,-10.3,9.56)
  for(let y of [1.27,1.351,4.055,4.15,4.221,7.32,7.46,10.2]){
   box(y===4.15||y===1.351?brass:walnut,s*3.92,y,5.86,.948,.072,.948)
  }
  lantern(s*3.92,3.44,6.26,0,2.14)
  windows(s*1.74,9.21,-12.92,0,2.53,8.05)
  windows(s*6.57,8.37,-12.92,0,1.8,4.294)
  for(let z of [-10,-6,-2,2,6,10])box(walnut,s*5.58,13.947,z,10.61,.41,.27)
 }
 door(0,0,13.57,pi,2.94,7,true)
 for(let i=-3;i<=3;i++)box(iron,i*.742,14.38,-2,.065,.145,19)
 for(let i=-5;i<=4;i++)box(iron,0,14.41,-1.9+i*1.9,5.65,.175,.092)
 box(glass,0,14.584,-2,5.53,.107,19.15)
 box(stone,0,4.63,-11.127,15,.44,4.364,true)
 slope(0,15.08,-8.944,-13.3,4.85,4.85)
 for(let s of S){
  railing(s*7.25,-8.97,.93,-s*pi/2,4.85)
  stairs(4.975*s,2.65,-1.14,-8.96,.78,4.85,24)
  for(let x of [3.596,6.354]){
    railing(x*s,-8.96,7.82,0,4.85,.78)
    beam(stone,x*s,2.643,-5.05,.279,.35,8.82,.48)
    block(x*s,-5.052,.25,7.78,.695,3.4)
  }
  stairs(5.55*s,2.47,7.39,3.26,0,.78,1,true)
  railing(s*4.21,3.28,4.11,0,.78,0)
  for(let z of [1.38,-4.31,-7])lantern(6.952*s,2.36,z,-s*pi/2,2.23)
 }
 stairs(0,7.19,5.055,3.26,0,.78,5)
 box(stone,0,.375,-4.885,13.82,.75,16.294)
 floor(light,0,-4.884,13.85,16.296,.78)
 slope(0,13.85,3.264,-13.02,.78,.78)
 for(let s of S)railing(6.938*s,-8.903,12.24,0,.78,.78,1)
 box(plaster,0,2.808,-6.33,7.104,4.035,5.413,true)
 box(dark,0,4.809,-6.33,7.158,.186,5.45)
 slope(0,7.199,-3.605,-9.2,4.902,4.902)
 for(let y of [1.169,4.201,4.46,4.63,4.793])box(y===4.46?gold:stone,0,y,-3.588,7.21,.095,.21)
 for(let x of [-2.566,0,2.566]){
  trim(stone,x,2.797,-3.594,1.936,2.766,.094)
  carving(x,2.8,-3.522,1.758,2.587)
  if(x)lantern(x,2.586,-3.464,0,3.7)
 }
 for(let s of S)railing(s*3.439,-8.865,5.185,0,4.905)
 railing(-3.428,-3.675,6.85,pi/2,4.9)
 ring(brass,0,4.674,-3.5,1.688,.13,64)
 at(0,4.663,-3.504,0,()=>cyl(light,0,0,0,1.677,.156,48),0,pi/2)
 for(let j=0;j<36;j++){
  let a=j*pi/18;ball(gold,1.386*cos(a),4.69+1.386*sin(a),-3.4,.04)
 }
 let z=-2.073
 for(let [r,y,h,m] of [[1.931,.915,.27,dark],[1.85,1.116,.13,gold],[1.674,1.425,.52,stone],[1.757,1.734,.135,brass],[1.85,1.87,.17,dark],[1.71,2.007,.118,gold],[1.65,2.13,.144,light]])cyl(m,0,y,z,r,h,56)
 block(0,z,3.22,3.12,.78,1.43)
 for(let j=0;j<13;j++){
  let a=(j-6)*.246
  at(1.67*sin(a),1.422,z+1.67*cos(a),a,()=>ring(brass,0,0,0,.139,.019,16))
 }
 figure(0,2.202,z)
 lamp(0,3.771,-.268,0xffe7bc,3.64,6,.56)
 lamp(-1.75,7.191,-.388,0xfff4cd,15.8,10,1.04,0,.35)
 lamp(1.25,6,-3.026,honey,6.84,5,.44)
 lamp(-.5,11,-3,sky,22,16,1.95,0,.12)
 lamp(.11,5.81,8.72,0xffeec5,22,9.4,1.26,0,.4)
 lamp(0,7.69,-11.252,sky,10,7,.87)
 for(let z of [-9,-3,3,9])for(let s of S)lamp(s*9,7.28,z,sky,1.844,6,.43)
}
const shade=mat('marble_01',0xbeb65e,.67,.65,1.5),blue=mat('grey_plaster_02',0x647887,.75,.18)
function papers(x,y,z,count=1,spread=.1){
 for(let i=0;i<count;i++){
  at(x+spread*(rand()-.5),y+.003+i*.002,z+spread*(rand()-.5),(rand()-.5)*3.68,()=>{
   if(i%3===1)floor(paper,0,0,.254,.328,0,0)
   else quad(print,[-.122,0,.16],[.122,0,.16],[.122,0,-.16],[-.122,0,-.16],{tileId:12,density:0})
  })
 }
}
function books(x,y,z,n){
 for(let i=0;i<n;i++){
  at(x,y+i*.078,z,.74*(rand()-.5),()=>{
   const m=[leather,green,oak,blue,black,red][Math.floor(rand()*6)]
   box(m,0,.039,0,.294,.078,.234)
   box(paper,.028,.037,0,.251,.056,.242)
   for(let s of S)box(gold,-.116,.037,s*.121,.018,.06,.006)
  })
 }
}
function carton(x,y,z,w=.68,h=.42){
 box(boxboard,x,y+h*.5,z,w,h,w*.77)
 box(paper,x,y+h-.058,z,w*1.022,.079,w*.793)
 trim(cream,x,y+h*.446,z+w*.39,w*.39,.128,.005)
 box(ink,x,y+h*.54,z+w*.4,w*.21,.033,.014)
}
function cart(x,z,theta){
 at(x,0,z,theta,()=>{
  block(0,0,1.7,.865,0,1.2)
  for(let s of S)for(let k of S){
   ball(black,s*.68,.093,.35*k,.087,.086,.039)
   cyl(iron,s*.68,.182,.35*k,.029,.148,8)
  }
  box(metal,0,.247,0,1.81,.102,.88)
  for(let s of S)bar(metal,[.788,.22,s*.373],[.902,1.22,s*.373],.04)
  bar(metal,[.902,1.22,-.373],[.902,1.22,.373],.043)
  box(green,.373,.586,0,.898,.599,.744)
  box(metal,.373,.877,0,.934,.061,.76)
  carton(-.493,.3,.034,.64);carton(-.41,.726,-.04,.523,.285)
  books(.36,.914,0,2)
 })
}
function banker(x,y,z){
 at(x,y,z,.27,()=>{
  turn(brass,0,0,0,[[.169,0],[.169,.037],[.098,.066],[.046,.08],[.02,.145],[.016,.36],[.05,.389],[0,.405]])
  bar(brass,[-.277,.374,0],[.277,.374,0],.016)
  for(let s of S)bar(brass,[.26*s,.374,0],[.26*s,.569,.046],.012)
  at(0,.556,.089,pi/2,()=>{
   ball(shade,0,0,0,.161,.112,.248,16)
   ball(glow,0,-.052,0,.163,.063,.242,12)
  })
  lamp(0,.365,.162,0xffdc9c,1.29,2.91,.107,.42)
 })
}
function typewriter(x,y,z){
 at(x,y,z,-.19,()=>{
  box(black,0,.043,0,.53,.076,.416)
  box(iron,0,.128,-.102,.482,.146,.235)
  bar(black,[-.297,.239,-.141],[.297,.239,-.141],.046,12)
  for(let i=-4;i<=4;i++)for(let j=0;j<3;j++)
   cyl(metal,i*.047+.009*j,.101+.021*j,.165-.055*j,.016,.029,7)
  trim(paper,0,.312,-.146,.279,.159,.007)
  box(brass,0,.171,.019,.38,.018,.012)
 })
}
function fan(x,y,z){
 at(x,y,z,-.33,()=>{
  cyl(brass,0,.038,0,.128,.049)
  cyl(iron,0,.15,0,.028,.234)
  for(let r of [.101,.158,.202])ring(brass,0,.345,0,r,.009,20)
  for(let i=0;i<14;i++){
   let a=i*pi/7
   bar(iron,[0,.345,.056],[.196*cos(a),.345+.196*sin(a),0],.004,5)
  }
  for(let i=0;i<4;i++)at(0,.345,0,0,()=>ball(ink,.115,0,-.04,.084,.046,.017,8),i*pi/2+.45)
  ball(gold,0,.345,.04,.039,.039,.025,8)
 })
}
function desk(x,z,angle,w,fancy=false){
 at(x,0,z,angle,()=>{
  box(walnut,0,.53,0,w,1.06,.88,true)
  for(let [y,t,m] of [[.085,.17,wood],[.221,.052,brass],[.94,.051,brass],[1.02,.117,oak],[1.105,.063,light]])box(m,0,y,0,w+.156,t,1.018)
  let n=fancy?5:2
  for(let i=0;i<n;i++){
   let X=-w/2+(i+.5)*w/n
   trim(oak,X,.586,.461,w/n-.15,.584)
   frame(X,.585,.491,w/n-.171,.552,.033,wood)
   frame(X,.585,.501,w/n-.251,.479,.014,brass)
  }
  for(let s of S){
   let a=s*w*.5
   cyl(walnut,a,.552,0,.44,1.037,24)
   for(let [y,r,H,m] of [[.1,.515,.143,wood],[.242,.467,.048,brass],[.976,.502,.087,brass],[1.048,.521,.089,oak],[1.115,.505,.051,light]])cyl(m,a,y,0,r,H,24)
  }
  block(0,0,w+.815,.949,0,1.13)
  banker(-w*.34,1.144,0);typewriter(w*.338,1.138,.031)
  books(-w*.203,1.139,-.101,3)
  papers(-w*.105,1.142,.188,5,.38)
  papers(w*.152,1.144,-.11,3,.163)
  if(fancy){
   fan(-.415,1.147,-.082)
   for(let j=0;j<8;j++){
    const h=.188+rand()*.146
    box([walnut,blue,leather,green][j%4],-1.592+.076*j,1.14+h/2,-.186,.068,h,.194)
   }
   cyl(brass,.86,1.164,.106,.105,.047)
   ball(gold,.86,1.212,.106,.074,.04,.074)
   cyl(gold,.86,1.27,.106,.024,.047)
   at(-1.96,0,.19,0,()=>{
     cyl(brass,0,1.965,0,.022,1.66,10)
     box(walnut,0,2.616,0,1.39,.327,.085)
     panel(1,0,2.616,.045,1.37,.311)
    })
  }
 })
}
function bench(x,z,a){
 at(x,0,z,a,()=>{
  box(leather,0,.544,0,2.35,.151,.715,true)
  box(walnut,0,.401,0,2.392,.159,.754)
  box(leather,0,.886,-.318,2.37,.617,.138)
  box(oak,0,1.239,-.32,2.46,.09,.193)
  for(let s of S){
   for(let k of S)box(walnut,s*1.123,.225,k*.278,.123,.451,.106)
   box(walnut,s*1.14,.726,0,.123,.357,.677)
   box(brass,s*1.14,.914,0,.139,.04,.73)
   for(let i=0;i<5;i++)ball(brass,s*(.113+i*.229),.963,-.243,.018,.018,.017,6)
  }
 })
}
function plant(x,y,z){
 at(x,y,z,0,()=>{
  cyl(brass,0,.314,0,.219,.628,18,.345);cyl(dark,0,.652,0,.328,.068)
  for(let i=0;i<27;i++){
   let L=.435+rand()*.641,h=.86+rand()*.771
   at(0,.65,0,i*2.4,()=>{
    const p=(t,s)=>[s*sin(t*pi)*.075,h*t-t*t*L*.926+.03*Math.abs(s),L*t*t]
    for(let j=0;j<6;j++)for(let s of S)quad(i%3===0?green:foliage,p(j/6,0),p(j/6,s),p((j+1)/6,s),p((j+1)/6,0),{density:0,two:true})
   })
  }
 })
}
function reception(){
 desk(0,6.181,.012,4.78,true)
 cart(-1.824,7.468,.354)
 cart(5.803,10.481,-.59)
 for(let s of S){
  bench(s*9.897,4.331,-s*pi/2)
  bench(s*9.897,1.314,-s*pi/2)
  bench(s*6.096,12.69,pi)
  plant(s*2.702,.783,2.355)
  plant(s*6.17,4.863,-12.54)
  plant(s*9.46,0,-11.734)
  for(let j=0;j<3;j++)carton(s*(3.023+j*.219),j*.422,5.672,.55)
  at(s*7.065,2.331,10.46,-s*pi/2,()=>{
   box(walnut,0,0,0,2.459,1.534,.127)
   frame(0,0,.072,2.422,1.493,.06,brass)
   for(let j=0;j<11;j++)at(rand()*1.75-.863,rand()*.894-.427,.071+.002*j,0,()=>panel(12,0,0,0,.31,.432),(rand()-.5)*.27)
   block(0,0,2.44,.14,-2.34,3.1)
   for(let u of [-1,1])cyl(iron,u*1.09,-1.455,0,.032,1.824,8)
  })
 }
 for(let j=0;j<59;j++){
  let x=(rand()-.5)*16,z=4.8+rand()*8.017
  if(z<7&&Math.abs(x)<7||Math.abs(x)<1.7&&z>8)continue
  papers(x,.001,z,1)
 }
 books(1.16,.012,7.368,2)
 books(1.492,.012,7.48,1)
 for(let j=0;j<4;j++)carton(-5.104,.419*j,10.682,.68,.408)
 papers(-1.62,.006,8.215,3,.728)
}
function bookcase(x,z,theta,full=true){
 at(x,0,z,theta,()=>{
  box(wood,0,1.28,0,1.86,2.56,.45,true)
  for(let s of S)box(walnut,.921*s,1.28,.125,.071,2.56,.498)
  for(let j=0;j<7;j++){
   const y=.14+j*.39
   box(walnut,0,y,.132,1.84,.057,.54)
   if(j>=6)continue
   let a=-.855
   if(full)for(let i=0;i<14;i++){
    const w=.074+rand()*.067,h=.242+rand()*.103
    let m=[blue,walnut,oak,red,leather,green][rand()*6|0]
    box(m,a+w/2,y+h/2+.033,.263,w,h,.261)
    if(i%2)box(gold,a+w/2,y+h*.65,.396,w-.009,.014,.005)
    a+=w+.014
    if(a>.76)break
   }
   else for(let i=-1;i<=1;i++){
    box(ink,i*.57,y+.209,.304,.542,.327,.14)
    trim(paper,i*.57,y+.246,.378,.205,.079,.009)
    trim(metal,i*.57,y+.138,.402,.147,.026,.045)
   }
  }
 })
}
function wings(s){
 zone(s<0?1:2)
 const X=19.332*s
 floor(cement,X,-.319,16.95,25.76,0,.984)
 slope(19.198*s,17.13,12.466,-13.133,0,0)
 box(plaster,X,4.422,-.313,16.948,.244,25.86)
 for(let k of S){
  const z=k===1?12.48:-13.137
  box(plaster,X,2.117,z,16.953,4.512,.244,true)
  box(walnut,X,.655,z-k*.172,16.957,1.31,.122)
  for(let i of [-5.9,-2.05,2.05,5.9])windows(X+i,2.464,z-k*.188,k===1?pi:0,2.54,2.271)
 }
 box(brick,27.66*s,2.14,-.22,.225,4.42,25.78,true)
 for(let z of [-10,-6,-2,2,6,10])windows(27.43*s,2.388,z,-s*pi/2,2.146,2.971)
 for(let [a,b] of [[-13.03,-6.48],[-4.24,6.61],[8.85,12.5]]){
  let x=15.265*s
  box(plaster,x,2.22,(a+b)/2,.23,4.446,b-a,true)
  box(walnut,x-.153*s,.57,(a+b)/2,.14,1.14,b-a)
  box(wood,x-.153*s,1.163,(a+b)/2,.195,.095,b-a)
 }
 for(let z of [-5.36,7.735])door(15.258*s,0,z,-s*pi/2,2.23,z>0?(s===1?10:2):(s===1?9:4),true)
 for(let i of [-10.14,.54,10.947]){
  lamp(13.26*s,3.845,i,0xd8e9e9,3.3,7,.536,.23)
  box(iron,13.26*s,4.222,i,1.29,.19,.411)
  box(cold,13.26*s,4.106,i,1.119,.045,.313)
 }
 bench(s*14.47,1.6,-s*pi/2)
 for(let z of [-2.483,3.732,-9.26])lantern(s*11.152,2.23,z,s*pi/2,1.548)
 for(let [a,b] of [[15.32,22.383],[24.804,27.69]]){
  box(plaster,s*(a+b)*.5,2.1,.25,b-a,4.468,.259,true)
  for(let k of S)box(walnut,s*(a+b)*.5,.623,.25+k*.194,b-a,1.245,.119)
 }
 door(s*23.594,0,.25,0,2.42,s===1?9:4,true)
 for(let x of [18.27,24.84]){
  for(let z of [-9,-3.402,3.549,9.15]){
   box(iron,x*s,4.225,z,1.79,.153,.312)
   box(cold,x*s,4.112,z,1.61,.09,.234)
   lamp(x*s,3.95,z,s<0?0xffeac3:0xc1eaff,5.127,7.12,.51,.196)
  }
 }
 for(let x of [16.623,18.8,21.015]){
  bookcase(x*s,1.014,0,false)
  bookcase(x*s,-.46,pi,s<0)
 }
 for(let z of [4.112,8.622]){
  desk(20.224*s,z,.02*s,2.02)
  bench(23.875*s,z,-s*pi/2)
  books(19.986*s,1.143,z,4)
  papers(21.31*s,.01,z+.6,4,1.21)
  for(let i=0;i<4;i++)carton(26.7*s,.424*i,z,.728)
 }
 if(s<0){
  for(let x of [18,21.76,25.438])for(let z of [-10.54,-8.42,-6.298]){
   bookcase(x*s,z,pi/2,(z<-10&&x<25))
   bookcase(x*s-.51,z,-pi/2,false)
  }
 }else{
  for(let x of [18,21.224,24.44])for(let z of [-4,-6,-8.42])bench(x,z,pi)
  desk(21.214,-11.119,0,2.35)
  banner(21.214,4.108,-12.65,0,14,1.83,2.31)
 }
 cart(12.314*s,-11.55,-.76)
 papers(s*13.024,.005,-1.29,6,1.52)
}
const paint=mat('grey_plaster_02',0x21303c,1.55,.86),white=mat('concrete_floor_02',0xe1e0cd,2.3,.69),windscreen=mat('grey_plaster_02',0x1f3946,1.9,.86),tail=mat('',0xe22413,1,0,.76),radiant=mat('print',0xffffff,1,.05,1.26)
function cruiser(x,z,a,police=true){
 at(x,-.9,z,a,()=>{
  let body=police?paint:ink
  block(0,0,2.05,4.86,.05,1.66)
  box(body,0,.594,0,1.961,.586,4.831)
  box(body,0,.916,0,1.902,.176,4.695)
  for(let s of S){
   box(black,0,.503,2.42*s,2.02,.189,.126)
   box(metal,0,.594,2.472*s,2.01,.042,.079)
   at(0,0,s*2.423,s<0?pi:0,()=>{
    for(let j of S){
     box(s>0?tail:light,j*.689,.759,0,.438,.192,.061)
     box(black,j*.744,.752,.036,.027,.196,.025)
    }
    if(s===-1)for(let i=-3;i<=3;i++)box(iron,i*.104,.741,.036,.038,.207,.024)
    panel(12,0,.675,.054,.384,.167)
   })
   for(let k of S){
    at(s*.956,.34,k*1.529,pi/2,()=>{
     at(0,0,0,0,()=>{
      cyl(black,0,0,0,.366,.186,20)
      cyl(iron,0,s*.097,0,.239,.045,16)
      cyl(metal,0,s*.123,0,.152,.028,14)
     },0,pi/2)
    })
    box(police?white:body,.982*s,.681,.588*k,.051,.598,1.129)
    box(metal,.999*s,.841,.599*k+.265,.049,.032,.201)
   }
   box(iron,1.013*s,.539,0,.019,.079,2.262)
   at(.954*s,1.13,-.915,0,()=>ball(body,.051*s,0,0,.165,.07,.096))
   at(s*.936,1.262,0,0,()=>box(windscreen,0,0,0,.049,.563,2.078),.321*s)
   beam(windscreen,0,1.251,s*1.267,1.755,.048,.69,-s*.795)
   for(let j of [-1,0,1])at(s*.972,1.256,j*.974,0,()=>box(body,0,0,0,.058,.602,.084),s*.345)
  }
  box(body,0,1.551,0,1.785,.086,2.136)
  if(police){
   box(iron,0,1.638,0,1.477,.08,.323)
   for(let s of S){box(s===1?tail:blue,s*.437,1.729,0,.62,.132,.29);panel(0,s*1.009,.712,-.627,.444,.427,s*pi/2)}
  }
 })
}
function barricade(x,z,angle){
 at(x,-.9,z,angle,()=>{
  box(iron,0,.724,0,2.602,.332,.147)
  for(let s of S){
   box(wood,s*1.028,.504,0,.089,1.01,.118)
   box(iron,s*1.028,.082,0,.17,.162,.85)
   panel(15,0,.712,s*.083,2.543,.287,s===1?0:pi)
   ball(tail,s*1.027,1.066,0,.069)
  }
  block(0,0,2.594,.195,0,1.04)
 })
}
function outside(){
 zone(3)
 floor(road,0,23.16,29.289,17.97,-.9,1.48)
 slope(0,29,31.677,18.166,-.9,-.9)
 for(let s of S)slope(s*9.04,10.83,18.2,13.229,-.9,-.9)
 box(blocks,0,-.465,14.851,7.382,.898,2.88)
 floor(cement,0,14.954,7.383,2.844,0)
 slope(0,7.38,16.336,13.359,0,0)
 stairs(0,7.331,18.18,16.325,-.9,0,6)
 for(let s of S){
  box(blocks,s*8.215,4.397,13.996,13.386,10.598,.298,true)
  box(blocks,s*14.595,1.43,22.606,.286,4.682,17.19,true)
  box(brick,s*11.535,3.286,14.59,6.045,8.965,1.412,true)
  for(let x of [4.56,7.255,10.39,13.065]){
   windows(x*s,4.252,14.181+(x>8?1.21:0),0,1.436,4.763)
  }
  pier(s*3.074,-.025,15.619,5.25)
  lantern(2.263*s,2.733,14.148,0,3.32)
  lantern(3.074*s,3.114,16.097,0,1.96)
  banner(s*4.433,5.09,15.034,-s*.97,s===1?14:13,1.355,2.576)
  for(let z of [17.23,20.82,24.41,28])lantern(s*14.393,1.926,z,-s*pi/2,1.21)
 }
 box(blocks,0,7.067,13.983,3.166,5.892,.379)
 box(blocks,0,5.407,15,7.023,.342,2.665)
 box(walnut,0,5.25,16.332,7.221,.143,.161)
 box(cement,0,5.608,16.332,7.567,.168,.212)
 panel(5,0,3.692,14.222,2.52,.928,0,radiant)
 panel(6,0,3.097,14.226,2.453,.233,0,radiant)
 box(cold,0,4.367,14.613,1.182,.076,.128)
 lamp(0,4.115,14.738,0xe1f4f4,5.24,6,.26,.58)
 lamp(0,5.758,18.404,0x85c4ff,18.113,13,1.467)
 for(let s of S){
  at(s*2.28,-.9,24.75,0,()=>{
   box(blocks,0,2.393,0,.828,4.796,1.158,true)
   for(let y of [.208,.482,3.371,4.33,4.609])box(y===3.371?brass:stone,0,y,0,.968,.164,1.209)
   lantern(0,2.579,.605,0,s===1?1.445:3.791)
   lantern(0,2.579,-.605,pi,1.021)
   at(-.453*s,0,0,1.192*s,()=>{
    block(-s*.885,0,1.774,.084,0,3.38)
    for(let j=0;j<=11;j++){
     let x=-s*j*.161
     cyl(iron,x,1.624,0,.024,3.226,7)
     cyl(brass,x,3.319,0,.059,.212,6,.001)
    }
    for(let y of [.167,.344,1.349,2.875,3.145])box(iron,-s*.885,y,0,1.774,.069,.092)
   })
  })
  box(blocks,s*8.68,-.339,24.752,12.049,1.122,.746,true)
  for(let j=0;j<=45;j++){
   let x=s*(2.767+j*.256)
   cyl(iron,x,1.258,24.752,.034,2.475,8)
   cyl(iron,x,2.58,24.752,.066,.193,7,.007)
  }
  for(let y of [.37,1.868,2.284])box(iron,s*8.68,y,24.752,12.049,.064,.062)
  for(let z of [17.911,21.439]){
   for(let k=0;k<3;k++)at((6.88+2.51*k)*s,0,z,0,()=>{
    cyl(wood,0,1.226,0,.19,4.204,8,.105)
    for(let i=0;i<14;i++){
     let a=rand()*2*pi,r=rand()*1.265,y=2.668+rand()*2.644
     bar(wood,[0,1.706,0],[r*cos(a),y,r*sin(a)],.061,6)
     ball(i%2?green:foliage,r*cos(a),y,r*sin(a),.907,.827,1.039,7)
    }
   })
  }
  for(let x of [11.642,12.664])carton(s*x,-.9,26.8)
 }
 at(0,0,24.72,0,()=>arch(1.847,2.367,1.184,.76,blocks,24))
 at(0,0,25.325,0,()=>arch(1.836,2.364,.083,.154,iron))
 box(blocks,0,4.633,24.744,6.076,1.812,1.348)
 for(let y of [3.863,5.589])box(dark,0,y,24.744,6.46,.162,1.576)
 for(let s of S){
  panel(5,0,4.958,24.74+s*.71,3.58,1.018,s===1?0:pi,radiant)
  panel(6,0,4.127,24.74+s*.725,3.242,.464,s===1?0:pi,radiant)
  lamp(0,4.455,24.74+s*.959,0xc7e2e9,2.921,6,.313,.18)
 }
 cruiser(-4.33,28.163,-.285)
 cruiser(5.616,27.782,-2.329,false)
 cruiser(7.279,20.787,1.177)
 cruiser(-6.663,19.603,-1.586,false)
 barricade(3.544,29.061,.332)
 barricade(-1.971,22.24,.53)
 barricade(-8.346,29.157,-.517)
 for(let x of [-11,-4.2,4.2,11])lamp(x,4.456,29.86,0x8fbde5,9.66,10,.66)
 for(let x of [-11,-8,-5,-2,1,4,7,10])box(cream,x,-.89,30.061,1.76,.013,.073)
 box(brick,0,3.103,32.108,29.515,8.2,.44,true)
 for(let x of [-12,-9,-6,-3,0,3,6,9,12])windows(x,3.854,31.772,pi,1.604,3.23)
 for(let x of [-6.44,5.213])lantern(x,2.123,31.881,pi,3.121)
}
lamp(-2.2,2.37,8.708,0xffe2ae,1.47,4.73,.85);lamp(3.32,2.77,8.449,0xffe2ae,1.24,5.66,.54);lamp(0,3.015,22.57,0x5bcdff,7.96,8.2,.456);
hall();reception();wings(-1);wings(1);outside();finish()
