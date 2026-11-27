# Bicycle Dynamo — Technical Animation POC

This is an isolated Blender proof of concept for the technical-explainer pipeline inspired by `research-blender-ai`.

## Scope

- Procedural bicycle wheel, spokes, dynamo housing, copper coil, magnet, contact roller, lamp and cable.
- Deterministic keyframe animation for wheel, roller and magnet.
- Lamp emission is animated to communicate electrical output.
- Portrait 9:16 composition for Shorts.
- Blender saves an editable `.blend` file; optional render creates an H.264 MP4.

This POC intentionally does **not** call an image/video generation API. Geometry and animation are built by Python using Blender's `bpy` API. The existing Story/Scene Director and production entry point remain untouched.

## Run on Windows

From the repository root:

```powershell
& "C:\Program Files\Blender Foundation\Blender 5.2\blender.exe" -b -P tools/blender/technical_animation/dynamo_poc.py -- --output tools/blender/output/dynamo_poc
```

Add `--render` to render the 8-second animation:

```powershell
& "C:\Program Files\Blender Foundation\Blender 5.2\blender.exe" -b -P tools/blender/technical_animation/dynamo_poc.py -- --output tools/blender/output/dynamo_poc --render
```

Optional preview width (height is calculated at 16:9 portrait ratio):

```powershell
... -- --output tools/blender/output/dynamo_poc --render --resolution 540
```

## Output

- `bicycle_dynamo_poc.blend`
- `bicycle_dynamo_poc.mp4` when `--render` is supplied

The output folder is created automatically. The first validation target is a clean Blender build and a short preview render. Next iteration should connect narration/TTS duration, shot boundaries, captions and the existing FFmpeg/QC pipeline.
