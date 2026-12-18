"""blender -b --factory-startup -P build.py [-- final]"""
import bpy as b, math, json, sys
from pathlib import Path
from mathutils import Vector
D=Path(__file__).resolve().parent
final='final' in sys.argv
name=next((n for n in ['tkl','full','corne'] if n in sys.argv),'ansi')
units={'corne':16,'ansi':15,'tkl':18.25,'full':22.5}[name]
extra=(units-15)*19.05
rise=0 if name=='ansi' else 1.5*19.05
b.ops.wm.read_factory_settings(use_empty=True)
s=b.context.scene
s.unit_settings.length_unit='MILLIMETERS'
s.render.engine='CYCLES'
s.cycles.samples=24 if final else 4
s.cycles.use_denoising=True
s.render.resolution_x=1920 if final else 960
s.render.resolution_y=s.render.resolution_x*9//16
s.world=b.data.worlds.new('Studio')
s.world.color=(.4,.42,.45)
def material(name,c,r,m=0):
    a=b.data.materials.new(name)
    a.use_nodes=True
    p=a.node_tree.nodes.get('Principled BSDF')
    for k,v in [('Base Color',(*c,1)),('Roughness',r),('Metallic',m)]:
        p.inputs[k].default_value=v
    a.diffuse_color=(*c,1)
    return a
pbt=material('Graphite PBT',(.011,.012,.014),.57)
# Fine mould texture for close Cycles views.
tree=pbt.node_tree
grain=tree.nodes.new('ShaderNodeTexNoise')
grain.inputs['Scale'].default_value=8500
bump=tree.nodes.new('ShaderNodeBump')
bump.inputs['Distance'].default_value=.000018
bump.inputs['Strength'].default_value=.28
tree.links.new(tree.nodes.new('ShaderNodeTexCoord').outputs['Object'],grain.inputs['Vector'])
tree.links.new(grain.outputs['Fac'],bump.inputs['Height'])
tree.links.new(bump.outputs[0],tree.nodes['Principled BSDF'].inputs['Normal'])
ink=material('Warm grey',(.76,.69,.57),.58)
case=material('Anodized black',(.042,.044,.048),.38,.68)
plate=material('Powder coat',(.005,.006,.008),.78)
def mesh(name,verts,faces,mat,loc=(0,0,0)):
    data=b.data.meshes.new(name)
    data.from_pydata([Vector(v)*.001 for v in verts],[],faces)
    obj=b.data.objects.new(name,data)
    s.collection.objects.link(obj)
    obj.location=Vector(loc)*.001
    data.materials.append(mat)
    return obj
def slab(name,w,d,z,h,rad,mat):
    b.ops.mesh.primitive_cube_add(size=1,location=(0,0,(z+h/2)*.001))
    o=b.context.object
    o.name=name
    o.dimensions=(w*.001,d*.001,h*.001)
    b.ops.object.transform_apply(location=False,rotation=False,scale=True)
    mod=o.modifiers.new('Soft edges','BEVEL')
    mod.width=rad*.001
    mod.segments=6
    mod.harden_normals=True
    o.modifiers.new('Normals','WEIGHTED_NORMAL')
    o.data.materials.append(mat)
    return o
if name!='corne':
    slab('Lower housing',292+extra,102+rise,0,5,2,case)
    slab('Seam',291+extra,101+rise,4.8,.65,.2,plate)
    slab('Upper housing',292+extra,102+rise,5.35,3.8,1.35,case)
    slab('Switch plate',287+extra,96+rise,9,0.6,.28,plate)
# Rounded perimeter loops with matching samples across the typing surface
def loop(a,d,r):
    for i in range(4):
        sx,sy=[(1,1),(-1,1),(-1,-1),(1,-1)][i]
        for j in range(7):
            t=(i+j/6)*math.pi/2
            yield sx*(a-r)+r*math.cos(t),sy*(d-r)+r*math.sin(t)
        for j in range(1,16):
            u=1-j/8
            yield (sx*a,sy*(d-r)*u) if i%2 else (sx*(a-r)*u,sy*d)
if name!='corne':
    # Raised bezel around the recessed plate, leaving clearance for switch travel.
    rings=[(146,51,2.8,7.6),(146,51,2.8,13.2),(145.87,50.87,2.67,13.55),
           (145.55,50.55,2.35,13.7),(143.85,48.85,1.45,13.7),
           (143.45,48.45,1.05,13.35),(143.45,48.45,1.05,8.95)]
    rim=[]; sides=[]
    for a,d,r,z in rings:
        base=len(rim)
        pts=list(loop(a+extra/2,d+rise/2,r))
        for j,(u,v) in enumerate(pts):
            rim.append((u,v,z))
            i=base+j; q=base+(j+1)%len(pts)
            if base:sides.append((i-len(pts),q-len(pts),q,i))
    mesh('Bezel',rim,sides,case)
labels=dict(Backspace='Backspace',ShiftLeft='Shift',ShiftRight='Shift',Enter='Enter',MetaLeft='Super',ContextMenu='Menu',Minus='-')
rows=json.loads((D/'layout.json').read_text())
if name!='ansi':
    sys.path.insert(0,str(D))
    sys.dont_write_bytecode=True
    if name=='corne':
        from corne import build_corne
        rows=build_corne(rows,mesh,slab,case,plate)
    else:
        from extended import extended
        extended(rows,name=='full')
assert sum(map(len,rows))==dict(corne=42,ansi=61,tkl=87,full=104)[name]
for row,keys in enumerate(rows):
    x=-7.5*19.05
    for k in keys:
        if 'x' in k:x=(k['x']-7.5)*19.05
        code=k['code']
        tall=k.get('height',1)-1
        w=k.get('width',1)*19.05
        space=code=='Space'
        a=w/2-.52
        h=[11.6,10.3,9.55,9.85,9.85][row]
        slope=[.135,.065,-.015,-.125,-.125][row]
        if tall:slope=0
        def top(u,v):
            return h+slope*v+(-.018*v*v if space else .83*(u/(a-2.1))**2-.83)
        verts=[]; faces=[]
        for inset,r,t,dz in [( .28,1.05,0,0),(.05,1.22,0,.14),(0,1.28,0,.44),(.08,1.3,0,1.1),(1.56,1.95,1,-1),(1.7,1.95,1,-.54),(1.92,1.84,1,-.22),(2.2,1.62,1,-.055),(2.53,1.34,1,0)]:
            base=len(verts)
            ring=list(loop(a-inset,9+tall*19.05/2-inset*.74,r))
            n=len(ring)
            for j,(u,v) in enumerate(ring):
                verts.append((u,v,t*top(u,v)+dz))
                l=base+j; q=base+(j+1)%n
                if base: faces.append((l-n,q-n,q,l))
        faces.append(tuple(reversed(range(n))))
        # Pair opposite perimeter points and follow the dish across the crown.
        grid={}
        for i in range(23):
            grid[i,0]=base+(47+i)%n
            grid[i,22]=base+25-i
            grid[0,i]=base+47-i
            grid[22,i]=base+(69+i)%n
        for i in range(1,22):
            for j in range(1,22):
                u=verts[grid[i,0]][0]
                v=verts[grid[0,j]][1]
                grid[i,j]=len(verts)
                verts.append((u,v,top(u,v)))
        for i in range(22):
            for j in range(22):
                faces.append((grid[i,j],grid[i+1,j],grid[i+1,j+1],grid[i,j+1]))
        o=mesh(code,verts,faces,pbt,k.get("center",(x+w/2-extra/2,(2-k.get("y",row)-tall/2)*19.05-rise/2,13)))
        o.rotation_euler.z=k.get("angle",0)
        o['code']=code
        o['label']=k['label']
        for p in o.data.polygons:p.use_smooth=True
        if code in ('KeyF','KeyJ','Numpad5'):
            bar=slab('Homing_'+code,3.5,.62,top(0,-4.7)-.025,.34,.15,pbt)
            bar.parent=o
            bar.location.y=-.0047
        x+=w
        if space:continue
        if code.startswith('Arrow') or code in ('NumpadEnter','Enter','Backspace','ShiftLeft','ShiftRight','Tab'):
            shape=[(-4,0),(-1.6,-1.65),(-1.25,-1.18),(-2.6,-.3),(4,-.3),(4,2.1),(3.4,2.1),(3.4,.3),(-2.6,.3),(-1.25,1.18),(-1.6,1.65)]
            if code not in ('Enter','NumpadEnter'):shape[5:8]=[(4,.3)]
            if code.startswith('Arrow'):
                angle={'ArrowLeft':0,'ArrowRight':math.pi,'ArrowUp':-math.pi/2,'ArrowDown':math.pi/2}[code]
                c,sn=math.cos(angle),math.sin(angle)
                shape=[(.86*(c*u-sn*v),.86*(sn*u+c*v)) for u,v in shape]
            if code=='Tab':shape=[(-u,-v) for u,v in shape]
            if code.startswith('Shift'):
                shape=[(-1.6,-2.7),(1.6,-2.7),(1.6,-.15),(3.3,-.15),(0,2.85),(-3.3,-.15),(-1.6,-.15)]
            icon=mesh('Print_'+code,[(u,v,top(u,v)+.095) for u,v in shape],[tuple(range(len(shape)))],ink)
            icon.parent=o
            continue
        label=labels.get(code,k['label'] if 'x' in k else k['label'].capitalize())
        for sub,string in enumerate([label,k.get('sub')]):
            if not string:continue
            b.ops.object.text_add()
            g=b.context.object
            g.name='Print_'+code+str(sub)
            g.data.body=string
            g.data.align_y='CENTER'
            g.data.size=.001*(4.1 if sub or k.get("sub") else 3.95 if len(string)>1 else 5.7)
            g.data.resolution_u=4
            b.ops.object.convert(target='MESH')
            g.parent=o
            g.data.materials.append(ink)
            coords=[v.co for v in g.data.vertices]
            cx=(min(v.x for v in coords)+max(v.x for v in coords))/2
            cy=(min(v.y for v in coords)+max(v.y for v in coords))/2
            for v in g.data.vertices:
                u=(v.co.x-cx)*1000
                y=(v.co.y-cy)*1000+(2.6 if sub else -2.6 if k.get("sub") else 0)
                v.co=Vector((u,y,top(u,y)+.075))*.001
    if name=="ansi":assert abs(x-7.5*19.05)<.001
if final:
    tree.links.remove(tree.nodes["Principled BSDF"].inputs["Normal"].links[0])
    b.ops.export_scene.gltf(filepath=str(D.parent/'assets'/(name+'.glb')),export_extras=True,export_apply=True)
    if name=="corne": sys.exit(0)
    tree.links.new(bump.outputs[0],tree.nodes["Principled BSDF"].inputs["Normal"])
root=b.data.objects.new('Keyboard',None)
for obj in list(s.objects):
    if not obj.parent:obj.parent=root
s.collection.objects.link(root)
root.rotation_euler.z=0
wood=material('Maple',(.61,.4,.22),.7)
desk=slab('Desk',2000,2000,-20,20,1,wood)
nt=wood.node_tree
def connect(node,out,target,inp):nt.links.new(node.outputs[out],target.inputs[inp])
coord=nt.nodes.new('ShaderNodeTexCoord')
scale=nt.nodes.new('ShaderNodeVectorMath');scale.operation='MULTIPLY'
scale.inputs[1].default_value=(6,92,1)
noise=nt.nodes.new('ShaderNodeTexNoise')
noise.inputs['Detail'].default_value=4
ramp=nt.nodes.new('ShaderNodeValToRGB')
for e,c in zip(ramp.color_ramp.elements,[(.085,.029,.012,1),(.65,.37,.18,1)]):e.color=c
connect(coord,'Generated',scale,0);connect(scale,0,noise,0);connect(noise,0,ramp,0)
connect(ramp,0,nt.nodes['Principled BSDF'],0)
def aim(o):o.rotation_euler=(-o.location+Vector((0,0,.007))).to_track_quat('-Z','Y').to_euler()
for pos,size,power in [((-.255,.065,.175),.14,2.6),((.18,-.13,.35),.3,2.1)]:
    b.ops.object.light_add(type='AREA',location=pos)
    l=b.context.object;l.data.size=size;l.data.energy=power;aim(l)
    if pos[0]<0:l.data.color=(1,.62,.33)
b.ops.object.camera_add()
cam=s.camera=b.context.object
dist=(12.95*units/15)*.01905/.68/(2*math.tan(math.radians(7))*16/9)
cam.location=(0,-dist*.68,.007+dist*.7332)
cam.data.lens=18/(math.tan(math.radians(7))*16/9)
cam.data.clip_start=.01
aim(cam)
s.render.filepath=str(D/('preview.png' if name=='ansi' else name+'.png'))
if final:
    b.context.preferences.filepaths.save_version=0
    b.ops.wm.save_as_mainfile(filepath=str(D/(name+'.blend')))
b.ops.render.render(write_still=True)
