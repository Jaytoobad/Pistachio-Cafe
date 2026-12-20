#!/usr/bin/env python3
"""
Blender Python script: Generate pistachio assets for Pistachio Cafe hero.

Run headless:
    blender --background --python generate_pistachios.py

Produces:
  public/models/pistachio/open-shell.glb
  public/models/pistachio/closed-shell.glb
  public/models/pistachio/kernel.glb
  public/models/pistachio/pile.glb

Each GLB contains PBR materials with vertex colors for surface variation.
Triangle budget: ~2,000-3,500 per asset (instancing-friendly for Three.js).
"""

import bpy
import bmesh
import math
import os
import random
from mathutils import Vector

# ---------------------------------------------------------------------------
# Configuration
# ---------------------------------------------------------------------------

OUTPUT_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "public", "models", "pistachio")
OUTPUT_DIR = os.path.abspath(OUTPUT_DIR)
os.makedirs(OUTPUT_DIR, exist_ok=True)

# Pistachio proportions (matching existing procedural ratios)
SHELL_SCALE_X = 1.25   # wider than tall
SHELL_SCALE_Y = 0.55   # flattened
SHELL_SCALE_Z = 1.10   # depth
KERNEL_SCALE = 0.42
SHELL_THICKNESS = 0.07
TRIANGLE_TARGET_SHELL = 3000
TRIANGLE_TARGET_KERNEL = 1500

# Colours (linear space, PBR base colors)
SHELL_COLOR = (0.62, 0.66, 0.42, 1.0)   # cream-olive shell
KERNEL_COLOR = (0.55, 0.72, 0.45, 1.0)  # green kernel

random.seed(42)


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def clear_scene():
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.delete(use_global=False)
    for mesh in bpy.data.meshes:
        bpy.data.meshes.remove(mesh)
    for mat in bpy.data.materials:
        bpy.data.materials.remove(mat)
    for img in bpy.data.images:
        bpy.data.images.remove(img)


def create_material(name, base_color, roughness=0.85, metalness=0.05, use_vertex_color=False):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    links = mat.node_tree.links

    nodes.clear()

    output = nodes.new(type='ShaderNodeOutputMaterial')
    bsdf = nodes.new(type='ShaderNodeBsdfPrincipled')
    bsdf.location = (-300, 0)

    bsdf.inputs['Base Color'].default_value = base_color
    bsdf.inputs['Roughness'].default_value = roughness
    bsdf.inputs['Metallic'].default_value = metalness
    bsdf.inputs['IOR'].default_value = 1.45
    bsdf.inputs['Alpha'].default_value = 1.0

    if use_vertex_color:
        attr = nodes.new(type='ShaderNodeAttribute')
        attr.attribute_name = "Col"
        attr.location = (-600, 0)
        links.new(attr.outputs['Color'], bsdf.inputs['Base Color'])

    links.new(bsdf.outputs['BSDF'], output.inputs['Surface'])

    return mat


def add_vertex_color_noise(obj, base_color, influence=0.12):
    """Add subtle per-vertex color variation for surface imperfections."""
    mesh = obj.data
    if mesh.vertex_colors:
        return
    vcol = mesh.vertex_colors.new(name="Col")
    for poly in mesh.polygons:
        for loop_index in poly.loop_indices:
            vi = mesh.loops[loop_index].vertex_index
            vx, vy, vz = obj.data.vertices[vi].co
            # Use position-based noise for consistent speckle pattern
            noise_r = math.sin(vx * 13.7) * math.cos(vy * 11.3) * math.sin(vz * 9.1)
            noise_g = math.cos(vx * 8.4) * math.sin(vz * 12.6) * math.sin(vy * 7.3)
            noise_b = math.sin(vz * 6.9) * math.cos(vx * 10.2)
            r = base_color[0] + noise_r * influence
            g = base_color[1] + noise_g * influence
            b = base_color[2] + noise_b * influence
            vcol.data[loop_index].color = (
                max(0, min(1, r)),
                max(0, min(1, g)),
                max(0, min(1, b)),
                1.0,
            )


def add_position_noise(obj, amplitude=0.02, frequency=7.0):
    """Add small-scale surface irregularities along vertex normals."""
    mesh = obj.data
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bm.normal_update()
    for v in bm.verts:
        nx, ny, nz = v.normal
        n = (v.co.x * frequency, v.co.y * frequency, v.co.z * frequency)
        noise = (math.sin(n[0]) * math.cos(n[1]) + math.cos(n[2]) * math.sin(n[0])) * 0.5 + 0.5
        v.co.x += nx * noise * amplitude
        v.co.y += ny * noise * amplitude
        v.co.z += nz * noise * amplitude
    bm.to_mesh(mesh)
    mesh.update()
    bm.free()


def decimate_mesh(obj, target_tris):
    """Decimate mesh to approximately target triangle count."""
    mesh = obj.data
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.triangulate(bm, faces=bm.faces)
    current_tris = len(bm.faces)
    bm.free()

    if current_tris <= target_tris:
        return current_tris

    ratio = target_tris / current_tris
    mod = obj.modifiers.new(name="Decimate", type='DECIMATE')
    mod.decimate_type = 'COLLAPSE'
    mod.ratio = ratio
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.modifier_apply(modifier="Decimate")
    return target_tris


def set_origin_to_geometry(obj):
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.origin_set(type='ORIGIN_GEOMETRY', center='BOUNDS')


def apply_transforms(obj):
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)


def export_glb(filepath):
    """Export all scene objects as one GLB with embedded materials."""
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.export_scene.gltf(
        filepath=filepath,
        export_format='GLB',
        export_materials='EXPORT',
        export_cameras=False,
        export_lights=False,
        export_apply=True,
        export_yup=True,
    )


def count_triangles(obj):
    mesh = obj.data
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.triangulate(bm, faces=bm.faces)
    n = len(bm.faces)
    bm.free()
    return n


# ---------------------------------------------------------------------------
# Asset: Pistachio shell
# ---------------------------------------------------------------------------

def create_shell_base(split=True, thickness=SHELL_THICKNESS):
    """Create a pistachio shell mesh from an icosphere."""
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, radius=1.0)
    obj = bpy.context.selected_objects[0]
    mesh = obj.data
    bm = bmesh.new()
    bm.from_mesh(mesh)

    # Squash into pistachio proportions
    for v in bm.verts:
        v.co.x *= SHELL_SCALE_X
        v.co.y *= SHELL_SCALE_Y
        v.co.z *= SHELL_SCALE_Z

    # Add natural asymmetry per vertex
    for v in bm.verts:
        v.co.x *= random.uniform(0.95, 1.05)
        v.co.y *= random.uniform(0.95, 1.05)
        v.co.z *= random.uniform(0.95, 1.05)

    bm.normal_update()
    bm.to_mesh(mesh)
    mesh.update()
    bm.free()

    # Create the split/groove using a boolean cutter (thin flattened box)
    if split:
        cutter_mesh = bpy.data.meshes.new("SplitCutter")
        cutter_obj = bpy.data.objects.new("SplitCutter", cutter_mesh)
        bpy.context.collection.objects.link(cutter_obj)

        bm = bmesh.new()
        bmesh.ops.create_cube(bm, size=2.0)
        for v in bm.verts:
            v.co.y *= 0.04  # flatten into thin plane
        bm.to_mesh(cutter_mesh)
        bm.free()

        cutter_obj.location = (0.42, 0, 0)
        cutter_obj.rotation_euler = (0, 0, math.radians(12))
        cutter_obj.scale = (1.4, 1, 1.6)

        bool_mod = obj.modifiers.new(name="SplitBoolean", type='BOOLEAN')
        bool_mod.operation = 'DIFFERENCE'
        bool_mod.object = cutter_obj
        bool_mod.solver = 'EXACT'
        bpy.context.view_layer.objects.active = obj
        bpy.ops.object.modifier_apply(modifier="SplitBoolean")

        bpy.data.objects.remove(cutter_obj, do_unlink=True)

    # Shell thickness via Solidify modifier
    solid_mod = obj.modifiers.new(name="ShellSolidify", type='SOLIDIFY')
    solid_mod.thickness = thickness
    solid_mod.offset = 0.0
    solid_mod.use_rim = True
    solid_mod.use_flip_normals = False
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.modifier_apply(modifier="ShellSolidify")

    # Decimate to target triangle count
    decimate_mesh(obj, TRIANGLE_TARGET_SHELL)

    set_origin_to_geometry(obj)
    apply_transforms(obj)
    return obj


def create_kernel():
    """Create a pistachio kernel mesh."""
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, radius=KERNEL_SCALE)
    obj = bpy.context.selected_objects[0]
    mesh = obj.data
    bm = bmesh.new()
    bm.from_mesh(mesh)

    # Kernel: smaller, slightly oval, irregular
    for v in bm.verts:
        v.co.x *= 0.92
        v.co.y *= 0.85
        v.co.z *= 1.0
        v.co.x *= random.uniform(0.96, 1.04)
        v.co.y *= random.uniform(0.96, 1.04)
        v.co.z *= random.uniform(0.96, 1.04)

    bm.normal_update()
    bm.to_mesh(mesh)
    mesh.update()
    bm.free()

    add_position_noise(obj, amplitude=0.015, frequency=9.0)

    decimate_mesh(obj, TRIANGLE_TARGET_KERNEL)

    set_origin_to_geometry(obj)
    apply_transforms(obj)
    return obj


# ---------------------------------------------------------------------------
# Build all assets
# ---------------------------------------------------------------------------

def main():
    clear_scene()

    # Materials
    shell_mat = create_material("PistachioShell", SHELL_COLOR, roughness=0.88, metalness=0.04, use_vertex_color=True)
    kernel_mat = create_material("PistachioKernel", KERNEL_COLOR, roughness=0.75, metalness=0.02, use_vertex_color=True)

    # =======================================================================
    # Open shell + visible kernel (joined into one object)
    # =======================================================================
    shell_open = create_shell_base(split=True)
    # Boolean operations can leave dangling (None) material slots; clear them
    # so our material lands at index 0 and all polygons reference it.
    shell_open.data.materials.clear()
    for p in shell_open.data.polygons:
        p.material_index = 0
    shell_open.data.materials.append(shell_mat)
    add_vertex_color_noise(shell_open, SHELL_COLOR, influence=0.10)
    shell_open.name = "PistachioOpenShell"

    kernel = create_kernel()
    kernel.data.materials.append(kernel_mat)
    # Kernel keeps a flat base colour (no vertex colours) so the shell and
    # kernel materials don't collide in the glTF export when joined.
    kernel.name = "PistachioKernel"
    # Position kernel inside the open shell (visible, joined with the shell)
    kernel.location = (0.38, 0, 0)
    kernel.rotation_euler = (math.radians(15), math.radians(8), math.radians(3))

    # Join shell + kernel into one mesh. prim 0 = shell, prim 1 = kernel
    # (verified by pile.glb), so HeroCanvas can read prim 0 for instanced shells.
    shell_tris = count_triangles(shell_open)
    kernel_tris = count_triangles(kernel)
    bpy.context.view_layer.objects.active = shell_open
    shell_open.select_set(True)
    kernel.select_set(True)
    bpy.ops.object.join()
    open_obj = bpy.context.selected_objects[0]
    open_obj.name = "PistachioOpenShell"

    # Export the joined shell + kernel as one GLB.
    export_glb(os.path.join(OUTPUT_DIR, "open-shell.glb"))
    print(f"Exported: {os.path.join(OUTPUT_DIR, 'open-shell.glb')}  shell_tris={shell_tris} kernel_tris={kernel_tris}")

    # =======================================================================
    # Closed shell (no kernel visible)
    # =======================================================================
    clear_scene()
    shell_mat = create_material("PistachioShell", SHELL_COLOR, roughness=0.88, metalness=0.04, use_vertex_color=True)
    shell_closed = create_shell_base(split=False)
    shell_closed.data.materials.clear()
    for p in shell_closed.data.polygons:
        p.material_index = 0
    shell_closed.data.materials.append(shell_mat)
    add_vertex_color_noise(shell_closed, SHELL_COLOR, influence=0.10)
    shell_closed.name = "PistachioClosedShell"

    # Natural seam: a shallow circumferential groove where the two halves meet.
    bm = bmesh.new()
    bm.from_mesh(shell_closed.data)
    bm.normal_update()
    for v in bm.verts:
        if abs(v.co.y) < 0.10:
            v.co += v.normal * -0.025
    bm.to_mesh(shell_closed.data)
    shell_closed.data.update()
    bm.free()

    export_glb(os.path.join(OUTPUT_DIR, "closed-shell.glb"))
    print(f"Exported: {os.path.join(OUTPUT_DIR, 'closed-shell.glb')}  tris={count_triangles(shell_closed)}")

    # =======================================================================
    # Standalone kernel
    # =======================================================================
    clear_scene()
    kernel_mat = create_material("PistachioKernel", KERNEL_COLOR, roughness=0.75, metalness=0.02, use_vertex_color=True)
    kernel2 = create_kernel()
    kernel2.data.materials.append(kernel_mat)
    add_vertex_color_noise(kernel2, KERNEL_COLOR, influence=0.08)
    kernel2.name = "PistachioKernel"

    export_glb(os.path.join(OUTPUT_DIR, "kernel.glb"))
    print(f"Exported: {os.path.join(OUTPUT_DIR, 'kernel.glb')}  tris={count_triangles(kernel2)}")

    # =======================================================================
    # Pile: cluster of pistachios (mix of open/closed/kernel)
    # =======================================================================
    clear_scene()
    shell_mat = create_material("PistachioShell", SHELL_COLOR, roughness=0.88, metalness=0.04, use_vertex_color=True)
    kernel_mat = create_material("PistachioKernel", KERNEL_COLOR, roughness=0.75, metalness=0.02, use_vertex_color=True)

    pile_objs = []
    pile_mats = [shell_mat, kernel_mat]

    # Create a small cluster at origin
    positions = [
        (0.0, 0.0, 0.0),
        (0.35, 0.05, 0.0),
        (-0.3, -0.05, 0.0),
        (0.1, 0.25, 0.0),
        (-0.15, 0.2, 0.0),
    ]

    for i, pos in enumerate(positions):
        # Make a fresh shell for each pile item
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, radius=1.0)
        sobj = bpy.context.selected_objects[0]
        smesh = sobj.data
        sbm = bmesh.new()
        sbm.from_mesh(smesh)
        for v in sbm.verts:
            v.co.x *= SHELL_SCALE_X
            v.co.y *= SHELL_SCALE_Y
            v.co.z *= SHELL_SCALE_Z
            v.co.x *= random.uniform(0.95, 1.05)
            v.co.y *= random.uniform(0.95, 1.05)
            v.co.z *= random.uniform(0.95, 1.05)
        sbm.normal_update()
        sbm.to_mesh(smesh)
        smesh.update()
        sbm.free()

        # Solidify for thickness
        solid_mod = sobj.modifiers.new(name="ShellSolidify", type='SOLIDIFY')
        solid_mod.thickness = SHELL_THICKNESS
        solid_mod.offset = 0.0
        solid_mod.use_rim = True
        bpy.context.view_layer.objects.active = sobj
        bpy.ops.object.modifier_apply(modifier="ShellSolidify")

        decimate_mesh(sobj, TRIANGLE_TARGET_SHELL // 2)
        sobj.data.materials.append(shell_mat)
        add_vertex_color_noise(sobj, SHELL_COLOR, influence=0.10)
        sobj.location = pos
        sobj.rotation_euler = (random.uniform(0, math.pi), random.uniform(0, math.pi), random.uniform(0, math.pi))
        set_origin_to_geometry(sobj)
        apply_transforms(sobj)
        pile_objs.append(sobj)

        # Add a kernel to some of them
        if i % 2 == 0:
            kobj = create_kernel()
            kobj.data.materials.append(kernel_mat)
            add_vertex_color_noise(kobj, KERNEL_COLOR, influence=0.08)
            kobj.location = (pos[0] + 0.3, pos[1], pos[2])
            kobj.rotation_euler = (random.uniform(0, math.pi), random.uniform(0, math.pi), random.uniform(0, math.pi))
            set_origin_to_geometry(kobj)
            apply_transforms(kobj)
            pile_objs.append(kobj)

    # Join all pile objects into one
    if pile_objs:
        bpy.context.view_layer.objects.active = pile_objs[0]
        for o in pile_objs:
            o.select_set(True)
        bpy.ops.object.join()
        pile_obj = bpy.context.selected_objects[0]
        pile_obj.name = "PistachioPile"

        export_glb(os.path.join(OUTPUT_DIR, "pile.glb"))
        print(f"Exported: {os.path.join(OUTPUT_DIR, 'pile.glb')}  tris={count_triangles(pile_obj)}")

    print("All pistachio assets generated successfully.")


if __name__ == "__main__":
    main()
