"""Run from project root with Blender -b --factory-startup -P studio/render.py"""
import bpy, random, math, os, sys
from mathutils import Vector
from math import sin,cos,pi
B=bpy
B.ops.wm.read_factory_settings(use_empty=True)
scene=B.context.scene
scene.render.engine='CYCLES'
prefs=B.context.preferences.addons['cycles'].preferences
if any(d.type=='OPTIX' for d in prefs.get_devices_for_type('OPTIX')):
    prefs.compute_device_type='OPTIX'
    for d in prefs.get_devices_for_type('OPTIX'):d.use=d.type=='OPTIX'
    scene.cycles.device='GPU'
scene.render.resolution_x,scene.render.resolution_y=690,1680
scene.render.film_transparent=True
scene.cycles.samples=18
scene.cycles.use_denoising=True
scene.view_settings.view_transform='Standard'
scene.world=B.data.worlds.new('Dark room')
scene.world.color=(.19,.19,.19)
def material(name,color,metal,roughness):
    m=B.data.materials.new(name)
    m.use_nodes=True
    bs=m.node_tree.nodes.get('Principled BSDF')
    bs.inputs['Metallic'].default_value=metal
    bs.inputs['Roughness'].default_value=roughness
    bs.inputs['Base Color'].default_value=(*color,1)
    return m,bs
silver,_=material('Aluminium',(.65,.67,.7),.94,.21)
paint,bs=material('Silk screen',(1,1,1),.28,.34)
tex=paint.node_tree.nodes.new('ShaderNodeTexImage')
paint.node_tree.links.new(tex.outputs['Color'],bs.inputs['Base Color'])
drops,glass=material('Water',(.95,.99,1),0,.055)
glass.inputs['Transmission Weight'].default_value=1
glass.inputs['IOR'].default_value=1.333
def revolve(name,curve,mat):
    n=192
    v=[]; f=[]; coord=[]
    for j,(r,z) in enumerate(curve):
        for i in range(n+1):
            a=2*pi*(i/n-.5)
            v.append((r*sin(a),-r*cos(a),z))
            coord.append((i/n,.5+z/5.22))
            if j and i:
                l=len(v)-1
                f.append((l-n-2,l-n-1,l,l-1))
    mesh=B.data.meshes.new(name)
    mesh.from_pydata(v,[],f)
    layer=mesh.uv_layers.new()
    for l in mesh.loops:layer.data[l.index].uv=coord[l.vertex_index]
    for p in mesh.polygons:p.use_smooth=True
    obj=B.data.objects.new(name,mesh)
    scene.collection.objects.link(obj)
    mesh.materials.append(mat)
revolve('Sleeve',[(.844,-2.513),(.857,-2.48),(.935,-2.415),(.978,-2.36),(.994,-2.32),(1,-2.27),(1,2.22),(.994,2.28),(.975,2.34),(.867,2.48),(.854,2.52),(.85,2.56)],paint)
revolve('Foot',[(.001,-2.5),(.72,-2.52),(.766,-2.591),(.79,-2.605),(.825,-2.605),(.844,-2.586),(.847,-2.518),(.855,-2.483)],silver)
revolve('Lip',[(.833,2.509),(.873,2.522),(.89,2.54),(.89,2.595),(.879,2.61),(.83,2.61),(.81,2.596),(.80,2.52),(.75,2.51),(.725,2.53),(.001,2.53)],silver)
random.seed(78)
B.ops.mesh.primitive_ico_sphere_add(subdivisions=2)
seed=B.context.object
for p in seed.data.polygons:p.use_smooth=True
seed.data.materials.append(drops)
for _ in range(2850):
    a=random.uniform(-1.59,1.59);z=random.uniform(-2.29,2.27)
    r=.003+random.random()**5*.028
    if random.random()<.022:r*=1.85
    o=seed.copy();scene.collection.objects.link(o)
    o.location=(sin(a)*1.001,-cos(a)*1.001,z)
    o.rotation_euler.z=a
    o.scale=(r,r*.68,r*random.uniform(1,1.4))
    o.visible_shadow=False
B.data.objects.remove(seed,do_unlink=True)
def point(o):
    o.rotation_euler=(-o.location).to_track_quat('-Z','Y').to_euler()
def area(x,y,z,w,h,pow):
    B.ops.object.light_add(type='AREA',location=(x,y,z))
    a=B.context.object
    point(a); a.data.shape='RECTANGLE';a.data.size=w;a.data.size_y=h;a.data.energy=pow
area(-4,-3,2,2,8,450)
area(3,-4,1,.8,9,175)
area(3,2,1,1,8,590)
area(-2,3,1,1,8,420)
area(0,-1,6,4,2,215)
area(0,-2,-5,2,1,80)
B.ops.object.camera_add(location=(0,-20,1.35))
cam=B.context.object;point(cam);scene.camera=cam
cam.data.type='ORTHO';cam.data.ortho_scale=5.42
for i in range(5):
    tex.image=B.data.images.load(os.path.abspath(f'studio/label{i}.png'))
    scene.render.filepath=os.path.abspath(f'studio/can{i}.png')
    if i==0:
        B.ops.wm.save_as_mainfile(filepath=os.path.abspath('studio/Liquid.blend'),relative_remap=True)
    B.ops.render.render(write_still=True)
