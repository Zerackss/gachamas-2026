/* The endless road. Nothing about it is stored: where it goes, its hills, the trees and the sights all follow from
   how far along it you are, so the same mile always looks the same. Only seven pieces exist. The one you leave
   behind is reshaped and laid down again in front. */
(function () {
  const T = THREE, NORTH = -36, SOUTH = 42, MID = 3, HALF = 39;   // the map around the house lies between these two, see WORLD in land.js
  const LONG = 25, PIECES = 7, WIDE = 47, FIRST = 160, EVERY = 402;   // a piece is 25 m. There is a sight every quarter of a mile
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (v, a, b) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const hash = (a, b) => { let h = Math.imul(a | 0, 374761393) ^ Math.imul((b | 0) + 101, 668265263); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  const past = z => Math.abs(z - MID) - HALF;            // how far beyond the map
  const away = z => ease(past(z), 0, 60);                // 0 at home, 1 on the open road

  // The middle of the road. On the map it is as it always was, and bends away at both ends. After that it straightens out and wanders.
  function at(z) {
    const p = past(z), d = Math.max(0, Math.abs(z - MID) - 17);
    if (p <= 0) return 23.5 + 2.2 * Math.sin((z + 4) / 13) + d * d * 0.032;
    const k = ease(p, 0, 200);
    return 38.988 + 56.32 * (1 - Math.exp(-p / 40)) + 2.2 * (1 - 0.6 * k) * Math.sin((z + 4) / 13) + k * (45 * Math.sin(z / 130) + 16 * Math.sin(z / 53 + 2));
  }
  // It runs at an angle there, so sideways distances are stretched to keep it equally wide
  const slope = z => (at(z + 0.5) - at(z - 0.5));
  const stretch = z => { const p = past(z); if (p <= 0) return 1; const m = slope(z); return 1 + (Math.sqrt(1 + m * m) - 1) * ease(p, 0, 30); };

  // ---------- what there is to see ----------
  const NAMES = ["Diner", "Covered bridge", "Frozen lake", "Radio tower", "Gas station", "Cabin", "Church", "Big tree", "Windmill", "Drive-in", "???", "???", "???", "???", "Hero statue"], COMMON = 10, RARE = 4, STATUE = COMMON + RARE;
  function kindOf(end, k) {
    const bag = Array.from({ length: COMMON }, (_, i) => i), block = Math.floor(k / COMMON);
    const rare = 3 + Math.floor(hash(end * 7, block) * (COMMON - 3)), hero = 1 + Math.floor(hash(end * 11, block) * (COMMON - 1));
    if (k % COMMON === rare) return COMMON + (block + (end < 0 ? 1 : 0)) % RARE;   // one in ten is a rare one
    if (k % COMMON === (hero === rare ? hero - 1 : hero)) return STATUE;             // and in every ten somebody put up a statue of the hero
    // The others in a new order each time
    for (let i = COMMON - 1; i > 0; i--) { const j = Math.floor(hash(end * 31 + i, block) * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; }
    return bag[k % COMMON];
  }
  // end: 1 is south, -1 is north. k: the how manieth on that side
  const sight = (end, k) => { const kind = kindOf(end, k); return { end, k, kind, name: NAMES[kind], z: MID + end * (HALF + FIRST + EVERY * k + (k ? (hash(end * 3, k) - 0.5) * 110 : 0)), side: hash(end * 5, k) < 0.5 ? -1 : 1 }; };
  const last = { 1: null, "-1": null };
  function closest(z) {                                  // the sight nearest to here. Asked very often, so the answer is kept
    const end = z < MID ? -1 : 1, k = Math.max(0, Math.round((past(z) - FIRST) / EVERY)); let s = last[end];
    if (!s || s.k !== k) { s = last[end] = sight(end, k); s.y = hills(s.z); } return s;
  }
  const hills = z => ease(past(z), 0, 150) * (3.5 * Math.sin(z / 90) + 1.5 * Math.sin(z / 43 + 1));
  const open = z => { if (past(z) < 60) return 0; return 1 - ease(Math.abs(z - closest(z).z), 17, 46); };   // 1 where a sight needs level ground
  const hill = z => { const o = open(z), h = hills(z); return o ? h + (closest(z).y - h) * o : h; };

  // Ice on the road: at most one patch in every stretch of 130 m. Gives its middle and half its length, or null
  const SLOT = 130, patch = n => hash(n, 77) < 0.62 ? { z: (n + 0.5) * SLOT + (hash(n, 78) - 0.5) * 70, l: 9 + hash(n, 79) * 9, n } : null;
  const broad = (p, z) => { const t = (z - p.z) / p.l; return Math.abs(t) >= 1 ? 0 : (2.7 + 0.35 * Math.sin(z * 1.3 + p.n)) * (1 - t * t) ** 0.35; };   // from the middle of the road to the edge of the ice
  const icy = z => { const p = past(z) > 30 ? patch(Math.floor(z / SLOT)) : null; return p && past(p.z) > 50 && closest(p.z).kind !== 1 | Math.abs(closest(p.z).z - p.z) > 30 ? p : null; };   // none under the bridge

  const ROAD = window.ROAD_PLAN = {
    icy, at, slope, away, past, hill, ease,
    // The ground beyond the map. `bank` and `wave` come from land.js, so both fit together at the edge
    height(x, z, low, bank, wave) {
      const p = past(z), f = ease(p, 0, 40), d = Math.abs(x - at(z)) / stretch(z), b = bank * (1 - f) + f * (1.1 + 1.5 * Math.sin(z / 47));
      return -0.08 + low * (ease(x, -1, 7) * (1 - f) + f) + hill(z) + (b + wave) * (1 - open(z)) * ease(d, 3.2, 9);
    },
    empty: (x, z, m = 0) => Math.abs(x - at(z)) / stretch(z) > WIDE - m,
    // The next sight in the direction you are going, and how far that is by road
    next(z, dir) {
      let best = null;
      for (const end of [-1, 1]) { const k = Math.floor((past(z) - FIRST) / EVERY); for (let i = Math.max(0, z < MID === end < 0 ? k - 1 : 0), n = i + 4; i < n; i++) { const s = sight(end, i), d = (s.z - z) * dir; if (d > 8 && (!best || d < best.d)) best = { name: s.name, z: s.z, side: s.side, d }; } }
      if (best) { let far = 0; const n = Math.ceil(best.d / 10), step = (best.z - z) / n; for (let i = 0; i < n; i++) far += Math.hypot(step, at(z + step * (i + 1)) - at(z + step * i)); best.d = far; }
      return best;
    },
    near: closest,
  };

  window.buildRoad = function (h) {
    const { house, mat, add, box, cyl, ball, canvasTex, bake, bright, speck, snowy, lane, pine, height } = h;
    const group = new T.Group(); group.userData.live = true; group.visible = false; house.add(group);
    const still = o => { o.raycast = () => {}; return o; };

    // ---------- the pieces ----------
    const ACROSS = [2.35, 2.75, 3.3, 4.2, 5.5, 7.3, 9.3, 12, 15, 18, 21, 25, 29, 34, 40, WIDE + 1], COLS = [...ACROSS.map(u => -u).reverse(), 0, ...ACROSS], ROWS = 12, NC = COLS.length, TREES = 36, POSTS = 4;
    const bump = COLS.map(u => { const a = Math.abs(u); return a < 2.5 ? -0.06 : a < 3 ? 0.25 : a < 3.5 ? 0.12 : 0; });   // ploughed snow along both sides
    const index = [], lanes = []; for (let j = 0; j < ROWS; j++) { for (let i = 0; i < NC - 1; i++) { const a = j * NC + i, b = a + NC; if ((i + j) % 2) index.push(a, b, a + 1, a + 1, b, b + 1); else index.push(a, b, b + 1, a, b + 1, a + 1); } const q = j * 2; lanes.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); }
    const snowMat = snowy("#cfdcff", 0.52), laneMat = new T.MeshLambertMaterial({ map: lane, emissive: "#3c4f86", emissiveIntensity: 0.35 });
    const stick = new T.Group(); box(stick, 0.07, 0.95, 0.07, new T.MeshBasicMaterial({ color: "#2b3350" }), 0, 0.47, 0, false); box(stick, 0.09, 0.14, 0.09, new T.MeshBasicMaterial({ color: "#ffb04a" }), 0, 0.82, 0, false); bake(stick); const post = stick.children[0];
    const m = new T.Matrix4(), q = new T.Quaternion(), v = new T.Vector3(), size = new T.Vector3(), UP = new T.Vector3(0, 1, 0), tint = new T.Color();

    const pieces = Array.from({ length: PIECES }, (_, n) => {
      const g = new T.Group(), ball1 = new T.Sphere(); g.visible = false; group.add(g);
      const geo = (count, idx) => { const o = new T.BufferGeometry(); o.setAttribute("position", new T.BufferAttribute(new Float32Array(count * 3), 3)); o.setIndex(idx); o.boundingSphere = ball1; return o; };
      const land = new T.Mesh(geo(NC * (ROWS + 1), index), snowMat), road = new T.Mesh(geo((ROWS + 1) * 2, lanes), laneMat);
      const uv = new Float32Array((ROWS + 1) * 4), up = new Float32Array((ROWS + 1) * 6); for (let i = 1; i < up.length; i += 3) up[i] = 1; road.geometry.setAttribute("uv", new T.BufferAttribute(uv, 2)); road.geometry.setAttribute("normal", new T.BufferAttribute(up, 3));
      const wood = still(new T.InstancedMesh(pine.geometry, pine.material, TREES)), sticks = still(new T.InstancedMesh(post.geometry, post.material, POSTS)); wood.boundingSphere = sticks.boundingSphere = ball1;
      for (let i = 0; i < TREES; i++) wood.setColorAt(i, tint.setScalar(0.75 + speck(i + n * 40) * 0.35));
      g.add(land, road, wood, sticks);
      const solids = Array.from({ length: TREES }, () => Object.assign([0, 0, 0, 0], { kind: "tree", tree: "road" }));
      return { id: null, g, land, road, wood, sticks, solids, count: 0, sphere: ball1, z0: 0 };
    });

    function lay(p, id) {
      const z0 = id >= 0 ? SOUTH + id * LONG : NORTH + id * LONG, x0 = at(z0), a = p.land.geometry.attributes.position, b = p.road.geometry.attributes.position, uv = p.road.geometry.attributes.uv, v0 = ((z0 / 5) % 1 + 1) % 1;
      p.id = id; p.z0 = z0; p.g.position.set(x0, 0, z0); p.g.visible = true;    // every piece is measured from its own corner, so numbers stay small however far you go
      for (let j = 0; j <= ROWS; j++) {
        const dz = j / ROWS * LONG, z = z0 + dz, mid = at(z), s = stretch(z), edge = id === 0 && j === 0 || id === -1 && j === ROWS ? 0 : 1;
        for (let i = 0; i < NC; i++) { const x = mid + COLS[i] * s; a.setXYZ(j * NC + i, x - x0, height(x, z) + (edge || bump[i] < 0 ? bump[i] : 0), dz); }
        for (const k of [0, 1]) { const x = mid + (k ? 2.3 : -2.3) * s, n = j * 2 + k; b.setXYZ(n, x - x0, height(x, z) + 0.03, dz); uv.setXY(n, k, v0 + dz / 5); }
      }
      a.needsUpdate = b.needsUpdate = uv.needsUpdate = true;
      const mz = z0 + LONG / 2; p.sphere.center.set(at(mz) - x0, height(at(mz), mz), LONG / 2); p.sphere.radius = WIDE * stretch(mz) + 20;
      // Trees: thick in some places, open fields in others
      const thick = 0.62 + 0.38 * Math.sin(z0 / 83 + 1); let n = 0;
      for (let i = 0; i < TREES; i++) {
        if (hash(id * 97 + i, 1) > thick) continue;
        const z = z0 + hash(id * 97 + i, 2) * LONG, u = (4.9 + hash(id * 97 + i, 3) ** 1.5 * 39) * (i % 2 ? 1 : -1), x = at(z) + u * stretch(z), s = 1.3 + hash(id * 97 + i, 4) * 1.05;
        if (open(z) > 0.3 && Math.abs(u) < 36) continue;
        m.compose(v.set(x - x0, height(x, z) - 0.08, z - z0), q.setFromAxisAngle(UP, i * 1.7), size.set(s, s * (0.95 + hash(id, i) * 0.35), s)); p.wood.setMatrixAt(n, m);
        const r = 0.16 + s * 0.06, o = p.solids[n++]; o[0] = x - r; o[1] = z - r; o[2] = x + r; o[3] = z + r;
      }
      p.count = p.wood.count = n; p.wood.instanceMatrix.needsUpdate = true; size.set(1, 1, 1); n = 0;
      for (let i = 0; i < POSTS; i++) { const z = z0 + (i >> 1) * 12.5 + 4, x = at(z) + (i % 2 ? 3.05 : -3.05) * stretch(z), s = closest(z); if (s.kind === 1 && Math.abs(s.z - z) < 9) continue; m.compose(v.set(x - x0, height(x, z), z - z0), q.identity(), size); p.sticks.setMatrixAt(n++, m); }
      p.sticks.count = n; p.sticks.instanceMatrix.needsUpdate = true;
    }

    // ---------- the sights. Each is built the first time you come near one, and used again after that ----------
    const soft = snowy("#eaf0ff", 0.5), ice = snowy("#8fb4e6", 0.55), dark = mat("#2a2630"), glass = bright("#ffd596", 1.5), wood1 = mat("#7a5238"), wood2 = mat("#8f6446"), stone = mat("#8d8f98"), red = mat("#a8323a"), cream = mat("#efe2c8"), steel = mat("#9aa3ad");
    const sign = (p, w, hh, text, col, back, x, y, z) => { const o = add(p, new T.PlaneGeometry(w, hh), new T.MeshBasicMaterial({ map: canvasTex(512, Math.round(512 * hh / w), (g, cw, ch) => { g.fillStyle = back; g.fillRect(0, 0, cw, ch); g.fillStyle = col; g.textAlign = "center"; g.textBaseline = "middle"; const rows = text.split("\n"), s = Math.min(ch / rows.length * 0.72, cw / Math.max(...rows.map(r => r.length)) * 1.28); g.font = `800 ${s}px sans-serif`; rows.forEach((r, i) => g.fillText(r, cw / 2, ch * (i + 0.5) / rows.length + s * 0.05)); }) }), x, y, z, false); return o; };
    // A roof with two slopes. The ridge runs along x
    const roof = (p, w, d, y, rise, m1, x = 0, z = 0) => { const a = Math.atan2(rise, d / 2), L = Math.hypot(rise, d / 2) + 0.25; for (const k of [-1, 1]) { const o = box(p, w, 0.14, L, m1, x, y + rise / 2, z + k * d / 4); o.rotation.x = k * a; const s = box(p, w + 0.05, 0.12, L, soft, x, y + rise / 2 + 0.13, z + k * d / 4); s.rotation.x = k * a; } };
    const gable = (p, d, y, rise, m1, x, z = 0) => { const s = new T.Shape(); s.moveTo(-d / 2, 0); s.lineTo(d / 2, 0); s.lineTo(0, rise); const o = add(p, new T.ShapeGeometry(s), m1.clone(), x, y, z); o.material.side = T.DoubleSide; o.rotation.y = Math.PI / 2; };
    const moving = o => { o.userData.live = true; return o; };
    const man = (p, x, z, s, col) => { const g = new T.Group(), c = mat(col); p.add(g); g.position.set(x, 0, z); g.scale.setScalar(s); ball(g, 0.42, soft, 0, 0.36, 0, 9); ball(g, 0.3, soft, 0, 0.94, 0, 9); ball(g, 0.22, soft, 0, 1.36, 0, 9); ball(g, 0.225, c, 0, 1.45, 0, 9).scale.y = 0.75; cyl(g, 0.25, 0.25, 0.1, c, 0, 1.14, 0, 9); const n = cyl(g, 0, 0.045, 0.22, mat("#ff8a2c"), 0, 1.35, 0.3, 5); n.rotation.x = Math.PI / 2; for (const k of [-1, 1]) ball(g, 0.032, dark, k * 0.08, 1.41, 0.19, 5); return g; };

    // Each: how far from the road, its lamp, what stops you as [x0, z0, x1, z1], and how to build it. +z faces the road. Returns what moves
    const SIGHTS = [
      { out: 12, lamp: "#ff9a86", solid: [[-4.6, -2.6, 4.6, 2.6], [5.8, 2.8, 6.2, 3.2]], make(g) {
        box(g, 9, 3, 5, cream, 0, 1.5, 0); box(g, 9.1, 0.5, 5.1, red, 0, 0.5, 0); box(g, 8.2, 1.1, 0.1, glass, 0, 1.75, 2.5); for (let i = 0; i < 8; i++) box(g, 0.1, 1.2, 0.14, dark, -4.1 + i * 1.17, 1.75, 2.52); box(g, 9.5, 0.25, 5.5, red, 0, 3.1, 0); box(g, 9.3, 0.2, 5.3, soft, 0, 3.3, 0); box(g, 9.5, 0.08, 0.08, bright("#ff5f7a", 2.2), 0, 3.05, 2.8); box(g, 9.5, 0.08, 0.08, bright("#6fe0ff", 2.2), 0, 2.85, 2.8);
        cyl(g, 0.1, 0.1, 5.6, dark, 6, 2.8, 3, 7); sign(g, 3.2, 1.2, "DINER", "#ff8fa0", "#2a1020", 6, 5.4, 3.1); box(g, 3.4, 1.4, 0.12, red, 6, 5.4, 3); sign(g, 1.9, 0.5, "OPEN 24 HOURS", "#8ff0ff", "#10202a", 6, 4.3, 3.1); } },
      { out: 0, lamp: "#ffc98a", solid: [[-6, -3.3, 6, -2.95], [-6, 2.95, 6, 3.3]], make(g) {
        for (const k of [-1, 1]) { box(g, 12, 2.1, 0.14, red, 0, 1.05, k * 3.12); box(g, 12, 0.5, 0.14, red, 0, 3.5, k * 3.12); for (let i = 0; i < 7; i++) box(g, 0.2, 3.7, 0.24, wood1, -6 + i * 2, 1.85, k * 3.1); box(g, 9, 0.06, 36, ice, 0, 0.02, k * 21.6); gable(g, 6.4, 3.7, 1.7, red, k * 6); ball(g, 0.12, bright("#ffd08a", 2.2), k * 5.9, 3.5, 0, 7); }
        roof(g, 12.6, 6.9, 3.7, 1.8, wood1); for (let i = 0; i < 5; i++) ball(g, 0.07, bright("#ffd08a", 2), -4 + i * 2, 3.65, 0, 6); } },
      { out: 20, lamp: "#9fd0ff", solid: [[-6.2, -3.2, -3.8, -0.8]], make(g) {
        const l = cyl(g, 12, 12, 0.07, ice, 0, 0.03, 0, 26); l.scale.z = 0.95; box(g, 2.2, 2, 2.2, wood2, -5, 1, -2); roof(g, 2.5, 2.5, 2, 0.8, wood1, -5, -2); box(g, 0.7, 0.6, 0.06, glass, -5, 1.2, -0.88); cyl(g, 0.45, 0.45, 0.02, dark, 1, 0.08, 1, 12); man(g, 2.3, 1, 1, "#c23f4c").rotation.y = -Math.PI / 2; const r = cyl(g, 0.015, 0.02, 1.5, wood1, 1.6, 1.1, 1, 4); r.rotation.z = 1;
        for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28; cyl(g, 0.04, 0.04, 1.3, dark, Math.cos(a) * 12.4, 0.65, Math.sin(a) * 11.8, 5); ball(g, 0.11, bright(["#ffd27a", "#ff8a7a", "#8fd8ff", "#9ff0b4"][i % 4], 2), Math.cos(a) * 12.4, 1.35, Math.sin(a) * 11.8, 6); } } },
      { out: 14, lamp: "#ff5a4a", solid: [[-1.8, -1.8, 1.8, 1.8], [3, -1.5, 5.4, 0.9]], make(g) {
        const H = 17, leg = (y, k) => 1.5 * (1 - y / H) + 0.12 * k; for (const a of [-1, 1]) for (const b of [-1, 1]) { const o = cyl(g, 0.05, 0.1, H, red, a * 0.8, H / 2, b * 0.8, 5); o.rotation.set(-b * 0.082, 0, a * 0.082); }
        for (let i = 0; i < 9; i++) { const y = 0.9 + i * 1.75, w = leg(y, 1); for (const k of [-1, 1]) { box(g, w * 2, 0.07, 0.07, i % 2 ? cream : red, 0, y, k * w); box(g, 0.07, 0.07, w * 2, i % 2 ? cream : red, k * w, y, 0); const x = box(g, Math.hypot(w * 2, 1.7), 0.05, 0.05, cream, 0, y + 0.85, k * w * 0.94); x.rotation.z = Math.atan2(1.7, w * 2) * (i % 2 ? 1 : -1); } }
        box(g, 2.2, 1.9, 2.2, stone, 4.2, 0.95, -0.3); box(g, 2.5, 0.2, 2.5, soft, 4.2, 2, -0.3); box(g, 0.6, 0.5, 0.05, glass, 4.2, 1.2, 0.82); const b = moving(ball(g, 0.24, bright("#ff3a2c", 3), 0, H + 0.1, 0, 8)); return t => { b.visible = t % 1.6 < 0.8; }; } },
      { out: 10.5, lamp: "#e6f0ff", solid: [[-3.2, 0.3, -2.6, 0.9], [2.6, 0.3, 3.2, 0.9], [-4, -6.4, 4, -3], [6.3, 2.3, 6.7, 2.7]], make(g) {
        for (const k of [-1, 1]) { cyl(g, 0.13, 0.13, 3.7, cream, k * 2.9, 1.85, -0.6, 8); box(g, 0.55, 1.5, 0.45, red, k * 2.9, 0.75, 0.6); box(g, 0.4, 0.35, 0.47, glass, k * 2.9, 1.15, 0.6); } box(g, 8.4, 0.4, 4.6, red, 0, 3.8, 0); box(g, 8.2, 0.2, 4.4, soft, 0, 4.08, 0); box(g, 7.4, 0.05, 3.6, bright("#f4f8ff", 1.7), 0, 3.58, 0);
        box(g, 8, 2.8, 3.4, cream, 0, 1.4, -4.7); box(g, 8.3, 0.25, 3.7, soft, 0, 2.9, -4.7); box(g, 5, 1.3, 0.08, glass, -1, 1.4, -2.98); box(g, 1, 2, 0.08, dark, 2.8, 1, -2.98); cyl(g, 0.1, 0.1, 5, dark, 6.5, 2.5, 2.5, 7); box(g, 2.2, 1.7, 0.14, red, 6.5, 5.2, 2.5); sign(g, 2, 1.5, "GAS\n89", "#fff4d0", "#8c2430", 6.5, 5.2, 2.6); } },
      { out: 14, lamp: "#ffb765", solid: [[-3.2, -2.5, 3.2, 2.5], [4.4, -0.8, 6, 0.3]], make(g) {
        for (let i = 0; i < 8; i++) box(g, 6.2 + (i % 2) * 0.3, 0.3, 4.8 + (i % 2) * 0.3, i % 2 ? wood1 : wood2, 0, 0.16 + i * 0.31, 0); roof(g, 7.2, 6, 2.6, 2, wood1); for (const k of [-1, 1]) { gable(g, 5, 2.55, 1.8, wood2, k * 3.1); box(g, 0.95, 0.85, 0.1, glass, k * 1.9, 1.45, 2.58); box(g, 0.06, 0.9, 0.14, wood1, k * 1.9, 1.45, 2.6); } box(g, 1, 1.9, 0.1, red, 0, 0.95, 2.58); box(g, 0.8, 2.6, 0.8, stone, 1.9, 4, -0.6); box(g, 0.9, 0.15, 0.9, soft, 1.9, 5.35, -0.6);
        for (let i = 0; i < 9; i++) { const c = cyl(g, 0.16, 0.16, 1, i % 2 ? wood1 : wood2, 4.7 + (i % 4) * 0.33, 0.17 + Math.floor(i / 4) * 0.3, -0.2, 7); c.rotation.x = Math.PI / 2; } man(g, -4.3, 3, 0.95, "#3f8f7a");
        const puffs = [0, 1, 2, 3].map(() => moving(ball(g, 0.35, snowy("#aab6d6", 0.5), 1.9, 6, -0.6, 7))); return t => puffs.forEach((p, i) => { const k = (t * 0.22 + i / 4) % 1; p.position.set(1.9 + k * 1.4, 5.5 + k * 3, -0.6); p.scale.setScalar(0.4 + Math.sin(k * Math.PI) * 1.1); }); } },
      { out: 17, lamp: "#ffdca0", solid: [[-2.6, -5, 2.6, 3], [-1.3, 3, 1.3, 5.2]], make(g) {
        const n = new T.Group(); g.add(n); n.rotation.y = Math.PI / 2; box(n, 8, 3.6, 5, cream, 1, 1.8, 0); roof(n, 8.4, 5.8, 3.6, 2.7, dark, 1); for (const k of [-3, 5]) gable(n, 5, 3.6, 2.5, cream, k); for (const k of [-1, 1]) for (let i = 0; i < 3; i++) box(n, 0.7, 1.7, 0.08, bright(["#ff9a7a", "#ffd27a", "#8fc8ff"][i], 1.4), -1 + i * 2.2, 2, k * 2.52);
        box(g, 2.4, 6.4, 2.4, cream, 0, 3.2, 4); box(g, 2.7, 0.2, 2.7, soft, 0, 6.5, 4); cyl(g, 0, 1.55, 4, dark, 0, 8.5, 4, 4).rotation.y = Math.PI / 4; box(g, 0.1, 1.2, 0.1, bright("#ffe0a0", 1.6), 0, 11, 4); box(g, 0.7, 0.1, 0.1, bright("#ffe0a0", 1.6), 0, 11.15, 4); box(g, 1.1, 2, 0.08, wood1, 0, 1, 5.22); cyl(g, 0.5, 0.5, 0.08, bright("#ffd27a", 0.9), 0, 4.4, 5.22, 14).rotation.x = Math.PI / 2; } },
      { out: 14, lamp: "#ffd88a", solid: [[-1.6, -1.6, 1.6, 1.6]], make(g) {
        cyl(g, 0.5, 0.6, 1.4, wood1, 0, 0.7, 0, 8); for (let i = 0; i < 6; i++) { const r = 3.9 - i * 0.6; cyl(g, 0.1, r, 2.6, mat(i % 2 ? "#245545" : "#2a604e"), 0, 2.1 + i * 1.45, 0, 11); for (let j = 0; j < 12 - i; j++) { const a = j / (12 - i) * 6.28 + i; ball(g, 0.15, bright(["#ff6a5a", "#ffd27a", "#7ac8ff", "#8ff0a4"][(i + j) % 4], 2), Math.cos(a) * r * 0.93, 1 + i * 1.45, Math.sin(a) * r * 0.93, 6); } }
        const s = moving(new T.Group()); g.add(s); s.position.y = 11.1; for (let i = 0; i < 5; i++) { const c = cyl(s, 0, 0.24, 0.95, bright("#ffe27a", 2.2), Math.sin(i * 1.257) * 0.42, Math.cos(i * 1.257) * 0.42, 0, 4); c.rotation.z = -i * 1.257; } bake(s); return t => { s.rotation.y = t * 0.8; }; } },
      { out: 16, lamp: "#ffc98a", solid: [[-2, -2, 2, 2]], make(g) {
        cyl(g, 1.3, 2.1, 7, cream, 0, 3.5, 0, 9); cyl(g, 0.1, 1.6, 1.6, red, 0, 7.8, 0, 9); cyl(g, 0.1, 1.1, 0.9, soft, 0, 8.25, 0, 9); for (const y of [2.6, 4.6]) box(g, 0.7, 0.9, 0.3, glass, 0, y, 2 - y * 0.12); box(g, 1, 1.8, 0.3, wood1, 0, 0.9, 1.95);
        const s = moving(new T.Group()); g.add(s); s.position.set(0, 6.6, 1.9); for (let i = 0; i < 4; i++) { const b = new T.Group(); s.add(b); b.rotation.z = i * Math.PI / 2; box(b, 0.14, 4.6, 0.1, wood1, 0, 2.3, 0); box(b, 0.8, 3.5, 0.04, cream, 0.42, 2.7, 0); } ball(s, 0.3, red, 0, 0, 0.1, 8); bake(s); return t => { s.rotation.z = t * 0.55; }; } },
      { out: 21, lamp: "#a8c0ff", solid: [[-6, -3.4, 6, -2.6], [-4.9, 3, -3.1, 7], [-0.9, 3, 0.9, 7], [3.1, 3, 4.9, 7]], make(g) {
        box(g, 12, 6.6, 0.3, dark, 0, 5, -3.1); for (const k of [-4.5, 0, 4.5]) box(g, 0.35, 5, 0.35, wood1, k, 2.2, -3.4); box(g, 12.2, 0.25, 0.6, soft, 0, 8.4, -3.1); sign(g, 11.4, 6, "NOW SHOWING\nA CAR GOING BY\n(STARRING YOU)", "#1b2444", "#e8efff", 0, 5, -2.93);
        for (const [x, c] of [[-4, "#4f6ea8"], [0, "#a8573f"], [4, "#5b8f6a"]]) { box(g, 1.7, 0.7, 3.7, mat(c), x, 0.65, 5); box(g, 1.5, 0.6, 1.9, dark, x, 1.25, 5.1); box(g, 1.6, 0.25, 2, soft, x, 1.65, 5.1); box(g, 1.6, 0.14, 1, soft, x, 1.05, 3.6); for (const k of [-1, 1]) { box(g, 0.3, 0.14, 0.06, bright("#ff5a4a", 2), x + k * 0.6, 0.75, 6.87); for (const z of [3.9, 6.1]) { const w = cyl(g, 0.33, 0.33, 0.24, dark, x + k * 0.78, 0.33, z, 9); w.rotation.z = Math.PI / 2; } } } } },
      // ---------- rare ----------
      { out: 9, lamp: "#ffb04a", solid: [[-5.5, -3.5, 5.5, 2.2]], make(g) {       // the little orange one has friends
        const one = bake(man(new T.Group(), 0, 0, 0.72, "#e0a03c")), all = []; for (let i = 0; i < 17; i++) { const o = moving(one.clone()); g.add(o); o.position.set((i % 6 - 2.5) * 1.9 + Math.floor(i / 6) * 0.6 - 0.6, 0, 1.2 - Math.floor(i / 6) * 1.9); o.scale.multiplyScalar(0.9 + speck(i) * 0.35); all.push(o); }
        const say = [["HELLO", false], ["WE SAW WHAT\nYOU DID", true]].map(([t, b]) => { const o = moving(sign(g, 2.6, 1.3, t, "#3a2413", "#d9b98c", 0, 2.35, -3.2)); return [o, b]; }); for (const k of [-1, 1]) box(g, 0.1, 2.2, 0.1, wood1, k, 1.1, -3.3);
        return (t, eye, bullied) => { for (const [o, b] of say) o.visible = b === bullied; v.copy(eye); g.worldToLocal(v); for (const o of all) o.rotation.y = Math.atan2(v.x - o.position.x, v.z - o.position.z); }; } },
      { out: 11, lamp: "#ffa6d8", solid: [[-5.2, -3.4, 5.2, 3.2]], make(g) {       // the Lotl Squad, see lotl.js
        const lotls = window.buildLotls(matchMedia("(prefers-reduced-motion: reduce)").matches), gold = mat("#ffb83a", { emissive: "#8a4a08", emissiveIntensity: 0.7 }), bulbs = ["#ff5fa8", "#ffd23a", "#4dffa0", "#5ac8ff"]; g.add(lotls.band);
        box(g, 10.4, 0.5, 6.6, wood1, 0, 0.25, -0.1); box(g, 10.5, 0.1, 6.7, mat("#8a3f8f"), 0, 0.46, -0.1); for (let i = 0; i < 18; i++) ball(g, 0.09, bright(bulbs[i % 4], 2.2), -5 + i * 0.588, 0.3, 3.28, 6);
        for (const k of [-1, 1]) cyl(g, 0.1, 0.1, 6.9, dark, k * 4.7, 3.45, -3.2, 7); box(g, 9.8, 1.7, 0.16, mat("#3a1f5c"), 0, 6.2, -3.2); sign(g, 9.2, 1.5, "THE LOTL SQUAD", "#ff9ecb", "#3a1f5c", 0, 6.2, -3.1); for (let i = 0; i < 16; i++) for (const y of [5.32, 7.08]) ball(g, 0.08, bright(bulbs[(i + (y > 6)) % 4], 2.2), -4.8 + i * 0.64, y, -3.1, 6);
        // Drums for the golden one, a double bass for the green one
        const drum = (x, y, z, r, d, c, tip = 0) => { const a = cyl(g, r, r, d, mat(c), x, y, z, 14), b = cyl(g, r * 0.94, r * 0.94, d + 0.03, cream, x, y, z, 14); a.rotation.x = b.rotation.x = tip; }; drum(-2.5, 0.98, 1.9, 0.46, 0.5, "#2f7fd6", Math.PI / 2); drum(-3.25, 1.15, 1.75, 0.27, 0.22, "#e0403f", 0.25); drum(-1.85, 1.2, 1.6, 0.25, 0.22, "#e0403f", 0.25);
        for (const [x, y] of [[-3.75, 1.9], [-1.4, 1.95]]) { cyl(g, 0.02, 0.02, y - 0.5, steel, x, (y + 0.5) / 2, 1.7, 5); const c = cyl(g, 0.38, 0.38, 0.02, gold, x, y, 1.7, 14); c.rotation.x = 0.25; }
        const bass = new T.Group(), rust = mat("#b5622a"); g.add(bass); bass.position.set(2.5, 0.5, 1.75); bass.rotation.set(-0.12, -0.3, 0.1); for (const [y, r] of [[0.5, 0.46], [1.08, 0.35]]) ball(bass, r, rust, 0, y, 0, 12).scale.set(1, 0.95, 0.38); box(bass, 0.09, 1.5, 0.07, dark, 0, 1.85, 0.08); ball(bass, 0.1, rust, 0, 2.65, 0.06, 7); for (const k of [-1, 0, 1]) box(bass, 0.008, 2.1, 0.008, cream, k * 0.025, 1.5, 0.2);
        // Notes that float off
        const note = new T.Group(), ink = bright("#ffffff", 1.6); ball(note, 0.16, ink, 0, 0, 0, 8).scale.set(1.25, 0.9, 0.5); box(note, 0.05, 0.75, 0.05, ink, 0.17, 0.38, 0); box(note, 0.26, 0.12, 0.05, ink, 0.28, 0.7, 0).rotation.z = -0.5; bake(note);
        const notes = bulbs.map(c => { const o = moving(note.clone()); o.traverse(q => { if (q.isMesh) { q.material = q.material.clone(); q.material.color.set(c).multiplyScalar(1.6); } }); g.add(o); return o; });
        return (t, eye) => {
          v.copy(eye); g.worldToLocal(v); const far = Math.hypot(v.x, v.z), beat = window.Sound?.jazz(Math.max(0, 1 - far / 62) ** 1.6) ?? t * 3; lotls.dance(beat);
          notes.forEach((o, i) => { const k = (t * 0.16 + i / 4) % 1; o.position.set(Math.sin(k * 7 + i * 2) * 0.6 + (i - 1.5) * 1.5, 3 + k * 4, 2 + k); o.rotation.z = Math.sin(t * 3 + i) * 0.3; o.scale.setScalar(Math.sin(k * Math.PI) * 1.1 + 0.001); });
        }; } },
      { out: 13, lamp: "#8dffb0", solid: [], make(g) {
        const u = moving(new T.Group()); g.add(u); ball(u, 3, mat("#9aa4bd"), 0, 0, 0, 16).scale.y = 0.24; ball(u, 1.3, bright("#a8ffd0", 1.2), 0, 0.5, 0, 12).scale.y = 0.8; for (let i = 0; i < 10; i++) ball(u, 0.17, bright(i % 2 ? "#ff8ad0" : "#8dffb0", 2.4), Math.cos(i * 0.6283) * 2.75, -0.12, Math.sin(i * 0.6283) * 2.75, 6); bake(u);
        const beam = add(g, new T.CylinderGeometry(0.8, 2.6, 7, 18, 1, true), new T.MeshBasicMaterial({ color: "#8dffb0", transparent: true, opacity: 0.2, side: T.DoubleSide, depthWrite: false }), 0, 3.5, 0, false); beam.userData.live = true;
        const cow = moving(new T.Group()), w = mat("#f2f0ea"); g.add(cow); box(cow, 1.5, 0.75, 0.7, w, 0, 0, 0); box(cow, 0.5, 0.5, 0.5, w, 0.95, 0.35, 0); box(cow, 0.2, 0.25, 0.4, mat("#e79aa0"), 1.25, 0.25, 0); box(cow, 0.5, 0.5, 0.74, dark, -0.2, 0.15, 0); for (const a of [-0.55, 0.55]) for (const b of [-0.22, 0.22]) box(cow, 0.16, 0.6, 0.16, w, a, -0.6, b); bake(cow);
        return t => { u.position.y = 7.3 + Math.sin(t) * 0.25; u.rotation.y = t * 1.3; cow.position.y = 3.4 + Math.sin(t * 0.8) * 1.2; cow.rotation.set(Math.sin(t * 0.7) * 0.4, t * 0.6, Math.sin(t * 0.5) * 0.5); }; } },
      { out: 13, lamp: "#ffd27a", solid: [[-3.1, -3.1, 3.1, 3.1]], make(g) {
        const gold = mat("#e8b84a", { emissive: "#7a4a10", emissiveIntensity: 0.6 }); box(g, 6, 5, 6, mat("#b02833", { emissive: "#5a1018", emissiveIntensity: 0.6 }), 0, 2.5, 0); box(g, 6.4, 1, 6.4, red, 0, 5.3, 0); for (const k of [0, 1]) { box(g, k ? 6.5 : 1, 5.85, k ? 1 : 6.5, gold, 0, 2.95, 0); } for (const k of [-1, 1]) { const o = add(g, new T.TorusGeometry(0.95, 0.27, 7, 16), gold, k * 0.95, 6.7, 0); o.rotation.z = k * 0.4; o.scale.y = 0.75; } ball(g, 0.45, gold, 0, 6.3, 0, 9); for (let i = 0; i < 14; i++) ball(g, 0.1, bright("#ffd27a", 2.2), -3 + i * 0.46, 4.7, 3.25, 6); sign(g, 2.6, 1.3, "TO: YOU\nFROM: ZERACKS", "#3a2413", "#f4e6c8", 1.9, 3.4, 3.27); } },
      // ---------- the hero, see himmel.js ----------
      { out: 9.5, lamp: "#ffe2b8", solid: [[-1.5, -1.5, 1.5, 1.5]], make(g) {
        cyl(g, 2.1, 2.3, 0.3, stone, 0, 0.15, 0, 8); cyl(g, 1.95, 2.08, 0.06, soft, 0, 0.33, 0, 8); box(g, 1.9, 1.3, 1.9, stone, 0, 0.95, 0); box(g, 2.15, 0.16, 2.15, stone, 0, 1.66, 0); box(g, 2.05, 0.03, 2.05, soft, 0, 1.75, 0); sign(g, 1.5, 0.75, "HIMMEL\nTHE HERO", "#f2dc9a", "#3b3128", 0, 1, 0.96);
        const h = window.buildHimmel(); g.add(h); h.scale.setScalar(3.6); h.position.y = 1.75;
        const petal = bright("#7fb2ff", 1.25), heart = bright("#fff1b0", 1.5), stem = mat("#3f7a5c"); for (let i = 0; i < 46; i++) { const a = i * 2.4, r = 2.7 + speck(i + 3) * 2.2, x = Math.cos(a) * r, z = Math.sin(a) * r, y = 0.2 + speck(i + 60) * 0.16; cyl(g, 0.012, 0.012, y, stem, x, y / 2, z, 3); cyl(g, 0.1, 0.02, 0.07, petal, x, y, z, 5); ball(g, 0.03, heart, x, y + 0.04, z, 4); } } },   // the blue flowers
    ];
    // Two sheets of ice are enough: you never see more
    const LINES = 16, slick = snowy("#a9dcff", 0.75), sheets = [0, 1].map(() => {
      const o = still(new T.Mesh(new T.BufferGeometry(), slick)), idx = []; o.geometry.setAttribute("position", new T.BufferAttribute(new Float32Array((LINES + 1) * 9), 3)); for (let j = 0; j < LINES; j++) for (const i of [0, 1]) { const a = j * 3 + i; idx.push(a, a + 3, a + 1, a + 1, a + 3, a + 4); }
      const up = new Float32Array((LINES + 1) * 9); for (let i = 1; i < up.length; i += 3) up[i] = 1; o.geometry.setAttribute("normal", new T.BufferAttribute(up, 3)); o.geometry.setIndex(idx); o.geometry.boundingSphere = new T.Sphere(new T.Vector3(), 24); o.visible = false; o.userData.n = null; group.add(o); return o;
    });
    function freeze(p) {
      const o = sheets[(p.n % 2 + 2) % 2]; o.visible = true; if (o.userData.n === p.n) return; o.userData.n = p.n; const x0 = at(p.z), y0 = height(x0, p.z), a = o.geometry.attributes.position; o.position.set(x0, y0, p.z);
      for (let j = 0; j <= LINES; j++) { const z = p.z + (j / LINES * 2 - 1) * p.l * 0.999, w = broad(p, z) * stretch(z); for (const i of [0, 1, 2]) { const x = at(z) + (i - 1) * w; a.setXYZ(j * 3 + i, x - x0, height(x, z) + 0.055 + (i - 1 ? 0 : 0.01) - y0, z - p.z); } } a.needsUpdate = true;
    }

    const built = []; let now = null, spot = null, blocks = [];
    function show(s) {
      if (now) now.g.visible = false; spot = s; now = null; blocks = []; if (!s) return;
      const S = SIGHTS[s.kind], side = s.kind === 1 ? 1 : s.side, k = slope(s.z), len = Math.hypot(k, 1), nx = -side / len, nz = side * k / len; let b = built[s.kind];
      if (!b) { const g = new T.Group(); group.add(g); g.position.x = 1000; const move = S.make(g); bake(g); g.traverse(o => { o.castShadow = o.receiveShadow = false; still(o); }); b = built[s.kind] = { g, move, S }; }
      const x = at(s.z) - nx * S.out, z = s.z - nz * S.out; b.g.position.set(x, height(x, z), z); b.g.rotation.y = Math.atan2(nx, nz); b.g.visible = true; b.g.updateMatrixWorld(true); now = b;
      // What stops you: every block is cut into small squares, so it also works when the whole thing stands at an angle
      for (const [x0, z0, x1, z1] of S.solid) { const r = Math.min(0.75, (x1 - x0) / 2, (z1 - z0) / 2), a = Math.max(1, Math.ceil((x1 - x0) / r / 2)), c = Math.max(1, Math.ceil((z1 - z0) / r / 2)); for (let i = 0; i < a; i++) for (let j = 0; j < c; j++) { b.g.localToWorld(v.set(x0 + (i + 0.5) * (x1 - x0) / a, 0, z0 + (j + 0.5) * (z1 - z0) / c)); blocks.push(Object.assign([v.x - r, v.z - r, v.x + r, v.z + r], { kind: s.kind === 3 ? "metal" : s.kind === 10 ? "snowman" : s.kind === 11 ? "bush" : "stone" })); } }
      lampAt.c.set(S.lamp); b.g.localToWorld(lampAt.p.set(0, 3.2, s.kind === 1 ? 0 : s.kind === 6 ? 8.5 : 5.5));
    }
    const lampAt = { c: new T.Color(), p: new T.Vector3() }, first = z => z >= SOUTH ? Math.floor((z - SOUTH) / LONG) : z > NORTH ? 0 : Math.ceil((z - NORTH) / LONG) - 1, final = z => z >= SOUTH ? Math.floor((z - SOUTH) / LONG) : z > NORTH ? -1 : Math.ceil((z - NORTH) / LONG) - 1;
    return {
      group, lamp: lampAt, get lit() { return !!now; }, get laid() { return pieces.map(p => p.id); },
      // on: you are outdoors. sees: how far you can see. Lays one piece per frame at most, the closest first
      update(t, eye, on, sees, bullied) {
        group.visible = on; if (!on) return;
        const a = first(eye.z - sees), b = final(eye.z + sees); let want = null, far = Infinity;
        for (let c = a; c <= b; c++) if (pieces[(c % PIECES + PIECES) % PIECES].id !== c) { const d = Math.abs((c >= 0 ? SOUTH : NORTH) + (c + 0.5) * LONG - eye.z); if (d < far) { far = d; want = c; } }
        if (want !== null) lay(pieces[(want % PIECES + PIECES) % PIECES], want);
        for (const p of pieces) p.g.visible = p.id !== null && p.id >= a && p.id <= b;
        const s = closest(eye.z), d = Math.abs(s.z - eye.z); if (d < sees + 25) { if (spot !== s) show(s); } else if (spot) show(null);
        if (now && now.move) now.move(t, eye, bullied);
        for (const o of sheets) o.visible = false; for (let n = Math.floor((eye.z - sees - 18) / SLOT); n <= Math.floor((eye.z + sees + 18) / SLOT); n++) { const p = icy((n + 0.5) * SLOT); if (p) freeze(p); }
      },
      // Is this spot frozen? The patches on the road, the lake, and the river under the bridge
      ice(x, z) {
        const p = icy(z); if (p && Math.abs(x - at(z)) < broad(p, z) * stretch(z)) return true;
        if (!now || spot.kind !== 1 && spot.kind !== 2) return false; now.g.worldToLocal(v.set(x, 0, z)); return spot.kind === 2 ? Math.hypot(v.x / 12, v.z / 11.4) < 1 : Math.abs(v.x) < 4.5 && Math.abs(v.z) > 3.6 && Math.abs(v.z) < 39.6;
      },
      solids(x, z, list) {
        if (past(z) < -6) return list;
        for (const p of pieces) if (p.id !== null && z > p.z0 - 6 && z < p.z0 + LONG + 6) for (let i = 0; i < p.count; i++) { const o = p.solids[i]; if (Math.abs(o[0] - x) < 5 && Math.abs(o[1] - z) < 5) list.push(o); }
        for (const o of blocks) if (Math.abs(o[0] - x) < 6 && Math.abs(o[1] - z) < 6) list.push(o); return list;
      },
    };
  };
})();
