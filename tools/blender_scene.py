"""Import the shared scene as editable, textured Blender objects. Run from the repository root."""
import bpy
import json
import gzip
import math
import pathlib
import numpy as np
from mathutils import Vector

bpy.ops.wm.read_factory_settings(use_empty=True)
root = pathlib.Path("Museum/Assets/StreamingAssets/Hall").resolve()
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = 16
scene.cycles.use_denoising = False
scene.render.resolution_x = 1280
scene.render.resolution_y = 720
scene.view_settings.view_transform = 'Standard'
scene.world = bpy.data.worlds.new('Night')
scene.world.color = (0.002, 0.003, 0.005)
collections = []
for name in ["01 Grand Hall", "02 West Wing", "03 East Wing", "04 Gate and Street"]:
    group = bpy.data.collections.new(name)
    scene.collection.children.link(group)
    collections.append(group)

maps = {}
def picture(key):
    if key not in maps:
        image=bpy.data.images.load(str(root/(key+".jpg")))
        image.colorspace_settings.name='Non-Color'
        image.pack()
        maps[key]=image
    return maps[key]

def surface(item):
    name = item["map"] or "Light"
    material = bpy.data.materials.new(name)
    material.use_nodes = True
    material.diffuse_color=(*[a*.41 for a in item["color"]],1)
    graph=material.node_tree
    graph.nodes.clear()
    def node(kind,x,y):
        result=graph.nodes.new('ShaderNode'+kind)
        result.location=(x,y)
        return result
    def link(a,s,b,t):
        graph.links.new(a.outputs[s],b.inputs[t])
    def multiply(x,y,dye):
        m=node('MixRGB', x,y)
        m.blend_type='MULTIPLY'
        m.inputs[0].default_value=1
        m.inputs[2].default_value=(*dye,1)
        return m
    color=multiply(-340,390,item['color'])
    color.inputs[1].default_value=(1,1,1,1)
    if item["map"]:
        tex=node('TexImage',-700,450)
        tex.image=picture(item['map'])
        graph.nodes.active=tex
        link(tex,0,color,1)
    tinted=multiply(-80,320,[item["emit"]]*3)
    link(color,0,tinted,1)
    if not item["emit"]:
        coords=node('UVMap',-1190,-250)
        coords.uv_map="Light UV"
        light=node('TexImage',-932,-245)
        light.image=picture("light")
        light.extension='EXTEND'
        link(coords,0,light,0)
        attr=node('VertexColor',-936,110)
        attr.layer_name='Irradiance'
        mix=node('MixRGB',-592,40)
        link(attr,'Alpha',mix,0)
        link(attr,0,mix,1)
        link(light,0,mix,2)
        gain=multiply(-320,20,[255/80]*3)
        link(mix,0,gain,1)
        link(gain,0,tinted,2)
    correction=node("Gamma",150,260)
    correction.inputs[1].default_value=2.2
    link(tinted,0,correction,0)
    emission=node("Emission",399,271)
    link(correction,0,emission,0)
    output=node("OutputMaterial",610,265)
    if item.get("kind",0) in [1,2]:
        mirror=node("BsdfAnisotropic",390,-20)
        mirror.inputs["Roughness"].default_value=.113 if item['kind']==1 else .17
        coat=node("MixShader",650,255)
        coat.inputs[0].default_value=.21 if item["kind"]==1 else .36
        link(emission,0,coat,1)
        link(mirror,0,coat,2)
        output.location.x=889
        link(coat,0,output,0)
    else:
        link(emission,0,output,0)
    return material

meta=json.loads((root/"station.json").read_text())
with gzip.open(root/"station.bin.gz") as f:
    raw=f.read()
nv,ni=np.frombuffer(raw, '<u4', count=2)
fmt=np.dtype([("pos","<i2",3),("normal","i1",3),("light","u1",3),("uv","<i2",2),("bake","<u2",2)])
verts=np.frombuffer(raw,fmt,offset=8,count=int(nv))
indices=np.frombuffer(raw,'<u4',offset=8+20*int(nv))
assert len(indices)==ni
materials=[surface(m) for m in meta["types"]]
for group in meta["groups"]:
    start=group["start"]
    use,remap=np.unique(indices[start:start+group["count"]],return_inverse=True)
    v=verts[use]
    xyz=v["pos"][:,[0,2,1]]*np.float32([.001,-.001,.001])
    normal=v["normal"][:,[0,2,1]]*np.float32([1/127,-1/127,1/127])
    m=materials[group["material"]]
    geo=bpy.data.meshes.new(m.name)
    geo.from_pydata(xyz.tolist(),[],remap.reshape(-1,3).tolist())
    geo.materials.append(m)
    geo.update()
    geo.normals_split_custom_set_from_vertices(normal.tolist())
    for attr, title, scale in [('uv','Texture',512.),('bake','Light UV',65535.)]:
        tex=geo.uv_layers.new(name=title)
        uv=v[attr][remap].astype(np.float32)/scale
        uv[:,1]=1-uv[:,1]
        tex.data.foreach_set('uv',uv.ravel())
    geo.uv_layers.active_index=0
    geo.uv_layers[0].active_render=True
    illumination=geo.color_attributes.new(name='Irradiance',type='FLOAT_COLOR',domain='POINT')
    color=np.zeros((len(v),4),np.float32)
    color[:,:3]=v['light']/255.
    color[:,3]=v['bake'][:,0]>0
    illumination.data.foreach_set('color',color.ravel())
    obj=bpy.data.objects.new(m.name,geo)
    collections[group["zone"]].objects.link(obj)

# The browser draws the floor medallion in its own shader. Keep it editable here.
geo=bpy.data.meshes.new('Inlaid seal')
p=[(math.cos(i*math.tau/96),math.sin(i*math.tau/96)) for i in range(96)]
geo.from_pydata([(x*1.28,y*1.28-9.10,.002) for x,y in p],[],[list(range(96))])
geo.update()
uv=geo.uv_layers.new()
for i,(x,y) in enumerate(p):
    uv.data[i].uv=(.125+.124*x,.875+.124*y)
geo.materials.append(surface(dict(map='print',color=[.58,.55,.51],emit=1)))
collections[0].objects.link(bpy.data.objects.new('Raccoon police • seal',geo))

def camera(name,pos,target):
    data=bpy.data.cameras.new(name)
    data.lens=16.86
    data.clip_start=.04
    obj=bpy.data.objects.new(name,data)
    scene.collection.objects.link(obj)
    obj.location=pos
    obj.rotation_euler=(Vector(target)-Vector(pos)).to_track_quat('-Z','Y').to_euler()
    return obj
scene.camera=camera("Entrance",(0,-13.129,1.641),(0,0,1.116))
camera("Gallery",(8.57,-1.82,6.492),(0,2.07,3.916))
camera("Gate",(-.46,-31.23,.748),(0,-24.74,2.201))
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            area.spaces.active.region_3d.view_perspective='CAMERA'
            area.spaces.active.shading.color_type='TEXTURE'
            area.spaces.active.overlay.show_overlays=False
path=pathlib.Path("work").resolve()
path.mkdir(exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=str(path/'Museum.blend'),compress=True)
