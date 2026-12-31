"""Carve the drapery, standard, shield and figure in a common Y-up frame."""
import bpy, json, os
from math import *
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
def world(p): return (p[0],-p[2],p[1])
def mesh(name, vs, fs):
    data=bpy.data.meshes.new(name)
    data.from_pydata([world(p) for p in vs], [], fs)
    data.update()
    obj=bpy.data.objects.new(name,data)
    bpy.context.collection.objects.link(obj)
    for p in data.polygons: p.use_smooth=True
    return obj

def surface(name, fn, N=24, H=16):
    verts=[fn(2*pi*j/N,i/H) for i in range(H+1) for j in range(N)]
    faces=[]
    for i in range(H):
        for j in range(N):
            k=i*N+j
            l=i*N+(j+1)%N
            faces.append((k,l,l+N,k+N))
    return mesh(name,verts,faces)
def orb(name,x,y,z,w,h,d,yaw=0,roll=0,n=16):
    def shape(a,t):
        b=t*pi-pi/2
        X=w*sin(a)*cos(b); Z=d*cos(a)*cos(b); Y=h*sin(b)
        X,Z=X*cos(yaw)+Z*sin(yaw),Z*cos(yaw)-X*sin(yaw)
        return (x+X*cos(roll)-Y*sin(roll),y+Y*cos(roll)+X*sin(roll),z+Z)
    return surface(name,shape,n,n//2)
def line(name,points,rs,n=10):
    path=[Vector(p) for p in points]
    verts=[]
    u=Vector((0,0,1))
    for i,(p,r) in enumerate(zip(path,rs)):
        v=(path[min(i+1,len(path)-1)]-path[max(i-1,0)]).normalized()
        if abs(v.dot(u))>.99: u=Vector((1,0,0))
        b=v.cross(u).normalized()
        u=b.cross(v).normalized()
        for j in range(n):
            a=2*pi*j/n
            verts.append(tuple(p+r*(u*cos(a)+b*sin(a))))
    return mesh(name,verts,[(i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j) for i in range(len(path)-1) for j in range(n)])
def interp(t,pairs):
    for (x,a),(y,b) in zip(pairs,pairs[1:]):
        if t<=y: return a+(b-a)*((t-x)/(y-x))
    return pairs[-1][1]
def gown(a,t):
    y=t*3.39
    r=interp(y,[(0,.69),(.35,.61),(1.18,.50),(1.95,.485),(2.25,.43),(2.49,.34),(2.56,.40),(2.79,.45),(3.07,.48),(3.25,.50),(3.39,.14)])
    u=a+.08*sin(y*1.6+sin(3*a))+.15*sin(a)*y
    fold=(.055*sin(15*u+.7*sin(4*u))+.023*cos(30*u-1)+.02*cos(8*u+y))
    r+=fold*(1-.54*t)
    x=sin(a)*r+.067*sin(y*1.7)
    z=cos(a)*r*.78+.13*exp(-(y-1.16)**2*2)*max(0,cos(a-.4))**5
    y-=max(0,y-3.05)*.45*cos(a)**2+.04*cos(a*3)*t
    return x,y,z
surface('Peplos',gown,124,65)
for i in range(5):
    def belt(a,t):
        r=.378+.023*sin(t*pi)+.008*sin(30*a)
        return sin(a)*r-.065,2.439+.028*(t+i)+.035*cos(a),cos(a)*.82*r
    surface('Girdle',belt,80,4)
for i in range(5):
    line('Cowl',[(-.485+.91*j/32,3.322-i*.014-(.18+.071*i)*sin(pi*j/32),.06+(.228+.014*i)*sin(pi*j/32)) for j in range(33)],[.038-i*.002]*33)
for s in [-1,1]:
    def cloak(a,t):
        r=(.22+.36*(1-t))*(1+.105*sin(a*8+.7*cos(3*t)))
        return (.25+.22*t)*s+r*sin(a),t*3.33-.04*sin(4*a),-.31+r*.54*cos(a)+.24*t
    surface('Mantle',cloak,56,29)
    orb('Brooch',s*.435,3.26,.126,.105,.106,.05)
line('Neck',[(0,3.15,0),(0,3.35,0),(.013,3.54,0),(.015,3.65,0)],[.25,.145,.133,.178],28)
def head(a,t):
    b=t*pi-pi/2
    r=.243*cos(b)
    x=sin(a)*r*(.895+.13*sin(b))
    y=.298*sin(b)
    z=r*cos(a)+max(0,cos(a))*.043
    if cos(a)>0:
        g=lambda u,v,w,h: exp(-((abs(x)-u)/w)**2-((y-v)/h)**2)
        z+=(.027*g(.087,.028,.068,.025)-.033*g(.087,-.015,.069,.03)+.056*g(0,-.05,.027,.094)+.036*g(0,-.089,.044,.023)+.016*g(.1,-.07,.061,.04)+.026*g(0,-.205,.064,.047)+.016*g(0,-.144,.064,.028))*cos(a)
    return x-.15*z,3.737+y+.08*z,z+.15*x-.08*y
surface('Portrait',head,72,52)
for s in [-1,1]:
    orb('Eyes',s*.081-.035,3.738,.245+s*.012,.045,.014,.017,-.14)
    orb('Ear',s*.193,3.694,.021,.035,.069,.033)
    for j in range(9):
        a=j*.17
        line('Braids',[(s*(.014+.217*sin(t*2.2))-.045+.022*t,4.002-.23*t+.048*sin(pi*t)+a*.044,.172-.34*t*t-a*.128+.031*sin(t*15+a)) for t in (i/16 for i in range(17))],[.046]*17,8)
    for i in range(6):
        orb('Tresses',s*(.205+.015*cos(2*i)),3.89-.077*i,-.01-i*.018,.054,.115,.087)
orb('Bun',.02,3.84,-.21,.184,.18,.151)
orb('Hair',.01,3.863,-.055,.237,.209,.225)
orb('Lips',-.037,3.615,.265,.065,.012,.017,-.14)
orb('Lips',-.037,3.594,.26,.05,.011,.016,-.14)
line('Standard arm',[(-.37,3.17,0),(-.52,3.24,.035),(-.67,3.33,.035),(-.855,3.49,.065),(-.879,3.54,.075),(-.95,3.68,.112),(-1.005,3.90,.17),(-1.008,4.07,.19)],[.17,.161,.135,.106,.116,.12,.078,.072],22)
line('Shield arm',[(.37,3.19,0),(.506,3.145,.016),(.617,2.93,.055),(.701,2.754,.059),(.74,2.714,.09),(.795,2.65,.142),(.953,2.44,.304),(1.02,2.355,.36)],[.17,.157,.121,.1,.109,.111,.078,.079],22)
for i in range(4):
    orb('Grip',-1.012,4.006+i*.042,.22,.096,.03,.075)
    line('Fingers',[(1,2.37,.326+.036*i),(1.083,2.313,.326+.036*i),(1.117,2.24,.325+.035*i)],[.028,.024,.014],8)
orb('Hand',1.017,2.354,.37,.087,.062,.097)
orb('Thumb',.984,2.303,.451,.035,.076,.035,0,.23)
orb('Hand',-1.011,4.065,.187,.081,.126,.085)
def shield(a,t):
    r=sin(pi*t)**.69
    return 1.006+cos(a)*.095*r, .108+2.17*t,.258+sin(a)*.59*r
surface('Shield',shield,48,40)
for s in [-1,1]:
    line('Rim',[shield(s*pi/2,i/60) for i in range(61)],[.038]*61)
line('Standard',[(-1.032,0,.229),(-1.032,5.48,.229)],[.036,.036],16)
orb('Finial',-1.032,5.502,.229,.07,.19,.068)
def flag(a,t):
    r=.16+.064*sin(6*a+4*t)+.023*sin(14*a+3*t)
    return -1.193+sin(a)*r-.169*(1-t),3.72+1.59*t+.168*sin(a)*(1-t),.234+cos(a)*r
surface('Silk',flag,60,25)
for obj in bpy.context.scene.objects:
    if obj.type!='MESH': continue
    data=obj.data
    data.calc_loop_triangles()
sc=bpy.context.scene
out=[]
for ob in sc.objects:
    data=ob.data
    vec=lambda v: [round(v.x,6),round(v.z,6),round(-v.y,6)]
    out.append([ob.name.split('.')[0], [vec(v.co)+vec(v.normal) for v in data.vertices],[list(f.vertices) for f in data.loop_triangles]])
with open('work/figure.json','w') as f: json.dump(out,f,separators=(',',':'))
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath('work/StandardBearer.blend'),compress=True)
