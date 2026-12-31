import * as T from 'three'
import {vert,frag,passVert,glowPass,finalPass} from './surface.js'
import {walker} from './walk.js'
const canvas=document.querySelector('canvas')
const uniform=value=>({value})
const root='./Museum/Assets/StreamingAssets/Hall/'
async function fetchOK(file){
 const r=await fetch(root+file)
 if(!r.ok)throw new Error(file+' '+r.status)
 return r
}
async function geometry(){
 let response=await fetchOK('station.bin.gz')
 const encoded=await response.blob()
 const header=new Uint8Array(await encoded.slice(0,2).arrayBuffer())
 const bytes=header[0]===31&&header[1]===139
    ? await new Response(encoded.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
    : await encoded.arrayBuffer()
 const data=new DataView(bytes),n=data.getUint32(0,true),count=data.getUint32(4,true)
 if(bytes.byteLength!==8+n*20+count*4)throw new Error('Incomplete scene')
 const g=new T.BufferGeometry()
 const p=new Float32Array(n*3),normal=new Int8Array(n*3),light=new Float32Array(n*3)
 const u=new Float32Array(n*2),a=new Float32Array(n*2)
 for(let i=0,j=8;i<n;i++,j+=20){
  for(let k=0;k<3;k++){
   p[i*3+k]=data.getInt16(j+2*k,true)*.001
   normal[i*3+k]=data.getInt8(j+6+k)
   light[i*3+k]=data.getUint8(j+9+k)*.0125
  }
  for(let k=0;k<2;k++){
   u[i*2+k]=data.getInt16(j+12+k*2,true)/512
   a[i*2+k]=data.getUint16(j+16+k*2,true)/65535
  }
 }
 for(const [name,arr,size] of [['position',p,3],['normal',normal,3],['uv',u,2],['atlas',a,2],['irradiance',light,3]])g.setAttribute(name,new T.BufferAttribute(arr,size,name==='normal'))
 g.setIndex(new T.BufferAttribute(new Uint32Array(bytes,8+n*20,count),1))
 return g
}
async function start(){
 const renderer=new T.WebGLRenderer({canvas,antialias:false,alpha:false,powerPreference:'high-performance'})
 renderer.autoClear=true
 renderer.setClearColor(0x060a10)
 const w=new T.Scene(),cam=new T.PerspectiveCamera(62,1,.045,85),mirror=cam.clone()
 const data=await (await fetchOK('station.json')).json()
 const loader=new T.TextureLoader(),maps={},bar=document.querySelector('#load i')
 let done=0
 const files=new Set(['print','light'])
 for(let {map} of data.types)if(map&&map!=='print'){files.add(map);files.add(map+'-n')}
 const [g]=await Promise.all([geometry(),...Array.from(files,async name=>{
   const tex=await loader.loadAsync(root+name+'.jpg')
   tex.flipY=false
   tex.wrapS=tex.wrapT=name==='light'?T.ClampToEdgeWrapping:T.RepeatWrapping
   if(name==='light'){tex.generateMipmaps=false;tex.minFilter=T.LinearFilter}
   else tex.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy())
   maps[name]=tex;bar.style.width=(++done*95/files.size)+'%'
 })])
 const target=(depthBuffer=false)=>new T.WebGLRenderTarget(1,1,{depthBuffer})
 const screen=target(true),reflected=target(true),nearA=target(),nearB=target(),wideA=target(),wideB=target()
 reflected.texture.generateMipmaps=true;reflected.texture.minFilter=T.LinearMipmapLinearFilter
 const shared={seconds:uniform(0),clipHeight:uniform(0),mirrorPass:uniform(0),reflectMat:uniform(new T.Matrix4()),reflectionTex:uniform(null),bakedTex:uniform(maps.light),labels:uniform(maps.print),nearest:uniform([]),lightCol:uniform([])}
 const mats=data.types.map(m=>{
  const normal=maps[m.map+'-n']
  return new T.ShaderMaterial({vertexShader:vert,fragmentShader:frag,uniforms:{
    ...shared,tint:uniform(new T.Vector3(...m.color)),diffuseTex:uniform(maps[m.map]||maps.print),bumpTex:uniform(normal||maps.print),useMap:uniform(m.map?1:0),scaleN:uniform(normal?(m.kind===2?.21:m.kind===1?.17:.31):0),kind:uniform(m.kind),spec:uniform(m.spec),emit:uniform(m.emit)
  }})
 })
 const zones=Array.from({length:4},()=>new T.Group())
 w.add(...zones)
 for(let {start,count,zone,material} of data.groups){
  const cut=new T.BufferGeometry()
  for(let k in g.attributes)cut.setAttribute(k,g.attributes[k])
  const idx=new T.BufferAttribute(g.index.array.subarray(start,start+count),1)
  cut.setIndex(idx)
  const box=new T.Box3(),point=new T.Vector3()
  for(const j of idx.array)box.expandByPoint(point.fromBufferAttribute(g.attributes.position,j))
  cut.boundingSphere=box.getBoundingSphere(new T.Sphere())
  const obj=new T.Mesh(cut,mats[material]);zones[zone].add(obj)
 }
 // Wide, depth-tested optical halos around the lamp shades.
 let cv=document.createElement('canvas');cv.width=cv.height=128
 const cx=cv.getContext('2d'),grad=cx.createRadialGradient(64,64,0,64,64,64)
 for(const [pos,f] of [[0,1],[.08,.53],[.18,.22],[.44,.07],[1,0]])grad.addColorStop(pos,'rgba(255,255,255,'+f+')')
 cx.fillStyle=grad;cx.fillRect(0,0,128,128)
 const halo=new T.CanvasTexture(cv)
 const lamps=data.lights.map(([x,y,z,r,g,b,range,radius,glow])=>{
  if(glow){
   const sprite=new T.Sprite(new T.SpriteMaterial({map:halo,color:new T.Color(1,Math.sqrt(g/r),Math.sqrt(b/r)),opacity:glow,depthWrite:false,transparent:true,blending:T.AdditiveBlending}))
   sprite.position.set(x,y,z);sprite.scale.setScalar(1.68);w.add(sprite)
  }
  return {p:new T.Vector3(x,y,z),c:new T.Vector3(r,g,b)}
 })
 const dust=dustCloud(false),rain=dustCloud(true)
 function dustCloud(rain){
  const n=rain?3300:3100
  const geo=new T.BufferGeometry()
  let xyz=new Float32Array(n*3)
  for(let i=0;i<n*3;i++)xyz[i]=Math.random()
  geo.setAttribute('position',new T.BufferAttribute(xyz,3))
  const mat=new T.ShaderMaterial({uniforms:{clock:uniform(0),height:uniform(720)},defines:{RAIN:rain?1:0},
   depthWrite:false,transparent:true,blending:T.AdditiveBlending,vertexShader:`
   uniform float clock,height;
   varying float intensity;
   void main(){
    vec3 p;float speed=position.x*2.+.3;
    #if RAIN
     p=position*vec3(31.,12.,16.)+vec3(-15.5,0.,15.9);
     p.y=mod(p.y-clock*10.,12.)-1.;
     p.x+=p.y*.056;
     intensity=.14;
    #else
     p=position*vec3(15.,8.4,24.)-vec3(7.5,-.25,11.);
     p+=.29*vec3(sin(clock*.25+p.y),sin(clock*.24*speed+p.z),cos(clock*.26+p.x));
     intensity=.052+.43*exp(-.087*dot(p.xz-vec2(-.8,-1.),p.xz-vec2(-.8,-1.)));
    #endif
    vec4 v=viewMatrix*vec4(p,1.);
    intensity*=smoothstep(.22,1.7,-v.z)*(1.-smoothstep(6.,19.,-v.z));
    gl_PointSize=clamp(height*(RAIN==1?.11:.011)/max(.1,-v.z),1.,RAIN==1?25.:4.8);
    gl_Position=projectionMatrix*v;
   }`,fragmentShader:`
   varying float intensity;
   void main(){
    vec2 p=gl_PointCoord-.5;
    #if RAIN
     gl_FragColor=vec4(.49,.63,.72,(1.-smoothstep(.0,.07,abs(p.x+p.y*.057)))*intensity);
    #else
     gl_FragColor=vec4(.97,.85,.62,(1.-smoothstep(.06,.5,length(p)))*intensity);
    #endif
   }`})
  const points=new T.Points(geo,mat);points.frustumCulled=false;w.add(points)
  return points
 }
 const scene=new T.Scene(),eye=new T.OrthographicCamera(-1,1,1,-1,.1,2)
 eye.position.z=1
 const surface=new T.Mesh(new T.PlaneGeometry(2,2));scene.add(surface)
 const pass=(fs,uniforms)=>new T.ShaderMaterial({vertexShader:passVert,fragmentShader:fs,uniforms,depthTest:false,depthWrite:false})
 const blur=pass(glowPass,{src:uniform(null),stepUV:uniform(new T.Vector2()),cutoff:uniform(0)})
 const end=pass(finalPass,{src:uniform(screen.texture),glare:uniform(nearB.texture),soft:uniform(wideB.texture),time:uniform(0),pixel:uniform(new T.Vector2())})
 function bloom(a,b,x,y,level=0){
   surface.material=blur;blur.uniforms.src.value=a.texture
   blur.uniforms.stepUV.value.set(x/b.width,y/b.height);blur.uniforms.cutoff.value=level
   renderer.setRenderTarget(b);renderer.render(scene,eye)
 }
 let quality=1
 function resize(){
  const factor=Math.min(devicePixelRatio,1.6,1700/innerWidth,1090/innerHeight)*quality
  const W=Math.max(4,Math.floor(innerWidth*factor)),H=Math.max(4,Math.floor(innerHeight*factor))
  renderer.setSize(W,H,false);screen.setSize(W,H)
  reflected.setSize(W>>1,H>>1)
  for(const t of [nearA,nearB])t.setSize(W>>2,H>>2)
  for(const t of [wideA,wideB])t.setSize(W>>4,H>>4)
  cam.aspect=innerWidth/innerHeight;cam.fov=cam.aspect<1?74:62;cam.updateProjectionMatrix()
  end.uniforms.pixel.value.set(1/W,1/H)
  for(const obj of [dust,rain])obj.material.uniforms.height.value=H
 }
 addEventListener('resize',resize);resize()
 const walk=walker(canvas,cam,data)
 const view=new T.Vector3(),look=new T.Vector3()
 let last=performance.now(),index=0,avg=16,prevRef=''
 function render(now){
  const elapsed=now-last;last=now
  walk(Math.min(.08,elapsed*.001))
  const {x,y,z}=cam.position
  shared.seconds.value=now*.001
  const forward=cam.getWorldDirection(view)
  zones[1].visible=z<14&&(x<-6||forward.x<-.36)
  zones[2].visible=z<14&&(x>6||forward.x>.36)
  zones[3].visible=z>13.41||forward.z>-.31
  rain.visible=z>13.5
  dust.visible=z<14
  dust.material.uniforms.clock.value=rain.material.uniforms.clock.value=now*.001
  const chosen=lamps.sort((a,b)=>a.p.distanceToSquared(cam.position)-b.p.distanceToSquared(cam.position)).slice(0,6)
  shared.nearest.value=chosen.map(l=>l.p)
  shared.lightCol.value=chosen.map(l=>l.c)
  const plane=z>17?-.9:0
  shared.clipHeight.value=plane
  const stamp=[x,y,z,cam.rotation.x,cam.rotation.y,screen.width,screen.height].map(n=>n.toFixed(4)).join(',')
  if(stamp!==prevRef){
   prevRef=stamp;mirror.copy(cam)
   mirror.position.y=plane*2-y
   cam.getWorldDirection(view);view.y*=-1
   mirror.up.set(0,1,0).applyQuaternion(cam.quaternion);mirror.up.y*=-1
   mirror.lookAt(look.copy(mirror.position).add(view));mirror.updateMatrixWorld()
   shared.reflectMat.value.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse)
   shared.reflectionTex.value=null;shared.mirrorPass.value=1
   renderer.setRenderTarget(reflected);renderer.render(w,mirror)
   shared.reflectionTex.value=reflected.texture;shared.mirrorPass.value=0
  }
  renderer.setRenderTarget(screen);renderer.render(w,cam)
  bloom(screen,nearA,.72,0,.46);bloom(nearA,nearB,0,.72)
  bloom(nearB,wideA,1.12,0);bloom(wideA,wideB,0,1.12)
  surface.material=end;end.uniforms.time.value=now*.001;renderer.setRenderTarget(null);renderer.render(scene,eye)
  if(index++===0)document.querySelector('#load').remove()
  if(index>10&&elapsed<1000)avg=avg*.94+elapsed*.06
  if(index%55===0){
   if(avg>27&&quality>.66){quality*=.84;resize()}
   else if(avg<15.2&&quality<.99){quality=Math.min(1,quality/.84);resize()}
   avg=17
  }
  requestAnimationFrame(render)
 }
 requestAnimationFrame(render)
}
start().catch(e=>{
 console.error(e)
 document.querySelector('#fail').textContent='WebGL 2를 지원하는 최신 브라우저에서 새로고침해 주세요.'
})
