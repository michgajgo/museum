import * as T from 'three'
import fs from 'node:fs'
export const V=(...a)=>new T.Vector3(...a), pi=Math.PI, cos=Math.cos,sin=Math.sin
let seed=831264
export const rand=()=> (seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296
const vertices=[], batches=new Map(), charts=[], solids=[], slopes=[], lights=[]
let transform=new T.Matrix4(), sector=0
export function zone(id){sector=id}
export function at(x,y,z,yaw,f,roll=0,pitch=0){
 const old=transform
 transform=old.clone().multiply(new T.Matrix4().makeRotationFromEuler(new T.Euler(pitch,yaw,roll,'YXZ')).setPosition(x,y,z))
 f()
 transform=old
}
const pt=(x,y,z)=>V(x,y,z).applyMatrix4(transform)
const dir=(x,y,z)=>V(x,y,z).transformDirection(transform)
export function block(x,z,w,d,y=-2,h=6){
 let p=pt(x,y,z),v=dir(1,0,0),a=Math.atan2(-v.z,v.x)
 solids.push([p.x,p.z,w*.5,d*.5,p.y,p.y+h,cos(a),sin(a)])
}
export function slope(x,width,z0,z1,y0,y1){slopes.push([x,width*.5,z0,z1,y0,y1])}
export function lamp(x,y,z,col,power,radius,soft=.13,glow=0,down=0){
 let p=pt(x,y,z)
 lights.push([...p.toArray(),...rgb(col).map(k=>k**2*power),radius,soft,glow,down])
}
export const types=[]
const rgb=col=>[col>>16,(col>>8)&255,col&255].map(t=>t/255)
export function mat(map,color,scale=1,spec=.06,emit=0,kind=0){
 const id=types.push({map,color:rgb(color),spec,emit,kind})-1
 return {id,scale,emit}
}
export const plaster=mat('worn_plaster_wall',0xfff6e2,4.2),ink=mat('grey_plaster_02',0x494b46,1.5),
 stone=mat('grey_plaster_02',0xe6e2cd,2.1),light=mat('marble_01',0xf9fbf7,2.7,.24),dark=mat('marble_01',0x5d594e,2.4,.26),
 oak=mat('dark_wood',0xffece2,1.8,.38),walnut=mat('fine_grained_wood',0xf5e3c7,1.7,.34),wood=mat('fine_grained_wood',0xbf9376,1.3,.19),
 brass=mat('rusty_metal_04',0xffd783,.86,.79),gold=mat('marble_01',0xe1ad5b,1.6,.77),
 iron=mat('rusty_metal_04',0x686c70,1.4,.38),black=mat('grey_plaster_02',0x282827,1.2,.31),print=mat('print',0xffffff,1,.08),
 cream=mat('grey_plaster_02',0xfffce8,1.4,.05),leather=mat('brown_leather',0xf2dbbf,.8,.34),paper=mat('marble_01',0xfff9e1,1.6,.07),
 glow=mat('',0xffe3a5,1,.0,2.8),cold=mat('',0xc7f1ff,1,0,1.65),glass=mat('grey_plaster_02',0x5791a1,1.8,.56,.4),
 metal=mat('grey_plaster_02',0xa9b3ae,.85,.73),tile=mat('marble_01',0xede8d4,3.2,.52,0,1),road=mat('asphalt_02',0x898e98,3.1,.42,0,2)
function indices(m){
 const key=sector*1000+m.id
 if(!batches.has(key))batches.set(key,[])
 return batches.get(key)
}
function vert(p,n,u,v){vertices.push(p.x,p.y,p.z,n.x,n.y,n.z,u,v,-1,-1,0,0,0)}
export function quad(m,a,b,c,d,{tileId=-1,density=1,uv=null,two=false}={}){
 const i=vertices.length/13,I=indices(m)
 const A=pt(...a),B=pt(...b),C=pt(...c),D=pt(...d)
 const U=B.clone().sub(A),W=D.clone().sub(A),N=V().crossVectors(U,W).normalize()
 let w=U.length(),h=W.length(),u=w/m.scale,v=h/m.scale
 const r=(i*.27937)%1,k=(i*.07812)%1
 if(tileId>=0){
  const x=(tileId%4+.006)/4,y=(Math.floor(tileId/4)+.006)/4
  uv=[[x,y+.247],[x+.247,y+.247],[x+.247,y],[x,y]]
 }
 if(!uv)uv=[[r,k+v],[r+u,k+v],[r+u,k],[r,k]]
 vert(A,N,...uv[0]);vert(B,N,...uv[1]);vert(C,N,...uv[2]);vert(D,N,...uv[3])
 I.push(i,i+1,i+2,i,i+2,i+3)
 if(two)I.push(i,i+2,i+1,i,i+3,i+2)
 if(density && !m.emit && w*h>.068 && Math.min(w,h)>.075)charts.push({i,w:w*density,h:h*density})
}
export function panel(id,x,y,z,w,h,yaw=0,m=print){
 at(x,y,z,yaw,()=>quad(m,[-w/2,-h/2,0],[w/2,-h/2,0],[w/2,h/2,0],[-w/2,h/2,0],{tileId:id}))
}
export function box(m,x,y,z,w,h,d,solid=false,lm=1){
 if(solid)block(x,z,w,d,y-h/2,h)
 let l=x-w/2,r=x+w/2,t=y+h/2,b=y-h/2,f=z+d/2,k=z-d/2,opt={density:lm}
 quad(m,[l,b,f],[r,b,f],[r,t,f],[l,t,f],opt)
 quad(m,[r,b,k],[l,b,k],[l,t,k],[r,t,k],opt)
 quad(m,[r,b,f],[r,b,k],[r,t,k],[r,t,f],opt)
 quad(m,[l,b,k],[l,b,f],[l,t,f],[l,t,k],opt)
 quad(m,[l,t,f],[r,t,f],[r,t,k],[l,t,k],opt)
 quad(m,[l,b,k],[r,b,k],[r,b,f],[l,b,f],opt)
}
export function floor(m,x,z,w,d,y=0,density=1.3){
 quad(m,[x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y,z-d/2],[x-w/2,y,z-d/2],{density,uv:[[x-w/2,z+d/2],[x+w/2,z+d/2],[x+w/2,z-d/2],[x-w/2,z-d/2]].map(v=>v.map(t=>t/m.scale))})
}
export function geometry(m,g){
 const i=vertices.length/13,I=indices(m),{position:p,normal:n,uv}=g.attributes
 for(let j=0;j<p.count;j++)vert(pt(p.getX(j),p.getY(j),p.getZ(j)),dir(n.getX(j),n.getY(j),n.getZ(j)),uv.getX(j),uv.getY(j))
 if(!g.index)for(let j=0;j<p.count;j++)I.push(i+j)
 else for(const j of g.index.array)I.push(i+j)
}
export function cyl(m,x,y,z,r,h,n=16,upper=r){
 at(x,y,z,0,()=>geometry(m,new T.CylinderGeometry(upper,r,h,n)))
}
export function turn(m,x,y,z,profile,n=16){
 at(x,y,z,0,()=>geometry(m,new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),n)))
}
export function ball(m,x,y,z,w,h=w,d=w,n=12){
 at(x,y,z,0,()=>geometry(m,new T.SphereGeometry(1,n,Math.max(4,n/2|0)).scale(w,h,d)))
}
export function bar(m,a,b,r,sides=8){
 let A=V(...a),B=V(...b),u=B.clone().sub(A)
 const g=new T.CylinderGeometry(r,r,u.length(),sides,1,true).applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),u.normalize()))
 geometry(m,g.translate(...A.lerp(B,.5).toArray()))
}
export function ring(m,x,y,z,r,t,n=32){at(x,y,z,0,()=>geometry(m,new T.TorusGeometry(r,t,6,n)))}
export function figure(x,y,z){
 let marble=mat('marble_01',0xfffee9,1.3,.27)
 for(const [name,vs,faces] of JSON.parse(fs.readFileSync('work/figure.json'))){
  const i=vertices.length/13,I=indices(['Brooch','Girdle','Rim','Standard','Finial'].includes(name)?gold:marble)
  for(const [X,Y,Z,a,b,c] of vs)vert(pt(x+X,y+Y,z+Z),dir(a,b,c),X*.51+Z*.34,Y*.44)
  for(const face of faces)I.push(...face.map(j=>i+j))
 }
}
export function finish(){
 const size=4096
 let res=31,top
 do{
  top=0
  let x=0,y=0
  for(let f of charts){f.dx=Math.min(size-6,Math.ceil(f.w*res)+1);f.dy=Math.min(size-6,Math.ceil(f.h*res)+1)}
  charts.sort((a,b)=>b.dy-a.dy)
  for(const f of charts){
   if(x+f.dx+4>size){x=0;y=top}
   f.x=x+2;f.y=y+2
   x+=f.dx+4;top=Math.max(top,y+4+f.dy)
  }
  res--
 }while(top>size&&res>0)
 if(top>size)throw new Error('Atlas overflow')
 const jobs=[]
 for(const {i,x,y,dx,dy} of charts){
  jobs.push(i,x,y,dx,dy)
  for(let j=0;j<4;j++){const k=(i+j)*13
   vertices[k+8]=(x+.5+(j===1||j===2?dx-1:0))/size
   vertices[k+9]=(y+.5+(j>=2?dy-1:0))/size
  }
 }
 const idx=[],groups=[]
 for(const [key,batch] of batches){
  const start=idx.length
  for(const j of batch)idx.push(j)
  groups.push({start,count:batch.length,zone:Math.floor(key/1000),material:key%1000})
 }
 const meta={size,types,groups,solids,slopes,lights}
 console.log({vertices:vertices.length/13,triangles:idx.length/3,materials:types.length,batches:groups.length,lights:lights.length,charts:charts.length,res:res+1,top})
 fs.writeFileSync('Museum/Assets/StreamingAssets/Hall/station.json',JSON.stringify(meta,(k,v)=>typeof v==='number'?Number(v.toFixed(6)):v))
 const out=fs.openSync('work/mesh','w')
 for(const a of [new Uint32Array([vertices.length/13,idx.length,charts.length,lights.length,size]),new Float32Array(vertices),new Uint32Array(idx),new Uint32Array(jobs),new Float32Array(lights.flat())])fs.writeSync(out,a)
 fs.closeSync(out)
}
