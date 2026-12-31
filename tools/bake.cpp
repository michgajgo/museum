// Offline static irradiance baker. All coordinates are in metres, Y is up.
#include <embree4/rtcore.h>
#include <algorithm>
#include <cmath>
#include <vector>
#include <cstdio>
#include <cstdlib>
using namespace std;
struct V{
 float x,y,z;
 V operator+(V o)const{return{x+o.x,y+o.y,z+o.z};}
 V operator-(V o)const{return{x-o.x,y-o.y,z-o.z};}
 V operator*(float f)const{return{x*f,y*f,z*f};}
 float dot(V a)const{return x*a.x+y*a.y+z*a.z;}
 float norm()const{return sqrtf(dot(*this));}
 V unit()const{return *this*(1.f/max(norm(),.0001f));}
 V cross(V b)const{return{y*b.z-z*b.y,z*b.x-x*b.z,x*b.y-y*b.x};}
};
struct Vertex{V p,n;float u,v,s,t; V illumination;};
struct Light{V p,col;float cutoff,radius,glow,down;};
struct Chart{int start,x,y,w,h;};
struct Pixel{unsigned char r,g,b;};
RTCScene scene;
vector<Light> lights;
int quality;
bool occluded(V p,V d,float distance){
 RTCRay ray={p.x,p.y,p.z,.002f,d.x,d.y,d.z,0.f,distance,0xffffffffu,0,0};
 rtcOccluded1(scene,&ray);
 return ray.tfar<0;
}
struct Random{
 unsigned s;
 float next(){s^=s<<13;s^=s>>17;s^=s<<5;return (s&0xffffff)/16777216.f;}
};
V sample(V p,V n,unsigned seed){
 Random rnd{seed*19349663u+27191u};
 V o=p+n*.012f;
 V t=n.cross(abs(n.y)<.8f?V{0,1,0}:V{1,0,0}).unit(),b=n.cross(t);
 int hits=0;
 const float phase=rnd.next()*6.283185f;
 for(int i=0;i<quality;i++){
  float a=(i+.5f)/quality,angle=phase+i*2.39996f;
  V dir=n*sqrtf(1-a)+(t*cosf(angle)+b*sinf(angle))*sqrtf(a);
  hits+=occluded(o,dir,.13f+1.55f*rnd.next()*rnd.next());
 }
 float ao=1.f-.89f*float(hits)/quality;
 float up=.80f+.26f*n.y;
 bool out=p.z>13.68f;
 V ambient=out?V{.109,.157,.211}:V{.152,.16,.153};
 if(!out&&abs(p.x)<10.5f)ambient=ambient+V{.023,.046,.065}*max(0.f,1-abs(p.z+4)*.08f);
 V e=ambient*(up*ao);
 for(const auto &l:lights){
  V q=l.p-o;float d2=q.dot(q);
  if(d2>l.cutoff*l.cutoff)continue;
  float d=sqrtf(d2+.00001f);
  V dir=q*(1.f/d);
  float cosI=n.dot(dir);
  float cone=l.down==0?1.f:clamp((dir.y*copysignf(1,l.down)-abs(l.down))*5.f,0.f,1.f);
  if(cone<=0)continue;
  float f=1-d2/(l.cutoff*l.cutoff);
  float falloff=f*f*cone/(d2+.24f+l.radius*l.radius*.4f);
  float lambert=max(0.f,cosI);
  float visibility=0;
  int samples=quality<=3?1:(d2<9?6:3);
  if(lambert>0){
   for(int i=0;i<samples;i++){
    V offset={(rnd.next()-.5f),(rnd.next()-.5f),(rnd.next()-.5f)};
    V ray=q+offset*(l.radius*1.8f);
    if(!occluded(o,ray,.995f))visibility+=1.f/samples;
   }
  }
  e=e+l.col*(falloff*(lambert*visibility*(.58f+.42f*ao)+.057f*ao));
 }
 return {sqrtf(e.x),sqrtf(e.y),sqrtf(e.z)};
}
template<class T> vector<T> read(FILE*f,int n){
 vector<T> a(n);if(fread(a.data(),sizeof(T),n,f)!=(unsigned)n)abort();return a;
}
unsigned char channel(float a){return (unsigned char)clamp(a*80.f+.5f,0.f,255.f);}
int main(int argc,char**argv){
 quality=argc>1?atoi(argv[1]):16;
 auto in=fopen("work/mesh","rb");
 auto h=read<int>(in,5);
 auto vs=read<Vertex>(in,h[0]);auto idx=read<int>(in,h[1]);auto jobs=read<Chart>(in,h[2]);lights=read<Light>(in,h[3]);fclose(in);
 auto device=rtcNewDevice("threads=2");
 scene=rtcNewScene(device);auto geo=rtcNewGeometry(device,RTC_GEOMETRY_TYPE_TRIANGLE);
 rtcSetSharedGeometryBuffer(geo,RTC_BUFFER_TYPE_VERTEX,0,RTC_FORMAT_FLOAT3,vs.data(),0,sizeof(Vertex),vs.size());
 rtcSetSharedGeometryBuffer(geo,RTC_BUFFER_TYPE_INDEX,0,RTC_FORMAT_UINT3,idx.data(),0,12,idx.size()/3);
 rtcCommitGeometry(geo);rtcAttachGeometry(scene,geo);rtcReleaseGeometry(geo);rtcCommitScene(scene);
 vector<Pixel> atlas(h[4]*h[4]);
 #pragma omp parallel for schedule(dynamic,1)
 for(auto c:jobs){
  auto &v=vs[c.start];V u=vs[c.start+1].p-v.p,w=vs[c.start+3].p-v.p;
  float sx=min(.45f,.009f/u.norm()),sy=min(.45f,.009f/w.norm());
  for(int j=0;j<c.h;j++){
   V origin=v.p+w*clamp(j/float(c.h-1),sy,1-sy);
   for(int i=0;i<c.w;i++){
    int k=(c.y+j)*h[4]+c.x+i;
    V a=sample(origin+u*clamp(i/float(c.w-1),sx,1-sx),v.n,k);
    atlas[k]={channel(a.x),channel(a.y),channel(a.z)};
   }
  }
  for(int j=-2;j<c.h+2;j++)for(int i=-2;i<c.w+2;i++){
   if(i>=0&&j>=0&&i<c.w&&j<c.h)continue;
   atlas[(c.y+j)*h[4]+c.x+i]=atlas[(c.y+clamp(j,0,c.h-1))*h[4]+c.x+clamp(i,0,c.w-1)];
  }
 }
 #pragma omp parallel for schedule(dynamic,512)
 for(int i=0;i<(int)vs.size();i++){
  auto &v=vs[i];
  if(v.s<0)v.illumination=sample(v.p,v.n,i);
 }
 auto f=fopen("work/atlas","wb");fwrite(atlas.data(),sizeof(Pixel),atlas.size(),f);fclose(f);
 f=fopen("work/lit","wb");fwrite(h.data(),4,2,f);fwrite(vs.data(),sizeof(Vertex),vs.size(),f);fwrite(idx.data(),4,idx.size(),f);fclose(f);
 rtcReleaseScene(scene);rtcReleaseDevice(device);
}
