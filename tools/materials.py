"""Fetch CC0 scanned surfaces and record their original provenance."""
import subprocess, json, concurrent.futures, pathlib
names = 'marble_01 grey_plaster_02 worn_plaster_wall dark_wood fine_grained_wood asphalt_02 rusty_metal_04 brick_wall_001 concrete_floor_02 brown_leather large_sandstone_blocks'.split()
def download(url,path):
    subprocess.run(['curl','-fsSL','--retry','3',url,'-o',path],check=True)
def get(name):
    p = pathlib.Path('work/'+name+'.json')
    if not p.exists(): download('https://api.polyhaven.com/files/'+name,p)
    root = json.loads(p.read_text())
    for kind in ['Diffuse','nor_gl']:
        url=root[kind]['1k']['jpg']['url']
        dest=pathlib.Path('Museum/Assets/StreamingAssets/Hall/'+name+('' if kind=='Diffuse' else '-n')+'.jpg')
        if not dest.exists(): download(url,dest)
        print(name,kind,dest.stat().st_size,flush=True)
with concurrent.futures.ThreadPoolExecutor(5) as pool:
    list(pool.map(get,names))
