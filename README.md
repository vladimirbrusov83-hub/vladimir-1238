# Vladimir, February 1238

![The Golden Gate at dawn, Sunday 7 February](share.jpg)

A snowy tabletop model of the Mongol siege of Vladimir, centred on the Golden Gate. Built with three.js 0.128.0; no build step.

Six scenes in about 5 minutes 10 seconds, with falling snow, breath, fire glow, captions, a guided story, sound and names on tap. In English and Russian.

## Open it
Live: https://vladimir-1238.vercel.app/

Or double-click `index.html`. It needs an internet connection for three.js and the fonts.

## Controls
Drag to turn, pinch or scroll to zoom, two fingers (or right-drag) to slide. The menu at top left jumps between views. Drag the time bar to any moment, or tap a number from 1 to 6 to jump to a scene. The camera moves with the scenes until you take hold of it; tapping a number hands it back. Tap any place to fly the camera there and see its name (this ends the guided camera; press Play the story to resume it). Bottom bar: Play the story (the camera follows the story by itself; dragging ends it), Play/Pause, Rotate, Speed, Top view (north is up). Sound is the button at top right, off until pressed. The RU/EN button beside it changes the language; the first visit follows the language of the browser, and the choice is remembered.

Handy address endings: `?plain` turns the film look off, `?view=gate` (also `hero`, `engine`, `wall`, `town`, `city`, `cathedrals`, `river`, `refuge`, `timber`, `camp`, `over`, `north`, `volga`, and the scene views `arrival`, `ride`, `works`, `night`, `breach`, `inner`, `street`, `end`) opens on a view, `?t=26` starts at a moment (0 to 376 seconds), `?lang=ru` or `?lang=en` opens in that language, `?fixed` stops quality from stepping down.

## How it is built
| File | What is in it |
|---|---|
| `js/lang.js` | the Russian text for every English line, and the language button |
| `js/core.js` | seeded randomness, snow/stone/wood materials, instancing helpers |
| `textures/photo-1024.js`, `photo-512.js` | photographed snow, timber, stone and ice, stored inside a script so double-clicking `index.html` still works; only one is loaded, the small one on phones |
| `js/look.js` | the film look, carried over from [the gym diorama](https://github.com/vladimirbrusov83-hub/thegym) |
| `js/plan.js` | the city plan as plain numbers: wall lines, gates, churches, streets, rivers |
| `js/story.js` | the story clock: scenes, short lines of text, light through the days, what is built when |
| `js/acts.js` | the crossing, the night fence, the escape to the middle town, the fires |
| `js/battle.js` | the assault: every fighter picks an opponent, strikes, parries, falls back or falls; worked out once at loading, then looked up by the clock |
| `js/journeys.js` | joins up everyone's parts, so people and horses walk or ride from one to the next and nobody blinks out |
| `js/refuge.js` | the townspeople, their run to the Dormition Cathedral, and the cut-away church with its inside |
| `js/burning.js` | the end of the cathedral: who follows into the middle town, who carries which log where, the torches |
| `js/bringing.js` | who brings the ladders and the wood: the walk in from the camp, the ditch filling load by load, the ladders set against the wall, and the one that is pushed over |
| `js/air.js` | falling snow, breath, flames and the light round fires |
| `js/sound.js` | sound made in the browser from noise and tones, no recordings |
| `js/tour.js` | camera path of the tour, names shown on tap, where the camera goes on tap |
| `js/camp.js` | the Mongol camp: felt tents, carts, fires, horse lines |
| `js/crowd.js` | everyone beyond the Golden Gate scene, group by group |
| `js/town.js` | outer walls and towers, churches, citadel, houses, woods |
| `js/terrain.js` | `groundY(x, z)`, the one source of ground height; the walnut case |
| `blender/gate.py` | makes the Golden Gate and its church in Blender and writes `textures/gate-model.js` (and `gate-model-small.js` for phones) |
| `js/gate-blender.js` | puts that model into the scene |
| `blender/engine.py` | makes the stone thrower in Blender and writes `textures/engine-model.js` (and `engine-model-small.js` for phones) |
| `js/engine-blender.js` | puts it into the scene three times, in building order, with a moving arm and sling (`?engine=old` shows the earlier one) |
| `blender/cathedral.py` | makes the Dormition Cathedral in Blender, outside and inside, and writes `textures/cathedral-model.js` (and `cathedral-model-small.js` for phones) |
| `js/cathedral-blender.js` | puts it into the scene so that it can be sliced open (`?cathedral=old` shows the earlier one) |
| `blender/timber.py` | makes the log wall, towers, bridge, wheeled shields, ladders, tents, carts and horse-hair standards in Blender, and writes `textures/timber-model.js` |
| `js/timber-blender.js` | unpacks those pieces; `kit.part()` in `js/core.js` places them (`?timber=old` shows the earlier ones). It borrows the stone thrower's wood picture |
| `js/gate.js` | the gate's timber deck, its doors' movement, and the earlier gate, used if the model does not load (or with `?gate=old`) |
| `js/works.js` | log wall, bridge, houses, trees |
| `js/figures.js` | people: gym proportions and joints, drawn as instances from a baked pose texture |
| `js/siege.js` | stone thrower, who stands where, arrows, splinters; all worked out from the clock |
| `js/sky.js`, `js/main.js` | sky, sun, moon and torches; camera, buttons, main loop |

+x is east, +z is south, 1 unit is 1 metre. Everything that moves is a function of the clock, so any moment can be drawn directly.

## Phones and slow computers
Phones get smaller surface photos (0.8 MB instead of 3.7 MB), fewer snowflakes, fewer background figures, a lower drawing resolution and a layout of their own when held sideways. If the picture runs slowly, on a phone or a computer, quality steps down by itself in up to six steps (resolution, shadows, corner shading, surface detail). The browser remembers the step, and the next visit starts one step better. While paused with nothing moving, nothing is redrawn.

## Live site
https://vladimir-1238.vercel.app/ is updated by every push to `main`. `share.jpg` (1200 x 630) is the picture shown when a link is shared.

What is documented, disputed or guessed: see [SOURCES.md](SOURCES.md).
