# Vladimir, February 1238

A snowy tabletop model of the Mongol siege of Vladimir, centred on the Golden Gate. Built with three.js 0.128.0; no build step.

**Status: milestone 5 of 6.** Six scenes in about 4 minutes 20 seconds, with falling snow, breath, fire glow, captions, a guided tour, sound and names on tap. Phone tuning on real phones and the share image come next.

## Open it
Double-click `index.html`. It needs an internet connection for three.js and the fonts.

## Controls
Drag to turn, pinch or scroll to zoom, two fingers (or right-drag) to slide. The menu at top left jumps between views. Drag the time bar to any moment, or tap a number from 1 to 6 to jump to a scene. The camera moves with the scenes until you take hold of it; tapping a number hands it back. Tap a building or a group to see its name. Bottom bar: Play/Pause, Rotate, Tour (the camera follows the story by itself; dragging ends it), Speed, Top view (north is up). Sound is the button at top right, off until pressed.

Handy address endings: `?plain` turns the film look off, `?view=gate` (also `hero`, `engine`, `wall`, `town`, `city`, `cathedrals`, `river`, `camp`, `over`, `north`, `volga`, and the scene views `arrival`, `ride`, `works`, `night`, `breach`, `end`) opens on a view, `?t=26` starts at a moment (0 to 262 seconds), `?fixed` stops quality from stepping down.

## How it is built
| File | What is in it |
|---|---|
| `js/core.js` | seeded randomness, snow/stone/wood materials, instancing helpers |
| `js/look.js` | the film look, carried over from [the gym diorama](https://github.com/vladimirbrusov83-hub/thegym) |
| `js/plan.js` | the city plan as plain numbers: wall lines, gates, churches, streets, rivers |
| `js/story.js` | the story clock: scenes, short lines of text, light through the days, what is built when |
| `js/acts.js` | the crossing, the night fence, the escape to the middle town, the fires |
| `js/air.js` | falling snow, breath, flames and the light round fires |
| `js/sound.js` | sound made in the browser from noise and tones, no recordings |
| `js/tour.js` | camera path of the tour, names shown on tap |
| `js/camp.js` | the Mongol camp: felt tents, carts, fires, horse lines |
| `js/crowd.js` | everyone beyond the Golden Gate scene, group by group |
| `js/town.js` | outer walls and towers, churches, citadel, houses, woods |
| `js/terrain.js` | `groundY(x, z)`, the one source of ground height; the walnut case |
| `js/gate.js` | the Golden Gate and its church |
| `js/works.js` | log wall, bridge, houses, trees |
| `js/figures.js` | people: gym proportions and joints, drawn as instances from a baked pose texture |
| `js/siege.js` | stone thrower, who stands where, arrows, splinters; all worked out from the clock |
| `js/sky.js`, `js/main.js` | sky, sun, moon and torches; camera, buttons, main loop |

+x is east, +z is south, 1 unit is 1 metre. Everything that moves is a function of the clock, so any moment can be drawn directly.

What is documented, disputed or guessed: see [SOURCES.md](SOURCES.md).
