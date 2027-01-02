/* The corner stairs and the loft under the roof: a small home theater with its own little film. */
(function () {
  const T = THREE;
  // Stairs: from z0 up along the front wall to a corner landing, then back along the end wall to the loft.
  const ST = { x0: 3.5, x1: 6, x2: 7, z0: 10.55, z1: 11.6, z2: 12.6, mid: 1.26, top: 3 };
  const LOFT = { x0: -1.5, x1: 5.4, z0: 6.6, z1: 12.6, edge: 11.5, shaft: 10.85 };
  const DOOR = { a: -1.44, b: -0.64, h: 2.05 };          // beside the curtains, to the attic. See attic.js
  window.LOFT_PLAN = {
    door: DOOR, attic: (x, z) => x > -3.9 && x < 5.9 && z > -4.2 && z <= LOFT.z0,
    // Height of the stairs or loft at a spot, or null. `g` is how high you are now: you can also be underneath
    ground(x, z, g) {
      if (x > ST.x1 && x < 7.1 && z > ST.z0 && z < 12.7) return z < ST.z1 ? ST.mid * (z - ST.z0) / (ST.z1 - ST.z0) : ST.mid;
      if (g > 1.05 && x > ST.x0 && x <= ST.x1 && z > ST.z1 - 0.1 && z < 12.7) return ST.mid + (ST.top - ST.mid) * (ST.x1 - x) / (ST.x1 - ST.x0);
      if (g > 2 && this.attic(x, z)) return ST.top + 0.5 * Math.max(0, Math.min(1, (4.9 - z) / 0.6));   // two steps up over the living room
      return g > 2 && x > LOFT.x0 && x < LOFT.x1 && z > LOFT.z0 && z < LOFT.z1 ? ST.top : null;
    },
    landing: (x, z) => x > 6.25 && x < 6.75 && z > ST.z1 && z < 12.4,
    rects: [[-1.2, 6.9, 3.3, 12.3], [3.2, 6.9, 5.1, 11.2], [3.2, 11.88, 6.4, 12.34], [6.28, 10.2, 6.68, 12.34], [-2.5, 4.4, 4.5, 6.2], [-2.5, -3.75, 4.5, 4.5]],     // where you can be once you are up
    doorway: [-1.14, 6.1, -0.94, 7],                     // and here while the attic door is open
    obstacles: [[0.3, 8.75, 3.5, 9.7], [0.3, 10.2, 3.5, 11.12], [-1.5, 8.7, -0.86, 11], [-1.5, 12.18, -0.1, 12.6], [-0.58, 6.6, 4.55, 7.06], [4.45, 7.5, 5.2, 8.25],
      [-2.6, -2.5, -1.3, -0.7], [0.65, -3, 1.5, -0.2], [-1.58, 0.07, -0.82, 0.83], [4.1, -3.8, 5.8, 0], [4.05, 0.5, 5, 1.7], [2.6, -3.7, 3.4, -2.9], [0.8, -3.7, 1.2, -3.1], [2.1, 2.4, 2.9, 3.2], [2.9, 5.5, 5, 6.5], [0.5, 6.1, 2.7, 6.5]],   // and the attic
    below: [[4.62, 11.6, 6, 12.6], [5.94, 10.5, 6, 11.6]],   // under the stairs, and their railing. Halfway up `rects` takes over: both must leave the same width free, or you get stuck there
  };

  window.buildLoft = function (h) {
    const { house, add, box, cyl, ball, mat, bright, canvasTex, glowTex, solids, speck, white, wood, dark, brass, steel, black, PITCH } = h;
    const night = mat("#2b2746"), plum = mat("#4a3355"), sand = mat("#d3c39c"), red = mat("#8f2230"), red2 = mat("#a52c3b"), leather = mat("#6b3a2e"), leather2 = mat("#7d4637"), low = 2.8, top = ST.top;
    const g = new T.Group(); house.add(g);               // everything up here. It casts no shadows, or they would fall on the rooms below
    const roofAt = x => PITCH.low + (PITCH.eave - Math.abs(x - PITCH.mid)) * PITCH.k - 0.2, a = Math.atan(PITCH.k);

    stairs(); shell(); const play = screen(); seats(); extras();
    g.traverse(o => { o.castShadow = false; });
    return play;

    function stairs() {
      const tread = mat("#8a5a38"), tread2 = mat("#7d5032"), side = mat("#efe3cf"), n1 = 5, n2 = 8, d1 = (ST.z1 - ST.z0) / n1, d2 = (ST.x1 - ST.x0) / n2, r1 = ST.mid / (n1 + 1), r2 = (top - ST.mid) / (n2 + 1);
      for (let i = 0; i < n1; i++) { const y = r1 * (i + 1), z = ST.z0 + d1 * (i + 0.5); box(house, 1, y - 0.04, d1, side, 6.5, (y - 0.04) / 2, z); box(house, 1.02, 0.045, d1 + 0.04, i % 2 ? tread : tread2, 6.49, y - 0.02, z - 0.02); }
      box(house, 1, ST.mid - 0.05, 1, side, 6.5, (ST.mid - 0.05) / 2, 12.1); box(house, 1.03, 0.05, 1.03, tread, 6.485, ST.mid - 0.025, 12.085);
      for (let i = 0; i < n2; i++) { const y = ST.mid + r2 * (i + 1), x = ST.x1 - d2 * (i + 0.5); box(house, d2, r2 + 0.06, 1, side, x, y - 0.045 - (r2 + 0.06) / 2, 12.1); box(house, d2 + 0.04, 0.045, 1.02, i % 2 ? tread2 : tread, x + 0.02, y - 0.02, 12.09); }
      // A runner up the middle
      for (let i = 0; i < n1; i++) box(house, 0.56, 0.008, d1 + 0.03, red, 6.5, r1 * (i + 1) + 0.004, ST.z0 + d1 * (i + 0.5) - 0.02, false); box(house, 0.56, 0.008, 1, red, 6.5, ST.mid + 0.004, 12.1, false); for (let i = 0; i < n2; i++) box(house, d2 + 0.03, 0.008, 0.56, red, ST.x1 - d2 * (i + 0.5) + 0.02, ST.mid + r2 * (i + 1) + 0.004, 12.1, false);
      // Cupboard under the upper flight, next to the bedroom door
      const steps = 6, w = (5.99 - 4.64) / steps; for (let i = 0; i < steps; i++) { const x = 5.99 - w * (i + 0.5), y = ST.mid + (top - ST.mid) * (ST.x1 - x - w / 2) / (ST.x1 - ST.x0) + 0.03; box(house, w, y, 0.04, side, x, y / 2, ST.z1 + 0.02); }
      box(house, 0.04, 1.98, 0.98, side, 4.64, 0.99, 12.1); box(house, 0.56, 1.14, 0.03, mat("#e4d6bb"), 5.45, 0.66, ST.z1 - 0.01); box(house, 0.4, 0.9, 0.02, white, 5.45, 0.66, ST.z1 - 0.025); ball(house, 0.022, brass, 5.24, 0.68, ST.z1 - 0.05, 7);
      // Railings that follow the steps
      const post = (x, y, z, t = 1) => { box(house, 0.085, t, 0.085, white, x, y + t / 2, z); box(house, 0.12, 0.05, 0.12, wood, x, y + t + 0.02, z); };
      post(5.98, 0, ST.z0 + 0.03, 1.12); post(5.98, 0, ST.z1 + 0.02, ST.mid + 1); post(ST.x0 + 0.04, top, ST.z1 - 0.06);
      const L1 = Math.hypot(ST.z1 - ST.z0, ST.mid), b1 = Math.atan(ST.mid / (ST.z1 - ST.z0)), hand1 = box(house, 0.07, 0.055, L1, wood, 5.98, ST.mid / 2 + 0.98, (ST.z0 + ST.z1) / 2); hand1.rotation.x = -b1;
      for (let i = 0; i < 8; i++) { const k = (i + 0.7) / 8.4; box(house, 0.03, 0.92, 0.03, white, 5.98, ST.mid * k + 0.5, ST.z0 + (ST.z1 - ST.z0) * k); }
      const rise = top - ST.mid, run = ST.x1 - ST.x0, L2 = Math.hypot(rise, run), b2 = Math.atan(rise / run), hand2 = box(house, L2, 0.055, 0.07, wood, (ST.x0 + ST.x1) / 2, (ST.mid + top) / 2 + 0.98, ST.z1 - 0.02); hand2.rotation.z = -b2;
      for (let i = 0; i < 17; i++) { const k = (i + 0.6) / 17.4; box(house, 0.03, 0.9, 0.03, white, ST.x1 - run * k, ST.mid + rise * k + 0.49, ST.z1 - 0.02); }
    }

    function shell() {
      const carpet = mat("#3a2f52"), carpet2 = mat("#44375f");
      // Floor in big soft squares, leaving the stairs open
      const tile = (x0, z0, x1, z1) => { const nx = Math.round((x1 - x0) / 0.7), nz = Math.round((z1 - z0) / 0.7); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const w = (x1 - x0) / nx, d = (z1 - z0) / nz; box(g, w, 0.04, d, (i + j) % 2 ? carpet : carpet2, x0 + w * (i + 0.5), top - 0.02, z0 + d * (j + 0.5)); } };
      tile(LOFT.x0, LOFT.z0, LOFT.x1, LOFT.shaft); tile(LOFT.x0, LOFT.shaft, LOFT.x1, LOFT.edge); tile(LOFT.x0, LOFT.edge, ST.x0, LOFT.z1);
      // Trim around the opening, and a railing along it
      box(g, LOFT.x1 - ST.x0, 0.3, 0.05, white, (LOFT.x1 + ST.x0) / 2, 2.87, LOFT.edge + 0.02); box(g, 0.05, 0.3, LOFT.edge - LOFT.shaft, white, LOFT.x1 + 0.02, 2.87, (LOFT.edge + LOFT.shaft) / 2); box(g, 1.6, 0.3, 0.05, white, 6.2, 2.87, LOFT.shaft + 0.02); box(g, 0.05, 0.24, 1.08, white, ST.x0 - 0.01, 2.87, 12.06);
      const guard = (x0, z0, x1, z1) => { const len = Math.hypot(x1 - x0, z1 - z0), along = Math.abs(x1 - x0) > 0.01, n = Math.round(len / 0.14), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; box(g, along ? len : 0.07, 0.055, along ? 0.07 : len, wood, cx, top + 0.98, cz); box(g, along ? len : 0.05, 0.04, along ? 0.05 : len, white, cx, top + 0.1, cz); for (let i = 1; i < n; i++) box(g, 0.03, 0.86, 0.03, white, x0 + (x1 - x0) * i / n, top + 0.53, z0 + (z1 - z0) * i / n); };
      guard(ST.x0 + 0.04, LOFT.edge - 0.02, LOFT.x1 - 0.02, LOFT.edge - 0.02); guard(LOFT.x1 - 0.02, LOFT.shaft, LOFT.x1 - 0.02, LOFT.edge); box(g, 0.085, 1, 0.085, white, LOFT.x1 - 0.02, top + 0.5, LOFT.edge - 0.02); box(g, 0.12, 0.05, 0.12, wood, LOFT.x1 - 0.02, top + 1.02, LOFT.edge - 0.02);

      // Walls that follow the slope of the roof
      const gable = (z, x0, x1, y0, m, door) => { const s = new T.Shape(); s.moveTo(x0, y0); s.lineTo(x1, y0); s.lineTo(x1, roofAt(x1) + 0.1); if (x0 < PITCH.mid && x1 > PITCH.mid) s.lineTo(PITCH.mid, roofAt(PITCH.mid) + 0.1); s.lineTo(x0, roofAt(x0) + 0.1); s.closePath(); if (door) { const o = new T.Path(); o.moveTo(door.a, top); o.lineTo(door.a, top + door.h); o.lineTo(door.b, top + door.h); o.lineTo(door.b, top); o.closePath(); s.holes.push(o); } add(g, new T.ExtrudeGeometry(s, { depth: 0.06, bevelEnabled: false }), m, 0, 0, z - 0.03); };
      gable(LOFT.z0 - 0.03, LOFT.x0, LOFT.x1, top - 0.05, plum, DOOR); for (const x of [DOOR.a - 0.02, DOOR.b + 0.02]) box(g, 0.07, DOOR.h + 0.1, 0.06, white, x, top + DOOR.h / 2 + 0.05, LOFT.z0 + 0.01); box(g, DOOR.b - DOOR.a + 0.11, 0.09, 0.07, white, (DOOR.a + DOOR.b) / 2, top + DOOR.h + 0.06, LOFT.z0 + 0.01); gable(LOFT.z1 + 0.02, LOFT.x0, ST.x0, top - 0.05, plum); gable(LOFT.z1 + 0.02, ST.x0, 7.02, 2.69, sand); gable(LOFT.shaft - 0.03, LOFT.x1, 7.02, 2.72, sand);
      const side = (x, z0, z1, y0, m) => box(g, 0.06, roofAt(x) + 0.1 - y0, z1 - z0, m, x, (roofAt(x) + 0.1 + y0) / 2, (z0 + z1) / 2);
      side(LOFT.x0 - 0.03, LOFT.z0, LOFT.z1, top - 0.05, plum); side(LOFT.x1 + 0.03, LOFT.z0, LOFT.shaft, top - 0.05, plum); side(7.02, LOFT.shaft, LOFT.z1, 2.69, sand);
      // Skirting
      for (const [x, z, w, d] of [[2.42, LOFT.z0 + 0.03, 5.96, 0.05], [1, LOFT.z1 - 0.03, 5, 0.05], [LOFT.x0 + 0.03, 9.6, 0.05, 6], [LOFT.x1 - 0.03, 8.7, 0.05, 4.2]]) box(g, w, 0.12, d, dark, x, top + 0.06, z);

      // Sloping ceiling in midnight blue, full of stars, with beams across
      const zc = (LOFT.z0 + LOFT.z1) / 2, len = LOFT.z1 - LOFT.z0 + 0.1;
      const slope = (s, xa, xb, z0, z1, up, hh, m, wide) => { const xm = (xa + xb) / 2, o = box(g, Math.abs(xb - xa) / Math.cos(a), hh, z1 - z0, m, xm + s * Math.sin(a) * up, roofAt(xm) + Math.cos(a) * up, (z0 + z1) / 2); o.rotation.z = -s * a; return o; };
      slope(-1, LOFT.x0 - 0.05, PITCH.mid, zc - len / 2, zc + len / 2, 0.02, 0.05, night); slope(1, PITCH.mid, LOFT.x1 + 0.05, zc - len / 2, zc + len / 2, 0.02, 0.05, night); slope(1, LOFT.x1, 7.06, LOFT.shaft - 0.05, LOFT.z1 + 0.05, 0.02, 0.05, sand);
      for (let i = 0; i < 90; i++) { const x = LOFT.x0 + 0.1 + speck(i) * (LOFT.x1 - LOFT.x0 - 0.2), z = LOFT.z0 + 0.1 + speck(i + 200) * (len - 0.4), k = speck(i + 400), s = x > PITCH.mid ? 1 : -1; ball(g, 0.008 + k * k * 0.014, bright(["#cfe0ff", "#fff2cf", "#ffffff"][i % 3], 1.2 + k), x - s * Math.sin(a) * 0.01, roofAt(x) - 0.02, z, 5); }
      for (const z of [7.7, 9.6, 11.5]) { slope(-1, LOFT.x0, PITCH.mid, z - 0.06, z + 0.06, -0.06, 0.14, wood); slope(1, PITCH.mid, LOFT.x1, z - 0.06, z + 0.06, -0.06, 0.14, wood); const y = 6.15, x0 = PITCH.mid - (roofAt(PITCH.mid) - y) / PITCH.k, x1 = PITCH.mid + (roofAt(PITCH.mid) - y) / PITCH.k; box(g, Math.min(x1, 5) - Math.max(x0, LOFT.x0), 0.14, 0.1, wood, (Math.min(x1, 5) + Math.max(x0, LOFT.x0)) / 2, y, z); }
      box(g, 0.16, 0.2, len, wood, PITCH.mid, roofAt(PITCH.mid) - 0.14, zc);
      // The roof now stops the moon as well
      for (const s of [-1, 1]) solids.push([PITCH.eave / Math.cos(a), 0.06, 21.4, PITCH.mid + s * PITCH.eave / 2, PITCH.low + PITCH.eave * PITCH.k / 2, 6.1, -s * a]);
    }

    // ---------- the screen, and a film made for it: a small night train through snowy hills ----------
    function screen() {
      const x = 1.9, z = LOFT.z0 + 0.06, w = 3.5, hh = 1.97, y = top + 1.62;
      box(g, w + 0.16, hh + 0.16, 0.05, black, x, y, z);
      const c = document.createElement("canvas"); c.width = 320; c.height = 180; const q = c.getContext("2d"), tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace;
      const pic = add(g, new T.PlaneGeometry(w, hh), new T.MeshBasicMaterial({ map: tex, color: new T.Color(1.1, 1.1, 1.1) }), x, y, z + 0.03, false); pic.userData.live = true;
      // Curtains either side, a valance with lights, speakers and a low cabinet
      for (const s of [-1, 1]) { for (let i = 0; i < 6; i++) cyl(g, 0.055, 0.07, 2.62, i % 2 ? red : red2, x + s * (w / 2 + 0.14 + i * 0.095), top + 1.36, z + 0.1 + (i % 2) * 0.025, 7); box(g, 0.3, 0.05, 0.14, brass, x + s * (w / 2 + 0.4), top + 1.1, z + 0.13); }
      for (let i = 0; i < 24; i++) cyl(g, 0.09, 0.07, 0.3, i % 2 ? red2 : red, x - 2.35 + i * 0.2043, top + 2.75, z + 0.14, 6); box(g, 4.53, 0.07, 0.24, brass, x - 0.21, top + 2.93, z + 0.12);   // shorter on the right, where the roof comes down
      for (const s of [-1, 1]) { const sx = x + s * 1.5; box(g, 0.26, 0.5, 0.26, black, sx, top + 0.3, z + 0.22); cyl(g, 0.085, 0.085, 0.02, steel, sx, top + 0.22, z + 0.355, 14).rotation.x = Math.PI / 2; cyl(g, 0.045, 0.045, 0.02, steel, sx, top + 0.42, z + 0.355, 12).rotation.x = Math.PI / 2; }
      box(g, 2.3, 0.3, 0.36, dark, x, top + 0.19, z + 0.2); for (let i = 0; i < 3; i++) box(g, 0.68, 0.2, 0.02, wood, x - 0.74 + i * 0.74, top + 0.19, z + 0.39); box(g, 1.1, 0.07, 0.1, black, x, top + 0.38, z + 0.26); box(g, 0.34, 0.05, 0.22, mat("#2f2c3a"), x - 0.85, top + 0.37, z + 0.22); box(g, 0.02, 0.01, 0.01, bright("#7fe3ff", 2), x - 0.72, top + 0.375, z + 0.335);

      const stars = Array.from({ length: 60 }, (_, i) => [speck(i) * 320, speck(i + 70) * 88, 0.5 + speck(i + 140)]), flakes = Array.from({ length: 70 }, (_, i) => [speck(i + 9) * 320, speck(i + 90) * 180, 0.4 + speck(i + 33) * 0.9]);
      const hill = (t, base, size, step, k, col) => { q.fillStyle = col; q.beginPath(); q.moveTo(0, 180); for (let px = 0; px <= 320; px += 8) q.lineTo(px, base - Math.sin((px + t) * step) * size - Math.sin((px + t) * step * 2.7 + k) * size * 0.35); q.lineTo(320, 180); q.fill(); };
      let wait = 0;
      function film(t) {
        const l = q.createLinearGradient(0, 0, 0, 130); l.addColorStop(0, "#14183f"); l.addColorStop(0.6, "#3a3f86"); l.addColorStop(1, "#b06f96"); q.fillStyle = l; q.fillRect(0, 0, 320, 180);
        for (const [sx, sy, r] of stars) { q.fillStyle = `rgba(255,250,230,${0.45 + 0.4 * Math.sin(t * 2 + sx)})`; q.fillRect(sx, sy, r, r); }
        const f = (t * 0.11) % 1; if (f < 0.12) { q.strokeStyle = `rgba(255,255,255,${1 - f * 8})`; q.lineWidth = 1.4; q.beginPath(); q.moveTo(60 + f * 900, 14 + f * 260); q.lineTo(36 + f * 900, 7 + f * 260); q.stroke(); }
        q.fillStyle = "#fff3d2"; q.beginPath(); q.arc(246, 38, 15, 0, 7); q.fill(); q.fillStyle = "rgba(210,190,170,.5)"; q.beginPath(); q.arc(241, 34, 3.5, 0, 7); q.arc(251, 43, 2.5, 0, 7); q.fill();
        hill(t * 3, 104, 15, 0.017, 1, "#5a5f9e"); hill(t * 7, 120, 12, 0.023, 4, "#454a86");
        for (let i = 0; i < 9; i++) { const tx = ((i * 47 - t * 11) % 423 + 423) % 423 - 40, s = 13 + speck(i) * 9; q.fillStyle = "#26325f"; for (let k = 0; k < 3; k++) { q.beginPath(); q.moveTo(tx, 128 - s + k * s * 0.24 - 6); q.lineTo(tx + s * (0.25 + k * 0.1), 128 - s * 0.45 + k * s * 0.24); q.lineTo(tx - s * (0.25 + k * 0.1), 128 - s * 0.45 + k * s * 0.24); q.fill(); } }
        // The train stays put while the land rolls by
        const bob = Math.sin(t * 9) * 0.5, ty = 128 + bob; q.fillStyle = "#dfe6ff"; q.fillRect(0, 138, 320, 42); q.fillStyle = "#8d93bd"; q.fillRect(0, 137, 320, 2); for (let i = 0; i < 24; i++) { q.fillStyle = "#6a6f9c"; q.fillRect(((i * 15 - t * 42) % 360 + 360) % 360 - 20, 139, 7, 2); }
        for (let i = 0; i < 9; i++) { const k = (t * 0.5 + i / 9) % 1; q.fillStyle = `rgba(226,222,245,${0.5 * (1 - k)})`; q.beginPath(); q.arc(206 - k * 120, 103 - k * 26 + Math.sin(i * 2 + t) * 2, 3 + k * 9, 0, 7); q.fill(); }
        for (let i = 0; i < 3; i++) { const cx2 = 62 + i * 40; q.fillStyle = ["#2f7f78", "#c9853a", "#a8384a"][i]; q.fillRect(cx2, ty - 15, 36, 19); q.fillStyle = "#1f2340"; q.fillRect(cx2 - 1, ty - 18, 38, 4); for (let k = 0; k < 4; k++) { q.fillStyle = `rgba(255,222,140,${0.8 + 0.2 * Math.sin(t * 3 + k + i)})`; q.fillRect(cx2 + 4 + k * 8, ty - 10, 5, 6); } q.fillStyle = "#1f2340"; q.fillRect(cx2 + 36, ty, 4, 2); for (const k of [7, 28]) { q.beginPath(); q.arc(cx2 + k, 136, 4, 0, 7); q.fill(); } }
        q.fillStyle = "#39406f"; q.fillRect(183, ty - 12, 34, 16); q.fillRect(182, ty - 22, 14, 14); q.fillStyle = "#c9a24b"; q.fillRect(180, ty - 25, 18, 3); q.fillStyle = "#ffdf96"; q.fillRect(185, ty - 19, 7, 7); q.fillStyle = "#1f2340"; q.fillRect(203, ty - 21, 6, 10); q.fillRect(201, ty - 23, 10, 3); for (const [k, r] of [[188, 5], [201, 5], [213, 4]]) { q.beginPath(); q.arc(k, 136, r, 0, 7); q.fill(); }
        const beam = q.createLinearGradient(218, 0, 320, 0); beam.addColorStop(0, "rgba(255,236,170,.65)"); beam.addColorStop(1, "rgba(255,236,170,0)"); q.fillStyle = beam; q.beginPath(); q.moveTo(218, ty - 8); q.lineTo(320, ty - 22); q.lineTo(320, 150); q.lineTo(218, ty - 2); q.fill();
        for (let i = 0; i < 7; i++) { const px = ((i * 62 - t * 70) % 434 + 434) % 434 - 50; q.fillStyle = "#f4f7ff"; q.beginPath(); q.ellipse(px, 180, 30 + speck(i) * 18, 12 + speck(i + 4) * 10, 0, 0, 7); q.fill(); }
        q.fillStyle = "rgba(255,255,255,.8)"; for (const [fx2, fy, s] of flakes) q.fillRect(((fx2 - t * 26 * s) % 330 + 330) % 330, (fy + t * 15 * s) % 180, s * 1.8, s * 1.8);
      }
      film(3);
      return (t, dt, seen) => { if (!seen || (wait -= dt) > 0) return; wait = 1 / 20; film(t); tex.needsUpdate = true; };
    }

    // ---------- seats ----------
    // A recliner with its footrest out, facing the screen (-z)
    function recliner(x, y, z, skin, skin2) {
      const s = new T.Group(); g.add(s); s.position.set(x, y, z); s.rotation.y = Math.PI;
      box(s, 0.7, 0.26, 0.66, skin, 0, 0.27, 0); box(s, 0.68, 0.14, 0.6, skin2, 0, 0.46, 0.03); const b = box(s, 0.7, 0.72, 0.17, skin, 0, 0.78, -0.34); b.rotation.x = -0.26; const p = box(s, 0.6, 0.46, 0.1, skin2, 0, 0.74, -0.23); p.rotation.x = -0.26; const hd = box(s, 0.54, 0.2, 0.13, skin2, 0, 1.06, -0.36); hd.rotation.x = -0.2;
      for (const k of [-1, 1]) { box(s, 0.17, 0.42, 0.78, skin, k * 0.43, 0.38, -0.02); box(s, 0.19, 0.06, 0.8, skin2, k * 0.43, 0.61, -0.02); cyl(s, 0.052, 0.046, 0.03, black, k * 0.43, 0.65, 0.26, 10); }
      const f = box(s, 0.62, 0.09, 0.32, skin2, 0, 0.42, 0.52); f.rotation.x = 0.12; box(s, 0.5, 0.05, 0.3, steel, 0, 0.3, 0.42); box(s, 0.72, 0.1, 0.6, black, 0, 0.07, -0.02); return s;
    }
    function seats() {
      for (let i = 0; i < 3; i++) recliner(0.86 + i * 1.04, top, 9.15, leather, leather2);
      // Second row: a deep sofa on a raised step with lights along its edge
      box(g, 3.3, 0.2, 1.12, mat("#2f2745"), 1.9, top + 0.1, 10.66); box(g, 3.3, 0.02, 0.03, bright("#ffc46b", 1.7), 1.9, top + 0.17, 10.09);
      const s = new T.Group(); g.add(s); s.position.set(1.9, top + 0.2, 10.72); s.rotation.y = Math.PI; const teal = mat("#2f5f66"), teal2 = mat("#3a7079");
      box(s, 2.9, 0.28, 0.8, teal, 0, 0.2, 0); box(s, 2.9, 0.62, 0.2, teal, 0, 0.56, -0.33); for (const k of [-1, 1]) box(s, 0.2, 0.46, 0.84, teal, k * 1.4, 0.36, 0); for (let i = 0; i < 3; i++) { box(s, 0.84, 0.15, 0.62, teal2, -0.87 + i * 0.87, 0.41, 0.08); const b = box(s, 0.82, 0.42, 0.14, teal2, -0.87 + i * 0.87, 0.68, -0.19); b.rotation.x = -0.14; }
      for (const [x, k, r] of [[-1.12, "#e0a03c", 0.3], [1.1, "#b3343f", -0.3], [0.1, "#e8dcc6", 0.1]]) { const p = box(s, 0.34, 0.34, 0.11, mat(k), x, 0.66, 0); p.rotation.set(-0.3, r, 0.05); } box(s, 0.56, 0.04, 0.7, mat("#c9b48f"), -0.5, 0.5, 0.12); box(s, 0.56, 0.3, 0.03, mat("#c9b48f"), -0.5, 0.36, 0.43);
      // A bean bag at the front. The other one is in the attic
      for (const [x, z, k, k2, r] of [[4.83, 7.88, "#c98b43", "#dba058", -0.5]]) { const b = ball(g, 0.4, mat(k), x, top + 0.24, z, 12); b.scale.set(1, 0.62, 1); const c = ball(g, 0.3, mat(k2), x - Math.sin(r) * 0.14, top + 0.44, z + 0.16, 12); c.scale.set(1.05, 0.85, 0.7); }
    }

    // ---------- snacks, lamps, posters, projector ----------
    function extras() {
      const c = new T.Group(); g.add(c); c.position.set(-1.2, top, 9.85); c.rotation.y = Math.PI / 2;
      box(c, 2.2, 0.84, 0.5, wood, 0, 0.44, 0); box(c, 2.28, 0.05, 0.58, mat("#2f2a38"), 0, 0.885, 0); for (let i = 0; i < 4; i++) { box(c, 0.48, 0.7, 0.02, i === 3 ? steel : mat("#7d5239"), -0.81 + i * 0.54, 0.44, 0.255); box(c, 0.02, 0.14, 0.03, brass, -0.62 + i * 0.54, 0.55, 0.275); }
      // Popcorn machine
      box(c, 0.46, 0.1, 0.4, red, -0.72, 0.96, 0); box(c, 0.46, 0.12, 0.4, red, -0.72, 1.52, 0); box(c, 0.36, 0.06, 0.3, brass, -0.72, 1.6, 0); for (const a2 of [-1, 1]) for (const b of [-1, 1]) box(c, 0.025, 0.46, 0.025, brass, -0.72 + a2 * 0.21, 1.24, b * 0.18); box(c, 0.38, 0.4, 0.32, new T.MeshBasicMaterial({ color: "#ffe2a0", transparent: true, opacity: 0.22, depthWrite: false }), -0.72, 1.23, 0); cyl(c, 0.07, 0.06, 0.08, steel, -0.72, 1.38, 0, 10);
      for (let i = 0; i < 40; i++) ball(c, 0.026 + speck(i) * 0.012, mat(i % 4 ? "#fff3cf" : "#f6dc8e"), -0.72 + (speck(i + 10) - 0.5) * 0.34, 1.03 + speck(i + 50) * 0.1, (speck(i + 90) - 0.5) * 0.28, 5);
      for (const [x, z, n] of [[-0.3, 0.06, 4], [-0.16, -0.1, 7]]) { for (let i = 0; i < 5; i++) { const q2 = i / 5 * Math.PI * 2; box(c, 0.05, 0.15, 0.012, i % 2 ? red : mat("#f7f1e3"), x + Math.sin(q2) * 0.045, 0.985, z + Math.cos(q2) * 0.045).rotation.y = q2; } for (let i = 0; i < 7; i++) ball(c, 0.024, mat("#fff3cf"), x + (speck(i + n) - 0.5) * 0.08, 1.07 + speck(i + n * 3) * 0.02, z + (speck(i + n * 5) - 0.5) * 0.08, 5); }
      for (const [x, k] of [[0.1, "#c23f4c"], [0.22, "#3f8f7a"], [0.34, "#e0a03c"]]) { cyl(c, 0.032, 0.032, 0.14, mat(k), x, 0.98, -0.08, 9); cyl(c, 0.028, 0.028, 0.01, steel, x, 1.055, -0.08, 9); } cyl(c, 0.1, 0.07, 0.07, mat("#e8dcc6"), 0.62, 0.945, 0.02, 12); for (let i = 0; i < 9; i++) ball(c, 0.025, mat(["#d6404f", "#e8b84a", "#4fb893", "#4f9bb8"][i % 4]), 0.62 + (speck(i) - 0.5) * 0.12, 0.99, 0.02 + (speck(i + 4) - 0.5) * 0.12, 6);
      // Shelf of film tins at the back
      const f = new T.Group(); g.add(f); f.position.set(-0.8, top, 12.4); f.rotation.y = Math.PI; box(f, 1.3, 1.5, 0.03, dark, 0, 0.75, -0.14); for (const x of [-0.64, 0.64]) box(f, 0.04, 1.5, 0.3, wood, x, 0.75, 0); for (let r = 0; r < 5; r++) box(f, 1.3, 0.035, 0.3, wood, 0, 0.03 + r * 0.365, 0);
      for (let r = 0; r < 4; r++) for (let i = 0; i < 14; i++) { const k = speck(i + r * 17 + 3); if (r === 2 && i > 7) continue; box(f, 0.05, 0.24 + k * 0.05, 0.19, mat(["#8f2f3a", "#2f5f66", "#c98b43", "#4a4570", "#d9cdb4", "#3c6b4f"][(k * 89 | 0) % 6]), -0.58 + i * 0.085, 0.05 + r * 0.365 + 0.13, 0.01); } for (let i = 0; i < 3; i++) { const t = cyl(f, 0.13, 0.13, 0.035, i % 2 ? steel : brass, 0.36, 0.8 + i * 0.037, 0, 16); cyl(f, 0.03, 0.03, 0.037, black, 0.36, 0.8 + i * 0.037, 0.0, 8); }
      // Wall lamps and posters
      for (const [x, z, s] of [[LOFT.x0 + 0.05, 8.2, 1], [LOFT.x0 + 0.05, 11.6, 1], [LOFT.x1 - 0.05, 8.9, -1], [LOFT.x1 - 0.05, 10.5, -1]]) { const y = s > 0 ? 4.75 : 4.3; box(g, 0.05, 0.24, 0.1, brass, x, y, z); cyl(g, 0.1, 0.06, 0.15, mat("#ffdca0", { emissive: "#ff9f45", emissiveIntensity: 1.5 }), x + s * 0.1, y + 0.07, z, 10); }
      const poster = (z, draw) => { box(g, 0.03, 1.06, 0.76, brass, LOFT.x0 + 0.02, 4.95, z); const o = add(g, new T.PlaneGeometry(0.68, 0.98), new T.MeshBasicMaterial({ map: canvasTex(170, 245, draw), color: "#cfcfcf" }), LOFT.x0 + 0.04, 4.95, z); o.rotation.y = Math.PI / 2; };
      const words = (q, text, y, size, col) => { q.fillStyle = col; q.font = `800 ${size}px ui-rounded, 'Segoe UI', system-ui, sans-serif`; q.textAlign = "center"; q.fillText(text, 85, y, 156); };
      poster(9.3, q => { q.fillStyle = "#e8c98d"; q.fillRect(0, 0, 170, 245); q.fillStyle = "#d9683f"; q.beginPath(); q.arc(85, 108, 46, 0, 7); q.fill(); q.fillStyle = "#274a5c"; for (let i = 0; i < 4; i++) { q.beginPath(); q.moveTo(0, 150 + i * 16); q.quadraticCurveTo(42, 138 + i * 16, 85, 150 + i * 16); q.quadraticCurveTo(128, 162 + i * 16, 170, 150 + i * 16); q.lineTo(170, 200); q.lineTo(0, 200); q.fill(); q.fillStyle = ["#2f5f70", "#3a7485", "#274a5c"][i % 3]; } q.fillStyle = "#fff6dd"; q.beginPath(); q.moveTo(85, 92); q.lineTo(85, 146); q.lineTo(118, 146); q.fill(); q.beginPath(); q.moveTo(80, 102); q.lineTo(80, 146); q.lineTo(58, 146); q.fill(); q.fillStyle = "#5b3324"; q.fillRect(54, 149, 66, 9); words(q, "THE PAPER BOAT", 226, 17, "#274a5c"); });
      poster(10.6, q => { const l = q.createLinearGradient(0, 0, 0, 245); l.addColorStop(0, "#1b1c44"); l.addColorStop(1, "#6a3f78"); q.fillStyle = l; q.fillRect(0, 0, 170, 245); q.fillStyle = "#fff3cf"; for (let i = 0; i < 40; i++) q.fillRect(speck(i) * 170, speck(i + 60) * 150, 2, 2); q.fillStyle = "#ffd98a"; q.beginPath(); q.arc(85, 92, 30, 0, 7); q.fill(); q.fillStyle = "#1b1c44"; q.beginPath(); q.arc(98, 84, 26, 0, 7); q.fill(); q.fillStyle = "#171630"; q.beginPath(); q.moveTo(0, 200); for (let x = 0; x <= 170; x += 17) q.lineTo(x, 176 - (x / 17 % 2) * 22); q.lineTo(170, 245); q.lineTo(0, 245); q.fill(); words(q, "LATE TRAIN HOME", 228, 16, "#ffd98a"); });
      // Projector under the beam, with its light
      box(g, 0.05, 0.5, 0.05, black, 1.9, 5.85, 11.5); box(g, 0.42, 0.17, 0.36, mat("#dfe3e6"), 1.9, 5.55, 11.45); cyl(g, 0.055, 0.065, 0.06, black, 1.83, 5.54, 11.24, 12).rotation.x = Math.PI / 2; ball(g, 0.035, bright("#cfe4ff", 3), 1.83, 5.54, 11.2, 8);
      const pos = [], A = [1.83, 5.54, 11.2], B = [[0.15, 5.6], [3.65, 5.6], [3.65, 3.63], [0.15, 3.63]]; for (let i = 0; i < 4; i++) { const p = B[i], r = B[(i + 1) % 4]; pos.push(...A, p[0], p[1], 6.72, r[0], r[1], 6.72); } const bg = new T.BufferGeometry(); bg.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); bg.computeVertexNormals();
      const ray = new T.Mesh(bg, new T.MeshBasicMaterial({ color: "#9fb6e8", transparent: true, opacity: 0.016, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending })); ray.raycast = () => {}; g.add(ray);
    }
  };
})();
