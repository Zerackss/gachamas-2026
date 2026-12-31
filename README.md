# Gachamas game

A small browser game. Walk through a living room to the tree, pick up
the big present, and unwrap it

It is a static page: no build step, no server, no database.
Refreshing the page starts over, but the browser remembers which gift was drawn.

## Controls

| | Computer | Phone |
|---|---|---|
| Look | Drag, or left/right arrows | Drag |
| Walk | WASD, up/down arrows, or click where to go | Tap where to go |
| Pick up and unwrap | Click, or E / Space | Tap |
| Turn the present | Drag | Drag |
| Mute | M, or the button | The button |

## Config

Everything is in [`config.js`](config.js):

- **Gifts**: 2 to 10 entries. Put pictures in `assets/gifts/`. Square ones fill the card best.
- **Rates**: relative numbers. `rate: 0` shows a gift in the reel but it can never win.
- **Random or fixed**: `mode: "random"` uses the rates. `mode: "fixed"` always lands on `fixedGift`.
- **Reel length**: `reelSeconds`.
- **Walls**: seven frames. The placeholder numbers 1 to 7 follow the order in `config.js`.
- **Animated pictures**: animated GIF and WebP files work for gifts, walls and the topper. Just use the file.
- **Tree topper**: the 3D figure in `js/topper.js`. `topperImage` replaces it with your own picture.

Use `fixed` if there is only one real gift.
Anyone who can see this repository can also see the gifts and rates, so keep file names neutral.

## Test

`node --test` checks the rates, fixed mode and reel order.

## Credits

[Three.js](https://threejs.org) r170 (MIT, licence in `vendor/`). The room, the shelf characters, sounds, `strawberry.svg` and `fox.svg` are original.
The other pictures were supplied by the owner of this project and belong to their creators.

`assets/walls/portrait6.webp` and `portrait7.webp` are official Genshin Impact artwork, © COGNOSPHERE, shown unmodified.
The tree topper is a fan-made 3D figure of Kamisato Ayaka from Genshin Impact, a character belonging to COGNOSPHERE.
`assets/gifts/gift1.png` is a product picture belonging to its manufacturer.
`assets/gifts/gift2.webp` is official Honkai: Star Rail artwork, © COGNOSPHERE, shown unmodified.
`assets/gifts/gift3.webp` shows Dota 2 and The International branding, which belongs to Valve.
None of these are covered by any licence on this project. This is an unofficial, non-commercial fan project.
