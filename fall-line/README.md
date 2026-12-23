# Fall Line

A browser freeride game: skis, snowboard and wingsuit on one steep, deep-snow mountain, in first or third person. Free ride, timed lines, and head-to-head races on a split screen or against the computer. No build step.

    python3 -m http.server -d fall-line 8000    # from the repository root, then open http://localhost:8000

It needs WebGL 2 and a real GPU. Use Low graphics on phones and laptops with integrated graphics.

| Path | What it holds |
| --- | --- |
| `js/world.js` | Height sampling, drifts, pillows and wind lips. The CPU and GLSL versions must stay identical. |
| `js/light.js` | Scattered sky, volumetric clouds, cloud sea, sun, baked mountain shadows, haze |
| `js/terrain.js` | Clipmap terrain, snow and rock shading, carved tracks |
| `js/forest.js` | Trees, boulders, collisions |
| `js/park.js` | Logs, beams, bent trees and dressed kickers, and where they are placed |
| `js/audio.js` | Synthesised sound layers, impacts and the music |
| `js/player.js` | Riding, rails, air, wingsuit, landings, scoring |
| `js/rider.js` | IK rider, gear, wingsuit fabric, grab list (`GRABS`), body language (`steez`), outfits (`FITS`) |
| `js/fx.js` | Powder, avalanches, sky, temporal smoothing, post-processing |
| `js/scenery.js` | Trapper cabins, summit cairns, birds, rock towers |
| `js/duel.js` | Head to head: key maps, gamepads, computer rival and its `LEVELS`, contact between riders |
| `js/director.js` | Cinematic camera: framing for riding, jumps, rails, wingsuit, landings |
| `js/map.js` | Course map with relief, route, gates and riders |
| `js/pace.js` | Adapts the drawing resolution to the frame rate |
| `js/main.js` | Camera, input, menus, race lines, frame loop |

The mountain and the rider are generated, not downloaded:

    pip install numpy scipy numba scikit-image pillow
    python3 tools/gen_terrain.py assets /tmp     # about 2 minutes, previews go to /tmp
    python3 tools/gen_character.py assets        # a few seconds

`vendor/` holds three.js r170 (MIT).
