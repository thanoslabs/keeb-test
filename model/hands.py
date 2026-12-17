"""Run with blender -b --factory-startup -P model/hands.py"""
import bpy as b
from mathutils import Vector
from pathlib import Path
b.ops.wm.read_factory_settings(use_empty=True)
def oval(p,r):
    b.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=20,location=p)
    o=b.context.object
    o.scale=r
    b.ops.object.transform_apply(location=False,rotation=False,scale=True)
    return o

# Right hand, in desk units. One fused surface, mirrored in the browser.
oval((0,0,0),(1.02,1.15,.465))
oval((.22,-.78,-.06),(.68,.76,.345))
roots=[(.66,.39,0),(.23,.66,0),(-.22,.68,0),(-.62,.42,0),(-.63,-.31,-.07)]
tips=[(.91,1.64,-.1),(.34,2.04,-.09),(-.37,2.15,-.09),(-1.18,1.81,-.1),(-1.65,.03,-.17)]
for i,(a,z) in enumerate(zip(roots,tips)):
    for j in range(13):
        t=j/12
        pos=Vector(a).lerp(Vector(z),t)
        pos.z+=4*t*(1-t)*(.045 if i==4 else .12)
        r=[.186,.209,.218,.212,.224][i]+.115*(1-t)**3
        oval(pos,(r,r,r))
b.ops.object.select_all(action='SELECT')
b.ops.object.join()
o=b.context.object
b.ops.object.transform_apply(location=True,rotation=True,scale=True)
o.data.remesh_voxel_size=.043
b.ops.object.voxel_remesh()
smooth=o.modifiers.new('Soft webs','SMOOTH')
smooth.factor=.84
smooth.iterations=24
dec=o.modifiers.new('Web mesh','DECIMATE')
dec.ratio=.275
b.ops.object.shade_smooth()
o.name='Hand'
o['roots']=[v for p in roots for v in p]
o['tips']=[v for p in tips for v in p]
b.ops.export_scene.gltf(filepath=str(Path(__file__).resolve().parents[1]/'assets/hands.glb'),export_apply=True,export_extras=True,export_yup=False)
