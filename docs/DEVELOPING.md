# How Voxwick is made

Read this before changing anything. The story is in [STORY.md](STORY.md).

| Folder | What it is |
|---|---|
| `src/sim` | The whole game without pictures. Runs in Node, sixty steps a second; everything that happens comes out as events. |
| `src/render` | Draws it. `tiles.ts` the painted surfaces, `mesher.ts` blocks to triangles (what is `SOFT` becomes slopes; the rules still see blocks), `masonry.ts` what people built (long stones, lapped boards, sloping roofs, frames; each block draws its own piece, and `Voxels.trims` are the beams and frames nailed to blocks), `moods.ts` the light of each world, `world.ts` sky and the grey, `hands.ts` weapons, `flora.ts` the plants (a stem of blocks one bumps into, and a model that stands while its foot does), `cast.ts` the enemies that are people or animals (KayKit characters and Bonkblade's creatures, brought by `tools/models.py`), `foes.ts` the guardians and plants, `props.ts` beacons and Bit, `scenery.ts` what makes an island lived in (barrels, bunting, falls, birds, the airship and the whale; what errands mend starts to work there), `fx.ts` pieces and flashes, `picture.ts` glow and film curve. |
| `src/audio.ts`, `src/ui.ts`, `src/menu.ts`, `src/main.ts` | Sound, HUD, screens, and the loop that joins everything. |

A world is one file with a `Realm` in it (`src/sim/realm.ts` says what that needs): `sunbreak.ts` is the first. `story.ts` plays any of them, `realms.ts` lists them, `furnish.ts` leaves breakable things and flowers on every world after it is built, `build.ts` has the tools to make islands, houses and trees, and `src/render/moods.ts` has its light. `tests/world.test.ts` runs on every world: it walks, jumps and flies the pads to prove that everyone and everything can be reached.

`spells.ts` is the wand, `skills.ts` the skill map, `Game.film` the seconds in which only the camera moves (`src/render/film.ts` places it), `Game.trains` whatever crosses the ground in a line, waves included (`src/render/rails.ts`), `plot.ts` the errand each island asks for before its beacon can burn (talk, wake, gather, work, carry, lead, tune), `people.ts` everything people say and those errands, `src/render/gear.ts` the valves, chimes and things to carry, `routes.ts` the sky routes (stones that are not blocks: Wick lands on them after walking) and `skyways.ts` their eight layouts, `src/feats.ts` the achievements, which only listen to events, `trials.ts` the five ways to light a beacon (each `Realm` says which in `trials`), `forge.ts` what coins buy (prices, marks and what the third and fifth change), `relics.ts` the treasure, `src/save.ts` what the browser keeps.

## After changing

| Changed | Run |
|---|---|
| Rules, enemies, map | `npm test`, then `node tools/runs.ts good 1 4 story glasswater`, `casual 1 6 story glasswater`, and the same with `survival` at the end |
| Pictures | `node tools/play.mjs` with `--arms`, `--cast`, `--foes=mortar`, `--bosses=rustroot`, `--story=3`, `--side` (people, chests, jobs), `--spells`, `--skills`, `--forge`, `--errands`, `--routes`, `--trials`, `--trains`, `--survival` or `--at=x:y:z:yaw`; `--realm=id` picks the world; `sh tools/sheet.sh s_ 4 480` joins the stills |
| Screens, keys | `node tools/play.mjs --screens` |
| Sound | `node tools/play.mjs --sound` |
| Speed | `node tools/play.mjs --cost`; on a busy machine compare two builds in the same minute with `tools/compare.mjs` |

`sh tools/commit.sh "title" "body"` checks types and tests, looks for private data and commits.

## Difficulty now (bots, 0.21.0)

They run the errands but do not read; heights they cannot climb are given to them after nine seconds (`Bot.lifts`).

| | Good | Casual |
|---|---|---|
| Sunbreak | 204 s, no falls | 298 s, 1 fall |
| Glasswater | 286 s, no falls | 403 s, 1.8 falls |
| Rustroot | 346 s, no falls | 397 s, 1.8 falls |
| Neon Hollow | 299 s, 0.3 falls | 345 s, 0.8 falls |
| Survival (0.21.0, good only) | wave 13 | wave 4 |

## Languages

The game is written in English. `src/lang.ts` turns every text into Spanish on its way to the screen: `src/es.ts` has them one by one, and `RULES` the ones with something inside that changes. After adding any text, `tests/lang.test.ts` says what has no Spanish; for menus, look at `__vox.missing` in the browser after opening them.

## Laying out a sky route

`SHOW=1 node --test tests/routes.test.ts` plays every jump about a hundred ways with the real movement and prints how many work. A route is as hard as its least forgiving jump; gold is about twice the quickest run it finds.

## Learnt the hard way

- Whatever calls enemies when a key is pressed must do it once: picking a thing up and putting it down again was an endless source of them.
- `sculpt(list, round, 1)` for what is repeated: three cuts on every edge doubled the triangles of a world.
- What a job asks for must be seen from where it is given: Tobias's lanterns were on roofs that hid them from three places in four, and the pistol failed on them without a word.
- A page under test keeps the mouse locked: release it before clicking on a menu.

- One bad number in a shader blanks the whole picture through the glow: keep powers of negative numbers out, texture coordinates included.
- Things close to the camera shrink (`near` in `fx.ts`), or debris covers the screen.
- A foe nobody can reach ruins a wave: `astray` brings it back in the open.
- `Voxels.floor` answers -1 when asked from inside a tall column, not only over the void.
- A ring that starts at a foe's feet used to miss whoever stood right there.
- Anything a guardian grows must be counted after growing it, or it thinks it has none.
- Numbers of foes start again in each game: whatever is kept by number must check the kind too.
- `npx` can hang on this network: call `node node_modules/typescript/bin/tsc`.
- Ctrl is not a game key: Ctrl+W closes the tab.
