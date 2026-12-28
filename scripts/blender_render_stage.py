"""
3 AMIGOS: FINAL BRAWL — Headless Blender 5.3 Stylized Neon Street Backdrop Renderer
Renders a wide, atmospheric cel-shaded Final Fight / Streets of Rage 4 city skyline
panorama (2560x720) with twilight sunset sky, brick buildings, fire escapes, neon signs,
glowing windows, and street lamps into public/assets/stage/street_bg.png.
"""

import os
import math
import random
import bpy

OUT_PATH = "/Users/georgebrown/projects/Blood/3 Amigos/public/assets/stage/street_bg.png"
os.makedirs(os.path.dirname(OUT_PATH), exist_ok=True)


def make_emissive_mat(name, color, strength=3.5):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    links = mat.node_tree.links
    nodes.clear()
    out = nodes.new("ShaderNodeOutputMaterial")
    emit = nodes.new("ShaderNodeEmission")
    emit.inputs["Color"].default_value = (*color, 1.0)
    emit.inputs["Strength"].default_value = strength
    links.new(emit.outputs["Emission"], out.inputs["Surface"])
    return mat


def make_toon_mat(name, color):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    links = mat.node_tree.links
    nodes.clear()
    out = nodes.new("ShaderNodeOutputMaterial")
    diff = nodes.new("ShaderNodeBsdfDiffuse")
    s2rgb = nodes.new("ShaderNodeShaderToRGB")
    ramp = nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.interpolation = "CONSTANT"
    ramp.color_ramp.elements[0].position = 0.0
    ramp.color_ramp.elements[0].color = (color[0] * 0.35, color[1] * 0.35, color[2] * 0.45, 1.0)
    e1 = ramp.color_ramp.elements.new(0.35)
    e1.color = (color[0] * 0.78, color[1] * 0.78, color[2] * 0.85, 1.0)
    ramp.color_ramp.elements[2].position = 0.72
    ramp.color_ramp.elements[2].color = (min(1.0, color[0] * 1.15), min(1.0, color[1] * 1.15), min(1.0, color[2] * 1.15), 1.0)

    emit = nodes.new("ShaderNodeEmission")
    emit.inputs["Strength"].default_value = 1.0

    links.new(diff.outputs["BSDF"], s2rgb.inputs["Shader"])
    links.new(s2rgb.outputs["Color"], ramp.inputs["Fac"])
    links.new(ramp.outputs["Color"], emit.inputs["Color"])
    links.new(emit.outputs["Emission"], out.inputs["Surface"])
    return mat


def add_box(name, loc, scale, mat):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = scale
    obj.data.materials.append(mat)
    return obj


def build_and_render():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene

    available = {item.identifier for item in bpy.types.RenderSettings.bl_rna.properties["engine"].enum_items}
    scene.render.engine = "BLENDER_EEVEE_NEXT" if "BLENDER_EEVEE_NEXT" in available else "BLENDER_EEVEE"
    scene.render.resolution_x = 2048
    scene.render.resolution_y = 640
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"

    # Crisp comic Freestyle ink outlines
    scene.render.use_freestyle = True
    vl = scene.view_layers[0]
    vl.use_freestyle = True
    ls = vl.freestyle_settings.linesets[0] if vl.freestyle_settings.linesets else vl.freestyle_settings.linesets.new("Ink")
    if ls.linestyle is None:
        ls.linestyle = bpy.data.linestyles.new("InkStyle")
    ls.linestyle.thickness = 1.8
    ls.linestyle.color = (0.04, 0.03, 0.07)

    # Twilight purple-to-sunset-orange Final Fight arcade sky!
    world = bpy.data.worlds.new("ArcadeTwilight")
    scene.world = world
    world.use_nodes = True
    wnodes = world.node_tree.nodes
    wlinks = world.node_tree.links
    wnodes.clear()
    wout = wnodes.new("ShaderNodeOutputWorld")
    bg = wnodes.new("ShaderNodeBackground")
    tex_coord = wnodes.new("ShaderNodeTexCoord")
    sep = wnodes.new("ShaderNodeSeparateXYZ")
    ramp = wnodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.0
    ramp.color_ramp.elements[0].color = (0.95, 0.34, 0.22, 1.0)   # Sunset orange horizon
    e_mid = ramp.color_ramp.elements.new(0.22)
    e_mid.color = (0.58, 0.16, 0.42, 1.0)                          # Magenta dusk
    ramp.color_ramp.elements[2].position = 0.65
    ramp.color_ramp.elements[2].color = (0.06, 0.07, 0.18, 1.0)    # Deep midnight blue zenith

    wlinks.new(tex_coord.outputs["Generated"], sep.inputs["Vector"])
    wlinks.new(sep.outputs["Z"], ramp.inputs["Fac"])
    wlinks.new(ramp.outputs["Color"], bg.inputs["Color"])
    wlinks.new(bg.outputs["Background"], wout.inputs["Surface"])

    # Camera: wide panoramic orthographic view of the street
    cam_data = bpy.data.cameras.new("StageCam")
    cam_data.type = "ORTHO"
    cam_data.ortho_scale = 34.0
    cam_obj = bpy.data.objects.new("StageCam", cam_data)
    scene.collection.objects.link(cam_obj)
    cam_obj.location = (0.0, -18.0, 5.2)
    cam_obj.rotation_euler = (math.radians(90), 0.0, 0.0)
    scene.camera = cam_obj

    # Directional sunset key light
    sun_data = bpy.data.lights.new("SunsetSun", type="SUN")
    sun_data.energy = 3.0
    sun_obj = bpy.data.objects.new("SunsetSun", sun_data)
    scene.collection.objects.link(sun_obj)
    sun_obj.rotation_euler = (math.radians(52), math.radians(20), math.radians(-35))

    # Materials
    rng = random.Random(42)
    bldg_mats = [
        make_toon_mat("BrickRed", (0.36, 0.16, 0.19)),
        make_toon_mat("SlateBlue", (0.16, 0.20, 0.32)),
        make_toon_mat("DarkTeal", (0.13, 0.24, 0.28)),
        make_toon_mat("WarmBrown", (0.32, 0.22, 0.17)),
        make_toon_mat("DeepPlum", (0.24, 0.14, 0.28)),
    ]
    far_mat = make_toon_mat("FarSkyline", (0.11, 0.11, 0.21))
    trim_mat = make_toon_mat("ConcreteTrim", (0.28, 0.28, 0.33))
    iron_mat = make_toon_mat("IronEscape", (0.08, 0.09, 0.12))
    win_warm = make_emissive_mat("WinWarm", (1.0, 0.82, 0.45), 2.4)
    win_cyan = make_emissive_mat("WinCyan", (0.25, 0.92, 1.0), 2.2)
    win_dark = make_toon_mat("WinDark", (0.06, 0.07, 0.12))
    neon_pink = make_emissive_mat("NeonPink", (1.0, 0.18, 0.45), 5.0)
    neon_cyan = make_emissive_mat("NeonCyan", (0.05, 0.95, 0.88), 5.0)
    neon_gold = make_emissive_mat("NeonGold", (1.0, 0.78, 0.12), 5.0)
    neon_mats = [neon_pink, neon_cyan, neon_gold]

    # Far city silhouette skyscrapers
    for i in range(22):
        fx = -22 + i * 2.1
        fh = rng.uniform(7.5, 13.5)
        add_box(f"Far_{i}", (fx, 9.0, fh * 0.5), (1.9, 1.5, fh), far_mat)
        # Rooftop spire / water tower
        if i % 3 == 0:
            add_box(f"Spire_{i}", (fx, 9.0, fh + 0.9), (0.22, 0.22, 1.8), far_mat)

    # Foreground urban tenements, awnings, glowing windows, fire escapes, and neon billboards!
    for i in range(10):
        bx = -16.5 + i * 3.65
        bw = 3.35
        bh = rng.uniform(6.8, 10.2)
        bmat = bldg_mats[i % len(bldg_mats)]
        add_box(f"Bldg_{i}", (bx, 2.0, bh * 0.5), (bw, 2.6, bh), bmat)
        # Roof cornice
        add_box(f"Cornice_{i}", (bx, 0.65, bh + 0.15), (bw + 0.25, 0.4, 0.32), trim_mat)

        # Storefront awning
        awning_col = neon_pink if i % 2 == 0 else neon_cyan
        add_box(f"Awning_{i}", (bx, 0.3, 2.15), (bw * 0.9, 0.85, 0.28), trim_mat)
        add_box(f"AwningTrim_{i}", (bx, -0.15, 2.08), (bw * 0.88, 0.1, 0.1), awning_col)

        # Glowing windows grid
        rows = int(bh // 1.45) - 1
        for r in range(rows):
            for c in (-1, 0, 1):
                wx = bx + c * 0.95
                wz = 3.1 + r * 1.42
                roll = rng.random()
                wmat = win_warm if roll < 0.45 else (win_cyan if roll < 0.62 else win_dark)
                add_box(f"Win_{i}_{r}_{c}", (wx, 0.68, wz), (0.58, 0.08, 0.85), wmat)

        # Neon street sign on alternating buildings
        if i % 2 == 0:
            nmat = neon_mats[(i // 2) % len(neon_mats)]
            add_box(f"SignBack_{i}", (bx, 0.45, 4.4), (2.2, 0.18, 0.88), iron_mat)
            add_box(f"SignGlow_{i}", (bx, 0.34, 4.4), (1.98, 0.08, 0.66), nmat)

        # Fire escape balconies
        if i % 3 == 1:
            for r in range(2):
                add_box(f"FE_{i}_{r}", (bx, 0.4, 3.6 + r * 1.5), (1.8, 0.45, 0.08), iron_mat)

    # Sidewalk base strip
    add_box("SidewalkBase", (0.0, 0.0, 0.25), (42.0, 4.0, 0.5), trim_mat)

    scene.render.filepath = OUT_PATH
    bpy.ops.render.render(write_still=True)
    print(f"BLENDER_STAGE_OK: {OUT_PATH} ({os.path.getsize(OUT_PATH)} bytes)")


if __name__ == "__main__":
    build_and_render()
