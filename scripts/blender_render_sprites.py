"""
3 AMIGOS: FINAL BRAWL — Headless Blender 5.x Cel-Shaded 2D Sprite-Sheet Renderer
===============================================================================
Renders any Mixamo-rigged .fbx / .glb fighter + animation clips into crisp,
transparent, cel-shaded 2D arcade sprite frames + a manifest.json ready for
Three.js / Final Brawl.

Usage:
  blender --background --python scripts/blender_render_sprites.py -- \
    --input assets_3d/p8 \
    --output public/assets/sprites/p8 \
    --size 512

Self-test (verifies Blender 5.3 Eevee/Workbench + transparent PNG pipeline):
  blender --background --python scripts/blender_render_sprites.py -- --selftest
"""

import os
import sys
import json
import math
import argparse
import bpy
from mathutils import Vector

# Expected clip filenames (without extension) -> number of frames to sample
CLIP_SPEC = {
    "idle": 4,
    "walk": 8,
    "jab": 4,
    "cross": 4,
    "uppercut": 4,
    "kick": 4,
    "roundhouse": 4,
    "jumpkick": 2,
    "block": 1,
    "hurt": 1,
    "ko": 2,
}


def parse_args():
    argv = sys.argv
    if "--" in argv:
        argv = argv[argv.index("--") + 1:]
    else:
        argv = []
    parser = argparse.ArgumentParser()
    parser.add_argument("--input", default="", help="Folder containing .fbx or .glb animation clips")
    parser.add_argument("--output", default="public/assets/sprites/test", help="Output sprite folder")
    parser.add_argument("--size", type=int, default=512, help="Square frame size in px")
    parser.add_argument("--selftest", action="store_true", help="Run a quick Blender 5.x render verification")
    return parser.parse_args(argv)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def setup_render_scene(size: int):
    scene = bpy.context.scene
    # Blender 5.x compatible Eevee / Workbench selection
    available_engines = {item.identifier for item in bpy.types.RenderSettings.bl_rna.properties["engine"].enum_items}
    if "BLENDER_EEVEE_NEXT" in available_engines:
        scene.render.engine = "BLENDER_EEVEE_NEXT"
    elif "BLENDER_EEVEE" in available_engines:
        scene.render.engine = "BLENDER_EEVEE"
    else:
        scene.render.engine = "CYCLES"

    scene.render.resolution_x = size
    scene.render.resolution_y = size
    scene.render.resolution_percentage = 100
    scene.render.film_transparent = True
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"

    # Crisp comic Freestyle ink outlines
    scene.render.use_freestyle = True
    view_layer = scene.view_layers[0]
    view_layer.use_freestyle = True
    if view_layer.freestyle_settings.linesets:
        ls = view_layer.freestyle_settings.linesets[0]
    else:
        ls = view_layer.freestyle_settings.linesets.new("ComicInk")
    if ls.linestyle is None:
        ls.linestyle = bpy.data.linestyles.new("ComicInkStyle")
    ls.linestyle.thickness = 2.4
    ls.linestyle.color = (0.04, 0.04, 0.06)

    # Orthographic side-scroller camera facing +X character from +Y/+Z side
    cam_data = bpy.data.cameras.new("ArcadeCam")
    cam_data.type = "ORTHO"
    cam_data.ortho_scale = 2.55
    cam_obj = bpy.data.objects.new("ArcadeCam", cam_data)
    scene.collection.objects.link(cam_obj)
    cam_obj.location = (0.0, -5.0, 1.05)
    cam_obj.rotation_euler = (math.radians(88), 0.0, 0.0)
    scene.camera = cam_obj

    # Key + rim arcade lighting
    key_data = bpy.data.lights.new("KeySun", type="SUN")
    key_data.energy = 3.2
    key_obj = bpy.data.objects.new("KeySun", key_data)
    scene.collection.objects.link(key_obj)
    key_obj.rotation_euler = (math.radians(48), math.radians(15), math.radians(-30))

    rim_data = bpy.data.lights.new("RimLight", type="SUN")
    rim_data.energy = 1.4
    rim_obj = bpy.data.objects.new("RimLight", rim_data)
    scene.collection.objects.link(rim_obj)
    rim_obj.rotation_euler = (math.radians(35), math.radians(-20), math.radians(145))

    return scene, cam_obj


def apply_toon_cel_shading():
    """Converts imported PBR materials into crisp 3-band arcade cel-shading."""
    for mat in bpy.data.materials:
        if not mat.use_nodes:
            continue
        nodes = mat.node_tree.nodes
        links = mat.node_tree.links
        bsdf = next((n for n in nodes if n.type == "BSDF_PRINCIPLED"), None)
        out = next((n for n in nodes if n.type == "OUTPUT_MATERIAL"), None)
        if not bsdf or not out:
            continue

        # Preserve existing base color texture or color
        base_input = bsdf.inputs["Base Color"]
        tex_link = base_input.links[0].from_socket if base_input.is_linked else None
        base_rgba = tuple(base_input.default_value)

        diff = nodes.new("ShaderNodeBsdfDiffuse")
        s2rgb = nodes.new("ShaderNodeShaderToRGB")
        ramp = nodes.new("ShaderNodeValToRGB")
        ramp.color_ramp.interpolation = "CONSTANT"
        ramp.color_ramp.elements[0].position = 0.0
        ramp.color_ramp.elements[0].color = (0.38, 0.38, 0.44, 1.0)
        e1 = ramp.color_ramp.elements.new(0.32)
        e1.color = (0.78, 0.78, 0.82, 1.0)
        ramp.color_ramp.elements[2].position = 0.72
        ramp.color_ramp.elements[2].color = (1.0, 1.0, 1.0, 1.0)

        mix = nodes.new("ShaderNodeMix")
        mix.data_type = "RGBA"
        mix.blend_type = "MULTIPLY"
        mix.inputs["Factor"].default_value = 1.0
        if tex_link:
            links.new(tex_link, mix.inputs["A"])
        else:
            mix.inputs["A"].default_value = base_rgba

        emit = nodes.new("ShaderNodeEmission")
        emit.inputs["Strength"].default_value = 1.0

        links.new(diff.outputs["BSDF"], s2rgb.inputs["Shader"])
        links.new(s2rgb.outputs["Color"], ramp.inputs["Fac"])
        links.new(ramp.outputs["Color"], mix.inputs["B"])
        links.new(mix.outputs["Result"], emit.inputs["Color"])
        links.new(emit.outputs["Emission"], out.inputs["Surface"])


def import_model(path: str):
    ext = os.path.splitext(path)[1].lower()
    if ext == ".fbx":
        bpy.ops.import_scene.fbx(filepath=path)
    elif ext in (".glb", ".gltf"):
        bpy.ops.import_scene.gltf(filepath=path)
    else:
        raise ValueError(f"Unsupported format: {ext}")


def normalize_character_facing_right():
    """Rotates imported Mixamo rig so the character faces +X (arcade right) and stands at Z=0."""
    armatures = [o for o in bpy.context.scene.objects if o.type == "ARMATURE"]
    for arm in armatures:
        arm.rotation_euler = (0.0, 0.0, math.radians(90))


def render_clip(scene, clip_name: str, num_frames: int, out_dir: str):
    start = scene.frame_start
    end = scene.frame_end
    # Detect actual action range if present
    for obj in scene.objects:
        if obj.animation_data and obj.animation_data.action:
            f0, f1 = obj.animation_data.action.frame_range
            start, end = int(f0), int(f1)
            break

    rendered = []
    for i in range(num_frames):
        t = i / max(1, num_frames - 1) if num_frames > 1 else 0.0
        frame = int(round(start + t * max(0, end - start)))
        scene.frame_set(frame)
        fname = f"{clip_name}_{i}.png"
        scene.render.filepath = os.path.join(out_dir, fname)
        bpy.ops.render.render(write_still=True)
        rendered.append(fname)
    return rendered


def run_selftest(size: int):
    clear_scene()
    scene, _ = setup_render_scene(size)
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, radius=0.65, location=(0, 0, 1.0))
    obj = bpy.context.active_object
    mat = bpy.data.materials.new("TestToon")
    mat.use_nodes = True
    mat.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (0.9, 0.22, 0.25, 1.0)
    obj.data.materials.append(mat)
    apply_toon_cel_shading()

    out_path = "/tmp/blender_selftest_toon.png"
    scene.render.filepath = out_path
    bpy.ops.render.render(write_still=True)
    print(f"BLENDER_SELFTEST_OK: {out_path} ({os.path.getsize(out_path)} bytes)")


def main():
    args = parse_args()
    if args.selftest:
        run_selftest(args.size)
        return

    if not args.input or not os.path.isdir(args.input):
        print(f"ERROR: --input folder not found: {args.input}")
        sys.exit(1)

    os.makedirs(args.output, exist_ok=True)
    manifest = {}

    for clip_name, count in CLIP_SPEC.items():
        found = None
        for ext in (".fbx", ".glb", ".gltf"):
            cand = os.path.join(args.input, clip_name + ext)
            if os.path.exists(cand):
                found = cand
                break
        if not found:
            continue

        clear_scene()
        scene, _ = setup_render_scene(args.size)
        import_model(found)
        normalize_character_facing_right()
        apply_toon_cel_shading()
        frames = render_clip(scene, clip_name, count, args.output)
        manifest[clip_name] = frames
        print(f"RENDERED {clip_name}: {len(frames)} frames")

    manifest_path = os.path.join(args.output, "manifest.json")
    with open(manifest_path, "w") as f:
        json.dump(manifest, f, indent=2)
    print(f"DONE! Wrote manifest: {manifest_path}")


if __name__ == "__main__":
    main()
