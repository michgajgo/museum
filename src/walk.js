// The same measured walking surfaces are exported for every player.
export function ground(data,x,z,previous){
 let y=-Infinity
 for(const [cx,w,a,b,start,end] of data.slopes){
  if(Math.abs(cx-x)>w||z>Math.max(a,b)||z<Math.min(a,b))continue
  const height=start+(end-start)*(z-a)/(b-a)
  if(height<=previous+.24)y=Math.max(y,height)
 }
 return y
}
export function slide(data,p,dx,dz){
 const radius=.236
 const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.075))
 for(let i=0;i<steps;i++){
  let X=p.x+dx/steps,Z=p.z+dz/steps,Y=ground(data,X,Z,p.y)
  if(!isFinite(Y)||Y<p.y-.27){
   X=p.x; Y=ground(data,X,Z,p.y)
   if(!isFinite(Y)||Y<p.y-.27){X=p.x+dx/steps; Z=p.z;Y=ground(data,X,Z,p.y)}
   if(!isFinite(Y)||Y<p.y-.27)continue
  }
  for(const [x,z,w,d,b,t,c,s] of data.solids){
   if(Y+.12>=t||Y+1.76<=b)continue
   const lx=(X-x)*c-(Z-z)*s,lz=(X-x)*s+(Z-z)*c
   const ex=lx-Math.max(-w,Math.min(lx,w)),ez=lz-Math.max(-d,Math.min(lz,d))
   const distance=Math.hypot(ex,ez)
   if(distance<radius&&distance>.0001){
    let force=radius/distance-1
    X+=(c*ex+s*ez)*force
    Z+=(c*ez-s*ex)*force
   }
  }
  const f=ground(data,X,Z,p.y)
  if(isFinite(f)&&f>=p.y-.27){p.x=X;p.z=Z;p.y=f}
 }
}
export function walker(canvas,camera,scene){
 let yaw=0,pitch=-.04,vx=0,vz=0,phase=0,blend=0,eyeY=0,stickX=0,stickZ=0
 const player={x:0,y:0,z:13.129},keys=new Set(),fingers=new Map()
 const look=(dx,dy)=>{yaw-=dx;pitch=Math.min(1.42,Math.max(-1.46,pitch-dy))}
 addEventListener('keydown',e=>{keys.add(e.code);if(e.code.startsWith('Arrow'))e.preventDefault()})
 addEventListener('keyup',e=>keys.delete(e.code))
 addEventListener('blur',()=>{keys.clear();fingers.clear();stickX=stickZ=vx=vz=0})
 canvas.oncontextmenu=e=>e.preventDefault()
 canvas.addEventListener('pointerdown',e=>{
  if(e.pointerType==='mouse'&&document.pointerLockElement)return
  const drive=e.pointerType!=='mouse'&&e.clientX<innerWidth*.43
  fingers.set(e.pointerId,{drive,x:e.clientX,y:e.clientY,drag:0})
  canvas.setPointerCapture(e.pointerId)
 })
 canvas.addEventListener('pointermove',e=>{
  if(document.pointerLockElement===canvas){look(e.movementX*.00205,e.movementY*.00205);return}
  let f=fingers.get(e.pointerId)
  if(!f)return
  let dx=e.clientX-f.x,dy=e.clientY-f.y;f.drag+=Math.abs(dx)+Math.abs(dy)
  if(f.drive){stickX=dx/58;stickZ=dy/58}
  else {look(dx*.0041,dy*.0041);f.x=e.clientX;f.y=e.clientY}
 })
 function release(e){
  const f=fingers.get(e.pointerId);fingers.delete(e.pointerId)
  if(f?.drive)stickX=stickZ=0
  if(f&&e.type==='pointerup'&&e.pointerType==='mouse'&&f.drag<4&&canvas.requestPointerLock)canvas.requestPointerLock()?.catch(()=>{})
 }
 canvas.onpointerup=canvas.onpointercancel=release
 const down=(a,b)=>+(keys.has(a)||keys.has(b))
 const damp=(x,y,r,dt)=>x+(y-x)*(1-Math.exp(-dt*r))
 return dt=>{
  const x=down('KeyD')-down('KeyA')+stickX,z=down('KeyS','ArrowDown')-down('KeyW','ArrowUp')+stickZ
  yaw+=dt*1.52*(down('ArrowLeft')-down('ArrowRight'))
  const k=(down('ShiftLeft','ShiftRight')?2.73:1.79)/Math.max(1,Math.hypot(x,z))
  vx=damp(vx,(x*Math.cos(yaw)+z*Math.sin(yaw))*k,12,dt)
  vz=damp(vz,(z*Math.cos(yaw)-x*Math.sin(yaw))*k,12,dt)
  const ox=player.x,oz=player.z
  slide(scene,player,vx*dt,vz*dt)
  const step=Math.hypot(ox-player.x,oz-player.z)
  phase+=step*4.85
  blend=damp(blend,Math.min(1,step/(dt*1.7+.0001)),9,dt)
  eyeY=damp(eyeY,player.y,23,dt)
  const sway=.023*Math.sin(phase)*blend
  camera.position.set(player.x+sway*Math.cos(yaw),eyeY+1.641+.022*blend*Math.sin(phase*2),player.z-sway*Math.sin(yaw))
  camera.rotation.set(pitch+.0022*blend*Math.sin(phase*2-.69),yaw,-sway*.21,'YXZ')
 }
}
