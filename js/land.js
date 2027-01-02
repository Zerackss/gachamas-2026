/* Everything outdoors: one piece of ground, the fence with its gates, paths, road, forest, and who lives there. */
(function () {
  const T = THREE, LOW = -0.75;
  const WORLD = { x0: -40, x1: 52, z0: -36, z1: 42 };    // the ground really ends here
  const YARD = { x0: -14, x1: 18.2, z0: -9, z1: 21 };    // the fence
  const HOLE = { x0: -4, x1: -1, z0: 18, z1: 20 };       // a piece of ground that was forgotten
  const DRIVE = { z0: 7.2, z1: 15 }, SIDE = { x: 12.8, a: 16.5, b: 17.6 }, BACK = { x: YARD.x0, a: 4.5, b: 5.7 };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (v, a, b) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const ROAD = window.ROAD_PLAN, roadAt = ROAD.at;       // bends away at both ends of the map, and then goes on for ever, see road.js

  // The height of the ground, for the picture and for walking. Level with the back door, lower at the front, rising into the woods.
  function height(x, z) {
    const base = -0.08 + (LOW + 0.04) * ease(x, -1, 7), road = roadAt(z), out = Math.max(0, YARD.x0 - 1 - x, YARD.z0 - 1 - z, z - YARD.z1 - 1, x - road - 3.4);
    const wave = (Math.sin(x * 0.42 + 1.3) * Math.sin(z * 0.37) + 0.5 * Math.sin(x * 0.9 + z * 0.6)) * 0.16;
    if (ROAD.past(z) > 0) return ROAD.height(x, z, LOW + 0.04, Math.min(out * 0.11, 2.5), wave * ease(out, 0, 5));
    return base + (Math.min(out * 0.11, 2.5) + wave * ease(out, 0, 5)) * ease(Math.abs(x - road), 3.2, 9);
  }
  const inHole = (x, z, m = 0) => x > HOLE.x0 - m && x < HOLE.x1 + m && z > HOLE.z0 - m && z < HOLE.z1 + m;
  window.LAND_PLAN = {
    height, HOLE,
    // Where there is no ground. `m`: keep this far away from it
    empty: (x, z, m = 0) => z < WORLD.z0 || z > WORLD.z1 ? ROAD.empty(x, z, m) : (x < WORLD.x0 + m || x > WORLD.x1 - m || (z < WORLD.z0 + m || z > WORLD.z1 - m) && ROAD.empty(x, z, m) || inHole(x, z, m)),
  };

  window.buildLand = function (h) {
    const { house, mat, add, box, cyl, ball, canvasTex, bake, bright, speck, soft, wood, dark, black, white, plank, plank2 } = h;
    const snowy = (c, k = 0.5) => mat(c, { emissive: "#5871ad", emissiveIntensity: k }), drift = snowy("#dbe5ff"), obstacles = [], on = (x, z, up = 0) => height(x, z) + up;
    const solid = (x, z, r, kind = "stone", tree) => obstacles.push(Object.assign([x - r, z - r, x + r, z + r], { kind, tree }));   // kind: what it sounds like when the car hits it

    let shake, sway, lane, fir; const shaking = new Map();
    ground(); road(); paths(); fences(); const gates = { side: gate("side gate", SIDE, 1, true), rear: gate("back gate", BACK, -1, true) };
    street(); garden(); const homes = burrows(); forest(homes); const wild = animals(homes), trip = window.buildRoad({ ...h, snowy, lane, pine: fir, height });

    return {
      gates, obstacles, road: trip,
      shake: (i, k) => { if (i !== "road") shake(i, k); },
      update(t, dt, eye, car) { gates.side.update(dt); gates.rear.update(dt); sway(dt); if (eye) wild(t, dt, eye, car); },
    };

    function ground() {
      const pos = [], idx = [], nx = WORLD.x1 - WORLD.x0, nz = WORLD.z1 - WORLD.z0;
      for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = WORLD.x0 + i, z = WORLD.z0 + j; pos.push(x, height(x, z) - (Math.abs(x - roadAt(z)) < 2.4 ? 0.06 : 0), z); }
      for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { if (inHole(WORLD.x0 + i + 0.5, WORLD.z0 + j + 0.5)) continue; const a = j * (nx + 1) + i, b = a + nx + 1; if ((i + j) % 2) idx.push(a, b, a + 1, a + 1, b, b + 1); else idx.push(a, b, b + 1, a, b + 1, a + 1); }
      const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const o = add(house, g, snowy("#cfdcff", 0.52), 0, 0, 0, false); o.userData.live = true;
    }

    // A flat ribbon that follows the ground. at(k) gives its two edges as [x, z], and how far along it is
    function ribbon(tex, n, at, up) {
      const pos = [], uv = [], idx = []; for (let i = 0; i <= n; i++) { const [a, b, v] = at(i / n); pos.push(a[0], on(a[0], a[1], up), a[1], b[0], on(b[0], b[1], up), b[1]); uv.push(0, v, 1, v); if (i < n) { const q = i * 2; idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } }
      const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); tex.wrapS = tex.wrapT = T.RepeatWrapping;
      add(house, g, new T.MeshLambertMaterial({ map: tex, emissive: "#3c4f86", emissiveIntensity: 0.35, side: T.DoubleSide }), 0, 0, 0, false);
    }
    function worn(tracks, seed) {                        // packed snow with darker wheel tracks
      return canvasTex(128, 256, (g, w, hh) => {
        g.fillStyle = "#a9b4d2"; g.fillRect(0, 0, w, hh); for (const [x, s] of tracks) { g.fillStyle = "#6c7591"; g.fillRect((x - s / 2) * w, 0, s * w, hh); g.fillStyle = "#565e78"; g.fillRect((x - s / 4) * w, 0, s * w / 2, hh); }
        for (let i = 0; i < 150; i++) { g.fillStyle = speck(i + seed) > 0.5 ? "rgba(215,225,250,.5)" : "rgba(80,88,116,.3)"; g.fillRect(speck(i * 7 + seed) * w, speck(i * 3 + seed) * hh, 4 + speck(i) * 9, 3 + speck(i + 5) * 5); }
      });
    }
    function mound(x, z, r, wide = 1, deep = 1, tall = 0.5) { const b = ball(house, r, drift, x, on(x, z, -0.03), z, 6); b.scale.set(wide, tall, deep); b.castShadow = false; }

    function road() {
      const n = 90, z0 = WORLD.z0, len = WORLD.z1 - WORLD.z0;
      lane = worn([[0.17, 0.11], [0.37, 0.11], [0.63, 0.11], [0.83, 0.11]], 3);
      ribbon(lane, n, k => { const z = z0 + k * len, x = roadAt(z); return [[x - 2.3, z], [x + 2.3, z], z / 5]; }, 0.03);
      ribbon(worn([[0.3, 0.1], [0.6, 0.1]], 40), 8, k => { const x = 13.62 + k * (roadAt(11) - 2.1 - 13.62); return [[x, DRIVE.z1 - 0.3], [x, DRIVE.z0 + 0.25], x / 5]; }, 0.045);
      for (let z = z0 + 0.5; z < WORLD.z1; z += 1) for (const s of [-1, 1]) if (s > 0 || z < DRIVE.z0 - 0.4 || z > DRIVE.z1 + 0.4) mound(roadAt(z) + s * 2.62, z, 0.34 + speck(z * 3 + s) * 0.2, 0.95, 1.75, 0.6);
      for (let i = 0; i < 15; i++) for (const [z, o] of [[DRIVE.z0, 0], [DRIVE.z1, 30]]) { const x = 14.3 + i * 0.5; if (Math.abs(x - YARD.x1) > 0.5) mound(x, z, 0.22 + speck(i + o) * 0.13, 1.4); }
    }

    // ---------- paths: stones from the porch and the driveway, through the side gate, round to the back ----------
    function paths() {
      const stones = (pts, seed) => {
        const c = new T.CatmullRomCurve3(pts.map(([x, z]) => new T.Vector3(x, 0, z)), false, "catmullrom", 0.1), n = Math.round(c.getLength() / 0.58);
        for (let i = 0; i <= n; i++) { const p = c.getPointAt(i / n), t = c.getTangentAt(i / n), k = speck(i * 3 + seed), s = box(house, 0.46, 0.06, 0.78 + k * 0.16, mat(["#8c94a8", "#7f879c", "#979fb2"][i % 3]), p.x + (k - 0.5) * 0.06, on(p.x, p.z, 0.02), p.z + (speck(i + seed) - 0.5) * 0.08, false); s.rotation.y = -Math.atan2(t.z, t.x) + (k - 0.5) * 0.12; }
      };
      stones([[7.7, 7.98], [13.5, 7.98]], 1); stones([[15, 14.9], [14.6, 16.4], [12.8, 17.05], [6, 17.1], [-5.6, 17.1]], 20); stones([[-6.2, 16.2], [-6.7, 11], [-6.6, 5.1]], 60); stones([[-7.2, 5.1], [-13.6, 5.1]], 90); stones([[-7.9, 4.3], [-8.0, 1.6], [-7.7, -0.0]], 120);
      // Little lamps beside them
      for (const [x, z] of [[9.4, 7.36], [10.55, 7.36], [11.7, 7.36], [12.85, 7.36], [14.05, 17.3], [9.6, 17.75], [6, 17.75], [2.4, 17.75], [-5.5, 15.2], [-5.9, 11.8], [-5.9, 8.6], [-9.2, 5.75], [-11.4, 5.75]]) { const y = on(x, z); box(house, 0.05, 0.34, 0.05, black, x, y + 0.17, z, false); box(house, 0.09, 0.1, 0.09, bright("#ffdc9a", 1.9), x, y + 0.39, z, false); box(house, 0.13, 0.03, 0.13, black, x, y + 0.455, z, false); }
      // A trodden trail from the back gate into the woods
      const trail = canvasTex(64, 128, (g, w, hh) => { g.fillStyle = "#b9c5e6"; g.fillRect(0, 0, w, hh); for (let i = 0; i < 12; i++) { g.fillStyle = "#98a5cc"; g.beginPath(); g.ellipse(w * (i % 2 ? 0.66 : 0.36), (i + 0.5) * hh / 12, 7, 5, 0, 0, 7); g.fill(); } });
      for (const pts of [[[-14.1, 5.1], [-17, 4.6], [-19.5, 7], [-20.2, 11], [-23, 14]], [[-16.6, 4.7], [-17.4, 0.5], [-18.4, -4.5], [-17, -9.5], [-10, -13.5], [-1, -14.2]]]) { const c = new T.CatmullRomCurve3(pts.map(([x, z]) => new T.Vector3(x, 0, z))), L = c.getLength(); ribbon(trail, Math.round(L / 0.8), k => { const p = c.getPointAt(k), t = c.getTangentAt(k); return [[p.x + t.z * 0.42, p.z - t.x * 0.42], [p.x - t.z * 0.42, p.z + t.x * 0.42], k * L / 2.4]; }, 0.05); }
    }

    // ---------- the fence: the same all the way round ----------
    function fences() {
      const tone = [mat("#9a7350"), mat("#8d6847"), mat("#a37c58")], post = mat("#6f4f37");
      const run = (x0, z0, x1, z1) => {
        const len = Math.hypot(x1 - x0, z1 - z0), side = Math.abs(x1 - x0) > 0.01, n = Math.round(len / 0.21), bays = Math.max(1, Math.round(len / 2.1)), at = k => [x0 + (x1 - x0) * k, z0 + (z1 - z0) * k];
        for (let i = 0; i < n; i++) { const [x, z] = at((i + 0.5) / n), hh = 0.98 + (i % 2) * 0.05; box(house, side ? 0.13 : 0.03, hh, side ? 0.03 : 0.13, tone[(i * 7) % 3], x, on(x, z, hh / 2 + 0.06), z); }
        for (let i = 0; i <= bays; i++) { const [x, z] = at(i / bays); box(house, 0.13, 1.3, 0.13, post, x, on(x, z, 0.6), z); const c = box(house, 0.2, 0.08, 0.2, soft, x, on(x, z, 1.28), z, false); c.scale.y = 1 + speck(i + x) * 0.5; if (i < bays) { const [u, v] = at((i + 1) / bays), ya = on(x, z), yb = on(u, v), L = Math.hypot(len / bays, yb - ya), a = Math.atan2(yb - ya, len / bays); for (const r of [0.34, 0.84]) { const o = box(house, side ? L : 0.05, 0.08, side ? 0.05 : L, post, (x + u) / 2 + (side ? 0 : 0.035), (ya + yb) / 2 + r, (z + v) / 2 + (side ? 0.035 : 0), false); if (side) o.rotation.z = a * Math.sign(x1 - x0); else o.rotation.x = -a * Math.sign(z1 - z0); } } }
        obstacles.push(Object.assign([Math.min(x0, x1) - 0.06, Math.min(z0, z1) - 0.06, Math.max(x0, x1) + 0.06, Math.max(z0, z1) + 0.06], { kind: "fence" }));
      };
      const { x0, x1, z0, z1 } = YARD;
      run(x0, z0, x1, z0); run(x0, z1, x1, z1); run(x0, z0, x0, BACK.a); run(x0, BACK.b, x0, z1); run(x1, z0, x1, DRIVE.z0); run(x1, DRIVE.z1, x1, z1);   // all round, open at the driveway
      run(SIDE.x, 15.48, SIDE.x, SIDE.a); run(SIDE.x, SIDE.b, SIDE.x, z1); run(7.1, z0, 7.1, -4.3);   // front garden from back garden
      // Stone pillars with lanterns where the drive comes in
      for (const z of [DRIVE.z0, DRIVE.z1]) { const y = on(x1, z), s = mat("#8d8f98"), s2 = mat("#7d808b"); for (let i = 0; i < 5; i++) box(house, 0.5 - (i % 2) * 0.03, 0.27, 0.5 - (i % 2) * 0.03, i % 2 ? s2 : s, x1, y + 0.13 + i * 0.27, z); box(house, 0.62, 0.1, 0.62, s, x1, y + 1.4, z); box(house, 0.56, 0.08, 0.56, soft, x1, y + 1.48, z, false); box(house, 0.17, 0.24, 0.17, bright("#ffd08a", 1.9), x1, y + 1.64, z, false); box(house, 0.24, 0.05, 0.24, black, x1, y + 1.78, z, false); box(house, 0.22, 0.06, 0.22, soft, x1, y + 1.83, z, false); solid(x1, z, 0.27); }
    }
    // A gate in a fence that runs along z. `way`: the side it opens to. With an arch and lights over it
    function gate(name, { x, a, b }, way, arch) {
      const g = new T.Group(), W = b - a - 0.16, y = on(x, (a + b) / 2), mid = (a + b) / 2, post = mat("#6f4f37"), tone = [mat("#b08560"), mat("#a27852")]; house.add(g); g.position.set(x, y, b - 0.08); g.userData.live = true;
      for (let i = 0; i < 6; i++) { const t = (i + 0.5) / 6; box(g, 0.035, 0.92 + Math.sin(t * Math.PI) * 0.16, W / 6 - 0.03, tone[i % 2], 0, 0.56 + Math.sin(t * Math.PI) * 0.08, -W * t); } for (const r of [0.3, 0.82]) box(g, 0.05, 0.09, W, post, 0.03, r, -W / 2); const br = box(g, 0.045, 0.08, Math.hypot(W, 0.5), post, 0.03, 0.56, -W / 2); br.rotation.x = Math.atan2(0.5, W); box(g, 0.1, 0.05, 0.14, black, 0, 0.86, -W + 0.09); bake(g);
      if (arch) {
        for (const z of [a, b]) for (const k of [-0.22, 0.22]) box(house, 0.09, 2.3, 0.09, white, x + k, y + 1.15, z); for (const z of [a, b]) for (let i = 0; i < 5; i++) box(house, 0.44, 0.035, 0.04, white, x, y + 0.5 + i * 0.4, z); for (let i = 0; i < 6; i++) box(house, 0.05, 0.07, b - a + 0.44, white, x - 0.25 + i * 0.1, y + 2.34, mid); for (const k of [-0.27, 0.27]) box(house, 0.05, 0.12, b - a + 0.6, white, x + k, y + 2.28, mid); box(house, 0.5, 0.07, b - a + 0.36, soft, x, y + 2.41, mid, false);
        for (let i = 0; i < 9; i++) { ball(house, 0.03, bright(["#ffd27a", "#ff8a7a", "#8fd8ff", "#9ff0b4"][i % 4], 2), x - way * 0.3, y + 2.2 - Math.abs(Math.sin(i * 0.8)) * 0.06, a - 0.1 + i * (b - a + 0.2) / 8, 6).castShadow = false; if (i % 2) ball(house, 0.08, mat("#2f6447"), x - way * 0.24, y + 2.28, a + i * (b - a) / 8, 6).castShadow = false; }
        for (const z of [a, b]) obstacles.push(Object.assign([x - 0.27, z - 0.05, x + 0.27, z + 0.05], { kind: "fence" }));
      }
      let open = false, swing = 0;
      return {
        name, axis: "z", range: 1.9, group: g, spot: new T.Vector3(x, y + 0.8, mid), gap: [0, 0, 0, 0], bar: Object.assign([x - 0.05, a, x + 0.05, b], { kind: "fence" }),
        get open() { return open; }, get passable() { return open && swing > 0.5; }, get moving() { return swing !== (open ? 1 : 0); }, toggle() { open = !open; },
        update(dt) { swing = clamp(swing + (open ? dt : -dt), 0, 1); g.rotation.y = -way * ease(swing, 0, 1) * 1.5; },
      };
    }

    function street() {
      const lx = 20.5, lz = 5.4, y = on(lx, lz); cyl(house, 0.05, 0.08, 3.6, black, lx, y + 1.8, lz, 8); box(house, 0.8, 0.06, 0.06, black, lx + 0.35, y + 3.58, lz, false); box(house, 0.22, 0.26, 0.22, bright("#ffdca0", 2.2), lx + 0.68, y + 3.36, lz, false); box(house, 0.32, 0.06, 0.32, black, lx + 0.68, y + 3.52, lz, false); box(house, 0.3, 0.07, 0.3, soft, lx + 0.68, y + 3.58, lz, false); cyl(house, 0.15, 0.2, 0.2, black, lx, y + 0.1, lz, 8); solid(lx, lz, 0.18, "metal");
      const mx = 19.5, mz = 15.7, my = on(mx, mz); box(house, 0.1, 1.05, 0.1, wood, mx, my + 0.5, mz); box(house, 0.5, 0.26, 0.26, mat("#b02833"), mx + 0.1, my + 1.13, mz); box(house, 0.52, 0.06, 0.28, soft, mx + 0.1, my + 1.28, mz, false); box(house, 0.02, 0.16, 0.05, mat("#f0c050"), mx, my + 1.3, mz + 0.15, false); solid(mx, mz, 0.2, "mailbox");
    }

    // ---------- planting round the house ----------
    function garden() {
      const shrub = (x, z, r, lit) => { const y = on(x, z); for (let i = 0; i < 3; i++) { const b = ball(house, r * (0.8 + speck(i + x) * 0.3), mat(i % 2 ? "#2f6447" : "#37704f"), x + (i - 1) * r * 0.75, y + r * 0.55, z + (speck(i + z) - 0.5) * r * 0.5, 7); b.scale.y = 0.85; const s = ball(house, r * 0.72, soft, x + (i - 1) * r * 0.75, y + r * 1.02, z + (speck(i + z) - 0.5) * r * 0.5, 7); s.scale.y = 0.45; s.castShadow = false; } if (lit) for (let i = 0; i < 9; i++) ball(house, 0.022, bright("#ffd27a", 2), x + (speck(i) - 0.5) * r * 2.6, y + r * (0.5 + speck(i + 20) * 0.5), z + (i % 2 ? 1 : -1) * r * 0.82, 5).castShadow = false; obstacles.push(Object.assign([x - r * 1.5, z - r * 0.9, x + r * 1.5, z + r * 0.9], { kind: "bush" })); };
      for (const x of [-3.6, -0.6, 2.4, 5.2]) shrub(x, -4.95, 0.42); for (const [x, z] of [[8.1, -1.6], [8.1, -3.4]]) shrub(x, z, 0.4, true); for (const x of [8.8, 11]) shrub(x, 16.15, 0.36); for (const [x, z] of [[-5.95, 7.0], [-5.95, 13.4]]) { const r = 0.3; shrub(x, z, r, true); }
      // A bird table and a snowed-in bench at the back
      const bx = -10.6, bz = 9.4, by = on(bx, bz); cyl(house, 0.045, 0.06, 1.2, wood, bx, by + 0.6, bz, 7); box(house, 0.5, 0.05, 0.4, plank, bx, by + 1.2, bz); for (const k of [-1, 1]) { box(house, 0.03, 0.34, 0.03, wood, bx + k * 0.2, by + 1.38, bz); const r = box(house, 0.36, 0.03, 0.5, plank2, bx + k * 0.14, by + 1.63, bz); r.rotation.z = -k * 0.6; const s = box(house, 0.34, 0.06, 0.48, soft, bx + k * 0.15, by + 1.67, bz, false); s.rotation.z = -k * 0.6; } for (let i = 0; i < 8; i++) ball(house, 0.014, mat(i % 2 ? "#d9a64a" : "#7a4a2c"), bx - 0.15 + speck(i) * 0.3, by + 1.235, bz - 0.1 + speck(i + 7) * 0.2, 5); solid(bx, bz, 0.22);
      const s = new T.Group(); house.add(s); s.position.set(-12.7, on(-12.7, 8.6), 8.6); s.rotation.y = Math.PI / 2; for (const x of [-0.6, 0.6]) { box(s, 0.07, 0.42, 0.4, dark, x, 0.21, 0); box(s, 0.07, 0.5, 0.06, dark, x, 0.66, -0.2); } for (let i = 0; i < 3; i++) box(s, 1.4, 0.04, 0.12, plank, 0, 0.44, -0.13 + i * 0.13); for (let i = 0; i < 2; i++) box(s, 1.4, 0.12, 0.035, plank, 0, 0.66 + i * 0.17, -0.19); box(s, 1.36, 0.07, 0.38, soft, 0, 0.49, 0, false); obstacles.push([-13, 7.9, -12.4, 9.3]);
    }

    // ---------- the forest ----------
    function burrows() { return { hare: [-19.6, 2.4], squirrel: [-21.9, 11.9], owl: [-19.9, -6.6], fawn: [-4.6, -16.6], hedgehog: [3.4, 25.4], bunny: [31.5, 4.6] }; }
    function forest(homes) {
      const one = new T.Group(), pine = ["#1f4a3c", "#245545", "#2a604e", "#306b57"]; cyl(one, 0.09, 0.13, 0.5, mat("#4a3528"), 0, 0.2, 0, 5);
      for (let i = 0; i < 4; i++) { const r = 0.82 - i * 0.18, y = 0.35 + i * 0.52, hh = 0.95 - i * 0.07; const t = cyl(one, 0, r, hh, mat(pine[i]), 0, y + hh / 2, 0, 7); t.rotation.y = i * 0.6; const c = add(one, new T.ConeGeometry(r * 0.66, hh * 0.62, 7, 1, true), mat("#e6eeff"), 0, y + hh * 0.71, 0, false); c.rotation.y = i * 0.6 + 0.2; c.scale.set(1.06, 1, 1.06); }
      one.traverse(o => { o.castShadow = o.receiveShadow = false; }); bake(one);
      const spots = [], near = Object.values(homes), step = 2.75;
      const plant = (x, z, s) => { solid(x, z, 0.16 + s * 0.06, "tree", spots.length); spots.push([x, z, s]); };
      for (let i = 0; WORLD.x0 + 1 + i * step < WORLD.x1 - 1; i++) for (let j = 0; WORLD.z0 + 1 + j * step < WORLD.z1 - 1; j++) {
        const n = i * 41 + j, x = WORLD.x0 + 1.2 + i * step + (speck(n) - 0.5) * 1.9, z = WORLD.z0 + 1.2 + j * step + (speck(n + 777) - 0.5) * 1.9;
        if (x > YARD.x0 - 1.5 && x < YARD.x1 + 0.6 && z > YARD.z0 - 1.5 && z < YARD.z1 + 1.5 || Math.abs(x - roadAt(z)) < 3.9 || x > YARD.x1 && x < roadAt(z) && z > YARD.z0 && z < YARD.z1 + 1) continue;
        if (near.some(([a, b]) => Math.hypot(a - x, b - z) < 2) || onTrail(x, z)) continue;
        plant(x, z, 1.3 + speck(n + 333) * 1.05);
      }
      for (const [x, z, s] of [[11.4, -6.6, 1.5], [15.6, -6.7, 1.9], [15.9, 2.1, 0.9], [-12.3, -7.2, 1.6], [-12.1, 13.2, 1.4], [-8.4, 19.3, 1.15], [-11.9, 18.9, 1.7], [1.6, -7.6, 1.1], [16.3, 19.2, 1.3]]) plant(x, z, s);
      const wood1 = new T.InstancedMesh(one.children[0].geometry, new T.MeshLambertMaterial({ vertexColors: true, flatShading: true, emissive: "#22386e", emissiveIntensity: 0.4 }), spots.length), m = new T.Matrix4(), q = new T.Quaternion(), up = new T.Vector3(0, 1, 0), tint = new T.Color();
      const lean = new T.Quaternion(), side = new T.Vector3(), stand = (i, a = 0) => { const [x, z, s] = spots[i]; side.set(Math.cos(i), 0, Math.sin(i)); m.compose(new T.Vector3(x, on(x, z, -0.06), z), lean.setFromAxisAngle(side, a).multiply(q.setFromAxisAngle(up, speck(i) * 6.28)), new T.Vector3(s, s * (0.95 + speck(i + 70) * 0.35), s)); wood1.setMatrixAt(i, m); };
      spots.forEach((_, i) => { stand(i); wood1.setColorAt(i, tint.setScalar(0.75 + speck(i + 11) * 0.35)); });
      shake = (i, k) => shaking.set(i, { t: 0, k }); sway = dt => { if (!shaking.size) return; for (const [i, o] of shaking) { o.t += dt; const over = o.t > 2.2; stand(i, over ? 0 : Math.sin(o.t * 15) * Math.exp(-o.t * 2.2) * 0.2 * (0.3 + o.k)); if (over) shaking.delete(i); } wood1.instanceMatrix.needsUpdate = true; };
      fir = wood1; wood1.raycast = () => {}; wood1.userData.live = true; wood1.frustumCulled = false; house.add(wood1);
      // Rocks, logs and stumps on the forest floor
      for (let i = 0; i < 46; i++) { const x = WORLD.x0 + 3 + speck(i + 500) * 84, z = WORLD.z0 + 3 + speck(i + 600) * 72, r = 0.18 + speck(i) * 0.3; if (x > YARD.x0 - 1 && x < YARD.x1 + 1 && z > YARD.z0 - 1 && z < YARD.z1 + 1 || Math.abs(x - roadAt(z)) < 3.6 || onTrail(x, z) || x > YARD.x1 && x < roadAt(z) && z > DRIVE.z0 - 1 && z < DRIVE.z1 + 1) continue; const b = ball(house, r, mat(i % 2 ? "#6d7388" : "#7b8196"), x, on(x, z, r * 0.3), z, 5); b.scale.set(1.2, 0.8, 1); b.castShadow = false; const c = ball(house, r * 0.86, drift, x, on(x, z, r * 0.72), z, 6); c.scale.set(1.15, 0.5, 0.95); c.castShadow = false; if (r > 0.3) solid(x, z, r * 0.7); }
    }
    function onTrail(x, z) { return [[-15.5, 4.9], [-17, 4.6], [-18.4, 5.7], [-19.5, 7], [-20, 9], [-20.4, 11.2], [-21.6, 12.8], [-23, 14], [-17, 2.6], [-17.4, 0.5], [-17.9, -2], [-18.4, -4.5], [-18, -7.2], [-17, -9.5], [-14, -11.8], [-10, -13.5], [-7, -14], [-4, -14.2], [-1, -14.2]].some(([a, b]) => Math.hypot(a - x, b - z) < 1.5); }

    // ---------- shy neighbours. They notice you when you come close ----------
    function animals(homes) {
      const list = [], ink = mat("#231b22"), shine = new T.MeshBasicMaterial({ color: "#fff" }), pink = mat("#e79aa0"), bark = mat("#5b4334"), bark2 = mat("#6d5140");
      // Makes an animal at a spot. It gets a body, and a head that can turn to you
      const make = (x, z, turn, size, neck, build, move) => { const g = new T.Group(), head = new T.Group(); house.add(g); g.position.set(x, on(x, z), z); g.rotation.y = turn; g.scale.setScalar(size); g.userData.live = true; g.add(head); head.position.set(...neck); const parts = build(g, head) || {};
        // Joined into a few pieces: body, head, and what moves by itself. No cast shadows, those are only redrawn now and then
        const loose = Object.values(parts).flat(); for (const o of [head, ...loose]) o.userData.live = true; for (const o of [g, head, ...loose.filter(o => !o.isMesh)]) bake(o); g.traverse(o => { o.castShadow = false; });
        list.push({ g, head, x, z, turn, parts, move, look: 0, calm: 1, seed: speck(x + z) * 9 }); return g; };
      const blob = (p, m, x, y, z, r, sx = 1, sy = 1, sz = 1) => { const b = ball(p, r, m, x, y, z, 9); b.scale.set(sx, sy, sz); return b; };
      const eyes = (p, x, y, z, r) => { for (const s of [-1, 1]) { blob(p, ink, s * x, y, z, r, 0.8, 1.1, 0.7); const o = blob(p, shine, s * x + r * 0.25, y + r * 0.4, z + r * 0.6, r * 0.32); o.castShadow = false; } };
      const rabbit = (fur, belly) => (g, head) => {
        const a = mat(fur), b = mat(belly); blob(g, a, 0, 0.2, -0.04, 0.19, 0.95, 0.95, 1.2); blob(g, b, 0, 0.17, 0.1, 0.12, 0.95, 1.05, 0.8); blob(g, b, 0, 0.2, -0.28, 0.07); for (const s of [-1, 1]) { blob(g, a, s * 0.12, 0.1, -0.1, 0.1, 0.7, 0.9, 1.3); blob(g, b, s * 0.1, 0.03, 0.06, 0.05, 0.9, 0.6, 1.8); }
        blob(head, a, 0, 0.06, 0.03, 0.125, 1, 0.95, 1.05); for (const s of [-1, 1]) blob(head, b, s * 0.04, 0.02, 0.13, 0.05); blob(head, pink, 0, 0.055, 0.172, 0.017, 1.2, 0.8, 0.8); eyes(head, 0.078, 0.095, 0.105, 0.026);
        const ears = [-1, 1].map(s => { const e = new T.Group(); head.add(e); e.position.set(s * 0.055, 0.15, -0.01); blob(e, a, 0, 0.13, 0, 0.055, 0.75, 2.5, 0.45); blob(e, pink, 0, 0.13, 0.016, 0.036, 0.7, 2.6, 0.35); return e; }); return { ears };
      };
      const hop = (o, t, near) => { o.parts.ears.forEach((e, i) => { const s = i ? 1 : -1; e.rotation.z = -s * (0.12 + o.calm * 0.3) + Math.sin(t * 2.3 + o.seed + i) * 0.05; e.rotation.x = -o.calm * 0.4; }); const k = (t * 0.16 + o.seed) % 1, go = k < 0.36 && !near ? k / 0.36 : 0, j = go ? Math.abs(Math.sin(go * Math.PI * 4)) : 0, a = o.turn + Math.floor(t * 0.16 + o.seed) * 1.57 + go * 1.57; o.g.position.set(o.x + Math.sin(a) * 0.55, on(o.x + Math.sin(a) * 0.55, o.z + Math.cos(a) * 0.55) + j * 0.17, o.z + Math.cos(a) * 0.55); o.g.rotation.y = a + 1.57; };
      make(...homes.hare, 0.9, 1.1, [0, 0.32, 0.14], rabbit("#b9a48e", "#f3ece0"), hop); make(homes.hare[0] - 1.3, homes.hare[1] + 0.9, 2.2, 0.75, [0, 0.32, 0.14], rabbit("#efeae2", "#ffffff"), hop); make(homes.hare[0] - 0.4, homes.hare[1] - 1.5, 4, 0.7, [0, 0.32, 0.14], rabbit("#8f8a92", "#dcd8dc"), hop); make(...homes.bunny, 3.6, 1, [0, 0.32, 0.14], rabbit("#efeae2", "#ffffff"), hop);

      { // Squirrel on a stump, busy with an acorn
        const [x, z] = homes.squirrel, y = on(x, z); cyl(house, 0.3, 0.38, 0.5, bark, x, y + 0.22, z, 9); cyl(house, 0.27, 0.27, 0.03, mat("#c9a27a"), x, y + 0.48, z, 9); for (let i = 0; i < 4; i++) cyl(house, 0.06, 0.12, 0.3, bark2, x + Math.cos(i * 1.6) * 0.34, y + 0.1, z + Math.sin(i * 1.6) * 0.34, 5); solid(x, z, 0.34, "tree");
        const red = mat("#b5622f"), red2 = mat("#9c4f24"), pale = mat("#f3dfc4"); make(x, z, 1.1, 0.95, [0, 0.33, 0.05], (g, head) => { blob(g, red, 0, 0.16, 0, 0.125, 0.95, 1.3, 1); blob(g, pale, 0, 0.16, 0.06, 0.09, 0.85, 1.35, 0.8); for (const s of [-1, 1]) { blob(g, red, s * 0.09, 0.06, 0.05, 0.065, 0.8, 0.9, 1.4); blob(g, red2, s * 0.07, 0.2, 0.12, 0.035, 0.9, 0.9, 1.6); } blob(g, mat("#8a5a30"), 0, 0.205, 0.185, 0.036, 1, 1.1, 1); blob(g, mat("#5b3a20"), 0, 0.235, 0.185, 0.037, 1.08, 0.5, 1.08);
          const tail = new T.Group(); g.add(tail); tail.position.set(0, 0.06, -0.1); [[0, 0.08, -0.06, 0.075], [0, 0.2, -0.11, 0.1], [0, 0.34, -0.11, 0.115], [0, 0.45, -0.05, 0.09], [0, 0.49, 0.03, 0.055]].forEach(([a, b, c, r], i) => blob(tail, i % 2 ? red2 : red, a, b, c, r, 0.9, 1.1, 1)); blob(head, red, 0, 0.05, 0.02, 0.095, 1, 0.95, 1.05); blob(head, pale, 0, 0.02, 0.085, 0.05, 1.1, 0.8, 0.9); blob(head, ink, 0, 0.04, 0.127, 0.012); eyes(head, 0.06, 0.07, 0.078, 0.021); for (const s of [-1, 1]) { const e = add(head, new T.ConeGeometry(0.028, 0.09, 5), red2, s * 0.055, 0.155, -0.005); e.rotation.z = -s * 0.2; } return { tail }; },
          (o, t, near) => { o.parts.tail.rotation.x = Math.sin(t * (near ? 6 : 1.7)) * (near ? 0.16 : 0.07); o.head.position.y = 0.33 + (near ? 0 : Math.abs(Math.sin(t * 9)) * 0.012); }).position.y = y + 0.49; list.at(-1).up = 0.49;
      }
      { // Owl on a broken tree
        const [x, z] = homes.owl, y = on(x, z); cyl(house, 0.17, 0.27, 1.5, bark, x, y + 0.7, z, 8); cyl(house, 0.02, 0.15, 0.24, bark2, x - 0.05, y + 1.5, z - 0.07, 6); const br = cyl(house, 0.045, 0.07, 0.8, bark2, x + 0.38, y + 1.12, z, 6); br.rotation.z = -1.25; ball(house, 0.16, drift, x + 0.02, y + 1.46, z + 0.05, 7).scale.y = 0.35; solid(x, z, 0.28, "tree");
        const a = mat("#8d7a68"), b = mat("#e9ddca"), c = mat("#6f5e50"); make(x + 0.5, z, 1.5, 0.9, [0, 0.33, 0.01], (g, head) => { blob(g, a, 0, 0.17, 0, 0.15, 0.95, 1.25, 0.9); blob(g, b, 0, 0.16, 0.06, 0.115, 0.9, 1.2, 0.75); for (let i = 0; i < 5; i++) blob(g, c, -0.05 + (i % 3) * 0.05, 0.11 + (i > 2 ? 0.1 : 0), 0.142, 0.012, 1.4, 0.7, 0.5); const wings = [-1, 1].map(s => blob(g, c, s * 0.135, 0.17, -0.01, 0.1, 0.35, 1.3, 0.9)); for (const s of [-1, 1]) blob(g, mat("#e0a03c"), s * 0.05, 0.0, 0.08, 0.025, 1, 0.6, 1.4);
          blob(head, a, 0, 0.06, 0, 0.14, 1.08, 0.9, 0.95); const lids = [-1, 1].map(s => { blob(head, b, s * 0.06, 0.06, 0.088, 0.066, 1, 1, 0.55); blob(head, mat("#f2b53c"), s * 0.06, 0.063, 0.118, 0.04, 1, 1, 0.45); blob(head, ink, s * 0.06, 0.063, 0.133, 0.022, 1, 1, 0.4); return blob(head, a, s * 0.06, 0.063, 0.115, 0.05, 1.05, 1.05, 0.62); }); const k = add(head, new T.ConeGeometry(0.02, 0.05, 5), mat("#e0a03c"), 0, 0.025, 0.14); k.rotation.x = 2.6; for (const s of [-1, 1]) { const e = add(head, new T.ConeGeometry(0.035, 0.09, 5), c, s * 0.09, 0.18, 0); e.rotation.z = -s * 0.45; } return { lids, wings }; },
          (o, t) => { const blink = (t + o.seed) % 4 < 0.16 || (t + o.seed) % 11 < 0.5; o.parts.lids.forEach(l => { l.visible = blink; }); o.parts.wings.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * 0.04 * (1 + Math.sin(t * 1.3)); }); }).position.y = y + 1.24; list.at(-1).up = 1.24; list.at(-1).wide = 2.2;
      }
      { // A fawn between the trees
        const a = mat("#b07a4c"), b = mat("#f2e4cf"), c = mat("#7d5232"); make(...homes.fawn, 0.5, 0.95, [0, 0.83, 0.33], (g, head) => { blob(g, a, 0, 0.55, 0, 0.2, 0.82, 0.88, 1.6); blob(g, b, 0, 0.49, 0.02, 0.16, 0.8, 0.75, 1.5); for (const s of [-1, 1]) for (const z of [-0.21, 0.2]) { cyl(g, 0.034, 0.028, 0.46, a, s * 0.095, 0.25, z, 6); cyl(g, 0.034, 0.03, 0.06, c, s * 0.095, 0.03, z, 6); } const n = cyl(g, 0.066, 0.095, 0.34, a, 0, 0.72, 0.26, 7); n.rotation.x = 0.42; for (let i = 0; i < 12; i++) blob(g, b, (i % 2 ? 1 : -1) * (0.1 + speck(i) * 0.045), 0.62 + speck(i + 5) * 0.06, -0.24 + i * 0.035, 0.018); const tail = blob(g, b, 0, 0.62, -0.32, 0.05, 0.7, 1, 0.8);
          blob(head, a, 0, 0.05, 0.03, 0.11, 0.9, 0.9, 1.1); blob(head, b, 0, 0.01, 0.135, 0.06, 0.9, 0.75, 1.1); blob(head, ink, 0, 0.025, 0.197, 0.02, 1.2, 0.8, 0.7); eyes(head, 0.083, 0.07, 0.085, 0.03); const ears = [-1, 1].map(s => { const e = new T.Group(); head.add(e); e.position.set(s * 0.085, 0.12, -0.03); blob(e, a, s * 0.06, 0.03, 0, 0.055, 1.5, 0.8, 0.45); blob(e, pink, s * 0.062, 0.03, 0.015, 0.035, 1.5, 0.7, 0.35); return e; }); return { ears, tail }; },
          (o, t, near) => { o.parts.ears.forEach((e, i) => { e.rotation.z = (i ? 1 : -1) * (near ? 0.5 : 0.05 + Math.max(0, Math.sin(t * 0.9 + i * 2)) ** 8 * 0.5); }); o.parts.tail.rotation.z = Math.sin(t * 7) * Math.max(0, Math.sin(t * 0.7)) * 0.5; o.head.rotation.x = near ? -0.05 : 0.15 + Math.sin(t * 0.5) * 0.12; });
      }
      { // Hedgehog beside a hollow log
        const [x, z] = homes.hedgehog, y = on(x, z), log = cyl(house, 0.27, 0.3, 1.9, bark, x + 0.3, y + 0.24, z - 0.75, 10); log.rotation.z = Math.PI / 2; const end = cyl(house, 0.2, 0.2, 1.92, mat("#2c211b"), x + 0.3, y + 0.24, z - 0.75, 10); end.rotation.z = Math.PI / 2; const s = ball(house, 0.3, drift, x + 0.2, y + 0.5, z - 0.75, 8); s.scale.set(2.5, 0.3, 0.8); s.castShadow = false; obstacles.push([x - 0.7, z - 1, x + 1.3, z - 0.45]);
        const a = mat("#6b5344"), b = mat("#8f745f"), f = mat("#ecd2b0"); make(x, z, 0.4, 1, [0, 0.1, 0.17], (g, head) => { blob(g, a, 0, 0.13, -0.02, 0.15, 1, 0.9, 1.2); blob(g, f, 0, 0.07, 0.05, 0.12, 0.95, 0.6, 1.2); for (let i = 0; i < 60; i++) { const u = speck(i) * 2.6 - 1.3, v = speck(i + 80) * 1.9 - 1.25, d = new T.Vector3(Math.sin(u) * Math.cos(v), Math.cos(u), Math.sin(v)).normalize(), c = add(g, new T.ConeGeometry(0.014, 0.085, 4), i % 3 ? b : a, d.x * 0.15, 0.13 + d.y * 0.135, -0.03 + d.z * 0.165); c.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d); c.castShadow = false; } for (const k of [-1, 1]) for (const q of [-0.08, 0.1]) blob(g, f, k * 0.08, 0.02, q, 0.03, 1, 0.7, 1.4);
          blob(head, f, 0, 0.02, 0.01, 0.075, 1, 0.9, 1); const n = add(head, new T.ConeGeometry(0.045, 0.1, 7), f, 0, 0.005, 0.085); n.rotation.x = Math.PI / 2; const nose = blob(head, ink, 0, 0.008, 0.135, 0.018); eyes(head, 0.045, 0.045, 0.06, 0.014); for (const k of [-1, 1]) blob(head, a, k * 0.06, 0.08, -0.01, 0.022); return { nose }; },
          (o, t, near) => { const w = Math.sin(t * 0.35 + o.seed); o.parts.nose.position.y = 0.008 + Math.sin(t * 13) * 0.003; if (!near) { o.g.position.set(o.x + w * 0.35, on(o.x + w * 0.35, o.z), o.z); o.g.rotation.y = Math.cos(t * 0.35 + o.seed) > 0 ? 1.57 : -1.57; } o.g.rotation.z = near ? 0 : Math.sin(t * 9) * 0.03; });
      }
      // Robins on the fence and the bird table
      for (const [x, y, z, turn] of [[YARD.x1, 1.33, 1.96, 0.6], [-10.45, 1.24, 9.36, 2.2], [-8.06, 1.33, YARD.z0, 0.2]]) { const a = mat("#6f5a4a"), r = mat("#d9622f"), b = mat("#f1e6d6"); make(x, z, turn, 0.9, [0, 0.125, 0.02], (g, head) => { blob(g, a, 0, 0.07, 0, 0.062, 1, 0.95, 1.2); blob(g, r, 0, 0.08, 0.035, 0.05, 1, 1, 0.8); blob(g, b, 0, 0.045, 0.02, 0.045, 1, 0.8, 1); const t = box(g, 0.035, 0.012, 0.09, a, 0, 0.07, -0.1); t.rotation.x = 0.35; for (const s of [-1, 1]) { blob(g, mat("#5d4a3c"), s * 0.055, 0.075, -0.01, 0.04, 0.35, 0.8, 1.3); cyl(g, 0.004, 0.004, 0.04, ink, s * 0.02, 0.01, 0.01, 4); } blob(head, a, 0, 0.02, 0, 0.045); blob(head, r, 0, 0.008, 0.02, 0.036); const k = add(head, new T.ConeGeometry(0.009, 0.03, 4), ink, 0, 0.018, 0.055); k.rotation.x = Math.PI / 2; eyes(head, 0.026, 0.032, 0.032, 0.008); },
          (o, t) => { const k = (t * 0.4 + o.seed) % 1; o.g.position.y = on(o.x, o.z) + o.up + (k < 0.08 ? Math.sin(k / 0.08 * Math.PI) * 0.05 : 0); o.head.rotation.z = Math.sin(Math.floor(t * 1.2 + o.seed) * 2.1) * 0.25; }); list.at(-1).up = y; }

      const feet = o => !o.up, run = new T.Vector3();
      return (t, dt, eye, car) => {
        for (const o of list) {
          // Nobody gets hurt: whoever is on the ground hops aside for the car, and for your boots
          if (feet(o)) {
            const p = o.g.position, c = car && car.driving ? car.body.getWorldPosition(run) : null, by = c && Math.hypot(p.x - c.x, p.z - c.z) < 3.7 ? c : !c && Math.hypot(p.x - eye.x, p.z - eye.z) < 0.75 ? eye : null;
            if (by) { const ax = p.x - by.x, az = p.z - by.z, l = Math.hypot(ax, az) || 1, sp = (c ? 3 + Math.abs(car.speed) * 1.15 : 2.2) * dt; o.x = clamp(p.x + ax / l * sp, WORLD.x0 + 1, WORLD.x1 - 1); o.z = clamp(p.z + az / l * sp, WORLD.z0 + 1, WORLD.z1 - 1); p.set(o.x, on(o.x, o.z) + Math.abs(Math.sin(t * 13)) * 0.3, o.z); o.g.rotation.y = Math.atan2(ax, az); o.fled = true; continue; }
            if (o.fled) { o.fled = false; p.set(o.x, on(o.x, o.z), o.z); }
          }
          const dx = eye.x - o.g.position.x, dz = eye.z - o.g.position.z, far = Math.hypot(dx, dz); o.g.visible = far < 46; if (far > 30) continue;
          const near = far < 4.2; o.calm += ((near ? 0 : 1) - o.calm) * Math.min(1, dt * 6); o.move(o, t, near);
          let want = near || o.wide && far < 9 ? Math.atan2(dx, dz) - o.g.rotation.y : Math.sin(t * 0.6 + o.seed) * 0.5; want = Math.atan2(Math.sin(want), Math.cos(want)); const lim = o.wide || 1.15;
          o.look += (clamp(want, -lim, lim) - o.look) * Math.min(1, dt * 5); o.head.rotation.y = o.look;
        }
      };
    }
  };
})();
