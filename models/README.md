# Doomsday fan models

Doom is a stylized, waist-up study of the supplied doom.webp frame. The Battleworld diorama contains eight original districts. All placements are fan interpretations. These meshes are unofficial and do not come from the film.

Use the two download buttons in the site footer to generate Doom.glb and Battleworld.glb in the browser. No installation is required.

The website renders both objects directly from rendering/doom.js and rendering/realms.js. The static GLB exports use the same geometry and materials, without the interactive power effects, captions or photographic markers.

From the project root, run `node blender/meshes.cjs --check` to validate the geometry or `node blender/meshes.cjs --glb` to create the two GLBs in this folder. The exporter skips existing files. It needs Node 18+ and downloads the same pinned Three.js library into memory, with a checksum check.

For a lit camera move in Blender 4+, run `blender --factory-startup --background --python-exit-code 1 --python blender/build.py`. The script creates blender/Battleworld.blend from the same geometry and will stop if that file exists. This optional step requires Blender and Node. The browser experience needs neither.
