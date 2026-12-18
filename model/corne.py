"""Corne coordinates in key pitches, measured outward from the split."""
import math

def build_corne(rows, mesh, slab, case, plate):
    caps = {k['code']:k for row in rows for k in row}
    result = [[], [], [], [], []]
    halves = [
        ['T R E W Q Tab','G F D S A ControlLeft','B V C X Z ShiftLeft','Space MetaLeft AltLeft'],
        ['Y U I O P Backspace','H J K L Semicolon Quote','N M Comma Period Slash ShiftRight','Enter AltRight ControlRight']
    ]
    for side, layout in zip((-1,1), halves):
        angle = side * math.radians(8)
        def position(x,y):
            return (side*(.54+x*math.cos(angle)-y*math.sin(abs(angle))),
                    x*math.sin(abs(angle))+y*math.cos(angle)-.24)
        outline = [(0,1.9),(2,1.9),(3,2.14),(4.3,2.14),(5.5,1.85),
                   (7.24,1.75),(7.24,-1.65),(4.38,-1.65),(3.85,-2.41),
                   (2,-2.51),(.7,-2.98),(0,-1.58)]
        n=len(outline)
        faces=[tuple(range(n)),tuple(reversed(range(n,2*n)))]
        faces += [(i,i+n,(i+1)%n+n,(i+1)%n) for i in range(n)]
        if side<0: faces=[tuple(reversed(f)) for f in faces]
        for title,z,h,mat,r in [('Shell',0,8.8,case,2),('Plate',8.8,1,plate,.4)]:
            verts=[(x*19.05,y*19.05,height) for height in (z,z+h)
                   for x,y in map(lambda p:position(*p),outline)]
            obj=mesh(title,verts,faces,mat)
            bevel=obj.modifiers.new('Radius','BEVEL')
            bevel.width=r*.001
            bevel.segments=5
        def mount(title,w,d,z,h,r,mat,y):
            obj=slab(title,w,d,z,h,r,mat)
            x,y=position(.56,y)
            obj.location.xy=(x*.01905,y*.01905)
            obj.rotation_euler.z=angle
        mount('Module',18,48,9.8,4,1.5,case,.51)
        mount('Speed' if side<0 else 'Graph',16,39,13.8,1,.48,plate,.51)
        for y in (-.61,1.63): mount('Bolt',2.4,2.4,13.8,.8,.39,plate,y)
        for row,line in enumerate(layout):
            for col,code in enumerate(line.split()):
                if len(code)==1: code='Key'+code
                if row==3:
                    u,v,turn=[(.97,-1.91,-30),(2.23,-1.89,-10),(3.32,-1.81,0)][col]
                else:
                    u,v,turn=1.58+col,1.18-row+[0,.13,.31,.15,-.04,-.09][col],0
                x,y=position(u,v)
                result[row+1].append(dict(caps[code],width=1.5 if row==3 and not col else 1,
                    center=(19.05*x,19.05*y,13),angle=angle+side*math.radians(turn)))
    return result
