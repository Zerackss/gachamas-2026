/*
  Everything you are likely to change lives in this file.
  Edit, save, refresh the page.
*/
window.GAME_CONFIG = {

  /* ---- How the winning gift is chosen ----
     "random" : drawn using the `rate` of each gift below
     "fixed"  : always lands on `fixedGift` (the animation looks the same) */
  mode: "random",
  fixedGift: 1,            // 1 = first gift in the list, 2 = second, ...

  /* ---- The gifts (2 to 10) ----
     image  : the exact picture shown while cycling and on the final card
     name   : optional, shown on the final card. Use "" to hide it
     rarity : 3 (blue), 4 (purple) or 5 (gold). Sets colour and stars, and who can win at 89 pity
     rate   : chance of winning. Rates are relative, so they do not need to
              total 100. 0 = appears in the animation but cannot win (see Pity) */
  gifts: [
    { image: "assets/gifts/gift1.png", name: "OLED monitor", rarity: 5, rate: 20 },
    { image: "assets/gifts/gift2.webp", name: "Firefly 2: Superbreak Boogaloo", rarity: 5, rate: 20 },
    { image: "assets/gifts/gift3.webp", name: "", rarity: 4, rate: 20 },
    { image: "assets/gifts/gift4.webp", name: "", rarity: 3, rate: 20 },
    { image: "assets/gifts/gift5.webp", name: "", rarity: 3, rate: 20 },
  ],

  /* ---- Pity (only used when mode is "random") ----
     The number printed on the lid. At 89 the draw ignores the rates above and
     gives every 5 star gift the same chance, even one with rate 0.
     startingPity : 0 to 89. What the first draw in a browser starts at
     countPity    : true  = goes up by 1 after each draw, and from 89 back to 0
                    false = always stays at startingPity */
  startingPity: 89,
  countPity: true,

  /* ---- The gacha animation ---- */
  reelSeconds: 8,          // total length, from first image to landing

  /* ---- Pictures on the walls ----
     Put files in assets/walls/ and write the path here. The frame resizes to
     fit the picture. "" keeps the numbered placeholder, null hides the frame.
     To light a picture up, write { image: "path", glow: true } instead.
     Animated GIF and WebP files play by themselves. If a picture is see-through,
     add background: "#cfe6f2" to choose the colour behind it. */
  walls: {
    north1: "assets/walls/portrait1.png",            // left of the TV
    north2: "assets/walls/portrait2.webp",   // between the TV and the tree
    west1:  "assets/walls/fox.svg",            // beside the glass door
    east1:  { image: "assets/walls/strawberry.svg", glow: true },   // beside the bookshelf
    south1: null,   // between the desk and the hall
    south2: "assets/walls/portrait6.webp",
    south3: "assets/walls/portrait7.webp",
    piano1: "assets/walls/piano1.webp",      // above the piano, left. Upright, 5 wide by 7 high
    piano2: "assets/walls/piano2.webp",      // above the piano, right
  },

  /* ---- Left (upright) monitor on the desk ----
     Shown in the messages area. "" uses the made-up chat. */
  leftMonitor: "assets/desk/left-monitor.webp",

  /* ---- Graphics ----
     "auto" : soft shadows and glow, dropped by itself on a slow device
     "high" : always on
     "low"  : always off */
  graphics: "auto",

  /* ---- The computer ----
     The web page that opens on the middle monitor when you sit down. "" turns it off.
     Some sites refuse to be shown inside another page. */
  computerPage: "https://sampanes.github.io/circlerest/?embed",

  /* ---- Tree topper ----
     "" uses the 3D figure in js/topper.js. A path to a transparent PNG replaces it. */
  topperImage: "",
};
