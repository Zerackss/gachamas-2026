/* The rest of the house: hallways, kitchen, all the doors, porches, garage and roof. What is around it is in land.js.
   West (-x) is the back yard with the glass doors. East (+x) is the front. All blocks, like the living room. */
(function () {
  const T = THREE;
  // Inside faces of the walls, in metres. Walls are 0.2 thick. The living room itself is in room.js.
  const PLAN = {
    E: 2, x0: -5, x1: 7, z0: -4, z1: 16.2, high: 3.4, low: 2.8,
    // E: how far the front of the house stands out past the living room. Everything out front is built as if E were 0, then moved by it
    hall: { x1: 7, z0: 4.2, z1: 6 }, kitchen: { x1: 1.8, z0: 6.2, z1: 10.2 },
    arch: { a: -2.7, b: -0.7, y0: 0, y1: 2.35 },         // the openings: living room to hall, and hall to kitchen
    door: { a: 4.58, b: 5.62, y0: 0, y1: 2.15 },         // front door and back door, at the two ends of the hall
    window: { a: 7.5, b: 9.1, y0: 1.12, y1: 2.2 },
    // Behind the garage: a second hallway and two bedrooms. Their doors, and the one down to the garage
    wing: { hall: [3, 6.2, 7, 12.6], small: [1.8, 12.8, 5, 16.2], master: [-5, 10.4, -1.4, 16.2], nook: [-1.4, 10.4, 2.8, 12.6], ensuite: [-1.2, 12.8, 1.6, 16.2] },
    inner: { hall: { a: 3.12, b: 4.08, y0: 0, y1: 2.12 }, garage: { a: 9.48, b: 10.42, y0: 0, y1: 2.1 }, small: { a: 3.52, b: 4.48, y0: 0, y1: 2.1 }, master: { a: 11.2, b: 12.16, y0: 0, y1: 2.1 }, bath: { a: 5.98, b: 6.88, y0: 0, y1: 2.1 }, tub: { a: 5.92, b: 6.82, y0: 0, y1: 2.1 }, ensuite: { a: 0.05, b: 0.95, y0: 0, y1: 2.1 }, utility: { a: 13.5, b: 14.45, y0: -0.75, y1: 1.35 } },
    utility: [5.2, 12.8, 7, 16.2],                       // laundry closet between the small bedroom and the garage, down at garage level
    // Bathroom between the living room and the front: sinks first, then toilet and bath behind their own door
    bath: [5.2, 1.3, 7, 4], tub: [5.2, -1.7, 7, 1.1], bathWindow: { a: 1.7, b: 2.7, y0: 1.35, y1: 2.05 }, tubWindow: { a: -1.6, b: -0.9, y0: 1.35, y1: 2.05 },
    atticWindow: { a: 0.45, b: 1.55, y0: 4.55, y1: 5.8 },
    wingWindow: { a: 6.8, b: 8.1, y0: 0.98, y1: 2.1 },
    ensuiteWindow: { a: 0.2, b: 1.3, y0: 1.35, y1: 2.05 },
    bedWindow: { a: 12.5, b: 14.3, y0: 0.95, y1: 2.2 }, smallWindow: { a: 2.95, b: 4.25, y0: 1.05, y1: 2.15 },
  };
  // Scatter that is the same on every visit.
  const speck = n => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); };

  // Calls put(a, b, lo, hi) for each rectangle needed to fill from..to by y0..y1 around the holes.
  function cover(from, to, y0, y1, holes, put) {
    const ys = [...new Set([y0, y1, ...holes.flatMap(h => [h.y0, h.y1])])].filter(y => y >= y0 && y <= y1).sort((a, b) => a - b);
    for (let i = 0; i + 1 < ys.length; i++) {
      const mid = (ys[i] + ys[i + 1]) / 2; let at = from;
      for (const h of holes.filter(h => h.y0 < mid && h.y1 > mid).sort((p, q) => p.a - q.a)) { if (h.a > at) put(at, h.a, ys[i], ys[i + 1]); at = Math.max(at, h.b); }
      if (at < to) put(at, to, ys[i], ys[i + 1]);
    }
  }

  // ---------- the front: heights and places that the walking code needs too ----------
  const LOW = -0.75, DECK = { x1: 7.6, z0: 0.8, z1: 6.3 }, STAIRS = { x0: 5.45, x1: 6.95, z1: 7.5 }, GARAGE = { x1: 11.6, z0: 8.6, z1: 15.4 };
  const STEPS = { x0: 6.25, x1: 7.45, z0: 9.42, z1: 10.48 };   // from the hallway down into the garage
  PLAN.ground = (wx, z) => {                             // how high you stand
    const x = wx - PLAN.E;
    if (PLAN.inUtility(wx, z)) return LOW;
    if (PLAN.inGarage(wx, z)) return z < STEPS.z0 || z > STEPS.z1 || x > STEPS.x1 ? LOW : LOW * Math.max(0, (x - STEPS.x0) / (STEPS.x1 - STEPS.x0));
    if (PLAN.inHouse(wx, z) || wx > 7 && x < DECK.x1 && z >= DECK.z0 && z <= DECK.z1) return 0;
    if (wx < 0 && (wx > -7.15 && z > -4.15 && z < 2.65 || wx > -5.95 && z > 4.45 && z < 5.75)) return 0;   // back porch and back step
    if (wx > 7 && x < STAIRS.x1 && z > DECK.z1 && z < STAIRS.z1) return LOW * (z - DECK.z1) / (STAIRS.z1 - DECK.z1);
    return window.LAND_PLAN.height(wx, z);
  };
  PLAN.inHouse = (x, z) => x > -5.25 && x < PLAN.E + 5.25 && z > -4.25 && z < PLAN.z1 + 0.25;
  PLAN.inUtility = (x, z) => x > 5.15 && x <= 7.2 && z > 12.75 && z < 16.25;
  PLAN.inGarage = (x, z) => x > PLAN.E + 5.2 && x < PLAN.E + GARAGE.x1 && z > GARAGE.z0 && z < GARAGE.z1;
  // The space the house and the garage take up, and a little around them
  PLAN.walls = (x, z) => x > -5.5 && x < PLAN.E + 5.5 && z > -4.5 && z < PLAN.z1 + 0.5 || x > 7 && x < PLAN.E + GARAGE.x1 + 0.4 && z > GARAGE.z0 - 0.35 && z < GARAGE.z1 + 0.35;
  PLAN.wooden = (x, z) => x > 5 ? x < PLAN.E + DECK.x1 && z > DECK.z0 && z < STAIRS.z1 : x > -7.1 && z > -4.1 && z < 2.6;

  PLAN.atAttic = (x, z, y) => y > 2.7 && z < -4.2 && z > -18 && Math.abs(x - 1) < 12;   // flying outside the attic window, close enough to look in
  window.HOUSE_PLAN = PLAN;
  window.buildHouse = function (scene, kit) {
    const { mat, add, box, cyl, ball, canvasTex, glowTex, bake, wreath, floor, patio } = kit;
    const { arch, door, low, high, hall, kitchen, wing, inner, bedWindow, smallWindow, wingWindow, bathWindow, tubWindow, ensuiteWindow, E } = PLAN, win = PLAN.window;
    const white = mat("#f3ead9"), wood = mat("#6b4530"), dark = mat("#4a2f22"), brass = mat("#d6b25e"), steel = mat("#9aa3ad"), black = mat("#22222a");
    const snow = c => mat(c, { emissive: "#5871ad", emissiveIntensity: 0.42 });
    const bright = (c, k = 2) => new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k) });   // above 1, so it glows
    const base = new T.Group(); scene.add(base); let house = base;   // what things are added to
    // Builds something at the front: made in place, then moved out by E
    const out = fn => {
      const g = new T.Group(), n = solids.length; g.position.x = E; base.add(g); house = g; const r = fn(g); house = base;
      for (let i = n; i < solids.length; i++) solids[i][3] += E; return r;
    };
    const solids = [];                                   // what stops the moonlight, as [w, h, d, x, y, z]

    // A wall along x or z. `at` is its middle on the other axis.
    const wall = (axis, at, from, to, y0, y1, thick, m, holes = [], solid = false) => cover(from, to, y0, y1, holes, (a, b, lo, hi) => {
      const s = axis === "x" ? [b - a, hi - lo, thick, (a + b) / 2, (lo + hi) / 2, at] : [thick, hi - lo, b - a, at, (lo + hi) / 2, (a + b) / 2];
      if (m) box(house, s[0], s[1], s[2], m, s[3], s[4], s[5], false);
      if (solid) solids.push(s);
    });
    // White boards around a hole.
    const casing = (axis, at, h, depth, w = 0.12, sill = false) => {
      const put = (l, hh, c, y) => axis === "x" ? box(house, l, hh, depth, white, c, y, at, false) : box(house, depth, hh, l, white, at, y, c, false);
      for (const e of [h.a - w / 2, h.b + w / 2]) put(w, h.y1 - h.y0 + (sill ? w : 0), e, (h.y0 + h.y1 - (sill ? w : 0)) / 2);
      put(h.b - h.a + w * 2 + 0.06, w + 0.03, (h.a + h.b) / 2, h.y1 + w / 2);
      if (sill) put(h.b - h.a + w * 2 + 0.1, 0.07, (h.a + h.b) / 2, h.y0 - 0.02);
    };

    const paint = mat("#5d7f8c"), stone = mat("#8d8f98"), tile = mat("#434a5c"), tile2 = mat("#50586c"), soft = snow("#e3ebff"), plank = mat("#8f6d4d"), plank2 = mat("#80603f");
    structure(); hallway(); const steam = cook(), backDoor = entrance(-1), frontDoor = out(() => entrance(1)); frontDoor.spot.x += E;
    const doors = {
      hall: inside("hallway door", "x", 6.1, inner.hall, 1, -1.53), garage: inside("door to the garage", "z", E + 5.1, inner.garage, -1, -3.08, true),
      small: inside("bedroom door", "x", 12.7, inner.small, 1, -3.08), master: inside("bedroom door", "z", 2.9, inner.master, -1, 1.53),
      bath: inside("bathroom door", "x", 4.1, inner.bath, -1, -1.53), tub: inside("door to the bath", "x", 1.2, inner.tub, -1, -1.53),
      ensuite: inside("bathroom door", "x", 12.7, inner.ensuite, -1, 1.53),
      utility: inside("utility closet", "z", E + 5.1, inner.utility, -1, 3.08, true),
    };
    facade(); out(facadeFront); out(garage); backPorch(); out(frontPorch); const smoke = roof();

    // ---------- walls, floors and ceilings ----------
    function structure() {
      const core = mat("#cbb89a"), sage = mat("#86a08a"), cream = mat("#ecdcb8");
      wall("z", -5.1, 4.2, 16.4, 0, high, 0.2, core, [door, win, bedWindow], true); wall("x", 16.3, -5.2, 7.2, 0, high, 0.2, core, [smallWindow], true); wall("z", 7.1, -4.2, 16.4, 0, high, 0.2, core, [door, inner.garage, wingWindow, inner.utility], true);
      wall("x", 4.1, 5, 7.2, 0, high, 0.2, core, [inner.bath], true); wall("x", -4.1, 5.2, 7.2, 0, high, 0.2, core, [], true); wall("x", 1.2, 5.2, 7, 0, low, 0.2, core, [inner.tub]); wall("x", -1.8, 5.2, 7, 0, low, 0.2, core); wall("z", 5.1, 12.8, 16.2, 0, low, 0.2, core);
      wall("x", 10.3, -5, 2.8, 0, low, 0.2, core, [], true); wall("z", 2.9, 6.2, 12.8, 0, low, 0.2, core, [inner.master], true); wall("x", 12.7, -1.4, 7, 0, low, 0.2, core, [inner.ensuite, inner.small], true); wall("z", -1.3, 12.8, 16.2, 0, low, 0.2, core, [], true); wall("z", 1.7, 12.8, 16.2, 0, low, 0.2, core, [], true);
      wall("x", 6.1, -5, hall.x1, 0, low, 0.2, core, [arch, inner.hall], true); wall("z", 1.9, 6.2, 10.2, 0, low, 0.2, core);
      // Already built in room.js, but they stop moonlight too
      wall("x", 4.1, -5, 5, 0, high, 0.2, null, [arch], true); wall("z", -5.1, -4.2, 4.2, 0, high, 0.2, null, [{ a: patio.z0, b: patio.z1, y0: 0, y1: patio.h }], true); wall("x", -4.1, -5.2, 5.2, 0, high, 0.2, null, [], true);
      solids.push([13.8, 0.1, 21.6, 1, high + 0.06, 6.1]);

      // Paint, one thin skin per side
      const skin = (axis, at, a, b, m, holes) => wall(axis, at, a, b, 0, low, 0.02, m, holes);
      skin("x", 4.205, -5, 7, sage, [arch, inner.bath]); skin("x", 5.995, -5, 7, sage, [arch, inner.hall]); for (const x of [-4.995, 6.995]) skin("z", x, 4.2, 6, sage, [door]);
      skin("x", 6.205, -5, 1.8, cream, [arch]); skin("x", 10.195, -5, 1.8, cream); skin("z", -4.995, 6.2, 10.2, cream, [win]); skin("z", 1.795, 6.2, 10.2, cream);
      for (const z of [4.1, 6.1]) casing("x", z, arch, 0.27);
      // The openings are lined in white
      for (const z of [4.1, 6.1]) { for (const x of [arch.a + 0.01, arch.b - 0.01]) box(house, 0.02, arch.y1, 0.24, white, x, arch.y1 / 2, z, false); box(house, arch.b - arch.a, 0.02, 0.24, white, (arch.a + arch.b) / 2, arch.y1 - 0.01, z, false); }

      // The living room boards run on through the hall
      const boards = add(house, new T.PlaneGeometry(12, 2.2), floor.material, 1, 0, 5.1, false); boards.rotation.x = -Math.PI / 2;
      const p = boards.geometry.attributes.position, uv = boards.geometry.attributes.uv;
      for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + 6) / 10, (4 - (5.1 - p.getY(i))) / 8);
      const tiles = canvasTex(256, 256, (g, w) => {
        for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) { g.fillStyle = (x + y) % 2 ? "#5f8580" : "#e9dfca"; g.fillRect(x * w / 2, y * w / 2, w / 2, w / 2); }
        g.strokeStyle = "rgba(70,60,50,.55)"; g.lineWidth = 3; for (const k of [0, w / 2, w]) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, w); g.moveTo(0, k); g.lineTo(w, k); g.stroke(); }
      });
      tiles.wrapS = tiles.wrapT = T.RepeatWrapping; tiles.repeat.set(6.8 / 0.9, 4 / 0.9);
      add(house, new T.PlaneGeometry(6.8, 4), new T.MeshStandardMaterial({ map: tiles, roughness: 0.42 }), -1.6, 0, 8.2, false).rotation.x = -Math.PI / 2;
      const lid = mat("#efe2cb");
      for (const [x, w, z, d] of [[1, 12, 5.1, 1.8], [-1.6, 6.8, 8.2, 4]]) add(house, new T.PlaneGeometry(w, d), lid, x, low, z, false).rotation.x = Math.PI / 2;
      // Skirting and crown moulding
      for (const [at, holes, end] of [[4.24, [arch, inner.bath], 7], [5.96, [arch, inner.hall], 7], [6.24, [arch], 1.8], [10.16, [], 1.8]]) {
        const wide = holes.map(h => ({ ...h, a: h.a - 0.12, b: h.b + 0.12 }));
        wall("x", at, -5, end, 0, 0.13, 0.05, white, wide); wall("x", at, -5, end, low - 0.1, low, 0.07, white);
      }
      for (const [x, a, b] of [[-4.96, 4.2, 4.46], [-4.96, 5.74, 6], [6.96, 4.2, 4.46], [6.96, 5.74, 6], [-4.96, 6.2, 10.2], [1.76, 6.2, 10.2]]) wall("z", x, a, b, 0, 0.13, 0.05, white);
      for (const [x, a, b] of [[-4.96, 4.2, 6], [6.96, 4.2, 6], [-4.96, 6.2, 10.2], [1.76, 6.2, 10.2]]) wall("z", x, a, b, low - 0.1, low, 0.07, white);
    }

    // ---------- hallway ----------
    function hallway() {
      const panel = mat("#e4d6bb");
      for (const [z, s] of [[4.235, 1], [5.965, -1]]) for (const [a, b] of [[-5, arch.a - 0.12], [arch.b + 0.12, z > 5 ? 2.98 : 5.87], ...(z > 5 ? [[4.22, 7]] : [])]) {
        box(house, b - a, 0.85, 0.03, panel, (a + b) / 2, 0.425, z, false); box(house, b - a, 0.06, 0.07, white, (a + b) / 2, 0.88, z + s * 0.01, false);
        const n = Math.max(1, Math.round((b - a) / 0.6)); for (let i = 1; i < n; i++) box(house, 0.05, 0.72, 0.05, white, a + (b - a) * i / n, 0.5, z + s * 0.005, false);
      }
      // Runner
      const rug = add(house, new T.PlaneGeometry(9.4, 0.86), new T.MeshLambertMaterial({ map: canvasTex(940, 86, (g, w, h) => {
        g.fillStyle = "#e9dcc3"; g.fillRect(0, 0, w, h); g.fillStyle = "#8f2f3a"; g.fillRect(5, 5, w - 10, h - 10); g.strokeStyle = "#e9dcc3"; g.lineWidth = 2; g.strokeRect(12, 12, w - 24, h - 24);
        for (let x = 34; x < w - 20; x += 28) { g.save(); g.translate(x, h / 2); g.rotate(Math.PI / 4); g.fillStyle = "#d9a64a"; g.fillRect(-9, -9, 18, 18); g.fillStyle = "#355f55"; g.fillRect(-4, -4, 8, 8); g.restore(); }
      }) }), 0.95, 0.012, 5.12, false); rug.rotation.x = -Math.PI / 2;

      // Coats over a bench with boots, left of the kitchen
      const c = new T.Group(); house.add(c); c.position.set(-3.42, 0, 5.8); c.rotation.y = Math.PI;
      box(c, 0.84, 0.06, 0.32, wood, 0, 0.44, 0); for (const x of [-0.38, 0.38]) box(c, 0.05, 0.42, 0.28, dark, x, 0.21, 0); box(c, 0.76, 0.03, 0.26, dark, 0, 0.1, 0);
      box(c, 0.9, 0.12, 0.03, wood, 0, 1.72, -0.16);
      [["#3d5f7a", -0.3, 0.62], ["#b3343f", 0, 0.7], ["#c99a3f", 0.3, 0.52]].forEach(([k, x, h]) => {
        cyl(c, 0.012, 0.012, 0.1, brass, x, 1.72, -0.1, 6).rotation.x = Math.PI / 2;
        box(c, 0.22, h, 0.11, mat(k), x, 1.66 - h / 2, -0.08); for (const s of [-1, 1]) box(c, 0.06, h * 0.72, 0.09, mat(k), x + s * 0.125, 1.6 - h * 0.36, -0.075).rotation.z = s * 0.1;
      });
      ball(c, 0.1, mat("#f4ead8"), 0, 1.78, -0.08, 10).scale.set(1, 0.7, 0.9);
      for (const [x, k] of [[-0.26, "#3f3a46"], [-0.13, "#3f3a46"], [0.1, "#8a5630"], [0.23, "#8a5630"]]) { box(c, 0.09, 0.2, 0.1, mat(k), x, 0.215, -0.03); box(c, 0.09, 0.07, 0.2, mat(k), x, 0.15, 0.02); }
      box(c, 0.3, 0.1, 0.24, mat("#c9a06a"), 0.2, 0.52, 0);   // basket

      // Console table with a mirror
      const t = new T.Group(); house.add(t); t.position.set(0.7, 0, 4.4);
      box(t, 1.1, 0.05, 0.3, wood, 0, 0.8, 0); box(t, 1, 0.14, 0.26, dark, 0, 0.71, 0); for (const x of [-0.5, 0.5]) for (const z of [-0.11, 0.11]) box(t, 0.05, 0.66, 0.05, wood, x, 0.33, z);
      for (const x of [-0.25, 0.25]) ball(t, 0.018, brass, x, 0.71, 0.14, 6);
      box(t, 0.78, 0.98, 0.04, mat("#c9a24b"), 0, 1.52, -0.16); add(t, new T.PlaneGeometry(0.66, 0.86), new T.MeshBasicMaterial({ map: canvasTex(66, 86, (g, w, h) => {
        const l = g.createLinearGradient(0, 0, w, h); l.addColorStop(0, "#8fa4a0"); l.addColorStop(0.45, "#c9d3c6"); l.addColorStop(0.5, "#dfe5d8"); l.addColorStop(0.55, "#aebbb0"); l.addColorStop(1, "#6f827f"); g.fillStyle = l; g.fillRect(0, 0, w, h);
      }), color: "#b5b5b5" }), 0, 1.52, -0.138, false);
      cyl(t, 0.07, 0.05, 0.14, mat("#e8dcc6"), -0.36, 0.895, 0, 10); for (let i = 0; i < 7; i++) { const a = i * 0.9, s = cyl(t, 0.006, 0.006, 0.24, dark, -0.36 + Math.cos(a) * 0.03, 1.05, Math.sin(a) * 0.03, 4); s.rotation.set(Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3); ball(t, 0.022, mat("#d6404f"), -0.36 + Math.cos(a) * 0.07, 1.17, Math.sin(a) * 0.07, 6); }
      cyl(t, 0.1, 0.06, 0.05, mat("#3f8f7a"), 0.05, 0.85, 0.02, 12); for (const [x, k] of [[0.02, "#d6b25e"], [0.08, "#c9c9cf"]]) box(t, 0.04, 0.012, 0.02, mat(k), x, 0.875, 0.02);
      for (const [x, k, r] of [[0.28, "#f4ead8", 0.2], [0.38, "#c23f4c", -0.15]]) box(t, 0.1, 0.15, 0.008, mat(k), x, 0.9, -0.04 + r * 0.1).rotation.set(-0.15, r, 0);   // cards
      // Umbrella stand
      cyl(house, 0.1, 0.08, 0.42, mat("#46647d"), 5.38, 0.21, 4.42, 10); const u = cyl(house, 0.035, 0.012, 0.7, mat("#c23f4c"), 5.36, 0.5, 4.42, 7); u.rotation.z = 0.12;
      // Tall clock
      const k = new T.Group(); house.add(k); k.position.set(2.55, 0, 4.38); box(k, 0.44, 0.34, 0.26, dark, 0, 0.17, 0); box(k, 0.34, 1.1, 0.2, wood, 0, 0.88, 0); box(k, 0.46, 0.46, 0.26, dark, 0, 1.64, 0); box(k, 0.5, 0.06, 0.3, wood, 0, 1.89, 0);
      box(k, 0.2, 0.8, 0.01, mat("#2b1c15"), 0, 0.9, 0.103, false); cyl(k, 0.055, 0.055, 0.012, brass, 0, 0.7, 0.115, 12).rotation.x = Math.PI / 2; box(k, 0.014, 0.44, 0.008, brass, 0, 0.94, 0.113, false);
      cyl(k, 0.16, 0.16, 0.02, mat("#f4ead8"), 0, 1.64, 0.132, 18).rotation.x = Math.PI / 2; box(k, 0.012, 0.1, 0.005, black, 0, 1.68, 0.146, false); box(k, 0.08, 0.012, 0.005, black, 0.035, 1.64, 0.146, false);
      lantern(-1.7, low, 5.1); lantern(2.6, low, 5.1); lantern(6, low, 5.1);
      garland(4.24, 1); garland(5.96, -1);
    }
    // Swags over the two openings, on the hall side
    function garland(z, s) {
      const pts = Array.from({ length: 25 }, (_, i) => new T.Vector3(arch.a - 0.05 + i / 24 * 2.1, 2.52 - Math.abs(Math.sin(i / 24 * Math.PI * 2)) * 0.13, z + s * 0.05)), c = new T.CatmullRomCurve3(pts);
      add(house, new T.TubeGeometry(c, 36, 0.045, 5), mat("#2f6447"), 0, 0, 0, false);
      c.getPoints(14).forEach((p, i) => ball(house, 0.028, mat(["#d6b25e", "#c23f4c", "#efe3cf"][i % 3]), p.x, p.y, p.z + s * 0.045, 6).castShadow = false);
    }
    function lantern(x, top, z) {
      cyl(house, 0.008, 0.008, 0.3, black, x, top - 0.15, z, 5).castShadow = false; box(house, 0.24, 0.02, 0.24, black, x, top - 0.31, z, false); box(house, 0.17, 0.24, 0.17, bright("#ffd38a", 1.9), x, top - 0.44, z, false);
      for (const a of [-1, 1]) for (const b of [-1, 1]) box(house, 0.018, 0.25, 0.018, black, x + a * 0.09, top - 0.44, z + b * 0.09, false);
      box(house, 0.22, 0.02, 0.22, black, x, top - 0.57, z, false);
    }

    // ---------- kitchen ----------
    function cook() {
      const teal = mat("#3f7473"), teal2 = mat("#4b8683"), top = mat("#b98550"), toe = mat("#2a2624"), cup = mat("#f4ead8");
      const at = (x, z, ry) => { const g = new T.Group(); house.add(g); g.position.set(x, 0, z); g.rotation.y = ry; return g; };
      const base = (x, z, ry, w, drawers) => {
        const g = at(x, z, ry);
        box(g, w, 0.1, 0.5, toe, 0, 0.05, -0.03); box(g, w, 0.76, 0.58, teal, 0, 0.48, 0);
        if (drawers) for (let i = 0; i < 3; i++) { box(g, w - 0.08, 0.2, 0.03, teal2, 0, 0.24 + i * 0.24, 0.295); box(g, 0.14, 0.02, 0.03, brass, 0, 0.24 + i * 0.24, 0.32); }
        else for (const s of [-1, 1]) { box(g, w / 2 - 0.06, 0.66, 0.03, teal2, s * w / 4, 0.48, 0.295); box(g, 0.02, 0.12, 0.03, brass, s * 0.05, 0.68, 0.32); }
      };
      const upper = (x0, x1, n) => { for (let i = 0; i < n; i++) { const w = (x1 - x0) / n, g = at(x0 + w * (i + 0.5), 10.03, Math.PI); box(g, w, 0.72, 0.32, teal, 0, 1.86, 0); for (const s of [-1, 1]) { box(g, w / 2 - 0.05, 0.64, 0.025, teal2, s * w / 4, 1.86, 0.165); box(g, 0.02, 0.1, 0.025, brass, s * 0.045, 1.62, 0.185); } } };
      // South run, with the stove in the middle of the view from the living room
      for (let i = 0; i < 3; i++) base(-4.38 + 0.753 * (i + 0.5), 9.9, Math.PI, 0.753, i === 2);
      for (let i = 0; i < 2; i++) base(-1.28 + 0.93 * (i + 0.5), 9.9, Math.PI, 0.93, i === 0);
      box(house, 2.9, 0.05, 0.66, top, -3.55, 0.885, 9.87); box(house, 1.88, 0.05, 0.66, top, -0.34, 0.885, 9.87);
      // West run, under the window
      for (let i = 0; i < 3; i++) base(-4.7, 9.58 - 0.86 * (i + 0.5), Math.PI / 2, 0.86, i === 2);
      box(house, 0.66, 0.05, 2.62, top, -4.67, 0.885, 8.27);
      upper(-4.95, -2.25, 3); upper(-1.15, 0.58, 2);
      // Tiles behind the counters
      const splash = canvasTex(256, 64, (g, w, h) => { g.fillStyle = "#cfc6b2"; g.fillRect(0, 0, w, h); for (let y = 0; y < 4; y++) for (let x = -1; x < 8; x++) { g.fillStyle = ["#f6f0e2", "#efe8d7", "#f9f4e9"][(x * 3 + y * 5 + 9) % 3]; g.fillRect(x * 32 + (y % 2) * 16 + 1, y * 16 + 1, 30, 14); } });
      splash.wrapS = T.RepeatWrapping; splash.repeat.x = 4;
      add(house, new T.PlaneGeometry(5.6, 0.62), new T.MeshLambertMaterial({ map: splash }), -2.2, 1.21, 10.18, false).rotation.y = Math.PI;

      // Stove and hood
      const st = at(-1.7, 9.87, Math.PI);
      box(st, 0.78, 0.88, 0.62, mat("#d9d5cc"), 0, 0.46, 0); box(st, 0.6, 0.34, 0.02, black, 0, 0.42, 0.315); box(st, 0.5, 0.22, 0.01, bright("#ff9a3c", 1.1), 0, 0.42, 0.327, false); box(st, 0.56, 0.025, 0.04, steel, 0, 0.66, 0.34);
      for (let i = 0; i < 5; i++) { const k = cyl(st, 0.025, 0.025, 0.03, black, -0.28 + i * 0.14, 0.79, 0.325, 8); k.rotation.x = Math.PI / 2; }
      box(st, 0.76, 0.02, 0.58, black, 0, 0.91, 0); for (const x of [-0.19, 0.19]) for (const z of [-0.14, 0.14]) cyl(st, 0.11, 0.11, 0.02, mat("#3a3a44"), x, 0.925, z, 12);
      const hood = add(st, new T.CylinderGeometry(0.2, 0.56, 0.34, 4, 1), mat("#d9d5cc"), 0, 1.83, -0.06); hood.rotation.y = Math.PI / 4; hood.scale.z = 0.86; box(st, 0.8, 0.07, 0.58, steel, 0, 1.65, -0.04); box(st, 0.28, 0.85, 0.24, mat("#d9d5cc"), 0, 2.38, -0.14);
      // A red kettle and a pot
      const red = mat("#c9303c"); cyl(st, 0.07, 0.11, 0.15, red, -0.19, 1.01, 0.14, 12); ball(st, 0.018, black, -0.19, 1.1, 0.14, 6); const sp = cyl(st, 0.014, 0.022, 0.12, red, -0.07, 1.04, 0.14, 6); sp.rotation.z = -0.9; const hd = add(st, new T.TorusGeometry(0.075, 0.01, 5, 12, Math.PI), black, -0.19, 1.08, 0.14); hd.scale.y = 1.1;
      cyl(st, 0.12, 0.12, 0.15, steel, 0.19, 1.01, -0.12, 14); cyl(st, 0.125, 0.125, 0.015, steel, 0.19, 1.09, -0.12, 14); ball(st, 0.018, black, 0.19, 1.11, -0.12, 6); for (const s of [-1, 1]) box(st, 0.05, 0.015, 0.03, black, 0.19 + s * 0.14, 1.05, -0.12);

      // Fridge with notes on it
      const fr = at(1.2, 9.84, Math.PI); box(fr, 0.88, 1.92, 0.68, mat("#dfe5e2"), 0, 0.97, 0); box(fr, 0.89, 0.02, 0.69, mat("#9fb0ac"), 0, 1.32, 0); for (const [y, h] of [[1.6, 0.34], [0.95, 0.5]]) box(fr, 0.03, h, 0.05, steel, 0.36, y, 0.36);
      for (const [x, y, w, h, k, r] of [[-0.15, 1.62, 0.16, 0.2, "#fff6d8", 0.06], [0.08, 1.52, 0.12, 0.12, "#f2b8c0", -0.1], [-0.2, 1.0, 0.2, 0.15, "#bfe0ef", -0.05]]) { box(fr, w, h, 0.004, mat(k), x, y, 0.343, false).rotation.z = r; ball(fr, 0.014, red, x, y + h / 2 - 0.02, 0.35, 6).castShadow = false; }
      box(fr, 0.34, 0.16, 0.3, mat("#a56b46"), -0.1, 2.01, 0);

      // Sink and tap under the window
      box(house, 0.44, 0.02, 0.66, steel, -4.66, 0.915, 8.3); box(house, 0.36, 0.01, 0.56, mat("#59626b"), -4.66, 0.928, 8.3, false);
      cyl(house, 0.014, 0.014, 0.26, brass, -4.88, 1.05, 8.3, 7); const tap = add(house, new T.TorusGeometry(0.075, 0.013, 6, 12, Math.PI), brass, -4.805, 1.18, 8.3); tap.castShadow = true;
      // On the counters
      for (const [x, k, h] of [[-2.55, "#c23f4c", 0.24], [-2.72, "#e0a03c", 0.2], [-2.87, "#3f8f7a", 0.16]]) { cyl(house, 0.062, 0.062, h, cup, x, 0.91 + h / 2, 10.02, 12); cyl(house, 0.066, 0.066, 0.03, mat(k), x, 0.925 + h, 10.02, 12); }
      cyl(house, 0.065, 0.055, 0.15, mat("#46647d"), -1.08, 0.985, 10.0, 10); for (let i = 0; i < 5; i++) { const s = cyl(house, 0.008, 0.008, 0.26, wood, -1.08 + (i - 2) * 0.022, 1.16, 10 + (i % 2) * 0.03, 5); s.rotation.z = (i - 2) * -0.1; if (i % 2) ball(house, 0.022, wood, -1.08 + (i - 2) * 0.035, 1.3, 10.03, 7); }
      box(house, 0.28, 0.18, 0.17, mat("#c9303c"), -0.3, 1.0, 9.98); for (const z of [-0.03, 0.03]) box(house, 0.2, 0.03, 0.02, black, -0.3, 1.085, 9.98 + z, false);   // toaster
      box(house, 0.3, 0.3, 0.02, wood, 0.25, 1.06, 10.1).rotation.x = 0.16;
      for (let i = 0; i < 4; i++) { cyl(house, 0.038, 0.032, 0.08, mat(["#c23f4c", "#3f8f7a", "#e0a03c", "#46647d"][i]), -4.86, 0.95, 9.3 + i * 0.11, 9); }
      cyl(house, 0.07, 0.055, 0.12, mat("#c9744a"), -4.84, 0.97, 7.35, 9); for (let i = 0; i < 6; i++) ball(house, 0.05, mat(i % 2 ? "#3c7a55" : "#4f9468"), -4.84 + Math.cos(i) * 0.05, 1.07 + (i % 3) * 0.03, 7.35 + Math.sin(i) * 0.05, 6);

      // Island with a gingerbread house
      const is = at(-1.7, 8.1, 0);
      box(is, 1.56, 0.1, 0.66, toe, 0, 0.05, 0); box(is, 1.6, 0.78, 0.7, white, 0, 0.49, 0); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) box(is, 0.46, 0.62, 0.02, mat("#e4d6bb"), -0.52 + i * 0.52, 0.49, s * 0.355);
      box(is, 1.76, 0.06, 0.86, wood, 0, 0.91, 0);
      const ginger = mat("#b5713a"), ice = mat("#fff8ee"), gh = new T.Group(); is.add(gh); gh.position.set(-0.42, 0.95, 0.02); gh.rotation.y = 0.35;
      cyl(gh, 0.25, 0.25, 0.02, cup, 0, 0, 0, 18); box(gh, 0.24, 0.17, 0.2, ginger, 0, 0.095, 0);
      const ga = add(gh, new T.ExtrudeGeometry(new T.Shape([new T.Vector2(-0.12, 0), new T.Vector2(0.12, 0), new T.Vector2(0, 0.12)]), { depth: 0.2, bevelEnabled: false }), ginger, 0, 0.18, -0.1); ga.castShadow = true;
      for (const s of [-1, 1]) { const r = box(gh, 0.19, 0.02, 0.25, ice, s * 0.068, 0.245, 0); r.rotation.z = -s * 0.785; for (let i = 0; i < 4; i++) ball(gh, 0.013, mat(["#d6404f", "#4fb893", "#e8b84a", "#4f9bb8"][i]), s * 0.075, 0.262, -0.09 + i * 0.06, 6); }
      box(gh, 0.06, 0.1, 0.01, mat("#7a4320"), 0, 0.06, 0.102, false); for (const s of [-1, 1]) box(gh, 0.045, 0.045, 0.01, bright("#ffd884", 1.3), s * 0.075, 0.11, 0.102, false);
      cyl(gh, 0, 0.035, 0.1, mat("#3c7a55"), 0.18, 0.06, 0.08, 7); cyl(gh, 0, 0.03, 0.08, mat("#3c7a55"), -0.18, 0.05, 0.09, 7);
      // Baking tray, bowl and rolling pin
      box(is, 0.44, 0.015, 0.3, steel, 0.46, 0.95, 0.1); for (let i = 0; i < 6; i++) cyl(is, 0.045, 0.045, 0.018, mat(i % 2 ? "#c4894e" : "#d39a5c"), 0.33 + (i % 3) * 0.13, 0.967, 0.03 + (i / 3 | 0) * 0.14, 9);
      cyl(is, 0.13, 0.07, 0.11, mat("#4f9bb8"), 0.1, 0.995, -0.2, 14); cyl(is, 0.115, 0.115, 0.01, cup, 0.1, 1.046, -0.2, 14);
      const pin = cyl(is, 0.027, 0.027, 0.26, top, 0.5, 0.967, -0.22, 9); pin.rotation.z = Math.PI / 2; for (const s of [-1, 1]) cyl(is, 0.011, 0.011, 0.07, dark, 0.5 + s * 0.16, 0.967, -0.22, 6).rotation.z = Math.PI / 2;
      for (const x of [-2.72, -0.68]) { cyl(house, 0.17, 0.17, 0.05, mat("#c23f4c"), x, 0.66, 8.1, 14); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.785, l = cyl(house, 0.014, 0.018, 0.65, wood, x + Math.cos(a) * 0.13, 0.32, 8.1 + Math.sin(a) * 0.13, 5); l.rotation.set(Math.sin(a) * 0.1, 0, -Math.cos(a) * 0.1); } }
      // Lamps over the island
      for (const x of [-2.15, -1.25]) { cyl(house, 0.008, 0.008, 0.62, black, x, 2.49, 8.1, 5).castShadow = false; cyl(house, 0.05, 0.17, 0.15, teal, x, 2.12, 8.1, 12).castShadow = false; ball(house, 0.055, bright("#ffdf9e", 2.4), x, 2.05, 8.1, 9).castShadow = false; }

      // Breakfast table
      const bt = at(0.98, 7.38, 0); cyl(bt, 0.46, 0.46, 0.045, wood, 0, 0.73, 0, 20); cyl(bt, 0.05, 0.07, 0.7, dark, 0, 0.36, 0, 8); cyl(bt, 0.24, 0.27, 0.04, dark, 0, 0.02, 0, 12);
      cyl(bt, 0.15, 0.1, 0.06, cup, 0, 0.785, 0, 14); for (const [x, y, z] of [[0.05, 0.83, 0.02], [-0.05, 0.83, 0.03], [0, 0.83, -0.06], [0, 0.89, 0]]) ball(bt, 0.045, mat("#ee8a2c"), x, y, z, 9);
      for (const s of [-1, 1]) { const c = new T.Group(); bt.add(c); c.position.z = s * 0.56; c.rotation.y = s > 0 ? Math.PI : 0; box(c, 0.36, 0.04, 0.34, mat("#c9a06a"), 0, 0.45, 0); for (const x of [-0.15, 0.15]) { box(c, 0.035, 0.44, 0.035, wood, x, 0.22, 0.14); box(c, 0.035, 0.92, 0.035, wood, x, 0.46, -0.15); } for (const y of [0.66, 0.84]) box(c, 0.3, 0.07, 0.02, wood, 0, y, -0.15); }
      // Plate rack by the door, clock and a picture-free calendar
      const hu = at(-3.62, 6.42, 0); box(hu, 1.2, 0.86, 0.4, wood, 0, 0.43, 0); for (const s of [-1, 1]) { box(hu, 0.54, 0.7, 0.02, mat("#7d5239"), s * 0.29, 0.43, 0.205); ball(hu, 0.02, brass, s * 0.06, 0.5, 0.225, 6); } box(hu, 1.26, 0.04, 0.44, dark, 0, 0.88, 0);
      box(hu, 1.2, 1.1, 0.03, dark, 0, 1.45, -0.18); for (const x of [-0.58, 0.58]) box(hu, 0.04, 1.1, 0.24, wood, x, 1.45, -0.07); for (const y of [1.3, 1.65, 2.0]) box(hu, 1.2, 0.03, 0.24, wood, 0, y, -0.07);
      for (let r = 0; r < 2; r++) for (let i = 0; i < 5; i++) { const p = cyl(hu, 0.11, 0.11, 0.015, mat(["#f4ead8", "#bcd7d3", "#f0c9a8"][(i + r) % 3]), -0.44 + i * 0.22, 1.435 + r * 0.35, -0.12, 16); p.rotation.x = Math.PI / 2 - 0.15; }
      const clock = new T.Group(); house.add(clock); clock.position.set(0.55, 2.1, 6.23); const rim = cyl(clock, 0.17, 0.17, 0.04, red, 0, 0, 0, 20); rim.rotation.x = Math.PI / 2; const dial = cyl(clock, 0.145, 0.145, 0.045, cup, 0, 0, 0.003, 20); dial.rotation.x = Math.PI / 2;
      box(clock, 0.012, 0.09, 0.006, black, 0, 0.035, 0.03, false); const mi = box(clock, 0.01, 0.12, 0.006, black, 0.045, 0.03, 0.03, false); mi.rotation.z = -1.0;

      // Window: frame, panes, short curtains
      const mid = (win.a + win.b) / 2, my = (win.y0 + win.y1) / 2, bar = (w, h, d, y, z) => { box(house, w, h, d, white, -5.1, y, z, false); solids.push([0.05, h, d, -5.1, y, z]); };
      for (const z of [win.a + 0.03, mid, win.b - 0.03]) bar(0.08, win.y1 - win.y0, 0.06, my, z); for (const y of [win.y0 + 0.03, my, win.y1 - 0.03]) bar(0.08, 0.05, win.b - win.a, y, mid);
      add(house, new T.PlaneGeometry(win.b - win.a, win.y1 - win.y0), new T.MeshBasicMaterial({ color: "#a9c8ff", transparent: true, opacity: 0.08, depthWrite: false, side: T.DoubleSide }), -5.1, my, mid, false).rotation.y = Math.PI / 2;
      casing("z", -4.98, win, 0.05, 0.09, true);
      cyl(house, 0.014, 0.014, 2.0, brass, -4.9, 2.3, mid, 6).rotation.x = Math.PI / 2; for (const s of [-1, 1]) for (let i = 0; i < 3; i++) cyl(house, 0.04, 0.055, 0.5, mat(i % 2 ? "#c23f4c" : "#d9596a"), -4.9, 2.04, mid + s * (0.86 - i * 0.085), 6).castShadow = false;
      for (let i = 0; i < 7; i++) cyl(house, 0.05, 0.065, 0.2, mat(i % 2 ? "#c23f4c" : "#d9596a"), -4.9, 2.19, mid - 0.55 + i * 0.183, 6).castShadow = false;

      const puff = [0, 1, 2].map(() => { const s = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: "#fff4e4", transparent: true, depthWrite: false })); house.add(s); return s; });
      return t => puff.forEach((s, i) => { const k = (t * 0.45 + i / 3) % 1; s.position.set(-1.63 - Math.sin(k * 5 + i) * 0.02, 1.1 + k * 0.34, 9.73); s.scale.setScalar(0.05 + k * 0.14); s.material.opacity = 0.28 * Math.sin(k * Math.PI); });
    }

    // ---------- outer doors. `D` is the way out: 1 is the red front door, -1 the plain back door ----------
    function entrance(D) {
      const main = D > 0, f = main ? -1 : 1,             // f: which way the leaf runs from its hinge. The front door hangs on the south side, clear of the bathroom
        skin = main ? mat("#b02833") : mat("#e3dcca"), inset = main ? mat("#8f1f2a") : mat("#cfc7b3"), leaf = new T.Group(), W = door.b - door.a - 0.02, H = door.y1 - 0.03, zc = (door.a + door.b) / 2;
      const pane = main ? [1.62, 1.98] : [1.02, 1.95], ph = pane[1] - pane[0], py = (pane[0] + pane[1]) / 2;
      house.add(leaf); leaf.position.set(D * 5.08, 0.01, main ? door.b - 0.01 : door.a + 0.01); leaf.userData.live = true;
      cover(0, W, 0, H, [{ a: 0.17, b: W - 0.17, y0: pane[0], y1: pane[1] }], (a, b, lo, hi) => box(leaf, 0.06, hi - lo, b - a, skin, 0, (lo + hi) / 2, f * (a + b) / 2));
      if (main) for (let i = 1; i < 3; i++) box(leaf, 0.05, ph, 0.03, skin, 0, py, f * (0.17 + (W - 0.34) * i / 3));
      add(leaf, new T.PlaneGeometry(W - 0.34, ph), new T.MeshBasicMaterial({ color: "#ffe2a8", transparent: true, opacity: main ? 0.28 : 0.12, depthWrite: false, side: T.DoubleSide }), 0, py, f * W / 2, false).rotation.y = Math.PI / 2;
      for (const s of [-1, 1]) {
        if (main) { for (const z of [0.3, W - 0.3]) box(leaf, 0.02, 0.56, 0.32, inset, s * 0.032, 0.48, f * z); box(leaf, 0.02, 0.56, W - 0.28, inset, s * 0.032, 1.2, f * W / 2); } else box(leaf, 0.02, 0.62, W - 0.34, inset, s * 0.032, 0.52, f * W / 2);
        box(leaf, 0.02, 0.2, 0.05, brass, s * 0.04, 1.0, f * (W - 0.08)); ball(leaf, 0.032, brass, s * 0.085, 1.02, f * (W - 0.08), 8);
      }
      if (main) { const ring = new T.Group(); leaf.add(ring); ring.position.set(D * 0.045, 1.2, f * W / 2); ring.rotation.y = D * Math.PI / 2; wreath(ring, 0, 0, 0.02, 0.22); }
      bake(leaf);
      casing("z", D * 4.98, door, 0.06); casing("z", D * 5.24, door, 0.1, main ? 0.14 : 0.1); box(house, 0.3, 0.03, door.b - door.a, dark, D * 5.1, 0, zc, false);
      // Lamp beside the door
      const ly = main ? 1.86 : 1.9, lz = zc - (main ? 0.9 : 0.78), lx = D * 5.36; box(house, 0.05, 0.1, 0.1, black, D * 5.28, ly + 0.09, lz, false); box(house, 0.11, 0.18, 0.11, bright("#ffcf85", 2), lx, ly, lz, false); box(house, 0.15, 0.025, 0.15, black, lx, ly + 0.105, lz, false); box(house, 0.13, 0.02, 0.13, black, lx, ly - 0.1, lz, false);
      if (!main) { box(house, 0.7, 0.12, 1.3, stone, -5.58, -0.065, zc, false); box(house, 0.4, 0.016, 0.7, mat("#7a5a3a"), -5.55, 0.003, zc, false); }

      let open = false, swing = 0;
      return {
        group: leaf, spot: new T.Vector3(D * 5.08, 1.1, zc),
        get open() { return open; }, get passable() { return open && swing > 0.6; }, get moving() { return swing !== (open ? 1 : 0); },
        toggle() { open = !open; },
        update(dt) { swing = Math.max(0, Math.min(1, swing + (open ? dt : -dt) / 1.0)); leaf.rotation.y = T.MathUtils.smootherstep(swing, 0, 1) * 1.53; },
      };
    }

    // ---------- doors inside. `e`: 1 hangs on the low end of its hole, -1 on the high end. `turn`: how far it swings ----------
    function inside(name, axis, at, h, e, turn, plain) {
      // A door that folds right back against the wall hangs on its face, or it would sink into it. `way`: the side it opens to
      const folds = Math.abs(turn) > 2, way = axis === "x" ? -e * Math.sign(turn) : e * Math.sign(turn), off = folds ? way * 0.15 : 0;
      const hang = new T.Group(), leaf = new T.Group(), W = h.b - h.a - 0.02, H = h.y1 - h.y0 - 0.02, mid = (h.a + h.b) / 2, pin = e > 0 ? h.a + 0.01 : h.b - 0.01;
      const skin = plain ? mat("#d9d4c8") : mat("#7d5239"), inset = plain ? mat("#c6c0b2") : wood, put = (w, hh, d, m, x, y, z) => box(leaf, w, hh, d, m, e * x, y, z);
      house.add(hang); hang.add(leaf); hang.userData.live = true; hang.position.set(axis === "x" ? pin : at + off, h.y0 + 0.01, axis === "x" ? at + off : pin); if (axis === "z") leaf.rotation.y = -Math.PI / 2;
      if (folds) leaf.position.set(axis === "x" ? 0 : -way * 0.045, 0, axis === "x" ? -way * 0.045 : 0);
      put(W, H, 0.05, skin, W / 2, H / 2, 0);
      for (const s of [-1, 1]) {
        if (plain) { put(W - 0.1, 0.22, 0.01, steel, W / 2, 0.16, s * 0.028); put(W - 0.3, 1.4, 0.015, inset, W / 2, 1.2, s * 0.028); } else for (const y of [0.58, 1.48]) put(W - 0.28, 0.68, 0.02, inset, W / 2, y, s * 0.03);
        put(0.02, 0.1, 0.05, brass, W - 0.08, 1.02, s * 0.04); ball(leaf, 0.034, brass, e * (W - 0.08), 1.02, s * 0.085, 8);
      }
      bake(leaf); casing(axis, at, h, 0.27, 0.1);
      const lining = (a, lo, hi, w) => axis === "x" ? box(house, w, hi - lo, 0.22, white, a, (lo + hi) / 2, at, false) : box(house, 0.22, hi - lo, w, white, at, (lo + hi) / 2, a, false);
      lining(h.a - 0.005, h.y0, h.y1, 0.02); lining(h.b + 0.005, h.y0, h.y1, 0.02); lining(mid, h.y1 - 0.01, h.y1 + 0.01, h.b - h.a); lining(mid, h.y0 - 0.01, h.y0 + 0.012, h.b - h.a);
      let open = false, swing = 0;
      return {
        name, axis, group: hang, spot: axis === "x" ? new T.Vector3(mid, 1.1, at) : new T.Vector3(at, 1.1, mid),
        gap: axis === "x" ? [h.a + 0.28, at - 0.55, h.b - 0.28, at + 0.55] : [at - 0.55, h.a + 0.28, at + 0.55, h.b - 0.28],
        get open() { return open; }, get passable() { return open && swing > 0.5; }, get moving() { return swing !== (open ? 1 : 0); },
        toggle() { open = !open; },
        update(dt) { swing = Math.max(0, Math.min(1, swing + (open ? dt : -dt) / (Math.abs(turn) > 2 ? 1.2 : 0.9))); hang.rotation.y = T.MathUtils.smootherstep(swing, 0, 1) * turn; },
      };
    }

    // Painted boards. `out` is the way the wall faces: -1 or 1 on the axis across it. `width(y)` narrows it for a gable.
    function boards(axis, at, out, from, to, n, start, holes, width) {
      const H = 0.2;
      for (let i = 0; i < n; i++) {
        const lo = start + i * H, cut = width ? width(lo) : null; if (cut !== null && cut < 0.05) break;
        const a0 = cut === null ? from : (from + to) / 2 - cut, b0 = cut === null ? to : (from + to) / 2 + cut, mid = lo + H / 2; let a = a0;
        const put = (a, b) => { const o = axis === "z" ? box(house, 0.035, H + 0.015, b - a, paint, at, mid, (a + b) / 2, false) : box(house, b - a, H + 0.015, 0.035, paint, (a + b) / 2, mid, at, false); if (axis === "z") o.rotation.z = out * 0.13; else o.rotation.x = out * -0.13; };
        for (const h of holes.filter(h => h.y0 < mid && h.y1 > mid).sort((p, q) => p.a - q.a)) { if (h.a > a) put(a, h.a); a = Math.max(a, h.b); }
        if (a < b0) put(a, b0);
      }
    }
    function grow(h, w = 0.14) { return { a: h.a - w, b: h.b + w, y0: h.y0 > 0 ? h.y0 - 0.05 : -2, y1: h.y1 + w }; }
    function shutters(D, h) { for (const e of [h.a - 0.36, h.b + 0.36]) { box(house, 0.05, h.y1 - h.y0 + 0.16, 0.4, mat("#2f5d50"), D * 5.27, (h.y0 + h.y1) / 2, e, false); for (let i = 0; i < 7; i++) box(house, 0.03, 0.09, 0.3, mat("#3a7061"), D * 5.3, h.y0 + 0.06 + i * 0.16, e, false); } }

    // ---------- outside walls: painted boards, white corners, stone base ----------
    function facade() {
      const y0 = 0.16, rows = 18, glass = { a: patio.z0, b: patio.z1, y0: 0, y1: patio.h };
      boards("z", -5.225, -1, -4.2, 16.4, rows, y0, [grow(glass), grow(door), grow(win), grow(bedWindow)]);
      const slope = y => (PITCH.ridge - 0.1 - y) / PITCH.k;
      for (const [z, s] of [[-4.225, -1], [16.425, 1]]) { boards("x", z, s, -5.2, 7.2, rows - 1, y0, s > 0 ? [grow(smallWindow), grow(ensuiteWindow)] : []); boards("x", z, s, -5.2, 7.2, 28, y0 + (rows - 1) * 0.2, s < 0 ? [grow(PLAN.atticWindow)] : [], y => Math.min(6.2, slope(y))); if (s > 0) attic("x", z + s * 0.04, PITCH.mid, 5.4); }
      // The attic window at the north end is a real one: you can see through it both ways
      { const w = PLAN.atticWindow, c = (w.a + w.b) / 2, y = (w.y0 + w.y1) / 2, wide = w.b - w.a, tall = w.y1 - w.y0; casing("x", -4.25, w, 0.14, 0.11, true); box(house, wide + 0.3, 0.05, 0.16, snow("#eef3ff"), c, w.y0 + 0.035, -4.29, false); box(house, 0.045, tall, 0.06, white, c, y, -4.18, false); box(house, wide, 0.045, 0.06, white, c, y, -4.18, false); }
      for (const z of [-4.24, 16.44]) { for (const x of [-5.24, 7.24]) box(house, 0.16, 3.55, 0.16, white, x, 1.75, z, false); box(house, 12.6, 0.98, 0.1, stone, 1, -0.32, z, false); }
      cover(-4.25, 16.45, -0.14, 0.17, [{ a: -4.2, b: 2.6, y0: -1, y1: 1 }, { a: 4.45, b: 5.75, y0: -1, y1: 1 }], (a, b, lo, hi) => box(house, 0.1, hi - lo, b - a, stone, -5.25, (lo + hi) / 2, (a + b) / 2, false));
      // Frosted window of the private bathroom, at the back
      { const w = ensuiteWindow, c = (w.a + w.b) / 2, y = (w.y0 + w.y1) / 2; casing("x", 16.44, w, 0.1, 0.1, true); box(house, w.b - w.a, w.y1 - w.y0, 0.03, bright("#e9dcb4", 1), c, y, 16.415, false); box(house, 0.035, w.y1 - w.y0, 0.05, white, c, y, 16.43, false); box(house, w.b - w.a, 0.035, 0.05, white, c, y, 16.43, false); }
      casing("z", -5.24, glass, 0.1, 0.13); casing("z", -5.24, win, 0.1, 0.11, true); shutters(-1, win); shutters(-1, bedWindow);
      // Snowy window boxes at the kitchen and the big bedroom
      for (const w of [win, bedWindow]) {
        const c = (w.a + w.b) / 2; box(house, 0.24, 0.17, 1.6, wood, -5.39, w.y0 - 0.17, c); box(house, 0.2, 0.06, 1.54, snow("#eef3ff"), -5.39, w.y0 - 0.07, c, false);
        for (let i = 0; i < 9; i++) { ball(house, 0.07, mat("#2f6447"), -5.4, w.y0 - 0.03, c - 0.68 + i * 0.17, 6); if (i % 2) ball(house, 0.025, mat("#d6404f"), -5.46, w.y0 + 0.01, c - 0.68 + i * 0.17, 6); }
      }
    }
    function facadeFront() {
      boards("z", 5.225, 1, -4.2, 16.4, 19, -0.04, [grow(door), grow(bathWindow), grow(tubWindow), grow(wingWindow), { a: GARAGE.z0, b: GARAGE.z1, y0: -2, y1: 2.35 }]);
      box(house, 0.1, 0.84, 12.9, stone, 5.24, -0.42, 2.2, false); box(house, 0.1, 0.84, 1, stone, 5.24, -0.42, 15.95, false); shutters(1, wingWindow);
      // Frosted bathroom windows
      for (const w of [bathWindow, tubWindow]) { const c = (w.a + w.b) / 2, y = (w.y0 + w.y1) / 2; casing("z", 5.24, w, 0.1, 0.1, true); box(house, 0.03, w.y1 - w.y0, w.b - w.a, bright("#e9dcb4", 1), 5.2, y, c, false); box(house, 0.05, w.y1 - w.y0, 0.035, white, 5.22, y, c, false); box(house, 0.05, 0.035, w.b - w.a, white, 5.22, y, c, false); }
      // The small gable over the front door
      boards("z", 5.3, 1, CROSS.z - CROSS.half, CROSS.z + CROSS.half, 12, 3.7, [], y => Math.min(CROSS.half, (CROSS.ridge - 0.08 - y) / CROSS.k)); attic("z", 5.36, CROSS.z, 4.52, 0.62);
    }

    // ---------- porches ----------
    // A railing between two points, at height y
    function rail(x0, z0, x1, z1, y = 0) {
      const len = Math.hypot(x1 - x0, z1 - z0), side = Math.abs(x1 - x0) > 0.01, n = Math.max(2, Math.round(len / 0.19)), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
      for (const h of [0.14, 0.86]) box(house, side ? len : 0.07, 0.05, side ? 0.07 : len, white, cx, y + h, cz); box(house, side ? len : 0.1, 0.05, side ? 0.1 : len, soft, cx, y + 0.905, cz, false);
      for (let i = 1; i < n; i++) box(house, 0.035, 0.7, 0.035, white, x0 + (x1 - x0) * i / n, y + 0.5, z0 + (z1 - z0) * i / n);
    }
    function post(x, z, top, y = 0) { box(house, 0.13, top - y, 0.13, white, x, (top + y) / 2, z); box(house, 0.2, 0.12, 0.2, white, x, y + 0.06, z); box(house, 0.2, 0.1, 0.2, white, x, top - 0.05, z); }
    // A lean-to roof against the house. D: which side. It falls from y at the wall.
    function leanTo(D, z0, z1, reach, y, fall) {
      const a = Math.atan(fall / reach), L = Math.hypot(fall, reach), zc = (z0 + z1) / 2, len = z1 - z0;
      const slab = (up, h, l, w, m, back = 0) => { const o = box(house, l, h, w, m, D * (5.22 + (reach - back) / 2 + Math.sin(a) * up), y - fall / 2 + back * fall / reach / 2 + Math.cos(a) * up, zc, false); o.rotation.z = -D * a; return o; };
      slab(-0.05, 0.03, L, len - 0.1, mat("#b48c5f")); slab(0, 0.07, L, len, tile); slab(0.1, 0.13, L - 0.14, len - 0.06, soft, 0.14);
      for (let i = 0; i <= Math.round(len / 0.75); i++) { const o = box(house, L, 0.1, 0.06, mat("#94704a"), D * (5.22 + reach / 2), y - fall / 2 - 0.11, z0 + 0.12 + i * (len - 0.24) / Math.round(len / 0.75), false); o.rotation.z = -D * a; }
      for (const z of [z0, z1]) { const o = box(house, L + 0.02, 0.17, 0.05, white, D * (5.22 + reach / 2), y - fall / 2 - 0.02, z, false); o.rotation.z = -D * a; }
      box(house, 0.05, 0.16, len + 0.05, white, D * (5.22 + reach), y - fall - 0.03, zc, false);
    }
    function planks(x0, x1, z0, z1, y) { const n = Math.round((x1 - x0) / 0.16), w = (x1 - x0) / n; for (let i = 0; i < n; i++) box(house, w - 0.008, 0.05, z1 - z0, i % 2 ? plank : plank2, x0 + w * (i + 0.5), y - 0.025, (z0 + z1) / 2, false); }
    function bulbs(x, z0, z1, y) { const n = Math.round((z1 - z0) / 0.34); for (let i = 0; i <= n; i++) ball(house, 0.03, bright("#ffd28a", 2), x, y - 0.1 - Math.abs(Math.sin(i * 0.62)) * 0.07, z0 + (z1 - z0) * i / n, 6).castShadow = false; }
    function pots(x, z) {
      cyl(house, 0.14, 0.11, 0.22, mat("#a8603f"), x, 0.11, z, 9); for (let i = 0; i < 3; i++) cyl(house, 0, 0.17 - i * 0.035, 0.28, mat("#2f6e4e"), x, 0.33 + i * 0.17, z, 8);
      for (let i = 0; i < 9; i++) ball(house, 0.014, bright("#ffd27a", 2.2), x + Math.cos(i * 2.4) * (0.15 - i * 0.012), 0.26 + i * 0.05, z + Math.sin(i * 2.4) * (0.15 - i * 0.012), 5).castShadow = false;
    }
    // A wooden garden chair with a blanket, facing +z before turning
    function chair(x, z, turn, blanket) {
      const g = new T.Group(); house.add(g); g.position.set(x, 0, z); g.rotation.y = turn; const w = mat("#a67c52");
      const seat = box(g, 0.56, 0.05, 0.54, w, 0, 0.36, 0.02); seat.rotation.x = 0.12; for (let i = 0; i < 4; i++) { const b = box(g, 0.12, 0.72, 0.035, w, -0.2 + i * 0.133, 0.68, -0.3); b.rotation.x = -0.3; }
      for (const s of [-1, 1]) { box(g, 0.1, 0.035, 0.62, w, s * 0.33, 0.57, 0.02); box(g, 0.05, 0.57, 0.07, w, s * 0.33, 0.285, 0.27); const l = box(g, 0.05, 0.45, 0.07, w, s * 0.3, 0.2, -0.25); l.rotation.x = -0.25; }
      const t = box(g, 0.34, 0.03, 0.5, mat(blanket), 0.06, 0.41, 0.06); t.rotation.x = 0.12; const u = box(g, 0.34, 0.5, 0.03, mat(blanket), 0.06, 0.66, -0.26); u.rotation.x = -0.3;
    }
    // The covered porch by the glass doors
    function backPorch() {
      const z0 = -4.1, z1 = 2.6, x1 = -7.05;
      box(house, 1.8, 0.12, z1 - z0, dark, -6.12, -0.11, (z0 + z1) / 2, false); planks(x1, -5.2, z0, z1, 0); box(house, 0.34, 0.09, 3, plank, -7.2, -0.075, -1.2, false);
      for (const z of [z0 + 0.1, -2.8, 0.4, z1 - 0.1]) post(-6.95, z, 2.5); box(house, 0.14, 0.16, z1 - z0, white, -6.95, 2.56, (z0 + z1) / 2, false);
      rail(-6.95, z0 + 0.1, -6.95, -2.8); rail(-6.95, 0.4, -6.95, z1 - 0.1); for (const z of [z0 + 0.1, z1 - 0.1]) { rail(-6.95, z, -5.25, z); box(house, 1.7, 0.12, 0.1, white, -6.1, 2.57, z, false); }
      leanTo(-1, z0 - 0.25, z1 + 0.25, 2.15, 3.06, 0.42); bulbs(-7.03, z0 + 0.2, z1 - 0.2, 2.6);
      chair(-6.42, 1.95, -Math.PI / 2 - 0.45, "#b3343f"); chair(-6.45, -3.4, -Math.PI / 2 + 0.45, "#3d6f63");
      // Firewood
      box(house, 0.4, 0.05, 0.9, dark, -5.5, 0.06, 2.0); for (let r = 0; r < 4; r++) for (let i = 0; i < 6 - (r % 2); i++) { const l = cyl(house, 0.068, 0.068, 0.36, mat(["#7a5236", "#8a6142", "#6b4630"][(i + r) % 3]), -5.5, 0.15 + r * 0.12, 1.64 + (r % 2) * 0.07 + i * 0.14, 7); l.rotation.z = Math.PI / 2; const e = cyl(house, 0.055, 0.055, 0.365, mat("#d2a878"), -5.5, 0.15 + r * 0.12, 1.64 + (r % 2) * 0.07 + i * 0.14, 7); e.rotation.z = Math.PI / 2; }
      // Hanging lantern, and one on the floor
      cyl(house, 0.008, 0.008, 0.2, black, -6.2, 2.62, -1.2, 5).castShadow = false; for (const [x, y, z] of [[-6.2, 2.4, -1.2], [-6.72, 0.16, 0.16]]) { box(house, 0.15, 0.2, 0.15, bright("#ffd08a", 1.9), x, y, z, false); box(house, 0.2, 0.025, 0.2, black, x, y + 0.11, z, false); box(house, 0.2, 0.025, 0.2, black, x, y - 0.11, z, false); for (const a of [-1, 1]) for (const b of [-1, 1]) box(house, 0.016, 0.22, 0.016, black, x + a * 0.08, y, z + b * 0.08, false); }
    }
    // The raised porch at the front door, with stairs on the garage side, on the left when you face the house
    function frontPorch() {
      const { x1, z0, z1 } = DECK, zc = (z0 + z1) / 2, sx = (STAIRS.x0 + STAIRS.x1) / 2, sw = STAIRS.x1 - STAIRS.x0;
      planks(5.2, x1, z0, z1, 0); box(house, x1 - 5.2, 0.13, z1 - z0, dark, (5.2 + x1) / 2, -0.115, zc, false);
      // Slatted skirt
      box(house, 0.03, 0.62, z1 - z0 - 0.1, mat("#2c231d"), x1 - 0.1, LOW / 2 - 0.08, zc, false); box(house, 2.3, 0.62, 0.03, mat("#2c231d"), 6.35, LOW / 2 - 0.08, z1 - 0.1, false); box(house, 2.3, 0.62, 0.03, mat("#2c231d"), 6.35, LOW / 2 - 0.08, z0 + 0.1, false);
      for (let i = 0; i < 28; i++) box(house, 0.03, 0.64, 0.1, plank2, x1 - 0.03, LOW / 2 - 0.08, z0 + 0.1 + i * 0.196, false); for (let i = 0; i < 12; i++) box(house, 0.1, 0.64, 0.03, plank2, 5.32 + i * 0.2, LOW / 2 - 0.08, z0 + 0.03, false); for (let i = 0; i < 4; i++) box(house, 0.1, 0.64, 0.03, plank2, 7.03 + i * 0.16, LOW / 2 - 0.08, z1 - 0.03, false);
      // Stairs down towards the garage
      for (let i = 0; i < 3; i++) { const top = LOW * (i + 1) / 4, z = z1 + 0.4 * (i + 0.5); box(house, sw, 0.05, 0.43, i % 2 ? plank : plank2, sx, top - 0.025, z); box(house, sw - 0.06, top - LOW, 0.34, mat("#5b4532"), sx, (top + LOW) / 2 - 0.05, z, false); box(house, sw - 0.5, 0.03, 0.1, soft, sx + 0.1, top + 0.012, z - 0.14, false); }
      const a = Math.atan(-LOW / 1.2), L = Math.hypot(LOW, 1.2);
      for (const x of [STAIRS.x0 - 0.04, STAIRS.x1 + 0.04]) {
        post(x, z1 + 1.15, LOW + 0.98, LOW); for (const h of [0.2, 0.86]) { const r = box(house, 0.06, 0.05, L, white, x, LOW / 2 + h, z1 + 0.58); r.rotation.x = a; } const sl = box(house, 0.08, 0.05, L, soft, x, LOW / 2 + 0.91, z1 + 0.58, false); sl.rotation.x = a;
        for (let i = 1; i < 6; i++) box(house, 0.035, 0.68, 0.035, white, x, LOW * i / 6 + 0.52, z1 + 1.2 * i / 6);
      }
      for (const z of [z0 + 0.08, 3.55, z1 - 0.08]) post(x1 - 0.1, z, 2.42); post(STAIRS.x1 + 0.05, z1 - 0.08, 1.0); box(house, 0.14, 0.16, z1 - z0, white, x1 - 0.1, 2.48, zc, false); for (const z of [z0 + 0.08, z1 - 0.08]) box(house, 2.3, 0.12, 0.1, white, 6.35, 2.49, z, false);
      rail(x1 - 0.1, z0 + 0.08, x1 - 0.1, 3.55); rail(x1 - 0.1, 3.55, x1 - 0.1, z1 - 0.08); rail(5.25, z0 + 0.08, x1 - 0.1, z0 + 0.08); rail(STAIRS.x1 + 0.05, z1 - 0.08, x1 - 0.1, z1 - 0.08);
      leanTo(1, z0 - 0.25, z1 + 0.25, 2.75, 3.02, 0.5); bulbs(x1 - 0.02, z0 + 0.2, z1 - 0.2, 2.52);
      pots(5.5, 4.26); pots(5.5, 5.98); box(house, 0.5, 0.015, 0.85, mat("#7a5a3a"), 5.7, 0.008, 5.1, false); box(house, 0.4, 0.016, 0.72, mat("#a07c50"), 5.7, 0.009, 5.1, false);
      // Bench under the window
      box(house, 0.42, 0.05, 1.3, plank, 5.55, 0.42, 2.0); for (const z of [1.45, 2.55]) box(house, 0.38, 0.4, 0.06, dark, 5.55, 0.2, z); box(house, 0.05, 0.3, 1.3, plank, 5.36, 0.68, 2.0); const c = box(house, 0.1, 0.32, 0.34, mat("#c23f4c"), 5.45, 0.6, 1.65); c.rotation.z = 0.25; const e = box(house, 0.1, 0.3, 0.32, mat("#e6b34d"), 5.45, 0.59, 2.32); e.rotation.z = 0.25;
      chair(6.85, 1.45, Math.PI / 2 - 0.35, "#46647d");
    }

    // ---------- garage ----------
    // Four sections that run up along the rails and lie down under the ceiling
    function overhead(x, gate, panes, gw, gh) {
      const all = new T.Group(), W = gate.b - gate.a, mid = (gate.a + gate.b) / 2, tall = gate.y1 - gate.y0, skin = mat("#cfc8b8"), BEND = 0.4, UP = tall + 0.3; house.add(all); all.userData.live = true;
      const rows = [0, 1, 2, 3].map(r => {
        const g = new T.Group(); all.add(g); g.userData.live = true;
        if (r < 3) { box(g, 0.06, gh, W, skin, 0, 0, mid, false); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) box(g, 0.03, gh - 0.1, gw - 0.14, white, s * 0.04, 0, gate.a + gw * (i + 0.5), false); }
        else {
          for (const s of [-1, 1]) box(g, 0.06, 0.05, W, skin, 0, s * (gh / 2 - 0.025), mid, false); for (let i = 0; i <= 4; i++) box(g, 0.06, gh - 0.1, i % 4 ? 0.14 : 0.07, skin, 0, 0, gate.a + gw * i + (i ? i === 4 ? -0.035 : 0 : 0.035), false);
          for (let i = 0; i < 4; i++) { const z = gate.a + gw * (i + 0.5); box(g, 0.05, gh - 0.1, 0.03, white, 0, 0, z, false); box(g, 0.05, 0.03, gw - 0.14, white, 0, 0, z, false); }
          add(g, new T.PlaneGeometry(W, gh), new T.MeshBasicMaterial({ color: "#ffd9a0", transparent: true, opacity: 0.16, depthWrite: false, side: T.DoubleSide }), 0, 0, mid, false).rotation.y = Math.PI / 2;
        }
        if (!r) for (const s of [-1, 1]) box(g, 0.06, 0.04, 0.24, black, s * 0.09, 0.1, mid, false);
        bake(g); solids.push([0.06, r < 3 ? gh : 0.1, W, x, gate.y0 + gh * (r + 0.5), mid]); return g;
      });
      const lay = k => rows.forEach((g, r) => { const s = gh * (r + 0.5) + k * UP, a = Math.min(Math.PI / 2, Math.max(0, (s - tall) / BEND)), rest = Math.max(0, s - tall - BEND * Math.PI / 2); g.position.set(x - BEND + BEND * Math.cos(a) - rest, s < tall ? gate.y0 + s : gate.y1 + BEND * Math.sin(a), 0); g.rotation.z = a; });
      let open = false, k = 0; lay(0);
      return {
        name: "garage door", axis: "z", range: 2.3, group: all, spot: new T.Vector3(x + E, 0.3, 10.75), gap: [x + E - 0.5, gate.a + 0.28, x + E + 0.5, gate.b - 0.28], bar: Object.assign([x + E - 0.05, gate.a, x + E + 0.05, gate.b], { kind: "garage" }), guard: null,
        get open() { return open; }, get passable() { return open && k > 0.82; }, get moving() { return k !== (open ? 1 : 0); }, toggle() { if (open && this.guard?.()) return false; open = !open; return true; },
        update(dt) { if (k === (open ? 1 : 0)) return; k = Math.max(0, Math.min(1, k + (open ? dt : -dt) / 1.9)); lay(k * k * (3 - 2 * k)); },
      };
    }
    function garage() {
      const { x1, z0, z1 } = GARAGE, zc = (z0 + z1) / 2, top = 2.36, k = 0.62, run = (z1 - z0) / 2 + 0.35, ridge = top + run * k, gate = { a: 9.7, b: 14.3, y0: LOW, y1: 1.5 }, plaster = mat("#cbc5b6"), pane = { a: 7.6, b: 8.7, y0: 0.35, y1: 1.25 };
      wall("x", z0 + 0.06, 5.2, x1, LOW, top, 0.12, plaster, [pane], true); wall("x", z1 - 0.06, 5.2, x1, LOW, top, 0.12, plaster, [], true); wall("z", x1 - 0.06, z0, z1, LOW, top, 0.12, plaster, [gate], true); wall("z", 5.215, z0, z1, LOW, top, 0.03, plaster, [inner.garage, inner.utility]);
      solids.push([x1 - 5.2, 0.1, z1 - z0, (5.2 + x1) / 2, top, zc]);
      boards("x", z0 - 0.025, -1, 5.2, x1, 15, LOW + 0.2, [grow(pane)]); boards("x", z1 + 0.025, 1, 5.2, x1, 15, LOW + 0.2, []); boards("z", x1 + 0.025, 1, z0, z1, 16, LOW + 0.2, [grow(gate)]); boards("z", x1 + 0.025, 1, z0, z1, 14, LOW + 3.4 - 0.2, [], y => Math.min((z1 - z0) / 2, (ridge - 0.08 - y) / k));
      for (const z of [z0 - 0.04, z1 + 0.04]) { box(house, 0.16, 3.1, 0.16, white, x1 + 0.03, LOW + 1.55, z, false); box(house, x1 - 5.2, 0.24, 0.08, stone, (5.2 + x1) / 2, LOW + 0.1, z, false); }
      // The big door, with a row of lit windows
      casing("z", x1 + 0.05, gate, 0.1, 0.16); const gw = (gate.b - gate.a) / 4, gh = (gate.y1 - gate.y0) / 4;
      const panes = Array.from({ length: 4 }, (_, i) => ({ a: gate.a + gw * i + 0.07, b: gate.a + gw * (i + 1) - 0.07, y0: gate.y1 - gh + 0.05, y1: gate.y1 - 0.05 }));
      doors.overhead = overhead(x1, gate, panes, gw, gh);
      // Lamps either side, and the window along the walkway
      for (const [x, z] of [[x1 + 0.16, gate.a - 0.52], [x1 + 0.16, gate.b + 0.52]]) { box(house, 0.13, 0.22, 0.13, bright("#ffcf85", 2), x, 1.05, z, false); box(house, 0.18, 0.03, 0.18, black, x, 1.175, z, false); box(house, 0.15, 0.03, 0.15, black, x, 0.93, z, false); }
      casing("x", z0 - 0.05, pane, 0.1, 0.1, true); add(house, new T.PlaneGeometry(1.1, 0.9), new T.MeshBasicMaterial({ color: "#ffd9a0", transparent: true, opacity: 0.14, depthWrite: false, side: T.DoubleSide }), 8.15, 0.8, z0 + 0.05, false); for (const [w, h] of [[0.035, 0.9], [1.1, 0.035]]) box(house, w, h, 0.06, white, 8.15, 0.8, z0 + 0.05, false);
      attic("z", x1 + 0.07, zc, 3.15, 0.75);
      // Roof
      const a = Math.atan(k), L = Math.hypot(run, run * k);
      const lay = (s, u0, u1, up, h, xa, xb, m) => { const u = (u0 + u1) / 2, o = box(house, xb - xa, h, L * (u1 - u0), m, (xa + xb) / 2, top + run * k * u + Math.cos(a) * up, zc + s * (run * (1 - u) + Math.sin(a) * up), false); o.rotation.x = s * a; };
      const front = x1 + 0.42, back = 5.3;
      for (const s of [-1, 1]) {
        lay(s, 0, 1, 0, 0.1, back, front, tile); for (let i = 0; i < 2; i++) lay(s, i * 0.05, 0.06 + i * 0.05, 0.06 + i * 0.012, 0.03, back, front + 0.01, i ? tile2 : tile);
        lay(s, 0.1, 1, 0.13, 0.16, back + 0.03, front - 0.03, soft); for (let i = 0; i < 11; i++) lay(s, 0.05 + speck(i + s * 9) * 0.045, 0.12, 0.115, 0.13, 5.6 + i * 0.58, 6.18 + i * 0.58, soft);
        lay(s, -0.01, 1.01, -0.02, 0.22, front, front + 0.06, white);
        for (let i = 0; i < 14; i++) {                   // runs on into the main roof, each strip only as far as the surface, so it stays out of the loft
          const u0 = 0.38 + i * 0.62 / 14, u1 = u0 + 0.62 / 14, from = PITCH.mid + PITCH.eave - E - (top + run * k * u1 - PITCH.low) / PITCH.k;
          if (from < back) { lay(s, u0, u1 + 0.004, 0, 0.1, from, back, tile); lay(s, u0, u1 + 0.004, 0.13, 0.16, from - 0.1, back + 0.03, soft); }
        }
        for (let i = 0; i < 12; i++) { const u = (i + 0.5) / 12; ball(house, 0.042, bright(["#ffc46b", "#ff6a5a", "#7fd0ff", "#7fe3a0"][i % 4], 2), front + 0.1, top - 0.08 + run * k * u, zc + s * run * (1 - u), 7).castShadow = false; }
      }
      box(house, front - 3.75, 0.13, 0.38, soft, (front + 3.7) / 2, ridge + 0.14, zc, false);
    }

    // A lit attic window
    function attic(axis, at, c, y, k = 1) {
      const g = new T.Group(); house.add(g); if (axis === "z") { g.position.set(at, y, c); g.rotation.y = -Math.PI / 2; } else { g.position.set(c, y, at); g.rotation.y = at < 0 ? Math.PI : 0; } g.scale.setScalar(k);
      box(g, 0.86, 0.86, 0.06, white, 0, 0, 0, false); box(g, 0.68, 0.68, 0.07, bright("#ffcf7a", 1.25), 0, 0, 0.003, false); for (const [w, h] of [[0.05, 0.7], [0.7, 0.05]]) box(g, w, h, 0.09, white, 0, 0, 0.003, false); box(g, 0.98, 0.07, 0.14, white, 0, -0.46, 0.03, false); box(g, 0.9, 0.05, 0.11, snow("#eef3ff"), 0, -0.4, 0.04, false);
    }

    // ---------- the roof ----------
    function roof() {
      const a = Math.atan(PITCH.k), L = Math.hypot(PITCH.eave, PITCH.eave * PITCH.k), z0 = -4.75, z1 = 16.95, len = z1 - z0, zc = (z0 + z1) / 2;
      // u: 0 at the eave, 1 at the ridge. `up` is the distance above the roof line.
      const lay = (s, u0, u1, up, h, zA, zB, m) => {
        const u = (u0 + u1) / 2, o = box(house, L * (u1 - u0), h, zB - zA, m, PITCH.mid + s * (PITCH.eave * (1 - u) + Math.sin(a) * up), PITCH.low + PITCH.eave * PITCH.k * u + Math.cos(a) * up, (zA + zB) / 2, false); o.rotation.z = -s * a; return o;
      };
      for (const s of [-1, 1]) {
        lay(s, 0, 1, 0, 0.1, z0, z1, tile); for (let i = 0; i < 3; i++) lay(s, 0.0 + i * 0.045, 0.06 + i * 0.045, 0.06 + 0.012 * i, 0.035, z0 - 0.01, z1 + 0.01, i % 2 ? tile2 : tile);
        lay(s, 0.1, 1.0, 0.13, 0.17, z0 + 0.03, z1 - 0.03, soft);
        for (let i = 0; i < 36; i++) { const w = len / 36, d = 0.02 + speck(i + s * 40) * 0.055; lay(s, 0.1 - d, 0.12, 0.115, 0.13, z0 + 0.03 + i * w * 0.996, z0 + 0.03 + (i + 1) * w * 0.996, soft); }   // the snow's ragged edge
        box(house, 0.06, 0.2, len, white, PITCH.mid + s * PITCH.eave, PITCH.low - 0.05, zc, false); box(house, PITCH.eave - 6.15, 0.05, len - 0.2, white, PITCH.mid + s * (PITCH.eave + 6.2) / 2, PITCH.low - 0.06, zc, false);   // fascia and soffit
        for (const z of [z0 - 0.03, z1 + 0.03]) lay(s, -0.01, 1.01, -0.02, 0.24, z - 0.035, z + 0.035, white);
      }
      box(house, 0.5, 0.16, len - 0.06, soft, PITCH.mid, PITCH.ridge + 0.14, zc, false);
      // Small gable over the door. Its back end disappears into the main roof.
      const ca = Math.atan(CROSS.k), run = CROSS.half + 0.34, CL = Math.hypot(run, run * CROSS.k), base = CROSS.ridge - run * CROSS.k;
      // Built in strips, each only as far back as the main roof, so nothing reaches into the loft
      for (const s of [-1, 1]) for (const [u0, up, h, x0, m] of [[0, 0, 0.09, E + 5.98, tile], [0.09, 0.12, 0.16, E + 5.95, soft], [-0.01, -0.02, 0.2, E + 6.03, white]]) for (let i = 0, n = m === white ? 1 : 9; i < n; i++) {
        const ua = u0 + (1 - u0) * i / n, ub = u0 + (1 - u0) * (i + 1) / n, u = (ua + ub) / 2, x1 = m === white ? x0 - 0.07 : PITCH.mid + PITCH.eave - (base + run * CROSS.k * ub - PITCH.low) / PITCH.k - (m === soft ? 0.1 : 0);
        const o = box(house, x0 - x1, h, CL * (ub - ua) + 0.004, m, (x0 + x1) / 2, base + run * CROSS.k * u + Math.cos(ca) * up, CROSS.z + s * (run * (1 - u) + Math.sin(ca) * up), false); o.rotation.x = s * ca;
      }
      box(house, 3.3, 0.13, 0.34, soft, E + 4.3, CROSS.ridge + 0.13, CROSS.z, false);
      // Icicles and lights along both eaves
      const icy = mat("#dcebff", { emissive: "#7fa4e6", emissiveIntensity: 0.5 }), cols = ["#ffc46b", "#ff6a5a", "#7fd0ff", "#7fe3a0"].map(c => bright(c, 2));
      for (const D of [-1, 1]) for (let i = 0; i < 64; i++) if (D < 0 || i > 20 && i < 37) { const h = 0.08 + speck(i + 7) * 0.2, c = cyl(house, 0.018, 0, h, icy, PITCH.mid + D * (PITCH.eave + 0.02), PITCH.low - 0.15 - h / 2, z0 + 0.3 + i * 0.33 + speck(i) * 0.12, 5); c.castShadow = false; }
      for (const D of [-1, 1]) for (let i = 0; i < 55; i++) if (D < 0 || i > 17 && i < 33) ball(house, 0.042, cols[i % 4], PITCH.mid + D * (PITCH.eave + 0.06), PITCH.low - 0.08 - Math.abs(Math.sin(i * 0.5)) * 0.08, z0 + 0.25 + i * 0.39, 7).castShadow = false;
      for (const s of [-1, 1]) for (let i = 0; i < 8; i++) { const k = (i + 0.5) / 8; ball(house, 0.038, cols[(i + 1) % 4], E + 6.08, CROSS.ridge - 0.1 - run * CROSS.k * k, CROSS.z + s * run * k, 7).castShadow = false; }
      // Chimney
      const brick = mat("#8a4a42"), brick2 = mat("#9c5a4e"), cx = -1.9, cz = -1.6;
      for (let i = -3; i < 12; i++) box(house, 0.8 - (i % 2) * 0.02, 0.2, 0.8 - (i % 2) * 0.02, i % 2 ? brick2 : brick, cx, 6.2 + i * 0.2, cz, false);
      box(house, 0.96, 0.23, 0.96, mat("#6f3a35"), cx, 8.595, cz, false); box(house, 0.92, 0.1, 0.92, soft, cx, 8.75, cz, false); cyl(house, 0.13, 0.16, 0.34, mat("#b5654c"), cx, 8.95, cz, 10).castShadow = false;
      const puffs = Array.from({ length: 7 }, () => { const s = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: "#a9b6d8", transparent: true, depthWrite: false })); house.add(s); return s; });
      return t => puffs.forEach((s, i) => { const k = (t * 0.07 + i / 7) % 1; s.position.set(cx + k * 1.5 + Math.sin(k * 6 + i) * 0.15, 9.15 + k * 3.2, cz + k * 0.8); s.scale.setScalar(0.35 + k * 1.7); s.material.opacity = 0.34 * Math.min(1, k * 6) * (1 - k); });
    }

    const garageSteps = { ...STEPS, low: LOW };
    const rooms = window.furnishRooms({ T, PLAN, GARAGE, LOW, STEPS: garageSteps, house: base, out, mat, add, box, cyl, ball, canvasTex, bake, snow, bright, wall, casing, solids, floor, rail, lantern, speck, white, wood, dark, brass, steel, black, plank });
    const film = window.buildLoft({ house: base, add, box, cyl, ball, mat, bright, canvasTex, glowTex, solids, speck, white, wood, dark, brass, steel, black, PITCH });

    const attic2 = window.buildAttic({ house: base, add, box, cyl, ball, mat, bright, canvasTex, bake, solids, speck, white, wood, dark, brass, PITCH });

    const land = window.buildLand({ house: base, mat, add, box, cyl, ball, canvasTex, bake, bright, speck, soft, wood, dark, black, white, plank, plank2 });

    // One invisible mesh that only the moon sees, so its light comes in through the glass and nowhere else.
    const shade = new T.Group(), ghost = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false }); ghost.userData.live = true;   // live: never shared with visible things
    for (const [w, h, d, x, y, z, turn = 0] of solids) { const o = new T.Mesh(new T.BoxGeometry(w, h, d), ghost); o.position.set(x, y, z); o.rotation.z = turn; o.castShadow = true; shade.add(o); }
    bake(shade); shade.userData.live = true; shade.traverse(o => { if (o.isMesh) { kit.moonOnly(o); o.raycast = () => {}; } }); scene.add(shade);

    return {
      // What stops the car: the outside of the house, both porches, the garage walls and the steps inside it
      walls: [[-5.25, -4.25, 7.25, 16.45], [7.2, 8.5, 13.65, 8.72], [7.2, 15.28, 13.65, 15.5], [13.5, 8.5, 13.68, 9.7], [13.5, 14.3, 13.68, 15.5], [7.2, 9.36, 9.5, 10.54], [7.2, 0.8, 9.6, 6.3], [7.45, 6.3, 8.95, 7.5], [-7.15, -4.15, -5.25, 2.65], [-5.95, 4.45, -5.25, 5.75]].map(o => Object.assign(o, { kind: "house" })),
      front: frontDoor, back: backDoor, doors, gates: land.gates, car: rooms.car, piano: rooms.piano, shakeTree: land.shake, road: land.road,
      obstacles: [                                       // x0, z0, x1, z1
        [-5, 4.2, -4, 4.64], [6, 5.56, 7, 6], [-3.86, 5.66, -2.98, 6], [0.15, 4.2, 1.3, 4.56], [2.3, 4.2, 2.8, 4.55], [5.24, 4.2, 5.52, 4.56],
        [-5, 6.98, -4.34, 10.2], [-5, 9.54, 1.8, 10.2], [-2.92, 7.68, -0.48, 8.52], [0.5, 6.6, 1.5, 8.14], [-4.25, 6.2, -3, 6.64],
        // back porch: railings, chairs, firewood
        [-7.02, -4.1, -6.88, -2.75], [-7.02, 0.35, -6.88, 2.6], [-7.02, -4.1, -5.2, -3.95], [-7.02, 2.45, -5.2, 2.6], [-6.8, 1.55, -6.05, 2.4], [-6.8, -3.8, -6.05, -3], [-5.72, 1.55, -5.2, 2.5],
        // front porch: railings, stairs, bench, chair, pots
        ...[[7.43, 0.8, 7.6, 6.3], [5.2, 0.8, 7.6, 0.95], [STAIRS.x1, 6.15, 7.6, 6.35], [STAIRS.x1 - 0.02, 6.3, STAIRS.x1 + 0.08, 7.52], [5.2, 6.25, STAIRS.x0 + 0.02, 7.52], [5.2, 1.3, 5.78, 2.7], [6.5, 1.05, 7.3, 1.85], [5.36, 4.12, 5.64, 4.4], [5.36, 5.84, 5.64, 6.12]].map(([a, b, c, d]) => [a + E, b, c + E, d]),
        ...window.ROOM_OBSTACLES, ...land.obstacles,
      ],
      burn: attic2.burn, attic: attic2.door,
      update(t, dt, eye) { attic2.show(!!eye && eye.y > 2.7 && (PLAN.inHouse(eye.x, eye.z) || PLAN.atAttic(eye.x, eye.z, eye.y)), eye ? eye.z : 0); attic2.door.update(dt); film(t, dt, !eye || eye.z > 6.1 && eye.x > -2 && (eye.y > 2.2 || eye.x > 2.9)); frontDoor.update(dt); backDoor.update(dt); for (const k in doors) doors[k].update(dt); steam(t); smoke(t); rooms.update(t); rooms.car.update(dt); land.update(t, dt, eye, rooms.car); },
    };
  };

  // Main roof: `mid` is where the ridge runs, `low` the height at the eave, `k` the steepness. And the little one over the front door.
  const PITCH = { mid: 1, eave: 6.85, low: 3.3, k: 0.68 }; PITCH.ridge = PITCH.low + PITCH.eave * PITCH.k;
  const CROSS = { z: 5.1, half: 1.6, k: 0.9, ridge: 5.42 };
})();
