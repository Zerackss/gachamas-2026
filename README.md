# Gachamas game

A small browser game. Walk through a living room to the tree, pick up
the big present, and unwrap it

It is a static page: no build step, no server, no database.
After the draw you can keep exploring: the present stays open with the gift above it.
Refreshing the page starts over.

Take the car out and the road never ends. It is worked out from a formula while you drive, so nothing is stored or downloaded,
and the same mile always looks the same. There is something to see about every quarter mile. See `js/road.js`.

## Controls

| | Computer | Phone |
|---|---|---|
| Look | Drag, or left/right arrows | Drag |
| Walk | WASD, up/down arrows, or click where to go | Tap where to go |
| Jump | Space | |
| Open any other door | Walk up to it, then click, or E | Tap |
| Pick up and unwrap | Click, or E | Tap |
| Pet the cat | Walk up to it, then click, or E | Tap |
| Sit in the office chair | Walk up to it, then click, or E. Move or E to stand up | Tap |
| Play the piano | Walk up to it, then click, or E. The home row (A to ') is the white keys and the row above the black ones, or click the keys. Space is the pedal, Z and X change the octave, Enter to get up | Tap, then tap the keys |
| Get in the car | Open the driver's door in the garage, then click the seat, or E. E to get out | Tap |
| Drive | WASD or arrows, Shift for turbo. Space to honk, C for the outside view, R to put the car back in the garage | Hold the arrows, tap the screen to honk |
| Open the glass doors and go outside | Walk up to them, then click, or E | Tap |
| Poke the elf mage | Stand right in front of her, then click, or E | Tap |
| Turn the present | Drag | Drag |
| Mute | M, or the button | The button |

## Config

Everything is in [`config.js`](config.js):

- **Gifts**: 2 to 10 entries. Put pictures in `assets/gifts/`. Square ones fill the card best.
- **Rates**: relative numbers. `rate: 0` shows a gift in the reel but it cannot win, except a 5 star gift at 89 pity.
- **Random or fixed**: `mode: "random"` uses the rates. `mode: "fixed"` always lands on `fixedGift`.
- **Pity**: `startingPity` (0 to 89) is where the first draw in a browser starts. At 89 the draw ignores the rates and every 5 star gift has the same chance. `countPity: false` keeps the number where you set it instead of counting up.
- **Graphics**: `graphics` is `"auto"`, `"high"` or `"low"`. Auto turns the soft shadows and glow off by itself on a slow device.
- **Reel length**: `reelSeconds`.
- **Walls**: nine frames. Two of them hang above the piano and take upright pictures, 5 wide by 7 high: they are `piano1.webp` and `piano2.webp` in `assets/walls/`. The placeholder numbers 1 to 9 follow the order in `config.js`.
- **Animated pictures**: animated GIF and WebP files work for gifts, walls and the topper. Just use the file.
- **Tree topper**: the 3D figure in `js/topper.js`. `topperImage` replaces it with your own picture.

In random mode, refreshing the page gives another draw. Use `fixed` if there is only one real gift.
Anyone who can see this repository can also see the gifts and rates, so keep file names neutral.

## Test

`node --test` checks the rates, fixed mode and reel order.

## Credits

[Three.js](https://threejs.org) r170 (MIT, licence in `vendor/`). The room, the shelf characters, sounds, `strawberry.svg` and `fox.svg` are original.
The other pictures were supplied by the owner of this project and belong to their creators.

`assets/walls/portrait6.webp` and `portrait7.webp` are official Genshin Impact artwork, © COGNOSPHERE, shown unmodified.
The tree topper is a fan-made 3D figure of Kamisato Ayaka from Genshin Impact, a character belonging to COGNOSPHERE.
The elf mage on the bookshelf is adapted from ["Frieren Arcane Casting Action Figure"](https://sketchfab.com/3d-models/frieren-arcane-casting-action-figure-84263ccad50e4ade8e56f2aeed7b7966) by [PATUNG](https://sketchfab.com/solofreedead), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Changes: far fewer triangles, base and spell piece removed, glowing spell added.
The hero's statue along the road is adapted from ["Himmel The Hero"](https://sketchfab.com/3d-models/himmel-the-hero-18793206124245eb8e20fafc95b868ab) by [Braeden Wylam](https://sketchfab.com/bmwylam), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Changes: far fewer triangles, smaller picture.
Frieren belongs to its creators.
`assets/gifts/gift1.png` is a product picture belonging to its manufacturer.
`assets/gifts/gift2.webp` is official Honkai: Star Rail artwork, © COGNOSPHERE, shown unmodified.
`assets/gifts/gift3.webp` shows Dota 2 and The International branding, which belongs to Valve.
None of these are covered by any licence on this project. This is an unofficial, non-commercial fan project.
