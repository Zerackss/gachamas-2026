/* The red electric sedan in the garage: an open shell with real glass, a cabin, and a driver's door that opens.
   x runs forward to the nose, y up, and the driver sits on the -z side. */
(function () {
  window.buildCar = function (h, car) {
    const { T, mat, add, box, cyl, ball, canvasTex, bright, bake, steel } = h, PI = Math.PI;
    const gloss = o => { const m = new T.MeshStandardMaterial({ flatShading: true, side: T.DoubleSide, ...o }); m.userData.live = true; return m; };
    const paint = gloss({ color: "#c4121f", roughness: 0.3, emissive: "#3a0308", emissiveIntensity: 0.6 }), trim = mat("#17181d"), rubber = mat("#26262c");
    const both = (c, glow = 0.1) => mat(c, { side: T.DoubleSide, emissive: c, emissiveIntensity: glow });
    const coal = both("#2b2d35"), ink = both("#1b1c22"), cloth = both("#d8cdbb"), cloth2 = both("#b9ab97"), walnut = both("#8a5a38"), carpet = both("#34323a"), glowLine = bright("#ffc98a", 1.25);
    const HINGE = { x: 0.62, z: -0.86 }, BACK = -0.4, CABIN = -1.4, SWING = 1.1;   // the driver's door runs from BACK to the hinge

    // Each row: x, sill, widest line, shoulder, top, half width
    const hull = [[-2.2, 0.42, 0.54, 0.74, 0.9, 0.68], [-2.08, 0.3, 0.5, 0.8, 0.975, 0.79], [-1.75, 0.24, 0.5, 0.835, 0.99, 0.86], [-1.3, 0.21, 0.48, 0.84, 0.965, 0.89], [-0.7, 0.2, 0.46, 0.81, 0.92, 0.88], [0, 0.2, 0.45, 0.785, 0.89, 0.875], [0.7, 0.2, 0.45, 0.775, 0.87, 0.88], [1.2, 0.21, 0.46, 0.765, 0.84, 0.89], [1.6, 0.23, 0.46, 0.725, 0.785, 0.86], [1.9, 0.26, 0.45, 0.66, 0.71, 0.79], [2.1, 0.3, 0.44, 0.58, 0.62, 0.68], [2.2, 0.36, 0.44, 0.51, 0.53, 0.54]];
    // And the glass: x, lower edge, top, half width below, half width at the roof
    const dome = [[-1.95, 0.975, 0.985, 0.58, 0.44], [-1.72, 0.965, 1.06, 0.64, 0.47], [-1.4, 0.945, 1.2, 0.69, 0.5], [-1.02, 0.92, 1.33, 0.72, 0.53], [-0.6, 0.9, 1.395, 0.735, 0.55], [-0.15, 0.88, 1.375, 0.735, 0.56], [0.28, 0.87, 1.27, 0.73, 0.575], [0.72, 0.86, 1.08, 0.715, 0.6], [1.12, 0.85, 0.862, 0.68, 0.62]];
    const at = (rows, x) => { const r = Math.max(1, rows.findIndex(q => q[0] >= x - 1e-6)), a = rows[r - 1], b = rows[r], t = (x - a[0]) / (b[0] - a[0]); return a.map((v, c) => v + (b[c] - v) * t); };
    const stops = (a, b, ...more) => [...new Set([...more, a, b])].filter(x => x >= a && x <= b).sort((p, q) => p - q);

    // A surface through rows of points. skip(i, j): leave that cell out. out: a point the surface should face away from
    function sheet(p, rows, m, skip, out) {
      const pos = rows.flat(2), idx = [], n = rows[0].length, A = new T.Vector3(), B = new T.Vector3(), C = new T.Vector3();
      const tri = (...q) => { if (out) { [A, B, C].forEach((v, k) => v.fromArray(pos, q[k] * 3)); const mid = A.clone().add(B).add(C).divideScalar(3).sub(out(A.x)); if (B.sub(A).cross(C.sub(A)).dot(mid) < 0) q.reverse(); } idx.push(...q); };
      for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j + 1 < n; j++) { if (skip && skip(i, j)) continue; const q = i * n + j; tri(q, q + n, q + 1); tri(q + 1, q + n, q + n + 1); }
      const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.setIndex(idx); g.computeVertexNormals(); return add(p, g, m);
    }
    // A flat group facing the driver: x to the right, y up, z towards you. t: how far it leans back
    const panel = (p, x, y, z, t) => { const o = new T.Group(), i = new T.Group(); p.add(o); o.add(i); o.position.set(x, y, z); o.rotation.z = -t; i.rotation.y = -PI / 2; return i; };
    const label = (p, tex, w, hh, x, y, z) => add(p, new T.PlaneGeometry(w, hh), new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }), x, y, z, false);

    const door = new T.Group(), leaf = new T.Group(); car.add(door); door.add(leaf); door.position.set(HINGE.x, 0, HINGE.z); leaf.position.set(-HINGE.x, 0, -HINGE.z); door.userData.live = true;
    car.userData.live = true; const turning = [], rim3 = new T.Group();   // what turns: the wheels and the steering wheel
    body(); glazing(); lights(); wheels(); cabin(); for (const k of [-1, 1]) { card(k < 0 ? leaf : car, k, BACK, HINGE.x); card(car, k, -1.14, BACK); } seats(); dash(); const screens = stack(); wheel(); overhead(); bake(door); for (const w of turning) bake(w.turn); bake(rim3); bake(car);
    const shady = []; car.traverse(o => { if (o.isMesh && o.castShadow) shady.push(o); });
    const under = add(car, new T.PlaneGeometry(6.2, 3.5), new T.MeshBasicMaterial({ transparent: true, depthWrite: false, opacity: 0.8, map: canvasTex(128, 64, g => { g.scale(1, 0.5); const q = g.createRadialGradient(64, 64, 30, 64, 64, 63); q.addColorStop(0, "#060913"); q.addColorStop(0.5, "rgba(6,9,19,.75)"); q.addColorStop(1, "rgba(6,9,19,0)"); g.fillStyle = q; g.fillRect(0, 0, 128, 128); }) }), 0, 0.045, 0, false); under.rotation.x = -PI / 2; under.visible = false; under.raycast = () => {};

    // ---------- outside ----------
    function outer(x) {                                  // the side of the body at x: [y, half width] from the sill up to the middle
      const [, lo, mid, hi, top, w] = at(hull, x), d = x > -1.951 && x < 1.121 ? at(dome, x) : null;
      return [[lo, w * 0.9], [lo + (mid - lo) * 0.3, w * 0.93], [mid, w], [hi, w * 0.975], d ? [d[1], d[3]] : [top, w * 0.76], [top + 0.018, 0]];
    }
    function lining(x) { const o = outer(x); return [[0.25, o[0][1] - 0.06], [o[1][0], o[1][1] - 0.07], [o[2][0], o[2][1] - 0.075], [o[3][0], o[3][1] - 0.075], [o[4][0] + 0.004, o[4][1] - 0.003]]; }
    function body() {
      const xs = stops(-2.2, 2.2, ...hull.map(r => r[0]), ...dome.map(r => r[0]), HINGE.x, BACK, CABIN), isDoor = (k, i) => k < 0 && xs[i] >= BACK - 1e-6 && xs[i] < HINGE.x - 1e-6;
      for (const k of [-1, 1]) sheet(car, xs.map(x => outer(x).map(([y, w]) => [x, y, k * w])), paint, (i, j) => j === 4 && xs[i] >= CABIN - 1e-6 && xs[i] < 1.119 || j > 0 && j < 4 && isDoor(k, i));
      for (const x of [-2.2, 2.2]) sheet(car, outer(x).map(([y, w]) => [[x, y, -w], [x, y, w]]), paint);
      const dx = stops(BACK, HINGE.x, ...xs); sheet(leaf, dx.map(x => outer(x).slice(1, 5).map(([y, w]) => [x, y, -w])), paint);
      // Edges of the door and of the hole it leaves
      for (const g of [car, leaf]) { for (const x of [BACK, HINGE.x]) sheet(g, [1, 2, 3, 4].map(j => [[x, outer(x)[j][0], -outer(x)[j][1]], [x, lining(x)[j][0], -lining(x)[j][1]]]), g === car ? trim : coal); sheet(g, dx.map(x => [[x, outer(x)[1][0], -outer(x)[1][1]], [x, lining(x)[1][0], -lining(x)[1][1]]]), g === car ? both("#5a5d68") : coal); }
      for (const k of [-1, 1]) {
        for (const x of [HINGE.x, BACK, -1.14]) { const o = outer(x); for (let j = 0; j < 3; j++) { const [y0, w0] = o[j], [y1, w1] = o[j + 1], q = box(car, 0.012, Math.hypot(y1 - y0, w1 - w0), 0.008, trim, x, (y0 + y1) / 2, k * ((w0 + w1) / 2 + 0.003), false); q.rotation.x = k * Math.atan2(w1 - w0, y1 - y0); } }
        for (const x of [-0.24, -0.98]) box(k < 0 && x > BACK ? leaf : car, 0.17, 0.026, 0.014, trim, x, 0.76, k * 0.868, false);
        const mir = ball(car, 0.085, paint, 0.68, 0.95, k * 0.85, 9); mir.scale.set(0.75, 0.62, 1.1); box(car, 0.06, 0.03, 0.14, trim, 0.68, 0.9, k * 0.76); for (const [m, x, t, a, b] of [[trim, 0.633, 0.034, 0.046, 0.082], [mat("#8fa0bd"), 0.615, 0.004, 0.039, 0.074]]) { const face = cyl(car, 1, 1, t, m, x, 0.95, k * 0.85, 18); face.rotation.z = PI / 2; face.scale.set(a, 1, b); face.castShadow = false; } box(car, 2.3, 0.07, 0.05, trim, 0, 0.2, k * 0.8);
      }
      box(car, 0.14, 0.07, 1.16, trim, 2.1, 0.34, 0); box(car, 0.24, 0.025, 1.3, trim, 2.1, 0.265, 0); box(car, 0.12, 0.13, 1.1, trim, -2.165, 0.4, 0); box(car, 3.9, 0.08, 1.3, trim, 0, 0.19, 0, false); const lip = box(car, 0.09, 0.016, 1.04, trim, -2.06, 1.0, 0); lip.rotation.z = -0.1; box(car, 0.012, 0.1, 0.34, mat("#e9e6dc"), -2.212, 0.62, 0, false);
    }
    // One sweep of glass from the bonnet to the tail, framed in red. Tinted from the outside, clear from the inside. The roof is solid black from the outside
    function glazing() {
      const ROOF = [-1.12, 0.24], xs = stops(-1.95, 1.12, ...dome.map(r => r[0]), HINGE.x, BACK, ...ROOF), roofed = (i, j) => j > 0 && xs[i] >= ROOF[0] - 1e-6 && xs[i] < ROOF[1] - 1e-6, ref = x => new T.Vector3(x, 0.8, 0), edge = (x, k) => { const [, lo, hi, w, r] = at(dome, x); return [[x, lo, k * w], [x, hi - 0.035, k * r], [x, hi, k * r * 0.55], [x, hi + 0.012, 0]]; };
      const out = gloss({ color: "#0b1017", roughness: 0.12, transparent: true, opacity: 0.66, depthWrite: false, side: T.FrontSide }), into = gloss({ color: "#1a2433", roughness: 0.3, transparent: true, opacity: 0.14, depthWrite: false, side: T.BackSide });
      for (const m of [out, into]) {
        for (const k of [-1, 1]) sheet(car, xs.map(x => edge(x, k)), m, (i, j) => m === out && roofed(i, j) || k < 0 && !j && xs[i] >= BACK - 1e-6 && xs[i] < HINGE.x - 1e-6, ref).castShadow = false;
        sheet(leaf, stops(BACK, HINGE.x, ...xs).map(x => edge(x, -1).slice(0, 2)), m, null, ref).castShadow = false;
      }
      const top = gloss({ color: "#0b0d12", roughness: 0.14, side: T.FrontSide }); for (const k of [-1, 1]) sheet(car, xs.map(x => edge(x, k)), top, (i, j) => !roofed(i, j), ref).castShadow = false;
      const wire = (pts, r, m, n = 26) => add(car, new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), n, r, 5), m);
      for (const k of [-1, 1]) {
        wire(dome.map(([x, , hi, , r]) => [x, hi - 0.028, k * (r + 0.008)]), 0.03, paint); wire(dome.map(([x, , hi, , r]) => [x, hi - 0.052, k * (r - 0.014)]), 0.034, coal);
        for (const [g, a, b] of k < 0 ? [[car, -1.95, BACK], [leaf, BACK, HINGE.x], [car, HINGE.x, 1.12]] : [[car, -1.95, 1.12]]) { const c = new T.CatmullRomCurve3(stops(a, b, ...xs).map(x => { const [, lo, , w] = at(dome, x); return new T.Vector3(x, lo + 0.008, k * (w + 0.004)); })); add(g, new T.TubeGeometry(c, 20, 0.013, 4), trim); }
        for (const [x, lean, w] of [[BACK, 0, 0.07], [-1.12, 0.05, 0.035]]) { const [, lo, hi, z0, z1] = at(dome, x), q = box(car, w, Math.hypot(hi - 0.04 - lo, z0 - z1), 0.022, trim, x, (hi - 0.04 + lo) / 2, k * ((z0 + z1) / 2 + 0.004)); q.rotation.set(-k * Math.atan2(z0 - z1, hi - 0.04 - lo), 0, lean); }
      }
      for (const [x, r] of [[0.24, 0.024], [BACK, 0.02], [-1.12, 0.02]]) { const [, , hi, , w] = at(dome, x); wire([[x, hi - 0.06, -w], [x, hi - 0.026, -w * 0.55], [x, hi - 0.014, 0], [x, hi - 0.026, w * 0.55], [x, hi - 0.06, w]], r, coal, 14); }
    }
    function lights() {
      // A patch that lies on the side of the body, from x0 to x1. f0 and f1: its edges, 0 at the widest line and 1 at the shoulder
      const slide = x => (x - 1.4) / 0.73, white = bright("#eef6ff", 1.6), red = bright("#ff2a2a", 1.5);
      const decal = (k, m, x0, x1, f0, f1, off) => sheet(car, Array.from({ length: 13 }, (_, i) => { const x = x0 + (x1 - x0) * i / 12, v = at(hull, x); return [f0(x), f1(x)].map(f => [x + off, v[2] + (v[3] - v[2]) * f, k * (v[5] * (1 - 0.025 * f) + off)]); }), m, null, x => new T.Vector3(x - 0.5, 0.5, 0)).castShadow = false;
      for (const k of [-1, 1]) {
        decal(k, trim, 1.4, 2.13, x => 0.82 - 0.42 * slide(x), () => 1, 0.006); decal(k, white, 1.5, 2.13, x => 0.79 - 0.37 * slide(x), x => 0.9 - 0.3 * slide(x), 0.011); decal(k, white, 1.44, 1.52, () => 0.82, () => 0.97, 0.011);
        const tail = box(car, 0.22, 0.05, 0.02, red, -2.09, 0.84, k * 0.735, false); tail.rotation.y = -k * 0.75;
      }
      box(car, 0.012, 0.022, 0.86, bright("#eef6ff", 1.5), 2.168, 0.555, 0, false); box(car, 0.012, 0.03, 1.2, red, -2.207, 0.82, 0, false);
    }
    function wheels() {
      for (const x of [-1.34, 1.36]) for (const k of [-1, 1]) {
        const well = cyl(car, 0.385, 0.385, 0.1, trim, x, 0.37, k * 0.847, 28); well.rotation.x = PI / 2; add(car, new T.TorusGeometry(0.392, 0.024, 5, 22, PI), paint, x, 0.37, k * 0.878);
        const stay = new T.Group(), turn = new T.Group(); car.add(stay); stay.add(turn); stay.position.set(x, 0.345, k * 0.8); stay.userData.live = turn.userData.live = true; turning.push({ stay, turn, front: x > 0 });
        const tyre = cyl(turn, 0.345, 0.345, 0.2, rubber, 0, 0, k * 0.002, 26); tyre.rotation.x = PI / 2; const rim = cyl(turn, 0.255, 0.255, 0.02, mat("#3b3d45"), 0, 0, k * 0.105, 22); rim.rotation.x = PI / 2; add(turn, new T.TorusGeometry(0.255, 0.012, 5, 24), steel, 0, 0, k * 0.112, false);
        for (let i = 0; i < 7; i++) { const b = box(turn, 0.2, 0.05, 0.02, mat("#6a6e79"), Math.cos(i * 0.898) * 0.135, Math.sin(i * 0.898) * 0.135, k * 0.118, false); b.rotation.z = i * 0.898 + 0.3; } const hub = cyl(turn, 0.045, 0.045, 0.03, steel, 0, 0, k * 0.12, 10); hub.rotation.x = PI / 2;
      }
    }

    // ---------- inside ----------
    function cabin() {
      const xs = stops(CABIN, 1.02, ...hull.map(r => r[0]), ...dome.map(r => r[0]), HINGE.x, BACK);
      for (const k of [-1, 1]) sheet(car, xs.map(x => lining(x).map(([y, w]) => [x, y, k * w])), coal, (i, j) => k < 0 && j > 0 && xs[i] >= BACK - 1e-6 && xs[i] < HINGE.x - 1e-6);
      sheet(leaf, stops(BACK, HINGE.x, ...xs).map(x => lining(x).slice(1).map(([y, w]) => [x, y, -w])), coal);
      sheet(car, [[[CABIN, 0.256, -0.8], [CABIN, 0.256, 0.8]], [[1.02, 0.256, -0.8], [1.02, 0.256, 0.8]]], carpet); for (const z of [-0.4, 0.4]) { box(car, 0.5, 0.012, 0.42, ink, 0.58, 0.264, z, false); box(car, 0.24, 0.012, 0.42, ink, -0.82, 0.264, z, false); }
      sheet(car, [[[1.02, 0.25, -0.79], [1.02, 0.25, 0.79]], [[1.02, 0.86, -0.69], [1.02, 0.86, 0.69]]], ink); sheet(car, [[[CABIN, 0.25, -0.8], [CABIN, 0.25, 0.8]], [[CABIN, 0.975, -0.67], [CABIN, 0.975, 0.67]]], ink);
      sheet(car, stops(-1.94, CABIN, -1.72).map(x => { const o = outer(x); return [[x, o[4][0] + 0.005, -o[4][1] + 0.01], [x, o[5][0] + 0.008, 0], [x, o[4][0] + 0.005, o[4][1] - 0.01]]; }), coal);
      for (const k of [-1, 1]) box(car, 0.5, 0.5, 0.16, coal, -1.22, 0.5, k * 0.74);
    }
    // The inside of a door: armrest, pull, speaker, switches, a strip of wood
    function card(g, k, x0, x1) {
      const mid = (x0 + x1) / 2, len = x1 - x0 - 0.1, front = x0 === BACK, z = k * 0.785;
      box(g, len, 0.034, 0.014, walnut, mid, 0.7, z, false); box(g, len, 0.006, 0.016, glowLine, mid, 0.678, z, false); box(g, len * 0.7, 0.16, 0.016, cloth, mid - 0.04, 0.585, k * 0.79, false);
      box(g, len * 0.66, 0.045, 0.075, coal, mid - 0.06, 0.545, k * 0.76); box(g, len * 0.5, 0.016, 0.06, cloth, mid - 0.1, 0.573, k * 0.76, false);
      if (front) { for (let i = 0; i < 4; i++) box(g, 0.022, 0.01, 0.018, steel, mid + 0.1 + (i % 2) * 0.03, 0.572, k * (0.748 + (i > 1 ? 0.026 : 0)), false); const s = cyl(g, 0.075, 0.075, 0.014, ink, x1 - 0.2, 0.4, k * 0.772, 18); s.rotation.x = PI / 2; add(g, new T.TorusGeometry(0.075, 0.005, 5, 20), steel, x1 - 0.2, 0.4, k * 0.764, false); }
      box(g, 0.1, 0.022, 0.014, steel, x1 - (front ? 0.24 : 0.12), 0.752, k * 0.775, false);
    }
    function seats() {
      for (const z of [-0.37, 0.37]) {
        const s = new T.Group(), b = new T.Group(); car.add(s); s.position.set(-0.24, 0.25, z); box(s, 0.46, 0.08, 0.36, ink, 0, 0.05, 0);
        box(s, 0.5, 0.11, 0.36, cloth, 0, 0.155, 0); const roll = cyl(s, 0.056, 0.056, 0.36, cloth, 0.25, 0.155, 0, 10); roll.rotation.x = PI / 2; for (const k of [-1, 1]) { const q = box(s, 0.5, 0.13, 0.07, cloth2, 0, 0.17, k * 0.205); q.rotation.x = k * 0.2; } for (const x of [-0.1, 0.02, 0.14]) box(s, 0.006, 0.006, 0.34, cloth2, x, 0.211, 0, false);
        s.add(b); b.position.set(-0.24, 0.2, 0); b.rotation.z = 0.22; box(b, 0.11, 0.56, 0.34, cloth, -0.02, 0.28, 0); for (const k of [-1, 1]) { const q = box(b, 0.14, 0.48, 0.07, cloth2, 0.015, 0.25, k * 0.19); q.rotation.y = -k * 0.25; } box(b, 0.12, 0.1, 0.38, cloth2, -0.02, 0.54, 0); for (const y of [0.16, 0.28, 0.4]) box(b, 0.006, 0.006, 0.32, cloth2, 0.037, y, 0, false); box(b, 0.02, 0.5, 0.36, ink, -0.085, 0.28, 0, false);
        for (const k of [-1, 1]) cyl(b, 0.007, 0.007, 0.1, steel, -0.02, 0.62, k * 0.06, 6); const hd = box(b, 0.085, 0.15, 0.25, cloth, -0.01, 0.71, 0); hd.rotation.z = -0.12;
        box(car, 0.03, 0.05, 0.02, mat("#c4121f"), -0.42, 0.5, z - Math.sign(z) * 0.215, false);
      }
      box(car, 0.44, 0.15, 1.3, cloth, -1.14, 0.42, 0); const f = cyl(car, 0.07, 0.07, 1.3, cloth, -0.92, 0.425, 0, 10); f.rotation.x = PI / 2; const r = new T.Group(); car.add(r); r.position.set(-1.27, 0.48, 0); r.rotation.z = 0.2; box(r, 0.13, 0.46, 1.3, cloth, 0, 0.22, 0); for (const z of [-0.22, 0.22]) { box(r, 0.006, 0.42, 0.01, cloth2, 0.068, 0.23, z, false); box(car, 0.4, 0.006, 0.01, cloth2, -1.12, 0.497, z, false); } for (const z of [-0.42, 0, 0.42]) box(r, 0.07, 0.1, 0.24, cloth2, -0.01, 0.48, z);
    }
    // The dashboard is one shape from the windscreen down to your knees
    function dash() {
      const DASH = [[1.02, 0.852, 0.68], [0.76, 0.884, 0.695], [0.65, 0.874, 0.7], [0.615, 0.846, 0.708], [0.645, 0.802, 0.73], [0.612, 0.745, 0.755], [0.6, 0.69, 0.775], [0.66, 0.6, 0.79], [0.88, 0.52, 0.79]];
      const part = (a, b, m) => sheet(car, DASH.slice(a, b + 1).map(([x, y, w]) => [[x, y, -w], [x, y, w]]), m); part(0, 3, coal); part(3, 5, walnut); part(5, 8, cloth2);
      for (const k of [-1, 1]) sheet(car, DASH.map(([x, y, w]) => [[x, y, k * w], [Math.max(x, 0.9), y, k * w]]), coal);   // closed at the ends
      box(car, 0.006, 0.006, 1.42, glowLine, 0.612, 0.838, 0, false);
      for (const z of [-0.635, 0.32, 0.625]) { const v = panel(car, 0.62, 0.79, z, 0); box(v, 0.13, 0.056, 0.014, ink, 0, 0, 0, false); for (let i = 0; i < 3; i++) box(v, 0.12, 0.004, 0.012, steel, 0, -0.016 + i * 0.016, 0.006, false); box(v, 0.01, 0.022, 0.014, steel, 0.02, 0, 0.01, false); }
      const g = panel(car, 0.605, 0.68, 0.46, -0.02); for (const [w, hh, x, y] of [[0.42, 0.004, 0, 0.035], [0.004, 0.08, -0.21, -0.004], [0.004, 0.08, 0.21, -0.004]]) box(g, w, hh, 0.01, ink, x, y, 0, false); box(g, 0.07, 0.014, 0.014, steel, 0, 0.018, 0.004, false);   // glovebox
      for (const [z, w, hh] of [[-0.42, 0.09, 0.06], [-0.28, 0.05, 0.11]]) { const q = panel(car, 0.86, 0.36, z, 0.5); box(q, w, hh, 0.014, steel, 0, 0, 0, false); for (let i = 0; i < 3; i++) box(q, w * 0.8, 0.006, 0.006, rubber, 0, (i - 1) * hh * 0.28, 0.009, false); box(q, 0.016, 0.2, 0.016, ink, 0, 0.1, -0.02, false); }
    }
    // The centre: screen, controls and console in one flowing piece. The screen sits flush in it, and under it are real knobs and keys
    function stack() {
      const rows = [[0.8, 0.884, 0.215], [0.625, 0.892, 0.205], [0.588, 0.874, 0.195], [0.535, 0.7, 0.185], [0.523, 0.684, 0.182], [0.497, 0.598, 0.168], [0.46, 0.558, 0.15], [0.38, 0.527, 0.13], [0.25, 0.512, 0.12], [-0.27, 0.506, 0.115], [-0.285, 0.566, 0.112], [-0.3, 0.578, 0.11], [-0.6, 0.578, 0.105], [-0.64, 0.5, 0.1], [-0.65, 0.26, 0.1]];
      const foot = i => i < 3 ? [0.82, 0.84, 0.23] : i < 5 ? [0.72, 0.66, 0.215] : i === 5 ? [0.7, 0.5, 0.2] : i === 6 ? [0.66, 0.25, 0.17] : [rows[i][0], 0.25, rows[i][2] + 0.012];
      const top = (a, b, m) => sheet(car, rows.slice(a, b + 1).map(([x, y, w]) => [[x, y, -w], [x, y, w]]), m); top(0, 9, coal); top(9, 12, cloth); top(12, 14, coal);
      for (const k of [-1, 1]) { sheet(car, rows.map(([x, y, w], i) => { const f = foot(i); return [[x, y, k * w], [f[0], f[1], k * f[2]]]; }), coal); const e = new T.CatmullRomCurve3(rows.slice(1, 9).map(([x, y, w]) => new T.Vector3(x, y, k * w))); add(car, new T.TubeGeometry(e, 30, 0.0055, 5), steel, 0, 0, 0, false); }

      const face = panel(car, 0.5615, 0.787, 0, 0.296); box(face, 0.335, 0.168, 0.008, ink, 0, 0, 0, false);   // black glass, level with the shell around it
      const shown = (p, w, hh, px, py, draw, z) => { const m = new T.MeshBasicMaterial({ map: canvasTex(px, py, draw) }); m.userData.draw = (...a) => { draw(m.map.image.getContext("2d"), px, py, ...a); m.map.needsUpdate = true; }; m.userData.live = true; const o = add(p, new T.PlaneGeometry(w, hh), m, 0, 0, z, false); o.userData.live = true; return m; };
      const main = shown(face, 0.305, 0.142, 860, 400, (g, w, hh, bumps = -1, me = { x: 11, z: 12, h: 0 }) => {
        g.textAlign = "left"; g.fillStyle = "#0d1526"; g.fillRect(0, 0, w, hh); g.save(); g.beginPath(); g.roundRect(330, 18, w - 348, hh - 36, 22); g.clip(); g.fillStyle = "#1d2c4a"; g.fillRect(330, 0, w, hh);
        // The map is real: you in the middle, the way you are going is up, and the road comes from the same sums as the one outside
        const ROAD = window.ROAD_PLAN, S = 1.15, cx = 595, cy = 250, c = Math.cos(me.h), s = Math.sin(me.h), far = d => { const mi = d / 1609.34; return mi < 0.095 ? `${Math.round(d * 3.281 / 50) * 50} ft` : `${mi.toFixed(mi < 9.95 ? 1 : 0)} mi`; };
        const spot = (x, z) => [cx + ((x - me.x) * s + (z - me.z) * c) * S, cy - ((x - me.x) * c - (z - me.z) * s) * S];
        g.lineCap = g.lineJoin = "round"; const way = () => { g.beginPath(); for (let i = -42; i <= 42; i++) { const z = (Math.round(me.z / 8) + i) * 8; g.lineTo(...spot(ROAD.at(z), z)); } const y = ROAD.at(11); g.moveTo(...spot(y, 11)); g.lineTo(...spot(13, 11)); };
        for (const [col, l] of [["#31456d", 26], ["#8fa6d6", 17]]) { g.strokeStyle = col; g.lineWidth = l; way(); g.stroke(); }
        { const [x, y] = spot(7, 8); g.fillStyle = "#e9eefb"; g.beginPath(); g.moveTo(x, y - 34); g.lineTo(x + 30, y - 9); g.lineTo(x + 30, y + 26); g.lineTo(x - 30, y + 26); g.lineTo(x - 30, y - 9); g.fill(); g.fillStyle = "#d0342f"; g.fillRect(x - 8, y + 4, 16, 22); }
        const next = ROAD.next(me.z, s > 0 ? -1 : 1), here = ROAD.near(me.z);
        for (const q of [next, here]) if (q) { const [x, y] = spot(ROAD.at(q.z) + (q.kind === 1 ? 0 : q.side * 16), q.z); g.fillStyle = "#ffcf7a"; g.beginPath(); g.arc(x, y, 12, 0, 7); g.fill(); }
        g.fillStyle = "#58d98a"; g.strokeStyle = "#0d1526"; g.lineWidth = 5; g.beginPath(); g.moveTo(cx, cy - 24); g.lineTo(cx + 18, cy + 18); g.lineTo(cx, cy + 9); g.lineTo(cx - 18, cy + 18); g.closePath(); g.stroke(); g.fill();
        g.fillStyle = "rgba(13,21,38,.86)"; g.fillRect(330, 18, w - 348, 66); g.fillRect(330, hh - 66, w - 348, 48); g.textAlign = "left"; g.font = "700 34px sans-serif"; g.fillStyle = "#ffcf7a"; g.fillText(next.name, 352, 63); g.textAlign = "right"; g.fillText(far(next.d), w - 40, 63);
        const off = Math.hypot(me.x - 11, me.z - 12); g.font = "600 27px sans-serif"; g.fillStyle = "#c9d5f2"; g.fillText(off < 60 ? "You are home" : far(off), w - 40, hh - 33); g.textAlign = "left"; if (off >= 60) g.fillText("Home", 352, hh - 33); g.restore();
        g.fillStyle = "#f2f5fd"; g.font = "700 62px sans-serif"; g.fillText("82%", 30, 92); g.font = "600 27px sans-serif"; g.fillStyle = bumps > 0 ? "#ffcf7a" : "#7fe0a0"; g.fillText(bumps < 0 ? "Charging" : bumps ? `Bumps today: ${bumps}` : "Ready to go", 32, 130); g.fillStyle = "#26344f"; g.beginPath(); g.roundRect(30, 152, 270, 22, 11); g.fill(); g.fillStyle = "#58d98a"; g.beginPath(); g.roundRect(30, 152, 221, 22, 11); g.fill();
        g.fillStyle = "#18233c"; g.beginPath(); g.roundRect(22, 206, 286, 172, 20); g.fill(); g.fillStyle = "#c4303c"; g.beginPath(); g.roundRect(38, 222, 74, 74, 12); g.fill(); g.fillStyle = "#fff"; g.font = "44px sans-serif"; g.fillText("♪", 60, 275); g.font = "600 26px sans-serif"; g.fillText("Silent Night", 126, 252); g.fillStyle = "#93a2c4"; g.font = "22px sans-serif"; g.fillText("Winter radio", 126, 284); g.fillStyle = "#33425f"; g.fillRect(40, 322, 250, 6); g.fillStyle = "#fff"; g.fillRect(40, 322, 96, 6); g.fillStyle = "#e9eefb"; for (const [x, s] of [[110, -1], [216, 1]]) { g.beginPath(); g.moveTo(x, 346); g.lineTo(x + s * 18, 356); g.lineTo(x, 366); g.fill(); } g.fillRect(156, 345, 7, 22); g.fillRect(169, 345, 7, 22);
      }, 0.0052);

      const keys = panel(car, 0.5095, 0.641, 0, 0.294), XS = [-0.126, -0.09, -0.054, 0, 0.054, 0.09, 0.126];
      XS.forEach((x, i) => box(keys, i === 3 ? 0.046 : 0.031, 0.02, 0.014, i === 3 ? mat("#a8232d") : mat("#4a4d58"), x, 0.024, 0.005, false));
      label(keys, canvasTex(1024, 72, (g, w) => {
        g.strokeStyle = g.fillStyle = "#f4f6ff"; g.lineWidth = 4; g.lineCap = "round"; const px = x => (x / 0.3 + 0.5) * w;
        for (const i of [0, 6]) { const x = px(XS[i]); g.beginPath(); g.moveTo(x - 16, 16); g.lineTo(x - 11, 48); g.lineTo(x + 12, 48); g.stroke(); for (const d of [-2, 9, 20]) { g.beginPath(); g.moveTo(x + d, 38); g.quadraticCurveTo(x + d + 7, 29, x + d, 23); g.quadraticCurveTo(x + d - 6, 18, x + d, 12); g.stroke(); } }   // seat heating
        for (const i of [1, 5]) { const x = px(XS[i]); g.beginPath(); i === 1 ? (g.moveTo(x - 22, 50), g.quadraticCurveTo(x, 6, x + 22, 50), g.closePath()) : g.rect(x - 20, 16, 40, 34); g.stroke(); for (const d of [-8, 2, 11]) { g.beginPath(); g.moveTo(x + d, 58); g.lineTo(x + d - 3, 34); g.stroke(); } }   // windscreens
        { const x = px(XS[2]); for (let a = 0; a < 4; a++) { g.beginPath(); g.ellipse(x + Math.cos(a * 1.57) * 11, 36 + Math.sin(a * 1.57) * 11, 9, 5, a * 1.57 + 0.5, 0, 7); g.fill(); } }   // fan
        { const x = px(0); for (const r of [25, 12]) { g.beginPath(); g.moveTo(x, 36 - r); g.lineTo(x + r * 1.05, 36 + r * 0.72); g.lineTo(x - r * 1.05, 36 + r * 0.72); g.closePath(); g.stroke(); } }   // hazard lights
        { const x = px(XS[4]); g.fillRect(x - 14, 32, 28, 22); g.beginPath(); g.arc(x, 32, 9, PI, 0); g.stroke(); }   // lock
      }), 0.3, 0.021, 0, 0.024, 0.0126);
      const temp = s => canvasTex(64, 64, g => { g.fillStyle = "#15161b"; g.beginPath(); g.arc(32, 32, 31, 0, 7); g.fill(); g.fillStyle = "#ffdca8"; g.font = "700 27px sans-serif"; g.textAlign = "center"; g.fillText(s, 34, 42); });
      for (const [x, s] of [[-0.118, "21°"], [0.118, "21°"]]) { const k = cyl(keys, 0.0195, 0.021, 0.026, steel, x, -0.015, 0.012, 18); k.rotation.x = PI / 2; const r = cyl(keys, 0.024, 0.024, 0.006, ink, x, -0.015, 0.004, 18); r.rotation.x = PI / 2; for (let i = 0; i < 12; i++) box(keys, 0.002, 0.002, 0.018, ink, x + Math.cos(i * 0.5236) * 0.0202, -0.015 + Math.sin(i * 0.5236) * 0.0202, 0.014, false); label(keys, temp(s), 0.031, 0.031, x, -0.015, 0.0262); }
      const roll = cyl(keys, 0.0115, 0.0115, 0.062, steel, 0, -0.014, 0.006, 14); roll.rotation.z = PI / 2; for (let i = 0; i < 9; i++) box(keys, 0.002, 0.024, 0.026, ink, -0.026 + i * 0.0065, -0.014, 0.0052, false); for (const k of [-1, 1]) box(keys, 0.026, 0.016, 0.013, mat("#4a4d58"), k * 0.062, -0.014, 0.005, false);   // volume, and skip on both sides

      // Further down: a place for a phone, the gear lever, start button, two cups
      box(car, 0.15, 0.008, 0.17, rubber, 0.31, 0.523, 0, false).rotation.z = 0.1; for (const z of [-0.05, 0, 0.05]) box(car, 0.13, 0.004, 0.004, ink, 0.31, 0.5285, z, false).rotation.z = 0.1;
      const y = 0.513; box(car, 0.15, 0.01, 0.1, ink, 0.13, y, -0.045, false); const lever = cyl(car, 0.009, 0.012, 0.07, steel, 0.135, y + 0.035, -0.055, 8); lever.rotation.z = 0.15; const knob = ball(car, 0.023, trim, 0.128, y + 0.078, -0.055, 10); knob.scale.set(1.15, 0.9, 0.95); cyl(car, 0.012, 0.012, 0.004, steel, 0.126, y + 0.099, -0.055, 10);
      const prnd = label(car, canvasTex(160, 40, g => { g.font = "700 30px sans-serif"; g.textAlign = "center"; "PRND".split("").forEach((c, i) => { g.fillStyle = i ? "#8f97aa" : "#ffcf7a"; g.fillText(c, 20 + i * 40, 31); }); }), 0.092, 0.023, 0.073, y + 0.0062, -0.045); prnd.rotation.set(-PI / 2, 0, -PI / 2);
      cyl(car, 0.024, 0.026, 0.012, steel, 0.15, y + 0.003, 0.055, 18); cyl(car, 0.018, 0.018, 0.016, mat("#a8232d"), 0.15, y + 0.004, 0.055, 18); for (const x of [0.075, 0.1]) box(car, 0.018, 0.012, 0.032, mat("#4a4d58"), x, y + 0.003, 0.055, false);
      for (const x of [-0.06, -0.18]) { cyl(car, 0.041, 0.041, 0.006, ink, x, y - 0.002, 0, 18); const t = add(car, new T.TorusGeometry(0.042, 0.005, 5, 20), steel, x, y + 0.002, 0, false); t.rotation.x = PI / 2; } cyl(car, 0.036, 0.029, 0.1, mat("#efe6d6"), -0.18, y + 0.05, 0, 14); cyl(car, 0.037, 0.034, 0.045, mat("#a56b46"), -0.18, y + 0.045, 0, 14); cyl(car, 0.034, 0.038, 0.014, trim, -0.18, y + 0.105, 0, 14);

      // Instruments behind the steering wheel, under their own little hood
      const c = panel(car, 0.604, 0.8, -0.37, 0.24); box(c, 0.29, 0.105, 0.03, ink, 0, 0, -0.008, false); const hood = box(c, 0.33, 0.014, 0.075, coal, 0, 0.063, 0.012, false); hood.rotation.x = 0.1; for (const k of [-1, 1]) { const q = box(c, 0.014, 0.12, 0.06, coal, k * 0.155, 0.006, 0.004, false); q.rotation.z = k * 0.12; }
      const dials = shown(c, 0.262, 0.088, 620, 208, (g, w, hh, mph = 0, gear = "P") => {
        g.fillStyle = "#0a101d"; g.fillRect(0, 0, w, hh); g.textAlign = "center"; g.fillStyle = "#f4f6ff"; g.font = "700 118px sans-serif"; g.fillText(mph, w / 2, 132); g.font = "600 26px sans-serif"; g.fillStyle = "#8f9dbd"; g.fillText("mph", w / 2, 172);
        for (const [x, c1, k, t] of [[110, "#58d98a", 0.82, "256 mi"], [w - 110, "#ffcf7a", 0, gear]]) { g.lineWidth = 13; g.lineCap = "round"; g.strokeStyle = "#22304d"; g.beginPath(); g.arc(x, 112, 72, 2.5, 6.9); g.stroke(); if (k) { g.strokeStyle = c1; g.beginPath(); g.arc(x, 112, 72, 2.5, 2.5 + 4.4 * k); g.stroke(); } g.fillStyle = c1; g.font = `700 ${k ? 30 : 62}px sans-serif`; g.fillText(t, x, k ? 122 : 134); }
      }, 0.0085);
      return [main, dials];
    }
    function wheel() {
      const w0 = panel(car, 0.34, 0.775, -0.37, 0.38), w = rim3; w0.add(w); w.userData.live = true; add(w, new T.TorusGeometry(0.168, 0.0155, 8, 30), rubber); for (const k of [-1, 1]) { const grip = add(w, new T.TorusGeometry(0.168, 0.0175, 8, 8, 0.7), cloth2, 0, 0, 0); grip.rotation.z = k > 0 ? -0.15 : PI - 0.55; }
      const hub = ball(w, 0.07, coal, 0, 0, -0.004, 14); hub.scale.set(1, 0.72, 0.36); const ring = add(w, new T.TorusGeometry(0.02, 0.003, 5, 16), steel, 0, 0, 0.0215, false); ring.castShadow = false;
      for (const k of [-1, 1]) { box(w, 0.1, 0.034, 0.014, coal, k * 0.108, 0.002, -0.002); for (const [x, y] of [[0.088, 0.008], [0.088, -0.008], [0.126, 0.008], [0.126, -0.008]]) box(w, 0.015, 0.01, 0.006, mat("#5b5e6a"), k * x, y, 0.007, false); const r = cyl(w, 0.0075, 0.0075, 0.013, steel, k * 0.107, 0.001, 0.005, 10); r.rotation.z = PI / 2; box(w0, 0.15, 0.012, 0.012, ink, k * 0.13, k > 0 ? 0.03 : 0.022, -0.055, false).rotation.z = k * 0.18; }
      box(w, 0.03, 0.11, 0.012, steel, 0, -0.1, -0.004); const col = cyl(w0, 0.036, 0.05, 0.24, ink, 0, -0.01, -0.14, 12); col.rotation.x = PI / 2;
    }
    function overhead() {
      box(car, 0.012, 0.1, 0.012, ink, 0.325, 1.2, 0, false); const m = panel(car, 0.3, 1.155, 0, -0.1); box(m, 0.22, 0.058, 0.02, ink, 0, 0, 0, false); box(m, 0.205, 0.045, 0.004, mat("#8fa0bd", { emissive: "#5b6c8c", emissiveIntensity: 0.35 }), 0, 0, 0.0105, false);
      cyl(car, 0.0015, 0.0015, 0.05, ink, 0.3, 1.105, 0.03, 4); for (let i = 0; i < 3; i++) cyl(car, 0.002, 0.021 - i * 0.004, 0.026, mat("#2f7a55"), 0.3, 1.05 + i * 0.014, 0.03, 7); ball(car, 0.004, glowLine, 0.3, 1.084, 0.03, 5);   // a tiny tree on the mirror
      for (const z of [-0.33, 0.33]) { const v = box(car, 0.13, 0.014, 0.3, cloth2, 0.15, 1.262, z, false); v.rotation.z = -0.2; } const lamp = box(car, 0.1, 0.014, 0.1, coal, BACK + 0.06, at(dome, BACK)[2] - 0.035, 0, false); lamp.castShadow = false; box(car, 0.05, 0.006, 0.06, bright("#ffe2b0", 1.4), BACK + 0.06, at(dome, BACK)[2] - 0.044, 0, false);
    }

    // ---------- how it is used ----------
    car.updateWorldMatrix(true, true);
    const world = (x, y, z) => car.localToWorld(new T.Vector3(x, y, z)), flat = ({ x, z }) => ({ x, z }), ease = k => k * k * (3 - 2 * k), p = new T.Vector3(), R = 0.28, home = world(0, 0, 0), shift = home.clone().sub(car.position);
    const along = d => [HINGE.x - Math.cos(SWING) * d, HINGE.z - Math.sin(SWING) * d], posts = [0.1, 0.3, 0.5, 0.7, 0.9, 1].map(along), local = (x, z) => car.worldToLocal(p.set(x, car.position.y, z));
    const hit = (x, z) => { const q = local(x, z); return posts.some(([a, b]) => Math.hypot(a - q.x, b - q.z) < R + 0.07); }, inBody = (x, z) => { const q = local(x, z); return Math.abs(q.x) < 2.2 + R && Math.abs(q.z) < 0.9 + R; };
    let open = false, swing = 0, awake = false, glow = 0.1, settle = 0, moved = false, said = "", told = "", drawn = 0; for (const m of screens) m.color.setScalar(glow);
    return {
      group: door, body: car, home, shift, driving: false, speed: 0, cable: null,
      get eye() { return world(-0.2, 1.12, -0.37); }, get doorway() { return world(0.06, 1.14, -1.0); }, get seat() { return world(-0.2, 0.6, -0.5); }, get stand() { return flat(world(-0.25, 0, -1.62)); }, get nose() { return world(5.4, 0.42, 0); },
      get spot() { return open ? world(along(0.55)[0], 0.8, along(0.55)[1]) : world(0.05, 0.8, -0.87); }, get open() { return open; }, get passable() { return open && swing > 0.85; }, get moving() { return swing !== (open ? 1 : 0) || settle > 0; }, toggle() { open = !open; }, wake(on) { awake = on; },
      beside: (x, z) => flat(world(x, 0, z)),
      ready(x, z) { const q = local(x, z); return open && swing > 0.85 && q.x > -1.2 && q.x < 0.3 && q.z < -0.9 && q.z > -3; },   // next to the open door, not behind it
      holds(v) { car.worldToLocal(p.copy(v)); return p.x > -0.75 && p.x < 0.95 && p.y > 0.26 && p.y < 1.25 && p.z > -0.74 && p.z < 0.1; },
      covers(x, y, z) { car.worldToLocal(p.set(x, y, z)); return Math.abs(p.x) < 2.1 && Math.abs(p.z) < 0.85 && p.y < 1.45; },   // no snow in the cabin
      blocks: (x, z, me) => (open || swing > 0.05) && hit(x, z) && !hit(me.x, me.z) || inBody(x, z) && !inBody(me.x, me.z), hit,   // you can always walk out of its way
      roll(d, steer) { for (const { stay, turn, front } of turning) { turn.rotation.z -= d / 0.345; if (front) stay.rotation.y = steer; } rim3.rotation.z = steer * 2.6; },
      // While it drives it has a soft patch of shadow under it. The real one is drawn again when it stands still
      moves(on) { if (on === moved) return; moved = on; under.visible = on; for (const o of shady) o.castShadow = !on; settle = 0.15; },
      // me: where the car is, for the map. That is drawn again at most twice a second, and only when you have moved
      show(mph, gear, bumps, me) { const a = mph + gear, now = performance.now(); if (a !== said) { said = a; screens[1].userData.draw(mph, gear); } const b = me ? [bumps, Math.round(me.x / 3), Math.round(me.z / 3), Math.round(me.h * 12)].join() : String(bumps); if (b !== told && (!me || now - drawn > 500)) { told = b; drawn = now; screens[0].userData.draw(bumps, me); } },
      update(dt) {
        settle = Math.max(0, settle - dt); paint.roughness = this.driving ? 0.65 : 0.3; swing = Math.max(0, Math.min(1, swing + (open ? dt : -dt) / 0.9)); door.rotation.y = -SWING * ease(swing);
        const want = awake ? 1.15 : 0.1; if (Math.abs(want - glow) > 0.002) { glow += (want - glow) * Math.min(1, dt * 3.5); for (const m of screens) m.color.setScalar(glow); }
      },
    };
  };
})();
