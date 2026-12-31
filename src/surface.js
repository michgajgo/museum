export const vert=`
attribute vec3 irradiance;
attribute vec2 atlas;
varying vec3 vPos,vNorm,vLit;
varying vec2 vUV,vAtlas;
void main(){
  vPos=position;vNorm=normal;vLit=irradiance;vUV=uv;vAtlas=atlas;
  gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
}
`
export const frag=`
varying vec3 vPos,vNorm,vLit;
varying vec2 vUV,vAtlas;
uniform vec3 tint;
uniform sampler2D diffuseTex,bumpTex,bakedTex,reflectionTex,labels;
uniform float spec,emit,scaleN,mirrorPass,clipHeight,useMap,seconds;
uniform int kind;
uniform mat4 reflectMat;
uniform vec3 nearest[6];
uniform vec3 lightCol[6];
float sq(float x){return x*x;}
float sat(float x){return clamp(x,0.,1.);}
vec3 getN(vec3 N,vec3 atm){
 vec3 dx=dFdx(vPos),dy=dFdy(vPos);
 vec2 tx=dFdx(vUV),ty=dFdy(vUV);
 vec3 bx=cross(dy,N),by=cross(N,dx);
 vec3 T=bx*tx.x+by*ty.x,B=bx*tx.y+by*ty.y;
 return normalize(N+(atm.x*T-atm.y*B)*(scaleN*inversesqrt(max(.00000001,max(dot(T,T),dot(B,B))))));
}
float line(float v,float w){return 1.-smoothstep(w,w+.006+fwidth(v)*.6,abs(v));}
vec3 mosaic(vec3 base){
 vec2 q=vPos.xz-vec2(0.,9.10);
 vec2 a=abs(q);
 float square=max(a.x,a.y);
 float b=length(q);
 vec2 d=abs(fract(q*.77+.5)-.5);
 float m=max(d.x,d.y);
 float grout=smoothstep(.494-fwidth(m),.501,m);
 base*=1.-grout*.61;
 vec3 sepia=vec3(.49,.365,.294),umber=vec3(.276,.27,.245);
 float f=line(m-.382,.012)+line(m-.413,.004);
 float med=length(d);
 f+=line(med-.108,.009)+line(med-.082,.008);
 f+=line(length(abs(d-.390))-.067,.011);
 float petal=length(vec2(d.x*.67,d.y));
 f+=line(length(vec2(d.x,abs(d.y-.18)*.52))-.056,.008)*step(.08,d.y);
 f+=line(length(vec2(d.y,abs(d.x-.18)*.52))-.056,.008)*step(.08,d.x);
 vec3 surface=mix(base,base*sepia,sat(f)*.85);
 if(square<2.39){
  surface=mix(base*.98,base*umber,sat(line(square-2.285,.035)+line(square-2.22,.012)+line(square-2.345,.009)));
  float a=atan(q.y,q.x);
  float rim=1.48+.046*cos(16.*a);
  surface=mix(surface,base*vec3(.61,.54,.4),sat(line(b-rim,.04)+line(b-1.368,.021)+line(b-1.325,.009)));
  if(b<1.28){
   vec2 uv=vec2(q/2.56+.5)*.249+.0005;
   surface=texture2D(labels,uv).rgb*base*1.51;
  }
 }
 float edge=min(abs(a.x-3.94),abs(a.y-3.04));
 if(a.x<4.1&&a.y<3.18)surface=mix(surface,base*umber,sat(line(edge,.028)+line(edge-.113,.011)));
 return surface;
}
float shaft(vec3 view,float distanceToEye,vec3 top,vec3 axis,float w){
 vec3 u=normalize(axis),v=top-cameraPosition;
 float m=dot(view,u);
 float t=clamp((dot(v,view)-m*dot(v,u))/max(.005,1.-m*m),0.,distanceToEye);
 vec3 p=view*t-v;
 float h=dot(p,u);
 float r=length(p-u*h)/w;
 float s=sat(1.-r*r);
 return s*smoothstep(0.,3.,h)*(1.-smoothstep(9.,16.,h))*smoothstep(0.,1.4,distanceToEye-t);
}
void main(){
 if(mirrorPass>.5 && vPos.y<clipHeight+.005)discard;
 vec3 N=normalize(vNorm),eye=cameraPosition-vPos;
 float dist=length(eye);
 vec3 V=eye/dist;
 vec3 base=mix(vec3(1.),texture2D(diffuseTex,vUV).rgb,useMap)*tint;
 float shiny=spec;
 vec3 bump=texture2D(bumpTex,vUV).xyz*2.-1.;
 vec3 pert=getN(N,bump);
 vec3 lit=vAtlas.x>0.?texture2D(bakedTex,vAtlas).rgb*3.1875:vLit;
 float polished=0.;
 if(kind==1){
    base=mosaic(base);
    polished=1.;
 }
 if(kind==2)polished=1.;
 float rough=.5;
 if(polished>0.){
    vec2 q=vPos.xz;
    vec3 noise=texture2D(bumpTex,q*.137).xyz*2.-1.;
    rough=clamp(.52+noise.x*.54+bump.x*.16,.14,.96);
    pert=normalize(mix(N,pert,.36)+vec3(noise.x,0.,noise.y)*.026);
 }
 if(kind==2){
    vec2 cells=vPos.xz*3.;
    vec2 id=floor(cells);
    float t=fract(dot(sin(id*vec2(47.4,81.2)),vec2(165.33,65.24))+seconds*.92);
    vec2 local=fract(cells)-.5;
    float r=length(local);
    pert.xz+=local*exp(-abs(r-t*.45)*46.)*(1.-t)*.39;
 }
 float detail=dot(pert-N,normalize(vec3(.46,.65,.60)));
 vec3 col=base*lit*(.982+detail*.74);
 if(emit>0.)col=base*emit;
 if(mirrorPass<.5&&emit<.001){
    vec3 R=reflect(-V,pert);
    float grazing=pow(sat(1.-dot(pert,V)),3.);
    vec3 highlights=vec3(0.);
    for(int i=0;i<6;i++){
       vec3 L=nearest[i]-vPos;
       float k=dot(L,L);
       L*=inversesqrt(max(.001,k));
       float s=sat(dot(R,L));
       highlights+=lightCol[i]*(pow(s,9.+shiny*70.)*.35+pow(s,114.)*1.43)/(k+.36);
    }
    col+=shiny*(.057*grazing+highlights)*min(vec3(1.),lit*1.54);
    if(polished>0.&&abs(vPos.y-clipHeight)<.03){
       vec4 pos=reflectMat*vec4(vPos,1.);
       vec2 uv=pos.xy/pos.w*.5+.5;
       uv+=pert.xz*vec2(.078,.106)*(.47+rough);
       vec3 refl=texture2D(reflectionTex,uv,rough*1.9).rgb;
       float amount=clamp((.235+.48*grazing)*(.62+rough*.88),.07,.59);
       if(kind==2)amount=min(.76,amount*1.65);
       col=mix(col,refl,amount)+refl*refl*.12;
    }
 }
 if(emit<.001){
    // A smooth highlight shoulder retains the carving even very near a lamp.
    vec3 exposed=max(col-.57,vec3(0.));
    col=min(col,vec3(.57))+.43*(1.-exp(-exposed/.5));
 }
 vec3 air=vec3(.129,.165,.165);
 float exterior=smoothstep(13.2,17.2,vPos.z);
 air=mix(air,vec3(.075,.112,.144),exterior);
 float fog=1.-exp(-dist*dist*.00078-dist*.006);
 float lowMist=exterior*exp(-abs(vPos.y+.71)*.49)*smoothstep(1.,16.,dist);
 col=mix(col,air,fog)+vec3(.055,.094,.115)*lowMist;
 if(mirrorPass<.5&&abs(cameraPosition.x)<12.&&cameraPosition.z<14.){
    vec3 D=-V;
    float f=shaft(D,dist,vec3(-3.72,14.81,-2.12),vec3(.337,-1.,.13),1.52);
    f+=.48*shaft(D,dist,vec3(-5.12,14.81,-2.12),vec3(.337,-1.,.13),.35);
    f+=.45*shaft(D,dist,vec3(-2.43,14.81,-2.12),vec3(.337,-1.,.13),.47);
    col+=vec3(.15,.205,.225)*f;
 }
 gl_FragColor=vec4(col,1.);
}
`
export const passVert=`varying vec2 q;
void main(){q=uv;gl_Position=vec4(position.xy,0.,1.);}`
export const glowPass=`
varying vec2 q;
uniform sampler2D src;
uniform vec2 stepUV;
uniform float cutoff;
vec3 light(vec2 p){return max(vec3(0.),texture2D(src,p).rgb-cutoff);}
void main(){
 vec3 sum=light(q)*.227;
 for(int i=1;i<=5;i++){
  float t=float(i);
  sum+=(light(q+t*stepUV)+light(q-t*stepUV))*.225*exp(-.16*t*t);
 }
 gl_FragColor=vec4(sum,1.);
}`
export const finalPass=`
uniform sampler2D src,glare,soft;
uniform float time;
uniform vec2 pixel;
varying vec2 q;
float luma(vec3 v){return dot(v,vec3(.25,.65,.1));}
void main(){
 vec3 a=texture2D(src,q).rgb;
 vec3 b=texture2D(src,q+pixel*vec2(.5,.5)).rgb;
 vec3 c=texture2D(src,q+pixel*vec2(-.5,.5)).rgb;
 vec3 d=texture2D(src,q+pixel*vec2(.5,-.5)).rgb;
 vec3 e=texture2D(src,q-pixel*.5).rgb;
 vec3 mixCol=(b+c+d+e)*.25;
 float edge=abs(luma(b-e))+abs(luma(c-d));
 a=mix(a,mixCol,smoothstep(.065,.42,edge)*.61);
 a+=texture2D(glare,q).rgb*.94+texture2D(soft,q).rgb*1.43;
 vec2 uv=q*2.-1.;
 float vig=1.-.212*dot(uv,uv);
 a=clamp(a*1.152-.018,0.,1.7);
 a=mix(a,vec3(luma(a)),.097);
 a=a*vec3(1.,1.002,.975)+vec3(.004,.011,.016)*(1.-smoothstep(.05,.34,luma(a)));
 a*=vig;
 float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))+time));
 gl_FragColor=vec4(a+(grain-.5)*.021,1.);
}`
