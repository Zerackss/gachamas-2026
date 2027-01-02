/* The attic: through the doorway beside the theater curtains. The chimney comes down here, so this is where the real fire is. */
(function () {
  const T = THREE, LOW = 3, TOP = 3.5;                   // the floor by the theater, and two steps up over the living room
  const X0 = -3.8, X1 = 5.8, Z0 = -4.08, Z1 = 6.5, DOOR = window.LOFT_PLAN.door, FIRE = { x: -1.9, z: -1.6 };
  window.buildAttic = function (h) {
    const { house, add, box, cyl, ball, mat, bright, canvasTex, bake, solids, speck, white, wood, dark, brass, PITCH } = h;
    const WIN = window.HOUSE_PLAN.atticWindow, glow = add(house, new T.PlaneGeometry(WIN.b - WIN.a, WIN.y1 - WIN.y0), bright("#ffcf7a", 1.25), (WIN.a + WIN.b) / 2, (WIN.y0 + WIN.y1) / 2, Z0 - 0.07, false); glow.rotation.y = Math.PI; glow.userData.live = true;   // from far away it is only a lit pane
    const g = new T.Group(); house.add(g); g.userData.live = true; g.visible = false;   // drawn only while you are up here, so the rest of the house pays nothing
    const roofAt = x => PITCH.low + (PITCH.eave - Math.abs(x - PITCH.mid)) * PITCH.k - 0.2, a = Math.atan(PITCH.k), plank = [mat("#7a5136"), mat("#84593c"), mat("#71492f")], pine = [mat("#8d6846"), mat("#96704c")];
    const brick = mat("#8a4a42"), brick2 = mat("#9c5a4e"), soot = mat("#1d1413"), red = mat("#a8323a"), cream = mat("#efe2c8"), leather = mat("#6b3a2e"), leather2 = mat("#7d4637"), green = mat("#2f6447");
    const flames = add(g, new T.PlaneGeometry(1, 0.8), new T.MeshBasicMaterial({ color: new T.Color(1.3, 1.25, 1.1) }), FIRE.x - 0.12, TOP + 0.6, FIRE.z, false); flames.rotation.y = Math.PI / 2; flames.userData.live = true; flames.visible = false;   // borrows the picture of the fire on the TV, so it costs nothing extra
    const crop = flames.geometry.attributes.uv; for (let i = 0; i < 4; i++) crop.setXY(i, 0.5 + (crop.getX(i) - 0.5) * 0.66, crop.getY(i) * 0.9 + 0.04);
    shell(); hearth(); seats(); junk(); lights(); const door = slider();
    bake(g); g.traverse(o => { o.castShadow = false; });
    // Nothing in here is drawn for someone in the theater while the door is shut
    return { door, show(on, z) { g.visible = on && (z < 6.6 || door.open || door.moving); door.rail.visible = on; glow.visible = !on; }, burn(map) { flames.material.map = map; flames.material.needsUpdate = true; flames.visible = true; } };

    function shell() {
      for (let i = 0, z = Z0; z < 4.3; i++) { const d = Math.min(0.34, 4.3 - z); box(g, X1 - X0, 0.05, d - 0.008, plank[(speck(i) * 3) | 0], 1, TOP - 0.025, z + d / 2); z += 0.34; }
      for (let i = 0, z = 4.9; z < Z1 + 0.1; i++) { const d = Math.min(0.34, Z1 + 0.1 - z); box(g, X1 - X0, 0.05, d - 0.008, plank[(speck(i + 50) * 3) | 0], 1, LOW - 0.025, z + d / 2); z += 0.34; }
      box(g, X1 - X0, 0.04, 10.7, dark, 1, LOW - 0.06, 1.25, false); box(g, X1 - X0, 0.02, 8.3, dark, 1, TOP - 0.06, 0.1, false);
      for (const [z, y] of [[4.75, LOW + 0.167], [4.45, LOW + 0.333]]) { box(g, X1 - X0, 0.045, 0.34, plank[1], 1, y - 0.022, z); box(g, X1 - X0, 0.17, 0.03, cream, 1, y - 0.12, z + 0.14); } box(g, X1 - X0, 0.17, 0.03, cream, 1, TOP - 0.13, 4.29);
      for (const [x, d] of [[X0, 1], [X1, -1]]) box(g, 0.06, roofAt(x) - LOW + 0.1, Z1 - Z0, cream, x - d * 0.03, (roofAt(x) + LOW + 0.1) / 2, (Z0 + Z1) / 2);
      const wall = (z, y0, door) => { const s = new T.Shape(); s.moveTo(X0, y0); s.lineTo(X1, y0); s.lineTo(X1, roofAt(X1) + 0.1); s.lineTo(PITCH.mid, roofAt(PITCH.mid) + 0.1); s.lineTo(X0, roofAt(X0) + 0.1); s.closePath(); if (door) { const o = new T.Path(); o.moveTo(DOOR.a, LOW); o.lineTo(DOOR.a, LOW + DOOR.h); o.lineTo(DOOR.b, LOW + DOOR.h); o.lineTo(DOOR.b, LOW); o.closePath(); s.holes.push(o); } else { const o = new T.Path(); o.moveTo(WIN.a, WIN.y0); o.lineTo(WIN.a, WIN.y1); o.lineTo(WIN.b, WIN.y1); o.lineTo(WIN.b, WIN.y0); o.closePath(); s.holes.push(o); } add(g, new T.ExtrudeGeometry(s, { depth: 0.06, bevelEnabled: false }), cream, 0, 0, z); };
      wall(Z0 - 0.06, LOW, false); wall(Z1 - 0.06, LOW - 0.06, true);
      // Boards under the roof, rafters and a ridge beam
      const slope = (s, z0, z1, up, hh, m) => { const end = s < 0 ? X0 : X1, xm = (end + PITCH.mid) / 2, o = box(g, Math.abs(end - PITCH.mid) / Math.cos(a), hh, z1 - z0, m, xm + s * Math.sin(a) * up, roofAt(xm) + Math.cos(a) * up, (z0 + z1) / 2); o.rotation.z = -s * a; };
      for (const s of [-1, 1]) { for (let i = 0; i < 24; i++) { const d = (Z1 - Z0) / 24; slope(s, Z0 + i * d, Z0 + (i + 1) * d, -0.045 + (i % 2) * 0.012, 0.15, pine[i % 2]); } for (const z of [-3.3, -0.5, 1, 2.5, 4, 5.5]) slope(s, z - 0.06, z + 0.06, -0.15, 0.17, wood); }
      for (const z of [-3.3, -0.5, 1, 2.5, 4, 5.5]) { const y = 6.55, w = (roofAt(PITCH.mid) - y) / PITCH.k; box(g, w * 2, 0.13, 0.1, wood, PITCH.mid, y, z); } box(g, 0.16, 0.2, Z1 - Z0, wood, PITCH.mid, roofAt(PITCH.mid) - 0.14, (Z0 + Z1) / 2);
      solids.push([8.6, 1.5, 0.1, 1, 4.1, -4.2], [5, 1.5, 0.1, 1, 5.6, -4.2]); for (const s of [-1, 1]) solids.push([PITCH.eave / Math.cos(a) * 0.94, 1, 0.1, PITCH.mid + s * (PITCH.eave / 2 - Math.sin(a) * 0.5), PITCH.low + PITCH.eave * PITCH.k / 2 - Math.cos(a) * 0.5, -4.2, -s * a]);   // no moonlight through the end wall
      // The window in the gable. A real hole, with the yard and the sky behind it
      const wide = WIN.b - WIN.a, tall = WIN.y1 - WIN.y0, mx = (WIN.a + WIN.b) / 2, my = (WIN.y0 + WIN.y1) / 2;
      for (const k of [-1, 1]) { box(g, 0.1, tall + 0.2, 0.05, white, mx + k * (wide / 2 + 0.05), my, Z0 + 0.02); box(g, 0.03, tall, 0.14, white, mx + k * (wide / 2 - 0.005), my, Z0 - 0.07); box(g, wide, 0.03, 0.14, white, mx, my + k * (tall / 2 - 0.005), Z0 - 0.07); } box(g, wide + 0.2, 0.1, 0.05, white, mx, WIN.y1 + 0.05, Z0 + 0.02); box(g, wide + 0.3, 0.05, 0.16, white, mx, WIN.y0 - 0.02, Z0 + 0.06);
      add(g, new T.PlaneGeometry(wide, tall), new T.MeshBasicMaterial({ color: "#a9c8ff", transparent: true, opacity: 0.07, depthWrite: false, side: T.DoubleSide }), mx, my, Z0 - 0.09, false);
    }

    // A barn door on a rail, on this side of the wall. It is there even when the rest of the attic is not drawn
    function slider() {
      const s = new T.Group(), leaf = new T.Group(), W = DOOR.b - DOOR.a + 0.1, H = DOOR.h - 0.01, mid = (DOOR.a + DOOR.b) / 2, iron = mat("#2b2a30"), z = 6.375; house.add(s); s.add(leaf); s.userData.live = leaf.userData.live = true;
      for (const x of [DOOR.a + 0.01, DOOR.b - 0.01]) box(s, 0.06, DOOR.h + 0.06, 0.22, white, x, LOW + DOOR.h / 2, 6.52); box(s, W + 0.06, 0.1, 0.24, white, mid, LOW + DOOR.h + 0.04, 6.52);
      box(s, W * 2 + 0.1, 0.05, 0.02, iron, mid - W / 2, LOW + DOOR.h + 0.17, z - 0.045); for (const x of [mid - W * 1.45, mid - W / 2, mid + W * 0.45]) box(s, 0.05, 0.05, 0.12, iron, x, LOW + DOOR.h + 0.17, z + 0.01);
      leaf.position.set(mid, LOW + 0.008, z);
      for (let i = 0; i < 5; i++) box(leaf, W / 5 - 0.006, H, 0.035, i % 2 ? pine[0] : pine[1], (i - 2) * W / 5, H / 2, 0); box(leaf, W - 0.01, H - 0.02, 0.02, wood, 0, H / 2, 0);
      for (const k of [-1, 1]) { for (const y of [0.14, H / 2, H - 0.14]) box(leaf, W - 0.02, 0.13, 0.012, wood, 0, y, k * 0.022); box(leaf, 0.03, 0.26, 0.022, brass, W / 2 - 0.13, 1.02, k > 0 ? 0.025 : -0.036); }
      for (const k of [-1, 1]) { box(leaf, 0.045, 0.36, 0.014, iron, k * W * 0.32, H + 0.08, -0.034); const r = cyl(leaf, 0.06, 0.06, 0.02, iron, k * W * 0.32, H + 0.265, -0.045, 12); r.rotation.x = Math.PI / 2; }
      bake(leaf); bake(s); s.traverse(o => { o.castShadow = false; });
      let open = false, k = 0;
      return {
        name: "attic door", axis: "x", up: true, group: leaf, rail: s, spot: new T.Vector3(mid, LOW + 1.1, 6.5),
        get open() { return open; }, get passable() { return open && k > 0.9; }, get moving() { return k !== (open ? 1 : 0); }, toggle() { open = !open; },
        update(dt) { const was = k; k = Math.max(0, Math.min(1, k + (open ? dt : -dt) / 0.9)); if (k !== was) leaf.position.x = mid - T.MathUtils.smootherstep(k, 0, 1) * W; },
      };
    }

    function hearth() {
      const { x, z } = FIRE, row = (i, y, w, d, off = 0) => box(g, d, 0.2, w, i % 2 ? brick2 : brick, x + (d - 0.9) / 2, y, z + off);
      for (let i = 0; i < 8; i++) { const y = TOP + 0.1 + i * 0.2; if (i > 0 && i < 5) { for (const k of [-1, 1]) row(i, y, 0.36 - (i % 2) * 0.02, 0.9, k * 0.68); box(g, 0.16, 0.2, 1, soot, x - 0.37, y, z); } else row(i, y, 1.72 - (i % 2) * 0.02, 0.9); }
      for (let i = 0; i < 3; i++) box(g, 0.86 - i * 0.02, 0.2, 1.5 - i * 0.3, i % 2 ? brick2 : brick, x, TOP + 1.82 + i * 0.2, z); for (let i = 0; i < 3; i++) box(g, 0.8 - (i % 2) * 0.02, 0.2, 0.8 - (i % 2) * 0.02, i % 2 ? brick : brick2, x, TOP + 2.42 + i * 0.2, z);   // on up through the roof
      box(g, 1.06, 0.09, 2, wood, x + 0.1, TOP + 1.66, z); box(g, 0.6, 0.06, 1.9, mat("#8d8f98"), x + 0.72, TOP + 0.03, z); for (const k of [-1, 1]) box(g, 0.02, 0.8, 0.84, soot, x + 0.02, TOP + 0.6, z + k * 0.5).rotation.y = Math.PI / 2;
      for (const [dx, y, r, k] of [[0.14, 0.27, 0.08, 0], [0.27, 0.26, -0.1, 0.03]]) { const o = cyl(g, 0.07, 0.07, 0.8, mat("#5b3422"), x + dx, TOP + y, z + k, 8); o.rotation.set(Math.PI / 2 + r * 0.6, 0, r); } for (let i = 0; i < 12; i++) ball(g, 0.03, bright(i % 2 ? "#ff7a1e" : "#ffb03a", 1.8), x + 0.05 + speck(i) * 0.3, TOP + 0.23, z - 0.4 + speck(i + 9) * 0.8, 5);
      // Stockings, candles, a garland and a wreath
      for (const [k, c] of [[-0.6, "#c23f4c"], [0, "#3f8f7a"], [0.6, "#e0a03c"]]) { const m = mat(c); box(g, 0.05, 0.26, 0.13, m, x + 0.49, TOP + 1.42, z + k); box(g, 0.05, 0.1, 0.24, m, x + 0.49, TOP + 1.27, z + k + 0.06); box(g, 0.065, 0.07, 0.15, white, x + 0.49, TOP + 1.57, z + k); }
      for (const k of [-0.85, -0.7, 0.82]) { const t = 0.12 + speck(k * 10 + 30) * 0.14; cyl(g, 0.035, 0.035, t, cream, x + 0.3, TOP + 1.7 + t / 2, z + k, 8); ball(g, 0.022, bright("#ffd27a", 2.4), x + 0.3, TOP + 1.74 + t, z + k, 5).scale.y = 1.7; }
      for (let i = 0; i < 26; i++) { const k = i / 25, y = TOP + 1.76 - Math.abs(Math.sin(k * Math.PI * 3)) * 0.06; ball(g, 0.055, green, x + 0.56, y, z - 0.95 + k * 1.9, 5); if (i % 3 === 1) ball(g, 0.025, bright(["#ff6a5a", "#ffd27a", "#7ac8ff"][(i / 3 | 0) % 3], 2), x + 0.62, y, z - 0.95 + k * 1.9, 5); }
      for (let i = 0; i < 14; i++) { const q = i / 14 * 6.283; ball(g, 0.055, green, x + 0.45, TOP + 2.12 + Math.cos(q) * 0.19, z + Math.sin(q) * 0.19, 5); } ball(g, 0.045, red, x + 0.5, TOP + 1.93, z, 6);
    }
    function armchair(x, z, turn) {
      const s = new T.Group(); g.add(s); s.position.set(x, TOP, z); s.rotation.y = turn; box(s, 0.8, 0.28, 0.76, leather, 0, 0.26, 0); box(s, 0.58, 0.14, 0.6, leather2, 0, 0.46, 0.06); const b = box(s, 0.78, 0.74, 0.18, leather, 0, 0.74, -0.32); b.rotation.x = -0.12; for (const k of [-1, 1]) { box(s, 0.16, 0.36, 0.76, leather, k * 0.38, 0.5, 0); ball(s, 0.17, leather2, k * 0.3, 0.98, -0.34, 8); } box(s, 0.5, 0.03, 0.5, red, 0.02, 0.545, 0.1);
    }
    function seats() {
      const rug = (w, d, m, y) => box(g, w, 0.012, d, m, -0.05, TOP + y, FIRE.z); rug(2, 2.5, red, 0.006); rug(1.8, 2.3, cream, 0.012); rug(1.65, 2.15, mat("#7e2630"), 0.018);
      armchair(1.05, -2.5, -Math.PI / 2 - 0.25); armchair(1.05, -0.7, -Math.PI / 2 + 0.25);
      cyl(g, 0.25, 0.25, 0.04, wood, 1.15, TOP + 0.5, FIRE.z, 12); cyl(g, 0.03, 0.05, 0.5, wood, 1.15, TOP + 0.25, FIRE.z, 7); for (const k of [-0.09, 0.1]) { cyl(g, 0.045, 0.04, 0.1, k < 0 ? red : green, 1.1, TOP + 0.57, FIRE.z + k, 10); cyl(g, 0.036, 0.036, 0.01, mat("#4a2a1c"), 1.1, TOP + 0.617, FIRE.z + k, 10); ball(g, 0.014, white, 1.11, TOP + 0.625, FIRE.z + k, 5); }
      const b = ball(g, 0.4, mat("#3f6f9a"), -1.2, TOP + 0.24, 0.45, 12); b.scale.set(1, 0.62, 1); const c = ball(g, 0.3, mat("#4f83b0"), -1.06, TOP + 0.44, 0.58, 12); c.scale.set(1.05, 0.85, 0.7);   // the bean bag that used to stand in the way in the theater
    }
    function junk() {
      const card = mat("#b98a56"), card2 = mat("#a87a48"), tape = mat("#d9c08e"), say = (text, x, y, z, w = 0.56) => { const o = add(g, new T.PlaneGeometry(w, w * 0.42), new T.MeshLambertMaterial({ map: canvasTex(256, 108, (q, cw, ch) => { q.fillStyle = "#efe2c8"; q.fillRect(0, 0, cw, ch); q.fillStyle = "#3a2413"; q.textAlign = "center"; q.textBaseline = "middle"; const rows = text.split("\n"); q.font = `800 ${rows.length > 1 ? 38 : 58}px sans-serif`; rows.forEach((r, i) => q.fillText(r, cw / 2, ch * (i + 0.5) / rows.length, cw - 16)); }) }), x, y, z, false); o.rotation.y = -Math.PI / 2; };
      const crate = (x, y, z, w, hh, d, i) => { box(g, w, hh, d, i % 2 ? card : card2, x, y + hh / 2, z); box(g, w + 0.006, 0.006, 0.08, tape, x, y + hh, z); box(g, 0.006, hh * 0.4, 0.08, tape, x - w / 2 - 0.002, y + hh * 0.8, z); };
      [[4.6, 0, -3.3, 0.8, 0.6, 0.9], [4.55, 0, -2.3, 0.7, 0.7, 0.8], [4.6, 0, -1.4, 0.8, 0.5, 0.8], [4.5, 0, -0.45, 0.6, 0.55, 0.8], [4.7, 0.6, -3.25, 0.6, 0.42, 0.6], [4.62, 0.5, -1.35, 0.55, 0.4, 0.6], [5.3, 0, -2.6, 0.5, 0.5, 1.4], [5.3, 0, -0.8, 0.5, 0.45, 1.2]].forEach(([x, y, z, w, hh, d], i) => crate(x, TOP + y, z, w, hh, d, i));
      say("XMAS 2026", 4.19, TOP + 0.32, -3.3); say("ZERACKS\nDO NOT OPEN", 4.19, TOP + 0.4, -2.3); say("LOST PITY", 4.19, TOP + 0.24, -1.4); say("DUPES", 4.19, TOP + 0.27, -0.45, 0.46);
      // An old trunk
      box(g, 0.7, 0.42, 1.1, mat("#5a3a26"), 4.4, TOP + 0.24, 1.1); const lid = cyl(g, 0.35, 0.35, 1.1, mat("#67432c"), 4.4, TOP + 0.45, 1.1, 14); lid.rotation.x = Math.PI / 2; lid.scale.z = 0.55; for (const k of [-0.4, 0.4]) { box(g, 0.72, 0.44, 0.05, brass, 4.4, TOP + 0.24, 1.1 + k); } box(g, 0.03, 0.14, 0.12, brass, 4.04, TOP + 0.42, 1.1);
      // A small tree, a telescope at the window, a rocking horse, and books along the low wall
      cyl(g, 0.05, 0.06, 0.3, wood, 3, TOP + 0.15, -3.3, 7); for (let i = 0; i < 4; i++) cyl(g, 0.04, 0.5 - i * 0.1, 0.5, green, 3, TOP + 0.5 + i * 0.3, -3.3, 9); for (let i = 0; i < 16; i++) { const r = 0.46 * (1 - i / 19), q = i * 2.4; ball(g, 0.03, bright(["#ff6a5a", "#ffd27a", "#7ac8ff", "#8ff0a4"][i % 4], 2), 3 + Math.cos(q) * r, TOP + 0.3 + i * 0.08, -3.3 + Math.sin(q) * r, 5); }
      for (let i = 0; i < 3; i++) { const q = i * 2.094, o = cyl(g, 0.015, 0.02, 1.15, wood, 1 + Math.cos(q) * 0.17, TOP + 0.55, -3.35 + Math.sin(q) * 0.17, 5); o.rotation.set(-Math.sin(q) * 0.3, 0, Math.cos(q) * 0.3); } const tube = cyl(g, 0.06, 0.045, 0.75, brass, 1, TOP + 1.25, -3.45, 10); tube.rotation.x = -Math.PI / 2 + 0.55;
      const r = new T.Group(); g.add(r); r.position.set(2.5, TOP, 2.8); r.rotation.y = 0.7; const coat = mat("#c98b43"), mane = mat("#5b3422"); box(r, 0.7, 0.24, 0.24, coat, 0, 0.55, 0); const neck = box(r, 0.2, 0.4, 0.16, coat, 0.36, 0.78, 0); neck.rotation.z = -0.4; box(r, 0.32, 0.17, 0.16, coat, 0.53, 0.98, 0); box(r, 0.08, 0.42, 0.06, mane, 0.28, 0.86, 0).rotation.z = -0.4; box(r, 0.08, 0.34, 0.08, mane, -0.4, 0.5, 0).rotation.z = -0.4; box(r, 0.3, 0.05, 0.26, red, -0.02, 0.69, 0);
      for (const k of [-1, 1]) { ball(r, 0.018, dark, 0.56, 1.01, k * 0.082, 5); for (const e of [-1, 1]) box(r, 0.07, 0.42, 0.06, coat, e * 0.28, 0.27, k * 0.11).rotation.z = e * 0.12; for (let i = 0; i < 7; i++) { const q = (i - 3) * 0.2; box(r, 0.2, 0.04, 0.05, wood, Math.sin(q) * 0.95, 0.99 - Math.cos(q) * 0.95, k * 0.13).rotation.z = q; } }
      box(g, 0.36, 0.9, 2.6, wood, -3.35, TOP + 0.45, 2.4); for (let s = 0; s < 2; s++) { box(g, 0.04, 0.36, 2.46, dark, -3.16, TOP + 0.24 + s * 0.42, 2.4); for (let i = 0; i < 26; i++) { const t = 0.22 + speck(i + s * 40) * 0.1; box(g, 0.1, t, 0.065, mat(["#8f2f3a", "#2f5f66", "#c98b43", "#4a4570", "#d9cdb4", "#3c6b4f"][(speck(i + s * 31 + 5) * 6) | 0]), -3.1, TOP + 0.07 + s * 0.42 + t / 2, 1.24 + i * 0.092); } }
      // By the theater: a rolled-up carpet and more boxes
      crate(4.3, LOW, 5.9, 0.9, 0.6, 0.8, 0); crate(4.35, LOW + 0.6, 5.9, 0.6, 0.4, 0.6, 1); crate(3.3, LOW, 6, 0.7, 0.45, 0.6, 1); const roll = cyl(g, 0.13, 0.13, 2.2, mat("#7e2630"), 1.6, LOW + 0.13, 6.25, 12); roll.rotation.z = Math.PI / 2;
    }
    function lights() {                                  // a string of bulbs from rafter to rafter
      const Z = [-3.3, -0.5, 1, 2.5, 4, 5.5], C = ["#ffd27a", "#ff8a6a", "#8fd0ff", "#9ff0b4"]; for (const s of [-1, 1]) for (let j = 0; j < 5; j++) for (let i = 0; i < 6; i++) { const k = i / 6, x = PITCH.mid + s * 1.7; ball(g, 0.035, bright(C[(i + j) % 4], 2), x, roofAt(x) - 0.2 - Math.sin(k * Math.PI) * 0.22, Z[j] + (Z[j + 1] - Z[j]) * k, 6); }
    }
  };
})();
