# RicksVi: the animal cast

Ten animal characters who are the people of the animation, built in one shared 2.5D cartoon-realistic style, each with sixteen human reactions.

- `index.html`: interactive gallery. Pick a character, pick a reaction, move the pointer over the portrait to see the layer depth.
- `characters/CHARACTER_BIBLE.md`: who everyone is (role, personality, human habits, flaw, want, need, voice, palette) and how they relate.
- `characters/<id>/<reaction>.svg`: one layered portrait per character per reaction (160 files).
- `characters/<id>/sheet.svg`: the sixteen-reaction expression sheet for that character.
- `characters/cast.json`: every rig parameter and emotion parameter, for tooling.
- `tools/build-characters.mjs`: the generator. Edit a character or an emotion there and run `node tools/build-characters.mjs` to rebuild everything.

## The rig

Every portrait is eight stacked groups, each tagged `data-depth` from 0 (background) to 7 (hands):

| Depth | Layer |
|---|---|
| 0 | Background |
| 1 | Body, collar, outfit |
| 2 | Ears and antlers |
| 3 | Head, fur markings, rim light |
| 4 | Muzzle, nose, blush, tears, sweat, effects |
| 5 | Eyes, brows, mouth, glasses |
| 6 | Headwear |
| 7 | Hands |

Keeping the same order for every character means rigs cut together and the same animation setup works on all of them.
