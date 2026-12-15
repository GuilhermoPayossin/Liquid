"""Prepare a portable studio scene and a lightweight can for external DCC tools."""
import bpy, os
from math import pi
b=bpy
b.ops.wm.open_mainfile(filepath=os.path.abspath('studio/Liquid.blend'))
for image in b.data.images:
    if image.name=='label0.png':
        image.filepath=os.path.abspath('studio/label0.png')
        image.reload()
al=b.data.materials.get('Aluminium')
b.ops.mesh.primitive_torus_add(major_radius=.19,minor_radius=.049,major_segments=56,minor_segments=12,location=(0,.234,2.571))
tab=b.context.object
tab.scale=(1,1.37,.55)
tab.name='Pull tab'
tab.data.materials.append(al)
b.ops.mesh.primitive_cylinder_add(vertices=56,radius=.095,depth=.047,location=(0,-.017,2.55))
rivet=b.context.object
rivet.name='Rivet'
rivet.data.materials.append(al)
b.ops.object.select_all(action='DESELECT')
for key in ['Lip','Foot','Sleeve','Pull tab','Rivet']:
    b.data.objects[key].select_set(True)
b.ops.export_scene.gltf(filepath=os.path.abspath('studio/Acid-Lime.glb'),use_selection=True,export_format='GLB',export_yup=True)
b.context.scene.render.filepath='//can0.png'
b.ops.file.pack_all()
b.ops.wm.save_as_mainfile(filepath=os.path.abspath('studio/LIQUID-Studio.blend'))
