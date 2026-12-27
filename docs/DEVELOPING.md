# How Voxwick is made

Read this before changing anything. The story is in [STORY.md](STORY.md).

| Folder | What it is |
|---|---|
| `src/sim` | The whole game without pictures. Runs in Node, sixty steps a second; everything that happens comes out as events. |
| `src/render` | Draws it. `tiles.ts` the painted surfaces, `mesher.ts` blocks to triangles (what is `SOFT` becomes slopes; the rules still see blocks), `moods.ts` the light of each world, `world.ts` sky and the grey, `hands.ts` weapons, `foes.ts` the Hush, `props.ts` beacons and Bit, `fx.ts` pieces and flashes, `picture.ts` glow and film curve. |
| `src/audio.ts`, `src/ui.ts`, `src/menu.ts`, `src/main.ts` | Sound, HUD, screens, and the loop that joins everything. |

World 1 is `src/sim/sunbreak.ts`; what happens in it is `src/sim/story.ts`. A second world needs its own pair, its own enemies and its own guardian.

## After changing

| Changed | Run |
|---|---|
| Rules, enemies, map | `npm test`, then `node tools/runs.ts good 1 4`, `casual 1 6`, and the same with `survival` at the end |
| Pictures | `node tools/play.mjs` with `--arms`, `--foes=husk,mortar`, `--story=3`, `--survival` or `--at=x:y:z:yaw`; `sh tools/sheet.sh s_ 4 480` joins the stills |
| Screens, keys | `node tools/play.mjs --screens` |
| Sound | `node tools/play.mjs --sound` |
| Speed | `node tools/play.mjs --cost`; on a busy machine compare two builds in the same minute with `tools/compare.mjs` |

`sh tools/commit.sh "title" "body"` checks types and tests, looks for private data and commits.

## Difficulty now (bots, 0.1.0)

| | Good | Casual |
|---|---|---|
| Story | 174 s, no falls | 236 s, 2.3 falls |
| Survival | wave 8 | wave 3 |

## Learnt the hard way

- One bad number in a shader blanks the whole picture through the glow: keep powers of negative numbers out, texture coordinates included.
- Things close to the camera shrink (`near` in `fx.ts`), or debris covers the screen.
- A foe nobody can reach ruins a wave: `astray` brings it back in the open.
- `Voxels.floor` answers -1 when asked from inside a tall column, not only over the void.
- Ctrl is not a game key: Ctrl+W closes the tab.
