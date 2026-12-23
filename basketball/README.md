# Hardwood One

A 3D one-on-one basketball game that runs in the browser (three.js, no build step).

    cd basketball && python3 -m http.server 8000   # then open http://localhost:8000

Needs WebGL 2. A desktop GPU is recommended for High; "Auto" lowers the resolution by itself.

| Action | Keyboard | Gamepad |
|---|---|---|
| Move / sprint | WASD / Shift | left stick / RT |
| Shoot (hold, release in the green) | Space | X |
| Choose dunk | 1 to 0, or Q | D-pad left / right |
| Dunk: sprint at the rim, hold to take off, let go in the green to finish | Shift + Space | RT + X |
| Hang on the rim | press Space again and hold | X |
| Cross, legs, back, hesi, step-back, spin | J K L U I O | right stick, B, Y |
| Pump fake, steal | F, E | LB, A |
| Replay, camera, pause | R, C, Esc | View, –, Menu |

## Layout
- `js/motion.js` motion matching, inertial blending, IK, ball grasping
- `js/player.js` locomotion, dribbling, jump shots, dunk / lay-up flight engine
- `js/anims.js` animation library: add a dunk, jumper or dribble move by adding a data entry
- `js/rig.js` bodies, skin, cloth, hair and shoes; `js/arena.js` court, net, crowd, lights; `js/fx.js` post pipeline
- `js/ball.js` physics and shot planning; `js/game.js` rules, cameras, replays; `js/ai.js`; `js/main.js` menus, HUD, input
- `tools/` rebuilds `assets/` from the sources below (needs numpy, scipy, trimesh, embreex, Pillow)

## Sources
- Motion capture: CMU Graphics Lab Motion Capture Database, mocap.cs.cmu.edu (created with funding from NSF EIA-0196217), subjects 06, 09, 16, 102, 124 and 143, BVH conversion by B. Hahne. Free for any use.
- Body mesh, morph targets and weights: MakeHuman (CC0).
- three.js (MIT), see `vendor/THREE-LICENSE`.

Dunks and dribble moves are hand-authored in the style of the players named in the menu; they are not captured from them. Not affiliated with or endorsed by the NBA, 2K or any player.
