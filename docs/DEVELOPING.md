# How Voxwick is made

Read this before changing anything. The story is in [STORY.md](STORY.md).

| Folder | What it is |
|---|---|
| `src/sim` | The whole game without pictures. Runs in Node, sixty steps a second; everything that happens comes out as events. |
| `src/render` | Draws it. `tiles.ts` the painted surfaces, `mesher.ts` blocks to triangles (what is `SOFT` becomes slopes; the rules still see blocks), `masonry.ts` what people built (long stones, lapped boards, sloping roofs, frames; each block draws its own piece, and `Voxels.trims` are the beams and frames nailed to blocks), `moods.ts` the light of each world, `world.ts` sky and the grey, `hands.ts` weapons, `flora.ts` the plants (a stem of blocks one bumps into, and a model that stands while its foot does), `cast.ts` the enemies that are people or animals (KayKit characters and Bonkblade's creatures, brought by `tools/models.py`), `foes.ts` the guardians and plants, `props.ts` beacons and Bit, `fx.ts` pieces and flashes, `picture.ts` glow and film curve. |
| `src/audio.ts`, `src/ui.ts`, `src/menu.ts`, `src/main.ts` | Sound, HUD, screens, and the loop that joins everything. |

A world is one file with a `Realm` in it (`src/sim/realm.ts` says what that needs): `sunbreak.ts` is the first. `story.ts` plays any of them, `realms.ts` lists them, `build.ts` has the tools to make islands, houses and trees, and `src/render/moods.ts` has its light. `tests/world.test.ts` runs on every world: it walks, jumps and flies the pads to prove that everyone and everything can be reached.

`spells.ts` is the wand, `skills.ts` the skill map, `Game.film` the seconds in which only the camera moves (`src/render/film.ts` places it), `Game.trains` whatever crosses the ground in a line, waves included (`src/render/rails.ts`), `forge.ts` what coins buy (prices, marks and what the third and fifth change), `relics.ts` the treasure, `src/save.ts` what the browser keeps.

## After changing

| Changed | Run |
|---|---|
| Rules, enemies, map | `npm test`, then `node tools/runs.ts good 1 4 story glasswater`, `casual 1 6 story glasswater`, and the same with `survival` at the end |
| Pictures | `node tools/play.mjs` with `--arms`, `--cast`, `--foes=mortar`, `--bosses=rustroot`, `--story=3`, `--side` (people, chests, jobs), `--spells`, `--skills`, `--forge`, `--trains`, `--survival` or `--at=x:y:z:yaw`; `--realm=id` picks the world; `sh tools/sheet.sh s_ 4 480` joins the stills |
| Screens, keys | `node tools/play.mjs --screens` |
| Sound | `node tools/play.mjs --sound` |
| Speed | `node tools/play.mjs --cost`; on a busy machine compare two builds in the same minute with `tools/compare.mjs` |

`sh tools/commit.sh "title" "body"` checks types and tests, looks for private data and commits.

## Difficulty now (bots, 0.13.0; the good one still from 0.5.0 in worlds 1 to 3)

| | Good | Casual |
|---|---|---|
| Sunbreak | 181 s, no falls | 247 s, 1.5 falls |
| Glasswater | 228 s, 0.3 falls | 368 s, 3 falls |
| Rustroot | 286 s, 1 fall | 297 s, 0.7 falls |
| Neon Hollow | 233 s, no falls | 328 s, 1.5 falls |
| Survival | wave 13 | wave 4 |

## Learnt the hard way

- One bad number in a shader blanks the whole picture through the glow: keep powers of negative numbers out, texture coordinates included.
- Things close to the camera shrink (`near` in `fx.ts`), or debris covers the screen.
- A foe nobody can reach ruins a wave: `astray` brings it back in the open.
- `Voxels.floor` answers -1 when asked from inside a tall column, not only over the void.
- A ring that starts at a foe's feet used to miss whoever stood right there.
- Anything a guardian grows must be counted after growing it, or it thinks it has none.
- Numbers of foes start again in each game: whatever is kept by number must check the kind too.
- `npx` can hang on this network: call `node node_modules/typescript/bin/tsc`.
- Ctrl is not a game key: Ctrl+W closes the tab.
