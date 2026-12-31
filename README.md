# Christmas gift game

A small browser game. Walk through a decorated living room to the tree, pick up
the big present, unwrap it, and watch a gacha reel land on a gift.

It is a static page: no build step, no server, no database, nothing saved.
Refreshing the page starts over.

## Run it on your computer

The game needs to be served from a web address, even a local one. If you open
`index.html` by double-clicking it, the game plays but browsers block the wall
and monitor pictures.

1. Unzip the folder and open a terminal inside it (where `index.html` is).
2. Start a small web server with one of these:
   - Python: `python -m http.server 8000` (on Mac or Linux, `python3 -m http.server 8000`)
   - Node.js: `npx serve -l 8000`
3. Open <http://localhost:8000> in a browser. Press Ctrl+C in the terminal to stop.

## Put it online with GitHub Pages

1. Create a repository and upload everything inside this folder, keeping the subfolders.
   `index.html` must be at the top level of the repository.
2. Open Settings → Pages, choose "Deploy from a branch", then `main` and `/ (root)`, and save.
3. After a minute or two the page shows the link, usually `https://YOUR-NAME.github.io/REPOSITORY/`.

On a free GitHub account the repository has to be public for Pages to work.

## Controls

| | Computer | Phone |
|---|---|---|
| Look | Drag, or left/right arrows | Drag |
| Walk | WASD, up/down arrows, or click where to go | Tap where to go |
| Pick up and unwrap | Click, or E / Space | Tap |
| Turn the present | Drag | Drag |
| Mute | M, or the button | The button |

## Change it

Everything is in [`config.js`](config.js):

- **Gifts**: 2 to 10 entries. Put pictures in `assets/gifts/`. Square ones fill the card best.
- **Rates**: relative numbers. `rate: 0` shows a gift in the reel but it can never win.
- **Random or fixed**: `mode: "random"` uses the rates. `mode: "fixed"` always lands on `fixedGift`.
- **Reel length**: `reelSeconds`.
- **Walls**: seven frames. The placeholder numbers 1 to 7 follow the order in `config.js`.
- **Animated pictures**: animated GIF and WebP files work for gifts, walls and the topper. Just use the file.
- **Tree topper**: the built-in one is an original character. `topperImage` replaces it with your own picture.

In random mode, refreshing the page gives another draw. Use `fixed` if there is only one real gift.
Anyone who can see this repository can also see the gifts and rates, so keep file names neutral.

## Test

`node --test` checks the rates, fixed mode and reel order.

## Credits

[Three.js](https://threejs.org) r170 (MIT, licence in `vendor/`). The room, 3D characters, sounds, `strawberry.svg` and `fox.svg` are original.
The other pictures were supplied by the owner of this project and belong to their creators.

`assets/walls/portrait6.webp` and `portrait7.webp` are official Genshin Impact artwork, © COGNOSPHERE, shown unmodified.
`assets/gifts/gift1.png` is a product picture belonging to its manufacturer.
`assets/gifts/gift2.webp` is official Honkai: Star Rail artwork, © COGNOSPHERE, shown unmodified.
`assets/gifts/gift3.webp` shows Dota 2 and The International branding, which belongs to Valve.
None of these are covered by any licence on this project. This is an unofficial, non-commercial fan project.
