/* Inside the newer part of the house: the second hallway, the two bedrooms, the bathroom, the garage and the utility closet. The walls and doors are in house.js. */
(function () {
  // What you bump into, as x0, z0, x1, z1
  window.ROOM_OBSTACLES = [
    [3, 6.2, 3.17, 7.15], [3, 9.2, 3.2, 10.3], [3, 7.55, 3.2, 8.75], [6.52, 6.7, 7, 8.2], [4.58, 6.2, 6.04, 6.84], [5.1, 6.84, 5.52, 7.2],   // hallway: open door, chest, bookcase, window seat, piano, stool
    [5.2, 12.8, 5.9, 15.36], [5.2, 15.72, 7, 16.2], [6.5, 12.8, 7, 13.22], [6.9, 14.45, 7, 15.4],            // utility closet: machines and sink, shelves, basket, open door
    [5.2, 1.4, 5.72, 3.9], [5.2, 0.05, 5.9, 0.68], [5.2, -1.7, 7, -0.9],                                      // bathroom: sinks, toilet, bath
    [2.55, 12.8, 3.5, 12.96], [1.8, 13.95, 2.86, 16.2], [2.86, 15.72, 3.3, 16.2], [4.4, 14.5, 5, 15.95], [3.95, 14.95, 4.4, 15.5], [4.5, 12.8, 5, 13.5],   // small bedroom
    [1.88, 12.12, 2.8, 12.22], [-4.9, 13.45, -2.1, 16.2], [-2.1, 15.65, -1.5, 16.2], [-3.1, 10.4, -1.46, 10.95], [-1.05, 10.4, 1.35, 11.02], [-1.2, 12.24, -0.05, 12.6], [-4.95, 10.55, -4, 11.6],   // master bedroom
    [-1.2, 12.8, -0.66, 14.82], [-1.2, 15.08, -0.18, 16.2], [-0.12, 15.28, 1.6, 16.2], [0.9, 14.06, 1.6, 14.64], [0.94, 12.8, 1.0, 13.7],   // its bathroom: sinks, shower, bath, toilet, open door
    ...[[5.25, 9.36, 7.5, 9.46], [5.25, 10.44, 7.5, 10.54], [7.7, 8.7, 10.7, 9.32], [5.3, 14.85, 9.4, 15.4], [5.2, 11.5, 5.75, 13.25], [5.2, 8.7, 5.5, 9.36], [10.7, 14.5, 11.5, 15.3], [10.85, 8.7, 11.5, 9.3]].map(([a, b, c, d]) => [a + window.HOUSE_PLAN.E, b, c + window.HOUSE_PLAN.E, d]),   // garage
  ];

  window.furnishRooms = function (h) {
    const { T, PLAN, GARAGE, LOW, STEPS, out, mat, add, box, cyl, ball, canvasTex, snow, bright, wall, casing, solids, floor, rail, lantern, white, wood, dark, brass, steel, black, plank } = h;
    let house = h.house, auto;
    const { low, wing, inner, bedWindow, smallWindow, wingWindow, bathWindow, tubWindow, ensuiteWindow } = PLAN, lid = mat("#efe2cb"), cream = mat("#f4ead8"), FULL = { y0: -1, y1: 9 };
    const at = (x, z, turn = 0, y = 0) => { const g = new T.Group(); house.add(g); g.position.set(x, y, z); g.rotation.y = turn; return g; };
    const flat = (x0, z0, x1, z1, m, y = 0) => { const o = add(house, new T.PlaneGeometry(x1 - x0, z1 - z0), m, (x0 + x1) / 2, y, (z0 + z1) / 2, false); o.rotation.x = -Math.PI / 2; return o; };

    // Paint, floor, ceiling, skirting and crown for one rectangle. holes: openings on each side, by compass
    function shell([x0, z0, x1, z1], paint, holes, tiled) {
      for (const [axis, line, a, b, s, hs] of [["x", z0, x0, x1, 1, holes.n], ["x", z1, x0, x1, -1, holes.s], ["z", x0, z0, z1, 1, holes.w], ["z", x1, z0, z1, -1, holes.e]]) {
        const hole = hs || [], wide = hole.map(o => ({ ...o, a: o.a - 0.1, b: o.b + 0.1 }));
        wall(axis, line + s * 0.005, a, b, 0, low, 0.02, paint, hole); wall(axis, line + s * 0.035, a, b, 0, 0.13, 0.05, white, wide); wall(axis, line + s * 0.035, a, b, low - 0.1, low, 0.07, white, hole.filter(o => o.y1 > low));
      }
      for (const [a, b, c, d] of holes.up || [[x0, z0, x1, z1]]) flat(a, b, c, d, lid, low).rotation.x = Math.PI / 2;   // `up`: what is left of the ceiling where the stairs go through
      if (tiled) return flat(x0 - 0.1, z0 - 0.1, x1 + 0.1, z1 + 0.1, tiled);
      const f = flat(x0 - 0.1, z0 - 0.1, x1 + 0.1, z1 + 0.1, floor.material), p = f.geometry.attributes.position, uv = f.geometry.attributes.uv;   // the same boards as everywhere, in line
      for (let i = 0; i < p.count; i++) uv.setXY(i, ((x0 + x1) / 2 + p.getX(i) + 5) / 10, (4 - (z0 + z1) / 2 + p.getY(i)) / 8);
    }
    // A real window: frame, glass, and curtains on the inside. `into`: which way the room is
    function sash(axis, line, o, into, cloth, gap) {
      const mid = (o.a + o.b) / 2, my = (o.y0 + o.y1) / 2, w = o.b - o.a, hh = o.y1 - o.y0;
      const put = (len, hgt, dep, c, y, m = white, off = 0) => axis === "z" ? box(house, dep, hgt, len, m, line + off, y, c, false) : box(house, len, hgt, dep, m, c, y, line + off, false);
      const bar = (len, hgt, c, y) => { put(len, hgt, 0.08, c, y); solids.push(axis === "z" ? [0.05, hgt, len, line, y, c] : [len, hgt, 0.05, c, y, line]); };
      for (const c of [o.a + 0.03, mid, o.b - 0.03]) bar(0.06, hh, c, my); for (const y of [o.y0 + 0.03, my, o.y1 - 0.03]) bar(w, 0.05, mid, y);
      const g = add(house, new T.PlaneGeometry(w, hh), new T.MeshBasicMaterial({ color: "#a9c8ff", transparent: true, opacity: 0.08, depthWrite: false, side: T.DoubleSide }), axis === "z" ? line : mid, my, axis === "z" ? mid : line, false); if (axis === "z") g.rotation.y = Math.PI / 2;
      casing(axis, line + into * 0.12, o, 0.05, 0.09, true); casing(axis, line - into * 0.14, o, 0.1, 0.11, true);
      const rod = cyl(house, 0.016, 0.016, w + 0.7, brass, axis === "z" ? line + into * 0.2 : mid, o.y1 + 0.17, axis === "z" ? mid : line + into * 0.2, 6); if (axis === "z") rod.rotation.x = Math.PI / 2; else rod.rotation.z = Math.PI / 2;
      for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const c = mid + s * (w / 2 + 0.2 - i * gap), b = cyl(house, 0.05, 0.065, o.y1 + 0.1 - 0.12, mat(cloth[i % 2]), axis === "z" ? line + into * 0.2 : c, (o.y1 + 0.2) / 2 + 0.03, axis === "z" ? c : line + into * 0.2, 7); b.castShadow = false; }
    }
    // A picture of our own: hills under a moon, in the given colours
    const art = (w, hh, sky, hills, moon) => canvasTex(w, hh, (g) => {
      g.fillStyle = sky; g.fillRect(0, 0, w, hh); g.fillStyle = moon; g.beginPath(); g.arc(w * 0.7, hh * 0.3, hh * 0.13, 0, 7); g.fill();
      hills.forEach((c, k) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, hh); for (let x = 0; x <= w; x += 8) g.lineTo(x, hh * (0.5 + k * 0.15) - Math.sin(x * 0.02 + k * 2.1) * hh * 0.11 - Math.sin(x * 0.05 + k) * hh * 0.03); g.lineTo(w, hh); g.fill(); });
    });
    const frame = (x, y, z, turn, w, hh, map, rim = mat("#c9a24b")) => { const g = at(x, z, turn, y); box(g, w + 0.1, hh + 0.1, 0.035, rim, 0, 0, 0, false); add(g, new T.PlaneGeometry(w, hh), new T.MeshLambertMaterial({ map, emissive: "#fff", emissiveMap: map, emissiveIntensity: 0.3 }), 0, 0, 0.02, false); };
    const rugTex = (w, hh, base, edge, dot) => canvasTex(w, hh, g => { g.fillStyle = edge; g.fillRect(0, 0, w, hh); g.fillStyle = base; g.fillRect(8, 8, w - 16, hh - 16); g.strokeStyle = edge; g.lineWidth = 3; g.strokeRect(20, 20, w - 40, hh - 40); g.fillStyle = dot; for (let y = 44; y < hh - 30; y += 36) for (let x = 44 + (y % 72 ? 18 : 0); x < w - 30; x += 36) { g.save(); g.translate(x, y); g.rotate(Math.PI / 4); g.fillRect(-5, -5, 10, 10); g.restore(); } });
    const lampOn = (g, x, y, z, base) => { cyl(g, 0.05, 0.065, 0.16, mat(base), x, y + 0.08, z, 10); cyl(g, 0.012, 0.012, 0.1, brass, x, y + 0.2, z, 6); cyl(g, 0.08, 0.13, 0.17, mat("#ffe3b0", { emissive: "#ffb35c", emissiveIntensity: 1.1 }), x, y + 0.31, z, 12).castShadow = false; };
    const ceilingLamp = (x, z, r) => { cyl(house, 0.06, 0.06, 0.05, brass, x, low - 0.03, z, 10).castShadow = false; cyl(house, r, r * 0.86, 0.13, bright("#ffdca8", 1.5), x, low - 0.13, z, 16).castShadow = false; cyl(house, r + 0.015, r + 0.015, 0.025, brass, x, low - 0.07, z, 16).castShadow = false; };
    // Lying along +z with the pillows at the far end
    function bed(g, w, l, spread, fold, pillows) {
      box(g, w + 0.08, 0.2, l, wood, 0, 0.2, 0); for (const x of [-1, 1]) for (const z of [-1, 1]) box(g, 0.09, 0.14, 0.09, dark, x * (w / 2 - 0.05), 0.07, z * (l / 2 - 0.08));
      box(g, w, 0.2, l - 0.08, cream, 0, 0.38, 0); box(g, w + 0.07, 0.17, l * 0.66, mat(spread), 0, 0.43, -l * 0.155); box(g, w + 0.08, 0.05, 0.3, mat(fold), 0, 0.5, l * 0.15); box(g, w + 0.1, 0.06, 0.42, mat(fold), 0, 0.5, -l * 0.36);
      for (let i = 0; i < pillows; i++) { const p = box(g, w / pillows - 0.14, 0.13, 0.36, cream, (i - (pillows - 1) / 2) * w / pillows, 0.55, l / 2 - 0.28); p.rotation.x = -0.28; }
    }
    const drawers = (g, w, hh, d, rows, cols, m, face) => { box(g, w, hh, d, m, 0, hh / 2 + 0.06, 0); for (const x of [-1, 1]) box(g, 0.06, 0.06, d - 0.06, dark, x * (w / 2 - 0.06), 0.03, 0); for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const x = (c - (cols - 1) / 2) * w / cols, y = 0.06 + hh * (r + 0.5) / rows; box(g, w / cols - 0.05, hh / rows - 0.05, 0.02, face, x, y, d / 2 + 0.005); ball(g, 0.018, brass, x, y, d / 2 + 0.03, 6); } box(g, w + 0.06, 0.035, d + 0.05, dark, 0, hh + 0.075, 0); };

    corridor(); small(); master(); ensuite(); bathroom(); out(g => { const keep = house; house = g; garage(); house = keep; });
    const drum = utility();
    return { car: auto, update(t) { drum.rotation.z = Math.sin(t * 0.5) > -0.75 ? -t * 3.2 : drum.rotation.z; } };

    // ---------- the hallway behind the garage ----------
    function corridor() {
      shell(wing.hall, mat("#d3c39c"), {
        n: [inner.hall], s: [inner.small, { a: 3.5, b: 7, y0: 2.69, y1: 9 }], w: [inner.master], e: [inner.garage, wingWindow, { a: 10.85, b: 12.6, y0: 2.69, y1: 9 }],
        up: [[3, 6.2, 7, 10.85], [3, 10.85, 5.4, 11.5], [3, 11.5, 3.5, 12.6]],
      });
      const [x0, z0, x1, z1] = wing.hall;
      for (const [x, s, cuts] of [[x0 + 0.03, 1, [inner.master]], [x1 - 0.03, -1, [inner.garage, { a: 10.65, b: 12.6, y0: 0, y1: 2 }]]]) {
        const wide = cuts.map(o => ({ ...o, a: o.a - 0.1, b: o.b + 0.1 })); wall("z", x, z0, z1, 0.1, 0.85, 0.03, mat("#e4d6bb"), wide); wall("z", x + s * 0.01, z0, z1, 0.85, 0.91, 0.07, white, wide);
      }
      flat(3.62, 7.3, 4.42, 12.1, new T.MeshLambertMaterial({ map: rugTex(160, 960, "#355f55", "#e9dcc3", "#c98b43") }), 0.012);
      lantern(4.9, low, 7.7); lantern(4.6, low, 10.4); sash("z", 7.1, wingWindow, -1, ["#355f55", "#3f6f63"], 0.085);
      // Low chest with a plant, a bookcase, and pictures
      const c = at(3.17, 9.75, Math.PI / 2); drawers(c, 1, 0.66, 0.3, 2, 2, wood, mat("#7d5239")); cyl(c, 0.09, 0.07, 0.15, mat("#46647d"), -0.3, 0.83, 0, 10); for (let i = 0; i < 7; i++) { const l = ball(c, 0.07, mat(i % 2 ? "#3c7a55" : "#4f9468"), -0.3 + Math.cos(i * 2.4) * 0.07, 0.95 + i * 0.022, Math.sin(i * 2.4) * 0.07, 6); l.scale.set(0.6, 1.5, 0.6); } lampOn(c, 0.3, 0.755, 0, "#c9744a");
      const b = at(3.17, 8.15, Math.PI / 2); box(b, 1.1, 1.35, 0.03, dark, 0, 0.68, -0.13); for (const x of [-0.54, 0.54]) box(b, 0.04, 1.35, 0.28, wood, x, 0.68, 0); for (let r = 0; r < 4; r++) { box(b, 1.1, 0.04, 0.28, wood, 0, 0.04 + r * 0.43, 0); if (r < 3) for (let i = 0; i < 15; i++) { const k = h.speck(i + r * 20), t = 0.24 + k * 0.1; if (r === 1 && i > 9) continue; box(b, 0.055, t, 0.19, mat(["#c23f4c", "#3f8f7a", "#46647d", "#e0a03c", "#7b4f86", "#e8dcc6"][(k * 97 | 0) % 6]), -0.47 + i * 0.066, 0.06 + r * 0.43 + t / 2, 0.01, false); } }
      ball(b, 0.11, mat("#4f9bb8"), 0.34, 0.63, 0.02, 12); cyl(b, 0.05, 0.07, 0.04, brass, 0.34, 0.51, 0.02, 10);
      frame(3.03, 1.78, 8.15, Math.PI / 2, 0.62, 0.46, art(248, 184, "#f2c48d", ["#c9805a", "#8f5a5c", "#4d4058"], "#fff3d6")); frame(3.03, 1.68, 9.75, Math.PI / 2, 0.5, 0.62, art(200, 248, "#33497a", ["#4f6fa0", "#3d5687", "#e6ecff"], "#fff8dc"), white); 
      nook();
      box(house, 0.5, 0.016, 0.8, mat("#5b4a3a"), 6.62, 0.01, (inner.garage.a + inner.garage.b) / 2, false);
    }

    // The wide side of the hallway: a window seat and a piano. The stairs are in loft.js
    function nook() {
      const s = at(6.76, 7.45, -Math.PI / 2); box(s, 1.5, 0.38, 0.44, white, 0, 0.19, 0); for (const x of [-0.5, 0, 0.5]) { box(s, 0.44, 0.28, 0.02, mat("#e4d6bb"), x, 0.19, 0.225); ball(s, 0.016, brass, x, 0.28, 0.24, 6); } box(s, 1.46, 0.1, 0.42, mat("#b3565f"), 0, 0.43, 0);
      for (const [x, k, r] of [[-0.55, "#e6b34d", 0.25], [0.54, "#3f6f63", -0.2]]) { const p = box(s, 0.34, 0.32, 0.11, mat(k), x, 0.62, -0.1); p.rotation.set(-0.3, r, 0); } box(s, 0.2, 0.03, 0.15, mat("#46647d"), 0.1, 0.5, 0.06).rotation.y = 0.4;
      const o = add(house, new T.CircleGeometry(0.8, 28), mat("#c98b43"), 5.55, 0.012, 7.9, false); o.rotation.x = -Math.PI / 2; const i2 = add(house, new T.CircleGeometry(0.66, 28), mat("#f0e4cc"), 5.55, 0.017, 7.9, false); i2.rotation.x = -Math.PI / 2; const i3 = add(house, new T.CircleGeometry(0.4, 24), mat("#8f2f3a"), 5.55, 0.022, 7.9, false); i3.rotation.x = -Math.PI / 2;
      // Upright piano
      const p = at(5.31, 6.49); box(p, 1.4, 1.12, 0.3, wood, 0, 0.58, -0.1); box(p, 1.46, 0.05, 0.36, dark, 0, 1.16, -0.09); box(p, 1.4, 0.1, 0.34, wood, 0, 0.66, 0.16); for (const x of [-0.66, 0.66]) { box(p, 0.08, 0.62, 0.08, wood, x, 0.31, 0.27); box(p, 0.08, 0.16, 0.34, wood, x, 0.76, 0.16); } box(p, 1.24, 0.02, 0.2, cream, 0, 0.72, 0.2);
      for (let i = 0; i < 27; i++) { box(p, 0.003, 0.022, 0.2, black, -0.6 + i * 0.046, 0.721, 0.2, false); if (![2, 6].includes(i % 7)) box(p, 0.022, 0.025, 0.11, black, -0.577 + i * 0.046, 0.735, 0.15, false); }
      box(p, 0.5, 0.26, 0.012, cream, 0, 0.94, 0.065).rotation.x = -0.15; for (let i = 0; i < 4; i++) box(p, 0.42, 0.005, 0.014, mat("#8a8478"), 0, 0.86 + i * 0.05, 0.08 - i * 0.006, false); lampOn(p, -0.5, 1.185, -0.08, "#3f8f7a"); for (let i = 0; i < 5; i++) { const g2 = cyl(p, 0, 0.05 + (i % 2) * 0.015, 0.16 + (i % 2) * 0.05, mat("#2f6e4e"), 0.18 + i * 0.1, 1.28, -0.1 + (i % 2) * 0.06, 7); g2.castShadow = false; }
      const st = at(5.31, 7.02, Math.PI / 2); box(st, 0.34, 0.07, 0.46, mat("#8f2f3a"), 0, 0.47, 0); for (const x of [-0.13, 0.13]) for (const z of [-0.18, 0.18]) box(st, 0.045, 0.44, 0.045, dark, x, 0.22, z);
    }

    // ---------- bathroom: sinks by the door, toilet and bath in the room behind ----------
    function bathroom() {
      const aqua = mat("#8fb5b3"), china = mat("#f7f5f0"), chrome = mat("#c3ccd4"), water = mat("#9fd6e6", { emissive: "#4f9fb8", emissiveIntensity: 0.25 });
      const tiles = canvasTex(256, 256, g => { for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = "#c9c4b6"; g.fillRect(x * 32, y * 32, 32, 32); g.fillStyle = (x + y) % 2 ? "#f4f1e8" : ["#7fa7ad", "#8bb2b6"][(x * 3 + y) % 2]; g.fillRect(x * 32 + 1, y * 32 + 1, 30, 30); } });
      tiles.wrapS = tiles.wrapT = T.RepeatWrapping; tiles.repeat.set(1.6, 2.5); const ground = new T.MeshStandardMaterial({ map: tiles, roughness: 0.35 });
      shell(PLAN.bath, aqua, { n: [inner.tub], s: [inner.bath], e: [bathWindow] }, ground); shell(PLAN.tub, aqua, { s: [inner.tub], e: [tubWindow] }, ground);
      // White boards half way up the walls
      for (const [[x0, z0, x1, z1], cuts] of [[PLAN.bath, { n: inner.tub, s: inner.bath }], [PLAN.tub, { s: inner.tub }]]) for (const [axis, line, a, b, s, o] of [["x", z0, x0, x1, 1, cuts.n], ["x", z1, x0, x1, -1, cuts.s], ["z", x0, z0, z1, 1], ["z", x1, z0, z1, -1]]) {
        const hole = o ? [{ ...o, a: o.a - 0.1, b: o.b + 0.1 }] : [], n = Math.round((b - a) / 0.13), w = (b - a) / n;
        for (let i = 0; i < n; i++) { const c = a + w * (i + 0.5); if (!hole.some(q => c > q.a && c < q.b)) { const m = i % 2 ? white : mat("#e6dfcf"); axis === "x" ? box(house, w, 1, 0.03, m, c, 0.5, line + s * 0.022, false) : box(house, 0.03, 1, w, m, line + s * 0.022, 0.5, c, false); } } wall(axis, line + s * 0.035, a, b, 1, 1.05, 0.06, white, hole);
      }
      // Frosted glass, from the inside
      for (const o of [bathWindow, tubWindow]) { const c = (o.a + o.b) / 2, y = (o.y0 + o.y1) / 2; casing("z", 6.98, o, 0.05, 0.08, true); box(house, 0.03, o.y1 - o.y0, o.b - o.a, mat("#8fa6c9", { emissive: "#6f8fc4", emissiveIntensity: 0.45 }), 6.985, y, c, false); box(house, 0.06, o.y1 - o.y0, 0.035, white, 6.98, y, c, false); box(house, 0.06, 0.035, o.b - o.a, white, 6.98, y, c, false); }

      // Two sinks, two mirrors
      const v = at(5.46, 2.65, Math.PI / 2); box(v, 2.4, 0.08, 0.4, dark, 0, 0.04, -0.02); box(v, 2.44, 0.7, 0.48, mat("#3f6a74"), 0, 0.43, 0); box(v, 2.5, 0.05, 0.53, mat("#efe9dc"), 0, 0.81, 0);
      for (let i = 0; i < 6; i++) { const x = -1.0 + i * 0.4; box(v, 0.35, i === 2 || i === 3 ? 0.18 : 0.58, 0.02, mat("#4c7b85"), x, i === 2 || i === 3 ? 0.63 : 0.43, 0.245); if (i === 2 || i === 3) { box(v, 0.35, 0.34, 0.02, mat("#2b4a52"), x, 0.32, 0.243); for (let k = 0; k < 2; k++) box(v, 0.27, 0.09, 0.2, mat(["#f0d9a8", "#d98a8f", "#a9cfd0", "#f4ead8"][(i + k * 2) % 4]), x, 0.21 + k * 0.1, 0.16); ball(v, 0.016, brass, x, 0.63, 0.265, 6); } else ball(v, 0.016, brass, x + (i % 2 ? -0.12 : 0.12), 0.55, 0.265, 6); }
      for (const x of [-0.72, 0.72]) {
        cyl(v, 0.24, 0.2, 0.05, china, x, 0.85, 0.03, 20); cyl(v, 0.2, 0.15, 0.03, mat("#dfe6e6"), x, 0.866, 0.03, 20); cyl(v, 0.022, 0.022, 0.012, chrome, x, 0.884, 0.03, 8);
        cyl(v, 0.018, 0.024, 0.16, chrome, x, 0.91, -0.19, 8); const t = box(v, 0.03, 0.025, 0.17, chrome, x, 0.99, -0.12); t.rotation.x = 0.15; for (const s of [-1, 1]) { cyl(v, 0.02, 0.02, 0.05, chrome, x + s * 0.1, 0.86, -0.19, 8); box(v, 0.055, 0.014, 0.014, chrome, x + s * 0.1, 0.89, -0.19); }
        box(v, 0.72, 0.92, 0.03, mat("#c9a24b"), x, 1.56, -0.235); box(v, 0.62, 0.82, 0.032, mat("#c2d3d2", { emissive: "#6f8988", emissiveIntensity: 0.45 }), x, 1.56, -0.233); const g1 = box(v, 0.05, 0.6, 0.002, mat("#eaf3f2", { emissive: "#a9bdbb", emissiveIntensity: 0.5 }), x - 0.12, 1.6, -0.215, false); g1.rotation.z = -0.5; const g2 = box(v, 0.02, 0.5, 0.002, mat("#eaf3f2", { emissive: "#a9bdbb", emissiveIntensity: 0.5 }), x - 0.02, 1.56, -0.215, false); g2.rotation.z = -0.5;
        box(v, 0.34, 0.05, 0.05, brass, x, 2.13, -0.22); for (const s of [-1, 0, 1]) ball(v, 0.042, bright("#ffe9c4", 1.8), x + s * 0.13, 2.13, -0.17, 9).castShadow = false;
      }
      cyl(v, 0.035, 0.03, 0.1, mat("#e0a03c"), 0.06, 0.885, -0.1, 9); for (const [i, k] of ["#d6404f", "#4f9bb8", "#4fb893"].entries()) { const b = box(v, 0.012, 0.17, 0.012, mat(k), 0.045 + i * 0.016, 0.96, -0.1 + (i - 1) * 0.012); b.rotation.z = (i - 1) * 0.18; } cyl(v, 0.035, 0.04, 0.12, mat("#a9cfd0"), -0.14, 0.895, -0.12, 10); cyl(v, 0.008, 0.008, 0.05, chrome, -0.14, 0.97, -0.12, 6); box(v, 0.05, 0.012, 0.014, chrome, -0.12, 0.995, -0.12);
      cyl(v, 0.05, 0.04, 0.08, cream, 1.13, 0.875, -0.1, 9); for (let i = 0; i < 6; i++) { const l = ball(v, 0.045, mat(i % 2 ? "#3c7a55" : "#4f9468"), 1.13 + Math.cos(i * 2.4) * 0.04, 0.96 + i * 0.015, -0.1 + Math.sin(i * 2.4) * 0.04, 6); l.scale.set(0.6, 1.5, 0.5); }
      box(house, 0.62, 0.02, 1.5, mat("#d98a8f"), 6.06, 0.012, 2.65, false); box(house, 0.5, 0.022, 1.36, mat("#f0d9d4"), 6.06, 0.013, 2.65, false);
      for (const [z, k] of [[1.48, "#e6b34d"], [2.95, "#d98a8f"]]) { box(house, 0.03, 0.05, 0.05, brass, 6.95, 1.28, z, false); box(house, 0.05, 0.6, 0.24, mat(k), 6.94, 0.98, z); box(house, 0.055, 0.04, 0.245, cream, 6.94, 0.75, z, false); } ceilingLamp(6.15, 2.7, 0.2);

      // Toilet, facing the door side of the room
      const t = at(5.2, 0.36, Math.PI / 2); box(t, 0.4, 0.38, 0.17, china, 0, 0.62, 0.12); box(t, 0.43, 0.04, 0.2, china, 0, 0.83, 0.12); box(t, 0.07, 0.02, 0.03, chrome, 0, 0.86, 0.12); box(t, 0.24, 0.36, 0.3, china, 0, 0.18, 0.28);
      const bowl = cyl(t, 0.2, 0.13, 0.22, china, 0, 0.31, 0.43, 18); bowl.scale.z = 1.25; const seat = add(t, new T.TorusGeometry(0.155, 0.036, 8, 22), white, 0, 0.43, 0.43); seat.rotation.x = Math.PI / 2; seat.scale.y = 1.28; const pool = cyl(t, 0.13, 0.13, 0.01, water, 0, 0.405, 0.43, 16); pool.scale.z = 1.25; const cover2 = cyl(t, 0.185, 0.185, 0.025, white, 0, 0.62, 0.235, 18); cover2.rotation.x = Math.PI / 2 - 0.12; cover2.scale.z = 1.2;
      box(house, 0.03, 0.03, 0.18, brass, 5.27, 0.82, 0.88, false); const roll = cyl(house, 0.055, 0.055, 0.12, cream, 5.31, 0.78, 0.88, 12); roll.rotation.x = Math.PI / 2; box(house, 0.005, 0.12, 0.1, cream, 5.365, 0.73, 0.88, false);
      box(house, 0.18, 0.03, 0.5, wood, 5.3, 1.42, 0.36); for (const [z, k] of [[0.22, "#a9cfd0"], [0.34, "#f0d9a8"]]) { const r = cyl(house, 0.055, 0.055, 0.14, mat(k), 5.3, 1.49, z, 10); r.rotation.z = Math.PI / 2; } cyl(house, 0.035, 0.035, 0.1, mat("#e8dcc6"), 5.3, 1.485, 0.5, 9); ball(house, 0.02, bright("#ffc46b", 2), 5.3, 1.55, 0.5, 6).castShadow = false;

      // Bath across the far end, filled and bubbly, with a curtain
      const b = at(6.1, -1.3); box(b, 1.78, 0.1, 0.76, china, 0, 0.09, 0); for (const s of [-1, 1]) { box(b, 1.78, 0.5, 0.08, china, 0, 0.33, s * 0.34); box(b, 0.08, 0.5, 0.76, china, s * 0.85, 0.33, 0); } box(b, 1.78, 0.045, 0.1, white, 0, 0.6, 0.345); box(b, 1.78, 0.045, 0.1, white, 0, 0.6, -0.345); for (const s of [-1, 1]) box(b, 0.1, 0.045, 0.78, white, s * 0.84, 0.6, 0);
      box(b, 1.62, 0.02, 0.62, water, 0, 0.47, 0, false); for (let i = 0; i < 26; i++) ball(b, 0.035 + h.speck(i) * 0.05, mat("#f6fbff", { emissive: "#b9d3e6", emissiveIntensity: 0.3 }), -0.72 + h.speck(i + 30) * 0.95, 0.485 + h.speck(i + 9) * 0.03, -0.25 + h.speck(i + 60) * 0.5, 7).castShadow = false;
      const d = new T.Group(); b.add(d); d.position.set(0.42, 0.5, 0.08); d.rotation.y = -0.7; const sun = mat("#f2c33d"); ball(d, 0.06, sun, 0, 0.03, 0, 10).scale.set(1, 0.75, 1.3); ball(d, 0.04, sun, 0, 0.095, 0.045, 9); box(d, 0.03, 0.012, 0.03, mat("#e8792f"), 0, 0.09, 0.09); for (const s of [-1, 1]) ball(d, 0.007, black, s * 0.022, 0.108, 0.078, 5);
      cyl(b, 0.018, 0.018, 0.14, chrome, 0.78, 0.67, 0, 8); const sp = box(b, 0.15, 0.025, 0.035, chrome, 0.71, 0.74, 0); sp.rotation.z = 0.15; for (const s of [-1, 1]) cyl(b, 0.025, 0.025, 0.06, chrome, 0.8, 0.65, s * 0.12, 8); cyl(b, 0.011, 0.011, 1.35, chrome, 0.86, 1.35, 0, 6); const sh = cyl(b, 0.075, 0.03, 0.05, chrome, 0.7, 2.02, 0, 12); sh.rotation.z = 0.3; const sa = cyl(b, 0.011, 0.011, 0.18, chrome, 0.78, 2.04, 0, 6); sa.rotation.z = Math.PI / 2;
      const rod = cyl(b, 0.014, 0.014, 1.8, brass, 0, 2.15, 0.4, 6); rod.rotation.z = Math.PI / 2; for (let i = 0; i < 7; i++) cyl(b, 0.035, 0.05, 1.75, mat(i % 2 ? "#e9f1ee" : "#a9cfd0"), -0.84 + i * 0.07, 1.25, 0.4 + (i % 2) * 0.02, 7);
      box(house, 0.9, 0.022, 0.5, mat("#3f6a74"), 6.2, 0.012, -0.55, false); box(house, 0.78, 0.024, 0.38, mat("#a9cfd0"), 6.2, 0.013, -0.55, false);
      const art1 = art(160, 200, "#bfe0df", ["#7fb6c0", "#4f8fa3", "#2f6478"], "#fff6d6"); frame(5.23, 1.75, -0.45, Math.PI / 2, 0.4, 0.5, art1, white); ceilingLamp(6.2, -0.1, 0.19);
    }

    // ---------- small bedroom ----------
    function small() {
      const blue = mat("#7f9fbb"); shell(wing.small, blue, { n: [inner.small], s: [smallWindow] }); sash("x", 16.3, smallWindow, -1, ["#e0a03c", "#efb85a"], 0.085);
      const round = add(house, new T.CircleGeometry(0.85, 28), mat("#e6b34d"), 3.75, 0.012, 14.25, false); round.rotation.x = -Math.PI / 2; const ring = add(house, new T.CircleGeometry(0.62, 28), mat("#f4ead8"), 3.75, 0.017, 14.25, false); ring.rotation.x = -Math.PI / 2; const dot = add(house, new T.CircleGeometry(0.36, 24), mat("#c9566a"), 3.75, 0.022, 14.25, false); dot.rotation.x = -Math.PI / 2;
      const b = at(2.34, 15.08); bed(b, 0.94, 2.16, "#3f6f9a", "#e6b34d", 1); box(b, 1.04, 0.85, 0.06, wood, 0, 0.43, 1.07); for (const x of [-0.5, 0.5]) { box(b, 0.08, 0.98, 0.08, dark, x, 0.49, 1.07); ball(b, 0.05, brass, x, 1.02, 1.07, 8); }
      // A plush whale on the bed
      const w = new T.Group(); b.add(w); w.position.set(0.16, 0.64, 0.42); w.rotation.y = 0.6; const sea = mat("#6fb0cf"); ball(w, 0.13, sea, 0, 0, 0, 12).scale.set(0.9, 0.75, 1.3); ball(w, 0.11, cream, 0, -0.03, 0.03, 10).scale.set(0.85, 0.65, 1.3); for (const s of [-1, 1]) { ball(w, 0.05, sea, s * 0.06, 0.05, -0.2, 8).scale.set(1.2, 0.35, 0.8); ball(w, 0.045, sea, s * 0.13, -0.04, 0.03, 8).scale.set(1.2, 0.35, 0.8); ball(w, 0.012, black, s * 0.085, 0.02, 0.12, 6); }
      const n = at(3.08, 15.96, Math.PI); drawers(n, 0.4, 0.46, 0.38, 2, 1, white, mat("#e4d6bb")); lampOn(n, 0, 0.555, 0, "#c23f4c");
      // Desk with a lamp, a globe and a drawing, and a shelf of treasures above
      const d = at(4.7, 15.22, -Math.PI / 2); box(d, 1.4, 0.04, 0.56, plank, 0, 0.72, 0); for (const x of [-0.65, 0.65]) for (const z of [-0.22, 0.22]) box(d, 0.05, 0.7, 0.05, white, x, 0.35, z); box(d, 0.4, 0.16, 0.5, white, 0.42, 0.62, 0); ball(d, 0.018, brass, 0.42, 0.62, 0.265, 6);
      cyl(d, 0.07, 0.08, 0.025, mat("#c23f4c"), -0.52, 0.752, -0.1, 12); const arm = cyl(d, 0.011, 0.011, 0.32, mat("#c23f4c"), -0.46, 0.9, -0.1, 6); arm.rotation.z = -0.4; const hood = cyl(d, 0.03, 0.08, 0.1, mat("#c23f4c"), -0.36, 1.03, -0.08, 10); hood.rotation.z = 0.5; ball(d, 0.032, bright("#ffe2a8", 2), -0.335, 0.99, -0.08, 8).castShadow = false;
      cyl(d, 0.06, 0.07, 0.02, dark, 0.5, 0.75, -0.1, 10); ball(d, 0.1, mat("#4f9bb8"), 0.5, 0.88, -0.1, 12); for (const [x, y, z, s] of [[0.56, 0.93, -0.03, 0.045], [0.45, 0.85, -0.02, 0.05], [0.5, 0.94, -0.16, 0.04]]) ball(d, s, mat("#5fa56b"), x, y, z, 7).scale.set(1, 0.8, 1);
      box(d, 0.3, 0.004, 0.21, cream, 0, 0.743, 0.05, false).rotation.y = 0.12; for (let i = 0; i < 4; i++) { const p = cyl(d, 0.006, 0.006, 0.13, mat(["#d6404f", "#4f9bb8", "#e8b84a", "#4fb893"][i]), 0.12 + i * 0.03, 0.75, 0.14 - i * 0.03, 5); p.rotation.set(Math.PI / 2, 0, 0.5 + i * 0.4); }
      box(d, 1.3, 0.035, 0.22, white, 0, 1.55, -0.17); for (const x of [-0.5, 0.5]) box(d, 0.03, 0.14, 0.18, white, x, 1.47, -0.18);
      cyl(d, 0.05, 0.05, 0.18, white, -0.42, 1.68, -0.16, 10); cyl(d, 0, 0.05, 0.1, mat("#d6404f"), -0.42, 1.82, -0.16, 10); for (let i = 0; i < 3; i++) { const f = box(d, 0.015, 0.08, 0.06, mat("#d6404f"), -0.42 + Math.cos(i * 2.1) * 0.055, 1.62, -0.16 + Math.sin(i * 2.1) * 0.055); f.rotation.y = -i * 2.1; }   // toy rocket
      for (const [i, c] of ["#c23f4c", "#3f8f7a", "#e0a03c", "#46647d", "#7b4f86"].entries()) box(d, 0.045, 0.2 + (i % 2) * 0.04, 0.15, mat(c), -0.1 + i * 0.05, 1.67 + (i % 2) * 0.02, -0.17); cyl(d, 0.05, 0.03, 0.1, brass, 0.4, 1.66, -0.16, 10); box(d, 0.09, 0.04, 0.09, dark, 0.4, 1.59, -0.16);
      const c = at(4.12, 15.22, Math.PI / 2); box(c, 0.38, 0.04, 0.38, mat("#e6b34d"), 0, 0.44, 0); for (const x of [-0.16, 0.16]) { box(c, 0.035, 0.43, 0.035, white, x, 0.21, 0.16); box(c, 0.035, 0.86, 0.035, white, x, 0.43, -0.16); } for (const y of [0.62, 0.78]) box(c, 0.32, 0.07, 0.02, white, 0, y, -0.16);
      // Tall cupboard by the door, toy blocks, star stickers and a string of lights over the bed
      const k = at(4.74, 13.15, -Math.PI / 2); box(k, 0.66, 1.75, 0.46, white, 0, 0.93, 0); for (const s of [-1, 1]) { box(k, 0.3, 1.62, 0.02, mat("#e4d6bb"), s * 0.16, 0.93, 0.235); box(k, 0.015, 0.12, 0.03, brass, s * 0.035, 0.95, 0.255); } box(k, 0.44, 0.2, 0.32, mat("#a56b46"), 0, 1.91, 0);
      [[3.1, 14.0, "#d6404f", 0.3, 0.05], [3.24, 13.96, "#4f9bb8", 0.1, 0.05], [3.17, 13.98, "#e8b84a", -0.3, 0.15]].forEach(([x, z, m, r, y]) => box(house, 0.1, 0.1, 0.1, mat(m), x, y + 0.01, z).rotation.y = r);
      const star = new T.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.45 : 1, a = i * Math.PI / 5; star[i ? "lineTo" : "moveTo"](Math.sin(a) * r, Math.cos(a) * r); } const sg = new T.ShapeGeometry(star);
      for (let i = 0; i < 13; i++) { const o = add(house, sg, mat("#fff0b8", { emissive: "#ffe9a0", emissiveIntensity: 0.5 }), 1.822, 1.5 + h.speck(i + 5) * 1.05, 13.95 + h.speck(i + 40) * 2.05, false); o.scale.setScalar(0.03 + h.speck(i + 9) * 0.035); o.rotation.y = Math.PI / 2; }
      for (let i = 0; i < 17; i++) ball(house, 0.02, bright(["#ffd27a", "#ff8a7a", "#8fd8ff", "#9ff0b4"][i % 4], 1.9), 1.86, 1.36 - Math.abs(Math.sin(i * 0.39)) * 0.1, 13.95 + i * 0.13, 6).castShadow = false;
      frame(2.3, 1.75, 12.83, 0, 0.6, 0.46, art(240, 184, "#7a5a9a", ["#a77bb8", "#d68aa8", "#f2b88a"], "#fff3c4"), white); ceilingLamp(3.4, 14.4, 0.22);
    }

    // ---------- master bedroom ----------
    function master() {
      const green = mat("#6c8a84"), [x0, z0, x1, z1] = wing.master, open = { a: z0, b: wing.nook[3], ...FULL };
      shell(wing.master, green, { w: [bedWindow], e: [open] }); shell(wing.nook, green, { w: [open], e: [inner.master], s: [inner.ensuite] }); sash("z", -5.1, bedWindow, 1, ["#8f2f3a", "#a8404c"], 0.095);
      box(house, 0.1, 0.14, wing.nook[3] - z0, white, x1, low - 0.07, (z0 + wing.nook[3]) / 2, false);
      flat(-4.75, 12.7, -1.7, 15.8, new T.MeshLambertMaterial({ map: rugTex(372, 372, "#7d3440", "#e9dcc3", "#d9a64a") }), 0.012);
      // Big bed with a padded headboard
      const b = at(-3.2, 15.0); bed(b, 1.9, 2.3, "#3f6a66", "#d9a64a", 2); box(b, 2.14, 1.16, 0.1, wood, 0, 0.58, 1.14); for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) box(b, 0.47, 0.34, 0.06, mat("#c9b48f"), -0.735 + i * 0.49, 0.6 + j * 0.36, 1.07);
      for (const [x, k] of [[-0.3, "#c23f4c"], [0.3, "#d9a64a"]]) { const p = box(b, 0.36, 0.34, 0.11, mat(k), x, 0.67, 0.6); p.rotation.x = -0.45; }
      box(b, 1.3, 0.07, 0.4, mat("#c9b48f"), 0, 0.46, -1.38); box(b, 1.3, 0.1, 0.38, wood, 0, 0.38, -1.38); for (const x of [-0.58, 0.58]) box(b, 0.06, 0.34, 0.34, dark, x, 0.17, -1.38);
      for (const x of [-4.6, -1.8]) { const n = at(x, 15.93, Math.PI); drawers(n, 0.54, 0.5, 0.44, 2, 1, wood, mat("#7d5239")); lampOn(n, 0.05, 0.595, 0, "#3f8f7a"); if (x < -3) { box(n, 0.14, 0.03, 0.2, mat("#46647d"), -0.16, 0.61, 0.05).rotation.y = 0.3; box(n, 0.13, 0.025, 0.19, mat("#c23f4c"), -0.16, 0.64, 0.05).rotation.y = -0.1; } else { cyl(n, 0.035, 0.03, 0.1, cream, -0.16, 0.645, 0.06, 9); } }
      frame(-3.2, 1.86, 16.17, Math.PI, 1.5, 0.72, art(600, 288, "#2f4a68", ["#476a86", "#315468", "#1f3b45"], "#fff1cc"));
      // Dresser with a mirror and a tiny tree
      const d = at(-2.28, 10.68); drawers(d, 1.6, 0.78, 0.46, 3, 2, wood, mat("#7d5239")); const rim = cyl(d, 0.46, 0.46, 0.04, mat("#c9a24b"), 0, 1.5, -0.24, 26); rim.rotation.x = Math.PI / 2; const glass = cyl(d, 0.4, 0.4, 0.045, mat("#b9cbc8", { emissive: "#5f7674", emissiveIntensity: 0.4 }), 0, 1.5, -0.237, 26); glass.rotation.x = Math.PI / 2;
      cyl(d, 0.06, 0.05, 0.07, mat("#a8603f"), -0.6, 0.91, 0, 9); for (let i = 0; i < 3; i++) cyl(d, 0, 0.13 - i * 0.03, 0.17, mat("#2f6e4e"), -0.6, 1.02 + i * 0.1, 0, 8); for (let i = 0; i < 9; i++) ball(d, 0.011, bright(["#ffd27a", "#ff8a7a", "#8fd8ff"][i % 3], 2), -0.6 + Math.cos(i * 2.4) * (0.115 - i * 0.009), 0.98 + i * 0.03, Math.sin(i * 2.4) * (0.115 - i * 0.009), 5).castShadow = false;
      box(d, 0.22, 0.1, 0.15, mat("#8f2f3a"), 0.5, 0.92, 0.02); ball(d, 0.012, brass, 0.5, 0.93, 0.1, 6); for (const [x, k, t] of [[0.2, "#d98aa8", 0.12], [0.28, "#8fbcd0", 0.16]]) cyl(d, 0.022, 0.03, t, mat(k), x, 0.875 + t / 2, 0.04, 8);
      // Wardrobe in the dressing area
      const w = at(0.15, 10.72); box(w, 2.3, 2.15, 0.6, wood, 0, 1.13, 0); box(w, 2.4, 0.08, 0.66, dark, 0, 2.24, 0); box(w, 2.24, 0.08, 0.54, dark, 0, 0.04, 0); for (let i = 0; i < 4; i++) { const x = -0.84 + i * 0.56; box(w, 0.5, 1.95, 0.025, mat("#7d5239"), x, 1.14, 0.305); box(w, 0.34, 0.8, 0.02, wood, x, 1.6, 0.322); box(w, 0.34, 0.8, 0.02, wood, x, 0.66, 0.322); box(w, 0.018, 0.16, 0.03, brass, x + (i % 2 ? -0.2 : 0.2), 1.12, 0.335); }
      // Reading corner: armchair, footstool and a floor lamp
      const c = at(-4.38, 11.1, 0.85), rose = mat("#a8505a"), rose2 = mat("#b9646c"); box(c, 0.78, 0.26, 0.72, rose, 0, 0.27, 0); box(c, 0.78, 0.66, 0.17, rose, 0, 0.68, -0.3); box(c, 0.5, 0.13, 0.52, rose2, 0, 0.45, 0.05); for (const s of [-1, 1]) { box(c, 0.15, 0.36, 0.72, rose, s * 0.34, 0.44, 0); for (const z of [-0.28, 0.28]) box(c, 0.06, 0.14, 0.06, dark, s * 0.32, 0.07, z); } const th = box(c, 0.5, 0.34, 0.03, cream, 0.05, 0.9, -0.2); th.rotation.x = -0.1;
      cyl(house, 0.14, 0.16, 0.03, dark, -4.72, 0.02, 12.05, 12); cyl(house, 0.015, 0.015, 1.45, brass, -4.72, 0.75, 12.05, 6); cyl(house, 0.13, 0.22, 0.26, mat("#ffe3b0", { emissive: "#ffb35c", emissiveIntensity: 1.2 }), -4.72, 1.55, 12.05, 12).castShadow = false;
      // Bookshelf with a plant, across from the wardrobe
      const s = at(-0.62, 12.4, Math.PI); box(s, 1.1, 0.8, 0.03, dark, 0, 0.4, -0.17); for (const x of [-0.54, 0, 0.54]) box(s, 0.04, 0.8, 0.36, wood, x, 0.4, 0); for (const y of [0.03, 0.4, 0.79]) box(s, 1.12, 0.04, 0.38, wood, 0, y, 0); for (let r = 0; r < 2; r++) for (let i = 0; i < 12; i++) { const k = h.speck(i + r * 31 + 7), t = 0.2 + k * 0.1, x = -0.49 + i * 0.083 + (i > 5 ? 0.03 : 0); if (i % 6 < 5) box(s, 0.06, t, 0.24, mat(["#46647d", "#c98b43", "#8f2f3a", "#3f8f7a", "#e8dcc6"][(k * 83 | 0) % 5]), x, 0.05 + r * 0.37 + t / 2, 0.02, false); }
      cyl(s, 0.12, 0.09, 0.2, cream, 0.26, 0.91, 0, 10); for (let i = 0; i < 8; i++) { const l = ball(s, 0.11, mat(i % 2 ? "#3c7a55" : "#2f6447"), 0.26 + Math.cos(i * 2.4) * 0.1, 1.08 + i * 0.045, Math.sin(i * 2.4) * 0.1, 6); l.scale.set(0.5, 1.5, 0.4); l.rotation.set(0.3, i * 2.4, 0.5); }
      frame(-1.43, 1.7, 14.1, -Math.PI / 2, 0.7, 0.54, art(280, 216, "#e8b27a", ["#b9705a", "#7f4a55", "#43384f"], "#fff6dc")); frame(2.2, 1.65, 10.43, 0, 0.44, 0.56, art(176, 224, "#9fc4b4", ["#6f9f88", "#48796a", "#2c5449"], "#fff4cc"), white); ceilingLamp(-3.2, 12.5, 0.3); ceilingLamp(0.5, 11.6, 0.17);
    }

    // ---------- the private bathroom of the master bedroom: double sinks, glass shower, a free-standing bath ----------
    function ensuite() {
      const [x0, z0, x1, z1] = wing.ensuite, paint = mat("#e6dfd0"), china = mat("#f8f6f1"), gold = mat("#cfa653"), stone = mat("#ece7dd"), walnut = mat("#5f3f2c"), walnut2 = mat("#714c36"), water = mat("#a8dbe8", { emissive: "#4f9fb8", emissiveIntensity: 0.25 });
      const slabs = canvasTex(512, 512, g => {             // big pale stone tiles with soft veins
        for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { g.fillStyle = "#b9b3a6"; g.fillRect(i * 128, j * 128, 128, 128); g.fillStyle = ["#efebe2", "#e8e3d8", "#f3f0e8"][(i * 2 + j) % 3]; g.fillRect(i * 128 + 2, j * 128 + 2, 124, 124); g.save(); g.beginPath(); g.rect(i * 128 + 2, j * 128 + 2, 124, 124); g.clip(); g.strokeStyle = "rgba(150,145,140,.35)"; for (let k = 0; k < 3; k++) { const a = h.speck(i * 7 + j * 13 + k) * 128, b = h.speck(i * 5 + j * 3 + k + 40) * 128; g.lineWidth = 1 + h.speck(i + j + k) * 2; g.beginPath(); g.moveTo(i * 128 + a, j * 128); g.quadraticCurveTo(i * 128 + 64, j * 128 + 64 + (k - 1) * 30, i * 128 + b, j * 128 + 128); g.stroke(); } g.restore(); }
      });
      slabs.wrapS = slabs.wrapT = T.RepeatWrapping; slabs.repeat.set(1.25, 1.5); shell(wing.ensuite, paint, { n: [inner.ensuite], s: [ensuiteWindow] }, new T.MeshStandardMaterial({ map: slabs, roughness: 0.3 }));
      // Glossy green tiles to shoulder height, full height in the shower
      const glaze = canvasTex(256, 256, g => { g.fillStyle = "#c9c6b4"; g.fillRect(0, 0, 256, 256); for (let j = 0; j < 8; j++) for (let i = -1; i < 4; i++) { const k = h.speck(i * 3 + j * 11 + 60); g.fillStyle = ["#2f5f55", "#35695e", "#2a564d", "#3b7266"][k * 4 | 0]; g.fillRect(i * 64 + (j % 2) * 32 + 1, j * 32 + 1, 62, 30); } }); glaze.wrapS = glaze.wrapT = T.RepeatWrapping; const tile = new T.MeshStandardMaterial({ map: glaze, roughness: 0.28 });
      const clad = (axis, line, a, b, lo, hi, s) => { const o = add(house, new T.PlaneGeometry(b - a, hi - lo), tile, axis === "x" ? (a + b) / 2 : line, (lo + hi) / 2, axis === "x" ? line : (a + b) / 2, false); o.rotation.y = axis === "x" ? (s > 0 ? 0 : Math.PI) : s * Math.PI / 2; const uv = o.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (b - a) / 0.8, uv.getY(i) * (hi - lo) / 0.8); };
      const H = 1.2, gap = [inner.ensuite.a - 0.1, inner.ensuite.b + 0.1];
      clad("x", z0 + 0.024, x0, gap[0], 0.13, H, 1); clad("x", z0 + 0.024, gap[1], x1, 0.13, H, 1); clad("x", z1 - 0.024, x0 + 1.02, x1, 0.13, H, -1); clad("z", x1 - 0.024, z0, z1, 0.13, H, -1); clad("z", x0 + 0.024, z0, z1 - 1.12, 0.13, H, 1); clad("z", x0 + 0.024, z1 - 1.12, z1, 0.02, low - 0.1, 1); clad("x", z1 - 0.024, x0, x0 + 1.02, 0.02, low - 0.1, -1);
      for (const [x, z, w, d] of [[(x0 + gap[0]) / 2, z0 + 0.03, gap[0] - x0, 0.03], [(gap[1] + x1) / 2, z0 + 0.03, x1 - gap[1], 0.03], [(x0 + 1.02 + x1) / 2, z1 - 0.03, x1 - x0 - 1.02, 0.03], [x1 - 0.03, (z0 + z1) / 2, 0.03, z1 - z0], [x0 + 0.03, (z0 + z1 - 1.12) / 2, 0.03, z1 - z0 - 1.12]]) box(house, w, 0.03, d, gold, x, H + 0.01, z, false);
      // Frosted window above the bath
      { const o = ensuiteWindow, c = (o.a + o.b) / 2, y = (o.y0 + o.y1) / 2; casing("x", 16.18, o, 0.05, 0.08, true); box(house, o.b - o.a, o.y1 - o.y0, 0.03, mat("#8fa6c9", { emissive: "#6f8fc4", emissiveIntensity: 0.45 }), c, y, 16.185, false); box(house, 0.035, o.y1 - o.y0, 0.06, white, c, y, 16.18, false); box(house, o.b - o.a, 0.035, 0.06, white, c, y, 16.18, false); }

      // Floating walnut counter with two bowls and two round mirrors lit from behind
      const v = at(-0.93, 13.92, Math.PI / 2); box(v, 1.72, 0.42, 0.5, walnut, 0, 0.56, 0); for (let i = 0; i < 4; i++) { box(v, 0.405, 0.36, 0.02, walnut2, -0.63 + i * 0.42, 0.56, 0.255); box(v, 0.16, 0.018, 0.03, gold, -0.63 + i * 0.42, 0.68, 0.275); } box(v, 1.78, 0.05, 0.54, stone, 0, 0.795, 0); box(v, 1.6, 0.02, 0.03, bright("#ffdca8", 1.2), 0, 0.335, 0.1, false);
      for (const x of [-0.45, 0.45]) {
        cyl(v, 0.19, 0.12, 0.12, china, x, 0.88, 0.04, 22); cyl(v, 0.165, 0.12, 0.02, mat("#dde4e2"), x, 0.934, 0.04, 22); cyl(v, 0.016, 0.016, 0.3, gold, x, 0.97, -0.2, 8); const t = box(v, 0.026, 0.022, 0.2, gold, x, 1.11, -0.11); t.rotation.x = 0.1; box(v, 0.05, 0.014, 0.014, gold, x + 0.05, 1.0, -0.2);
        const halo = cyl(v, 0.35, 0.35, 0.02, bright("#ffe7bf", 1.5), x, 1.62, -0.235, 30); halo.rotation.x = Math.PI / 2; halo.castShadow = false; const rim = cyl(v, 0.325, 0.325, 0.03, gold, x, 1.62, -0.225, 30); rim.rotation.x = Math.PI / 2; const gl = cyl(v, 0.305, 0.305, 0.034, mat("#c4d4d2", { emissive: "#6f8988", emissiveIntensity: 0.45 }), x, 1.62, -0.224, 30); gl.rotation.x = Math.PI / 2;
        for (const [o, w] of [[-0.07, 0.045], [0.02, 0.018]]) { const s = box(v, w, 0.36, 0.002, mat("#eaf3f2", { emissive: "#a9bdbb", emissiveIntensity: 0.5 }), x + o, 1.63, -0.205, false); s.rotation.z = -0.5; }
      }
      cyl(v, 0.032, 0.036, 0.12, mat("#35695e"), -0.1, 0.88, -0.1, 10); box(v, 0.05, 0.012, 0.014, gold, -0.08, 0.965, -0.1); cyl(v, 0.035, 0.03, 0.1, stone, 0.1, 0.87, -0.12, 9); for (const [i, c] of ["#cfa653", "#35695e"].entries()) { const b = box(v, 0.012, 0.17, 0.012, mat(c), 0.09 + i * 0.02, 0.95, -0.12); b.rotation.z = (i - 0.5) * 0.3; } cyl(v, 0.05, 0.04, 0.09, china, 0.8, 0.865, -0.1, 10); for (let i = 0; i < 5; i++) { const s = cyl(v, 0.005, 0.005, 0.18, mat("#3c7a55"), 0.8 + (i - 2) * 0.018, 0.98, -0.1, 4); s.rotation.z = -(i - 2) * 0.14; ball(v, 0.024, mat(i % 2 ? "#f4ead8" : "#e6b9c0"), 0.8 + (i - 2) * 0.034, 1.075 - Math.abs(i - 2) * 0.01, -0.1, 7); }

      // Walk-in shower in the corner
      const sx = x0 + 0.5, sz = z1 - 0.55, clear = new T.MeshBasicMaterial({ color: "#bfe6ee", transparent: true, opacity: 0.13, depthWrite: false, side: T.DoubleSide });
      box(house, 1, 0.05, 1.1, stone, sx, 0.03, sz, false); box(house, 0.86, 0.012, 0.96, mat("#cfc9bb"), sx, 0.058, sz, false); box(house, 0.3, 0.014, 0.06, gold, sx, 0.064, sz + 0.3, false);
      add(house, new T.PlaneGeometry(1.1, 2), clear, x0 + 1, 1.06, sz, false).rotation.y = Math.PI / 2; add(house, new T.PlaneGeometry(0.5, 2), clear, x0 + 0.75, 1.06, z1 - 1.1, false); for (const [x, z] of [[x0 + 1, z1 - 1.1], [x0 + 0.5, z1 - 1.1]]) box(house, 0.025, 2.02, 0.025, gold, x, 1.05, z, false); box(house, 0.03, 0.03, 1.1, gold, x0 + 1, 2.07, sz, false); box(house, 1, 0.03, 0.03, gold, sx, 2.07, z1 - 1.1, false);
      cyl(house, 0.012, 0.012, 1.15, gold, sx, 1.55, z1 - 0.06, 7); const arm = cyl(house, 0.012, 0.012, 0.34, gold, sx, 2.13, z1 - 0.23, 7); arm.rotation.x = Math.PI / 2; cyl(house, 0.14, 0.14, 0.02, gold, sx, 2.1, z1 - 0.4, 20); for (const k of [-1, 1]) { const q = cyl(house, 0.03, 0.03, 0.04, gold, sx + k * 0.1, 1.08, z1 - 0.06, 10); q.rotation.x = Math.PI / 2; }
      box(house, 0.1, 0.02, 0.34, stone, x0 + 0.08, 1.2, sz, false); for (const [z, c, t] of [[-0.1, "#e6b9c0", 0.16], [0, "#cfa653", 0.19], [0.1, "#8fbcd0", 0.14]]) cyl(house, 0.03, 0.03, t, mat(c), x0 + 0.08, 1.21 + t / 2, sz + z, 9);

      // Free-standing bath under the window, with a tray across it
      const b = at(0.76, 15.74), side = [[0, 0.5, 1], [0.1, 0.56, 1.02], [0.45, 0.68, 1.1], [0.58, 0.72, 1.14]]; for (let i = 0; i < 3; i++) { const [ya, ra] = side[i], [yb, rb] = side[i + 1], o = cyl(b, rb * 0.5, ra * 0.5, yb - ya, china, 0, (ya + yb) / 2 + 0.03, 0, 26); o.scale.x = 2.15; } const lip = add(b, new T.TorusGeometry(0.355, 0.028, 8, 30), china, 0, 0.61, 0); lip.rotation.x = Math.PI / 2; lip.scale.x = 2.15; const w = cyl(b, 0.325, 0.325, 0.02, water, 0, 0.605, 0, 26); w.scale.x = 2.15; w.castShadow = false; box(b, 0.9, 0.04, 0.4, gold, 0, 0.02, 0);
      for (let i = 0; i < 22; i++) { const a = h.speck(i + 15) * 6.28, r = Math.sqrt(h.speck(i + 80)) * 0.26; ball(b, 0.03 + h.speck(i) * 0.04, mat("#f6fbff", { emissive: "#b9d3e6", emissiveIntensity: 0.3 }), -0.2 + Math.cos(a) * r * 1.6, 0.618, Math.sin(a) * r * 0.9, 7).castShadow = false; }
      box(b, 0.17, 0.02, 0.82, walnut2, 0.28, 0.655, 0); box(b, 0.1, 0.02, 0.15, mat("#8f2f3a"), 0.28, 0.675, -0.12).rotation.y = 0.2; cyl(b, 0.03, 0.03, 0.06, stone, 0.28, 0.695, 0.1, 9); ball(b, 0.014, bright("#ffc46b", 2.2), 0.28, 0.74, 0.1, 6).castShadow = false;
      cyl(b, 0.016, 0.02, 0.92, gold, -0.76, 0.46, -0.37, 8); const sp = box(b, 0.022, 0.022, 0.22, gold, -0.74, 0.91, -0.28); sp.rotation.y = 0.25; box(b, 0.09, 0.02, 0.02, gold, -0.76, 0.8, -0.37);

      // Toilet, a gold towel ladder, rug, and a tall plant
      const t = at(1.6, 14.35, -Math.PI / 2); box(t, 0.4, 0.38, 0.17, china, 0, 0.62, 0.12); box(t, 0.43, 0.04, 0.2, china, 0, 0.83, 0.12); box(t, 0.08, 0.02, 0.04, gold, 0, 0.86, 0.12); box(t, 0.24, 0.36, 0.3, china, 0, 0.18, 0.28); const bowl = cyl(t, 0.2, 0.13, 0.22, china, 0, 0.31, 0.43, 18); bowl.scale.z = 1.25; const lid2 = cyl(t, 0.2, 0.2, 0.03, white, 0, 0.44, 0.43, 20); lid2.scale.z = 1.28; box(house, 0.03, 0.03, 0.16, gold, 1.55, 0.8, 13.92, false); const roll = cyl(house, 0.055, 0.055, 0.11, cream, 1.51, 0.77, 13.92, 12); roll.rotation.x = Math.PI / 2;
      for (const z of [14.86, 15.2]) box(house, 0.025, 1.3, 0.025, gold, 1.54, 0.95, z); for (let i = 0; i < 6; i++) box(house, 0.02, 0.02, 0.36, gold, 1.54, 0.45 + i * 0.21, 15.03); box(house, 0.06, 0.46, 0.27, mat("#f0e6d2"), 1.52, 1.29, 15.03); box(house, 0.065, 0.05, 0.275, mat("#35695e"), 1.52, 1.12, 15.03, false);
      box(house, 0.62, 0.02, 1.5, mat("#35695e"), -0.28, 0.012, 13.92, false); box(house, 0.5, 0.022, 1.38, mat("#d9cfb8"), -0.28, 0.013, 13.92, false); box(house, 1, 0.02, 0.44, mat("#35695e"), 0.62, 0.012, 15.0, false); box(house, 0.88, 0.022, 0.32, mat("#d9cfb8"), 0.62, 0.013, 15.0, false);
      frame(1.57, 1.72, 13.5, -Math.PI / 2, 0.44, 0.56, art(176, 224, "#f0d2b4", ["#d99a86", "#b56f72", "#7c4f63"], "#fff6dc"), gold); ceilingLamp(0.2, 14.4, 0.24);
    }

    // ---------- utility closet: washer, dryer and a deep sink, entered from the garage ----------
    function utility() {
      const [x0, z0, x1, z1] = PLAN.utility, y = LOW, top = 2.2, paint = mat("#c9d3c4"), metal = mat("#e9edee"), grey = mat("#b9c1c6"), chrome = mat("#c3ccd4"), hole = [inner.utility];
      for (const [axis, line, a, b, s, hs] of [["x", z0, x0, x1, 1, []], ["x", z1, x0, x1, -1, []], ["z", x0, z0, z1, 1, []], ["z", x1, z0, z1, -1, hole]]) { wall(axis, line + s * 0.005, a, b, y, top, 0.03, paint, hs); wall(axis, line + s * 0.03, a, b, y, y + 0.12, 0.04, white, hs.map(o => ({ ...o, a: o.a - 0.1, b: o.b + 0.1 }))); }
      const tiles = canvasTex(128, 128, g => { for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { g.fillStyle = "#8f918c"; g.fillRect(i * 32, j * 32, 32, 32); g.fillStyle = (i + j) % 2 ? "#d9d8cf" : "#a9b3ae"; g.fillRect(i * 32 + 1, j * 32 + 1, 30, 30); } }); tiles.wrapS = tiles.wrapT = T.RepeatWrapping; tiles.repeat.set(1.5, 2.8);
      flat(x0 - 0.05, z0 - 0.05, x1 + 0.2, z1 + 0.05, new T.MeshStandardMaterial({ map: tiles, roughness: 0.45 }), y + 0.014); flat(x0, z0, x1, z1, mat("#e3e0d4"), top).rotation.x = Math.PI / 2;
      box(house, 0.16, 0.06, 1, white, 6.25, top - 0.03, 14.3, false); box(house, 0.1, 0.04, 0.9, bright("#fff3dc", 1.7), 6.25, top - 0.075, 14.3, false);

      // Two machines side by side. The washer is running
      let drum;
      for (const [z, wash] of [[13.2, true], [13.9, false]]) {
        const m = at(5.55, z, Math.PI / 2, y); box(m, 0.64, 0.84, 0.6, metal, 0, 0.46, 0); box(m, 0.62, 0.06, 0.56, grey, 0, 0.03, 0); box(m, 0.64, 0.15, 0.02, mat("#d3dadd"), 0, 0.79, 0.305); box(m, 0.65, 0.025, 0.62, grey, 0, 0.885, 0);
        const ring = add(m, new T.TorusGeometry(0.19, 0.032, 8, 26), wash ? chrome : grey, 0, 0.42, 0.31); ring.castShadow = false; const well = cyl(m, 0.18, 0.18, 0.02, mat("#23303c"), 0, 0.42, 0.297, 24); well.rotation.x = Math.PI / 2;
        const load = new T.Group(); m.add(load); load.position.set(0, 0.42, 0.312); for (let i = 0; i < 9; i++) { const a = i * 0.7, r = 0.05 + h.speck(i + 3) * 0.08, c = ball(load, 0.045 + h.speck(i) * 0.02, mat((wash ? ["#d6404f", "#4f9bb8", "#f4ead8", "#e0a03c"] : ["#f4ead8", "#a9cfd0", "#d98a8f"])[i % (wash ? 4 : 3)]), Math.cos(a) * r, (wash ? 0 : -0.06) + Math.sin(a) * r * (wash ? 1 : 0.5), 0, 7); c.scale.z = 0.25; c.castShadow = false; }
        if (wash) { drum = load; load.userData.live = true; } const glass = add(m, new T.CircleGeometry(0.175, 24), new T.MeshBasicMaterial({ color: "#bfe0f2", transparent: true, opacity: 0.16, depthWrite: false }), 0, 0.42, 0.332, false); glass.renderOrder = 1;
        const dial = cyl(m, 0.04, 0.045, 0.03, chrome, 0.2, 0.79, 0.325, 14); dial.rotation.x = Math.PI / 2; box(m, 0.16, 0.05, 0.01, bright(wash ? "#7fe3c8" : "#54606a", wash ? 1.5 : 0.6), -0.02, 0.79, 0.318, false); for (let i = 0; i < 3; i++) ball(m, 0.011, grey, -0.16 - i * 0.045, 0.79, 0.318, 6); box(m, 0.03, 0.09, 0.03, grey, wash ? 0.215 : -0.215, 0.42, 0.335);
        // Hoses and the dryer's duct
        if (wash) for (const [k, c] of [[-0.1, "#c9303c"], [0.04, "#3f6fb0"]]) { cyl(m, 0.014, 0.014, 0.36, mat(c), k, 1.06, -0.3, 6); cyl(m, 0.025, 0.025, 0.03, mat(c), k, 1.24, -0.29, 8); } else for (let i = 0; i < 9; i++) cyl(m, 0.06, 0.06, 0.05, i % 2 ? grey : chrome, 0.1, 0.94 + i * 0.05, -0.24, 10);
      }
      // Folded washing and a basket on top
      for (const [i, c] of ["#4f9bb8", "#f4ead8", "#d98a8f", "#e0a03c"].entries()) box(house, 0.34, 0.045, 0.28, mat(c), 5.52, y + 0.925 + i * 0.047, 13.95).rotation.y = (i % 2 - 0.5) * 0.08;
      const tub = (x, yy, z, m) => { const b = at(x, z, 0.1, yy); for (const s of [-1, 1]) { box(b, 0.46, 0.24, 0.025, m, 0, 0.13, s * 0.15); box(b, 0.025, 0.24, 0.3, m, s * 0.22, 0.13, 0); } box(b, 0.44, 0.02, 0.3, m, 0, 0.02, 0); box(b, 0.5, 0.03, 0.34, m, 0, 0.255, 0); for (let i = 0; i < 6; i++) { const c = ball(b, 0.09, mat(["#46647d", "#c23f4c", "#f4ead8", "#3f8f7a"][i % 4]), -0.14 + (i % 3) * 0.14, 0.25, -0.06 + (i > 2 ? 0.12 : 0), 7); c.scale.y = 0.55; } };
      tub(6.73, y, 13.02, mat("#f0ece0"));

      // Deep utility sink on legs
      const s = at(5.55, 14.96, Math.PI / 2, y), china = mat("#f2f2ec"); for (const a of [-0.28, 0.28]) for (const b of [-0.22, 0.22]) box(s, 0.045, 0.5, 0.045, grey, a, 0.25, b); box(s, 0.68, 0.05, 0.56, china, 0, 0.5, 0); for (const k of [-1, 1]) { box(s, 0.68, 0.36, 0.045, china, 0, 0.68, k * 0.26); box(s, 0.045, 0.36, 0.56, china, k * 0.32, 0.68, 0); } box(s, 0.72, 0.03, 0.07, white, 0, 0.865, 0.265); box(s, 0.72, 0.03, 0.07, white, 0, 0.865, -0.265); for (const k of [-1, 1]) box(s, 0.07, 0.03, 0.56, white, k * 0.325, 0.865, 0);
      box(s, 0.6, 0.01, 0.48, mat("#9fd6e6", { emissive: "#4f9fb8", emissiveIntensity: 0.2 }), 0, 0.63, 0, false); cyl(s, 0.016, 0.02, 0.28, chrome, 0, 1.0, -0.25, 8); const neck = add(s, new T.TorusGeometry(0.09, 0.014, 6, 14, Math.PI), chrome, 0, 1.13, -0.16); neck.rotation.y = Math.PI / 2; for (const k of [-1, 1]) { cyl(s, 0.022, 0.022, 0.05, chrome, k * 0.1, 0.9, -0.25, 8); box(s, 0.07, 0.016, 0.02, chrome, k * 0.1, 0.93, -0.25); } cyl(s, 0.03, 0.03, 0.46, grey, 0, 0.25, 0, 8);
      box(s, 0.1, 0.04, 0.07, mat("#e0a03c"), 0.25, 0.9, 0.26); cyl(s, 0.035, 0.035, 0.13, mat("#4fb893"), -0.27, 0.945, -0.25, 9); const cloth = box(s, 0.24, 0.3, 0.02, mat("#a9cfd0"), -0.12, 0.72, 0.295); cloth.rotation.x = -0.04; cyl(s, 0.13, 0.1, 0.24, mat("#c9303c"), 0.02, 0.13, 0.06, 12);   // bucket below

      // Shelf with soap above the machines, and a rail with shirts drying
      box(house, 0.3, 0.035, 2.3, wood, 5.36, y + 1.72, 14.1); for (const z of [13.1, 14.1, 15.1]) box(house, 0.24, 0.16, 0.03, wood, 5.34, y + 1.63, z);
      const soap = [[13.15, 0.15, 0.28, "#e8792f"], [13.36, 0.14, 0.24, "#4f9bb8"], [13.56, 0.13, 0.2, "#f4ead8"], [14.95, 0.16, 0.22, "#c9566a"], [15.14, 0.12, 0.26, "#5fa56b"]]; for (const [z, w, t, c] of soap) { box(house, 0.16, t, w, mat(c), 5.36, y + 1.74 + t / 2, z); cyl(house, 0.03, 0.03, 0.04, white, 5.36, y + 1.76 + t, z, 8); box(house, 0.005, t * 0.45, w * 0.7, cream, 5.443, y + 1.74 + t * 0.48, z, false); }
      const rod = cyl(house, 0.014, 0.014, 1.0, chrome, 5.5, y + 1.56, 14.3, 7); rod.rotation.x = Math.PI / 2;
      [["#c23f4c", 13.95], ["#46647d", 14.16], ["#e8dcc6", 14.37], ["#3f8f7a", 14.58]].forEach(([c, z]) => { box(house, 0.3, 0.34, 0.035, mat(c), 5.5, y + 1.34, z); for (const k of [-1, 1]) { const a = box(house, 0.17, 0.09, 0.032, mat(c), 5.5 + k * 0.2, y + 1.44, z); a.rotation.z = -k * 0.55; } cyl(house, 0.006, 0.006, 0.07, steel, 5.5, y + 1.54, z, 5); });

      // Shelves at the back with towels and paper, a broom, a mop and an ironing board
      const r = at(6.1, 15.98, Math.PI, y); for (const x of [-0.86, 0.3]) box(r, 0.04, 2.1, 0.36, white, x, 1.05, 0); for (const t of [0.12, 0.62, 1.12, 1.62, 2.08]) box(r, 1.2, 0.035, 0.38, white, -0.28, t, 0);
      for (let k = 0; k < 2; k++) for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) box(r, 0.25, 0.085, 0.28, mat(["#a9cfd0", "#f0d9a8", "#d98a8f", "#f4ead8", "#8fb5a5"][(i + j * 2 + k * 3) % 5]), -0.7 + i * 0.28, 0.19 + k * 0.5 + j * 0.09, 0); for (let i = 0; i < 6; i++) { const q = cyl(r, 0.06, 0.06, 0.11, white, -0.72 + i * 0.13 + (i > 3 ? -0.455 : 0), 1.195 + (i > 3 ? 0.11 : 0), 0.05, 12); q.castShadow = false; } box(r, 0.36, 0.22, 0.28, mat("#a56b46"), 0.06, 1.25, 0); box(r, 0.5, 0.26, 0.3, mat("#3f6f9a"), -0.55, 1.77, 0); box(r, 0.34, 0.2, 0.28, mat("#c98b43"), 0.02, 1.74, 0);
      const broom = (x, z, c, head, tilt) => { const p = cyl(house, 0.013, 0.013, 1.35, wood, x, y + 0.8, z, 6); p.rotation.x = tilt; box(house, 0.26, 0.15, 0.07, mat(c), x, y + 0.1, z - 0.06 * Math.sign(tilt || 1)); if (head) for (let i = 0; i < 5; i++) cyl(house, 0.02, 0.028, 0.16, mat("#e9e4d4"), x - 0.1 + i * 0.05, y + 0.08, z - 0.06, 5); };
      broom(5.38, 16.08, "#e0a03c", false, 0.03); broom(6.68, 12.87, "#8f7a4f", true, 0.02);
      const ib = at(6.93, 15.72, -Math.PI / 2, y); const top2 = box(ib, 0.34, 1.25, 0.035, mat("#c9566a"), 0, 0.86, 0.02); top2.rotation.x = -0.05; cyl(ib, 0.17, 0.17, 0.035, mat("#c9566a"), 0, 1.48, -0.01, 14).rotation.x = Math.PI / 2 - 0.05; for (const k of [-1, 1]) { const l = cyl(ib, 0.012, 0.012, 0.9, steel, k * 0.08, 0.5, 0.06, 5); l.rotation.z = k * 0.22; }
      return drum;
    }

    // ---------- garage ----------
    function garage() {
      const { x1, z0, z1 } = GARAGE, y = LOW, xa = 5.23, xb = x1 - 0.12, za = z0 + 0.12, zb = z1 - 0.12, top = 2.28, grey = mat("#8b8f98"), rubber = mat("#26262c");
      const slab = canvasTex(512, 512, (g, w) => { g.fillStyle = "#8f9097"; g.fillRect(0, 0, w, w); for (let i = 0; i < 900; i++) { g.fillStyle = h.speck(i) > 0.5 ? "rgba(255,255,255,.07)" : "rgba(30,30,45,.09)"; g.fillRect(h.speck(i + 1e3) * w, h.speck(i + 2e3) * w, 3 + h.speck(i) * 9, 3 + h.speck(i + 9) * 6); } g.strokeStyle = "rgba(50,50,60,.55)"; g.lineWidth = 3; for (const k of [w / 2, 1]) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, w); g.moveTo(0, k); g.lineTo(w, k); g.stroke(); } g.fillStyle = "rgba(25,22,28,.35)"; g.beginPath(); g.ellipse(w * 0.55, w * 0.65, 42, 26, 0.3, 0, 7); g.fill(); });
      flat(5.2, za, x1, zb, new T.MeshStandardMaterial({ map: slab, roughness: 0.6 }), y + 0.012); const c = flat(xa, za, xb, zb, mat("#d8d3c6"), top); c.rotation.x = Math.PI / 2;
      for (let i = 0; i < 5; i++) box(house, 0.09, 0.14, zb - za, mat("#b48c5f"), 6 + i * 1.25, top - 0.07, (za + zb) / 2, false);
      for (const z of [10.6, 13.4]) { box(house, 1.5, 0.05, 0.3, white, 8.4, top - 0.19, z, false); for (const s of [-1, 1]) box(house, 1.4, 0.04, 0.06, bright("#fff3dc", 1.8), 8.4, top - 0.23, z + s * 0.07, false); }
      // Landing and steps from the hallway door
      const sz = (STEPS.z0 + STEPS.z1) / 2, sw = STEPS.z1 - STEPS.z0; box(house, STEPS.x0 - 5.2, 0.06, sw, plank, (5.2 + STEPS.x0) / 2, -0.03, sz); box(house, STEPS.x0 - 5.26, -y - 0.06, sw - 0.06, mat("#5b4532"), (5.2 + STEPS.x0) / 2, y / 2 - 0.03, sz, false);
      for (let i = 0; i < 3; i++) { const t = y * (i + 1) / 4, x = STEPS.x0 + 0.4 * (i + 0.5); box(house, 0.43, 0.05, sw, plank, x, t - 0.025, sz); box(house, 0.34, t - y, sw - 0.06, mat("#5b4532"), x, (t + y) / 2 - 0.05, sz, false); }
      const a = Math.atan(-y / 1.2), L = Math.hypot(y, 1.2); rail(5.3, STEPS.z1, STEPS.x0, STEPS.z1); rail(5.3, STEPS.z0, STEPS.x0, STEPS.z0);
      for (const z of [STEPS.z0, STEPS.z1]) { box(house, 0.07, 0.96, 0.07, white, STEPS.x0, 0.48, z); box(house, 0.07, 0.96, 0.07, white, STEPS.x1 - 0.05, y + 0.48, z); for (const hh of [0.2, 0.88]) { const r = box(house, L, 0.05, 0.06, white, STEPS.x0 + 0.58, y / 2 + hh, z); r.rotation.z = -a; } for (let i = 1; i < 6; i++) box(house, 0.035, 0.66, 0.035, white, STEPS.x0 + 1.2 * i / 6, y * i / 6 + 0.54, z); }

      // The car: a low red electric sedan, nose to the big door, plugged in at the back. See car.js
      auto = window.buildCar(h, at(8.85, 12.9, 0, y));

      // Wall charger, with its cable across the floor to the back of the car
      box(house, 0.1, 0.34, 0.16, mat("#eef0f0"), 5.3, y + 1.25, 13.31); box(house, 0.012, 0.22, 0.025, bright("#58e08a", 1.7), 5.356, y + 1.27, 13.31, false); box(house, 0.03, 0.1, 0.1, black, 5.36, y + 1.02, 13.31); const port = [6.98, y + 0.76, 13.72], cable = new T.CatmullRomCurve3([[5.37, y + 1.0, 13.31], [5.42, y + 0.5, 13.33], [5.55, y + 0.05, 13.4], [6.0, y + 0.03, 13.72], [6.5, y + 0.03, 14.05], [6.9, y + 0.1, 14.08], [6.99, y + 0.5, 13.9], port].map(q => new T.Vector3(...q)));
      const lead = auto.cable = new T.Group(); house.add(lead); lead.userData.live = true; add(lead, new T.TubeGeometry(cable, 40, 0.016, 6), black); const plug = cyl(lead, 0.03, 0.026, 0.12, black, port[0], port[1], port[2] + 0.04, 9); plug.rotation.x = Math.PI / 2; ball(lead, 0.014, bright("#58e08a", 2), port[0] + 0.06, port[1] + 0.02, port[2] + 0.005, 6).castShadow = false;
      // The sledge hangs on the wall above the bicycle now
      for (let i = 0; i < 4; i++) box(house, 0.025, 0.075, 1.15, plank, 5.3, y + 1.72 + i * 0.1, 12.35); for (const k of [0, 1]) { box(house, 0.03, 0.03, 1.3, mat("#b3242f"), 5.345, y + 1.74 + k * 0.26, 12.4); const c = box(house, 0.03, 0.03, 0.24, mat("#b3242f"), 5.39, y + 1.74 + k * 0.26, 13.08); c.rotation.y = 0.6; }

      // Workbench under the window, with tools on the wall
      const w = at(9.2, 9.02, 0, y); box(w, 2.9, 0.07, 0.6, plank, 0, 0.9, 0); for (const x of [-1.38, 0, 1.38]) for (const z of [-0.24, 0.24]) box(w, 0.08, 0.87, 0.08, wood, x, 0.44, z); box(w, 2.8, 0.04, 0.5, wood, 0, 0.28, 0);
      for (const [x, k, s] of [[-1.05, "#b3343f", 0.34], [-0.55, "#46647d", 0.28], [0.5, "#a56b46", 0.36], [1, "#3f8f7a", 0.26]]) box(w, 0.4, s, 0.36, mat(k), x, 0.3 + s / 2, 0);
      box(w, 0.16, 0.14, 0.16, mat("#46647d"), 1.25, 1.0, 0.16); box(w, 0.05, 0.1, 0.2, steel, 1.2, 1.1, 0.16); box(w, 0.05, 0.1, 0.2, steel, 1.31, 1.1, 0.16);   // vice
      box(w, 0.46, 0.18, 0.22, mat("#c9303c"), -0.1, 1.02, 0.02); box(w, 0.28, 0.03, 0.03, black, -0.1, 1.15, 0.02); for (const [x, k] of [[-1.25, "#e0a03c"], [-1.1, "#4f9bb8"], [-0.95, "#c9303c"]]) { cyl(w, 0.06, 0.06, 0.13, mat(k), x, 1.0, -0.12, 10); cyl(w, 0.062, 0.062, 0.015, steel, x, 1.07, -0.12, 10); }
      box(w, 1.5, 0.95, 0.03, mat("#c9a06a"), 0.95, 1.62, -0.27, false); const tool = (x, yy, hh, k, head) => { box(w, 0.035, hh, 0.03, mat(k), x, yy, -0.235); head && box(w, head, 0.06, 0.035, steel, x, yy + hh / 2, -0.235); };
      tool(0.4, 1.66, 0.3, "#a56b46", 0.16); tool(0.62, 1.64, 0.34, "#b3343f", 0.1); tool(0.82, 1.7, 0.24, "#e0a03c"); tool(0.94, 1.7, 0.24, "#3f8f7a"); tool(1.06, 1.7, 0.24, "#46647d"); const sw1 = box(w, 0.36, 0.12, 0.012, steel, 1.38, 1.6, -0.24); sw1.rotation.z = 0.2; box(w, 0.1, 0.15, 0.03, wood, 1.56, 1.64, -0.235); add(w, new T.TorusGeometry(0.12, 0.022, 6, 16), mat("#e07a2f"), 0.62, 1.36, -0.23); add(w, new T.TorusGeometry(0.09, 0.02, 6, 14), mat("#3a3a44"), 1.1, 1.36, -0.23);

      // Shelves along the far wall
      const r = at(7.35, 15.06, Math.PI, y); for (const x of [-2, -0.67, 0.67, 2]) for (const z of [-0.18, 0.18]) box(r, 0.05, 2.1, 0.05, grey, x, 1.05, z); for (const t of [0.15, 0.78, 1.41, 2.02]) box(r, 4.05, 0.04, 0.44, grey, 0, t, 0);
      const crate = (x, yy, w1, hh, k, label) => { box(r, w1, hh, 0.36, mat(k), x, yy + 0.02 + hh / 2, 0); if (label) box(r, w1 * 0.5, hh * 0.32, 0.01, cream, x, yy + 0.02 + hh * 0.5, 0.185, false); };
      [[-1.7, 0.15, 0.5, 0.42, "#a56b46", 1], [-1.1, 0.15, 0.48, 0.34, "#b57f55", 1], [-0.3, 0.15, 0.56, 0.46, "#3f6f9a"], [0.35, 0.15, 0.5, 0.36, "#a56b46", 1], [1.05, 0.15, 0.52, 0.44, "#c9303c"], [1.7, 0.15, 0.46, 0.3, "#b57f55", 1],
        [-1.68, 0.78, 0.52, 0.4, "#2f6e4e", 1], [-1.05, 0.78, 0.5, 0.3, "#c9303c", 1], [0.95, 0.78, 0.56, 0.42, "#a56b46", 1], [1.65, 0.78, 0.5, 0.34, "#46647d"], [-1.5, 1.41, 0.7, 0.34, "#b57f55", 1], [0.1, 1.41, 0.52, 0.4, "#7b4f86"], [1.5, 1.41, 0.66, 0.36, "#a56b46", 1]].forEach(k => crate(...k));
      for (let i = 0; i < 5; i++) { cyl(r, 0.085, 0.085, 0.19, mat(["#f4ead8", "#8fbcd0", "#e0a03c", "#c9566a", "#5fa56b"][i]), -0.48 + i * 0.2, 0.9, 0, 12); cyl(r, 0.088, 0.088, 0.02, steel, -0.48 + i * 0.2, 1.0, 0, 12); } for (let i = 0; i < 9; i++) ball(r, 0.05, mat(["#d6404f", "#e8b84a", "#4f9bb8"][i % 3]), -0.75 + (i % 5) * 0.11, 1.49 + (i > 4 ? 0.09 : 0), (i % 2) * 0.1 - 0.05, 8);

      // Along the house wall: bicycle, skis, snow shovel. Then tyres and bins by the big door
      const b = at(5.5, 12.38, Math.PI / 2, y), teal = mat("#2f8f8a"), tube = (p, q, rad, m) => { const A = new T.Vector3(...p), B = new T.Vector3(...q), v = B.clone().sub(A), o = cyl(b, rad, rad, v.length(), m, 0, 0, 0, 6); o.position.copy(A).addScaledVector(v, 0.5); o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), v.normalize()); };
      for (const x of [-0.52, 0.52]) { add(b, new T.TorusGeometry(0.31, 0.022, 6, 22), rubber, x, 0.33, 0); cyl(b, 0.035, 0.035, 0.08, steel, x, 0.33, 0, 8).rotation.x = Math.PI / 2; for (let i = 0; i < 4; i++) { const s = box(b, 0.008, 0.6, 0.008, steel, x, 0.33, 0, false); s.rotation.z = i * Math.PI / 4; } }
      tube([-0.52, 0.33, 0], [-0.06, 0.32, 0], 0.016, teal); tube([-0.52, 0.33, 0], [-0.18, 0.74, 0], 0.016, teal); tube([-0.06, 0.32, 0], [-0.2, 0.84, 0], 0.02, teal); tube([-0.06, 0.32, 0], [0.38, 0.76, 0], 0.022, teal); tube([-0.17, 0.72, 0], [0.38, 0.78, 0], 0.02, teal); tube([0.52, 0.33, 0], [0.36, 0.9, 0], 0.018, teal); tube([0.36, 0.9, -0.22], [0.36, 0.9, 0.22], 0.014, black); box(b, 0.24, 0.05, 0.13, dark, -0.21, 0.87, 0); cyl(b, 0.08, 0.08, 0.02, steel, -0.06, 0.32, 0.04, 10).rotation.x = Math.PI / 2;
      for (const [z, k] of [[8.84, "#d6404f"], [8.98, "#d6404f"]]) { const s = box(house, 0.025, 1.7, 0.09, mat(k), 5.38, y + 0.86, z); s.rotation.z = 0.08; box(house, 0.03, 0.09, 0.07, black, 5.41, y + 0.8, z); } const sh = cyl(house, 0.016, 0.016, 1.25, wood, 5.36, y + 0.75, 9.2, 6); sh.rotation.z = 0.09; const sb = box(house, 0.04, 0.34, 0.34, mat("#4f7fb0"), 5.45, y + 0.2, 9.2); sb.rotation.z = 0.2;
      for (let i = 0; i < 4; i++) { const t = add(house, new T.TorusGeometry(0.23, 0.095, 8, 18), rubber, 11.05, y + 0.1 + i * 0.185, 14.85); t.rotation.x = Math.PI / 2; }
      for (const [z, k, l] of [[9.0, "#3f6f5a", "#35604d"]]) { box(house, 0.5, 0.86, 0.5, mat(k), 11.15, y + 0.5, z); const o = box(house, 0.54, 0.06, 0.56, mat(l), 11.15, y + 0.96, z); o.rotation.z = 0.05; }
      // Rails and motor for the big door
      for (const z of [9.62, 14.38]) { box(house, 2.4, 0.04, 0.05, steel, xb - 1.25, top - 0.36, z, false); box(house, 0.05, 2.2, 0.05, steel, xb - 0.06, y + 1.1, z, false); } box(house, 2.6, 0.05, 0.05, steel, xb - 1.35, top - 0.18, 12, false); box(house, 0.4, 0.17, 0.26, mat("#c9ced6"), xb - 2.7, top - 0.2, 12, false);
    }
  };
})();
