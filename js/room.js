/* Builds the living room, the tree and the backyard. */
(function () {
  const T = THREE;
  const ROOM = { x: 5, z: 4, h: 3.4 };                 // half width, half depth, height
  const TREE = { x: 3.45, z: -2.5 };
  const DOOR = { z0: -2.7, z1: 0.3, h: 2.45 };          // opening in the west wall
  const PLAN = window.HOUSE_PLAN;                       // the hall and kitchen, see house.js
  const ROAD = window.ROAD_PLAN, LAND = window.LAND_PLAN;                       // the ground outside, see land.js

  // ---------- small helpers ----------
  const mats = {};
  function mat(color, extra) {
    if (extra) return new T.MeshLambertMaterial({ color, flatShading: true, ...extra });
    return mats[color] || (mats[color] = new T.MeshLambertMaterial({ color, flatShading: true }));
  }
  const asMat = m => (m && m.isMaterial ? m : mat(m));
  function add(parent, geo, m, x = 0, y = 0, z = 0, shadow = true) {
    const o = new T.Mesh(geo, asMat(m));
    o.position.set(x, y, z);
    o.castShadow = shadow; o.receiveShadow = true;
    parent.add(o);
    return o;
  }
  const box = (p, w, h, d, m, x, y, z, s) => add(p, new T.BoxGeometry(w, h, d), m, x, y, z, s);
  const cyl = (p, r1, r2, h, m, x, y, z, n = 10) => add(p, new T.CylinderGeometry(r1, r2, h, n), m, x, y, z);
  const ball = (p, r, m, x, y, z, n = 10) => add(p, new T.SphereGeometry(r, n, Math.max(6, n - 2)), m, x, y, z);

  function canvasTex(w, h, draw) {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    draw(c.getContext("2d"), w, h);
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }
  // Repeatable random numbers, so the room looks the same on every visit.
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

  const glowTex = canvasTex(64, 64, (g) => {
    const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, "rgba(255,255,255,1)");
    r.addColorStop(0.25, "rgba(255,255,255,.75)");
    r.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  });

  // ---------- the shell ----------
  function shell(scene) {
    const { x: X, z: Z, h: H } = ROOM;
    const wall = mat("#8c4a50"), trim = mat("#efdfc6"), panel = mat("#dcc6a6");

    const planks = canvasTex(512, 512, (g, w, h) => {
      for (let r = 0; r < 8; r++) for (let c = -1; c < 3; c++) {
        g.fillStyle = `hsl(${24 + rnd() * 6},${42 + rnd() * 8}%,${31 + rnd() * 8}%)`;
        g.fillRect(c * 220 + (r % 2) * 110, r * 64, 218, 62);
      }
      g.globalCompositeOperation = "destination-over";
      g.fillStyle = "#3a2116"; g.fillRect(0, 0, w, h);
    });
    planks.wrapS = planks.wrapT = T.RepeatWrapping; planks.repeat.set(4, 4);
    const floor = add(scene, new T.PlaneGeometry(X * 2, Z * 2), new T.MeshStandardMaterial({ map: planks, roughness: 0.5 }), 0, 0, 0, false);
    floor.rotation.x = -Math.PI / 2;
    floor.name = "floor";

    const ceil = add(scene, new T.PlaneGeometry(X * 2, Z * 2), mat("#e9d8c2"), 0, H, 0, false);
    ceil.rotation.x = Math.PI / 2;

    const t = 0.2;
    box(scene, X * 2, H, t, wall, 0, H / 2, -Z - t / 2, false);
    // The south wall has an opening to the hall.
    const gap = PLAN.arch;
    box(scene, gap.a + X, H, t, wall, (gap.a - X) / 2, H / 2, Z + t / 2, false); box(scene, X - gap.b, H, t, wall, (gap.b + X) / 2, H / 2, Z + t / 2, false);
    box(scene, gap.b - gap.a, H - gap.y1, t, wall, (gap.a + gap.b) / 2, (H + gap.y1) / 2, Z + t / 2, false);
    box(scene, t, H, Z * 2, wall, X + t / 2, H / 2, 0, false);
    // West wall is built around the glass door.
    const zA = DOOR.z0 + Z, zB = Z - DOOR.z1;
    box(scene, t, H, zA, wall, -X - t / 2, H / 2, -Z + zA / 2, false);
    box(scene, t, H, zB, wall, -X - t / 2, H / 2, Z - zB / 2, false);
    box(scene, t, H - DOOR.h, DOOR.z1 - DOOR.z0, wall, -X - t / 2, (H + DOOR.h) / 2, (DOOR.z0 + DOOR.z1) / 2, false);

    // Cream panelling, skirting and crown moulding.
    const run = (len, x, z, side) => {
      const w = side ? 0.05 : len, d = side ? len : 0.05;
      box(scene, w, 0.9, d, panel, x, 0.45, z, false);
      box(scene, side ? 0.09 : len, 0.07, side ? len : 0.09, trim, x, 0.92, z, false);
      box(scene, side ? 0.09 : len, 0.14, side ? len : 0.09, trim, x, 0.07, z, false);
      const n = Math.round(len / 0.8);
      for (let i = 1; i < n; i++) {
        const o = -len / 2 + (i * len) / n;
        box(scene, side ? 0.07 : 0.06, 0.72, side ? 0.06 : 0.07, trim, x + (side ? 0 : o), 0.5, z + (side ? o : 0), false);
      }
    };
    run(X * 2, 0, -Z + 0.02); run(gap.a - 0.12 + X, (gap.a - 0.12 - X) / 2, Z - 0.02); run(X - gap.b - 0.12, (gap.b + 0.12 + X) / 2, Z - 0.02); run(Z * 2, X - 0.02, 0, true);
    run(zA, -X + 0.02, -Z + zA / 2, true); run(zB, -X + 0.02, Z - zB / 2, true);
    for (const s of [-1, 1]) {
      box(scene, X * 2, 0.12, 0.1, trim, 0, H - 0.06, s * (Z - 0.05), false);
      box(scene, 0.1, 0.12, Z * 2, trim, s * (X - 0.05), H - 0.06, 0, false);
    }
    return floor;
  }

  // ---------- glass door and backyard ----------
  function backyard(scene) {
    const X = ROOM.x, mid = (DOOR.z0 + DOOR.z1) / 2, wide = DOOR.z1 - DOOR.z0;
    const white = mat("#f3ead9");
    const f = 0.09;
    for (const z of [DOOR.z0 + f / 2, DOOR.z1 - f / 2]) box(scene, 0.12, DOOR.h, f, white, -X - 0.06, DOOR.h / 2, z, false);
    box(scene, 0.12, 0.12, wide, white, -X - 0.06, DOOR.h - 0.05, mid, false);
    box(scene, 0.22, 0.03, wide, mat("#7d5239"), -X - 0.1, 0.0, mid, false);
    // Two glass leaves, hinged at the sides. They swing out into the yard.
    const pane = new T.MeshBasicMaterial({ color: "#a9c8ff", transparent: true, opacity: 0.07, depthWrite: false, side: T.DoubleSide });
    const leafW = wide / 2 - f, leafH = DOOR.h - 0.12, doors = new T.Group(); scene.add(doors); doors.userData.live = true;
    const leaves = [-1, 1].map(s => {                    // s: which side the hinge is on
      const l = new T.Group(); doors.add(l); l.position.set(-X - 0.06, 0, mid + s * leafW);
      for (const z of [f / 2, leafW - f / 2]) box(l, 0.09, leafH, f, white, 0, leafH / 2 + 0.01, -s * z, false);
      for (const y of [0.075, leafH - 0.05]) box(l, 0.09, 0.12, leafW, white, 0, y, -s * leafW / 2, false);
      for (const x of [-0.07, 0.07]) box(l, 0.05, 0.34, 0.035, mat("#c9a24b"), x, 1.1, -s * (leafW - 0.05), false);
      add(l, new T.PlaneGeometry(leafW, leafH), pane, 0, leafH / 2, -s * leafW / 2, false).rotation.y = Math.PI / 2;
      return bake(l);
    });
    let isOpen = false, swing = 0;
    const door = {
      group: doors, leaves, spot: new T.Vector3(-X - 0.06, 1.1, mid),
      get open() { return isOpen; },
      get passable() { return isOpen && swing > 0.55; },
      get moving() { return swing !== (isOpen ? 1 : 0); },
      toggle() { isOpen = !isOpen; },
      update(dt) {
        swing = Math.max(0, Math.min(1, swing + (isOpen ? dt : -dt) / 1.1));
        leaves.forEach((l, i) => { l.rotation.y = (i ? 1 : -1) * T.MathUtils.smootherstep(swing, 0, 1) * 2.5; });
      },
    };

    // Curtains and rail. No shadows from these, they only drew dark bars across the floor.
    const rail = cyl(scene, 0.025, 0.025, wide + 1.2, mat("#c9a24b"), -X + 0.12, DOOR.h + 0.14, mid);
    rail.rotation.x = Math.PI / 2; rail.castShadow = false;
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++)
      cyl(scene, 0.06, 0.075, DOOR.h + 0.08, mat(i % 2 ? "#2f5d50" : "#376b5c"), -X + 0.12, (DOOR.h + 0.1) / 2, mid + s * (wide / 2 + 0.02 + i * 0.095), 7).castShadow = false;

    const yard = new T.Group(); scene.add(yard);
    const snow = c => new T.MeshLambertMaterial({ color: c, emissive: "#5871ad", emissiveIntensity: 0.55 });
    for (let i = 0; i < 775; i++) rnd();                 // the ground used to be made here. Skipping its numbers keeps the rest of the room as it was

    // Night sky, drawn once on the inside of a large dome.
    const sky = new T.Mesh(new T.SphereGeometry(48, 20, 14), new T.MeshBasicMaterial({
      side: T.BackSide, fog: false, map: canvasTex(1024, 512, (g, w, h) => {
        const l = g.createLinearGradient(0, 0, 0, h * 0.55);
        l.addColorStop(0, "#070b24"); l.addColorStop(0.7, "#1b2a5e"); l.addColorStop(1, "#41589c");
        g.fillStyle = l; g.fillRect(0, 0, w, h);
        for (let i = 0; i < 420; i++) {
          g.fillStyle = `rgba(255,255,255,${0.3 + rnd() * 0.7})`;
          const s = rnd() < 0.1 ? 2.4 : 1.3;
          g.fillRect(rnd() * w, rnd() * h * 0.5, s, s);
        }
      }) }));
    scene.add(sky);
    const moon = new T.Sprite(new T.SpriteMaterial({ map: canvasTex(128, 128, g => {
      const r = g.createRadialGradient(64, 64, 20, 64, 64, 64);
      r.addColorStop(0, "rgba(220,232,255,.55)"); r.addColorStop(1, "rgba(220,232,255,0)");
      g.fillStyle = r; g.fillRect(0, 0, 128, 128);
      g.fillStyle = "#fffbe8"; g.beginPath(); g.arc(64, 64, 26, 0, 7); g.fill();
    }), transparent: true, depthWrite: false, fog: false }));
    moon.scale.setScalar(6); scene.add(moon); sky.userData.far = moon.userData.far = true;

    const sign = gravitySign(yard, snow);

    snowman(yard, snow, -8.0, -2.9, 1.0, "#c23f4c", "tophat");
    snowman(yard, snow, -9.6, -4.9, 1.25, "#3f8f7a", "beanie");
    const victim = breakable(snowman(yard, snow, -7.6, -0.6, 0.72, "#e0a03c", "beanie"));   // the little one can be bullied

    // Falling snow. It stays around you, wherever you walk, and never falls indoors.
    const N = 900, SPAN = 27, TALL = 9, pos = new Float32Array(N * 3), seeds = [], at = new T.Vector3();
    for (let i = 0; i < N; i++) { const r = i < 420 ? rnd : Math.random; seeds.push([r() * SPAN, r() * TALL, r() * SPAN, 0.35 + r() * 0.5]); }   // the first 420 as before, so the rest of the room keeps its look
    const geo = new T.BufferGeometry(); geo.setAttribute("position", new T.BufferAttribute(pos, 3));
    const flakes = new T.Points(geo, new T.PointsMaterial({ map: glowTex, color: "#fff", size: 0.085, transparent: true, depthWrite: false }));
    flakes.raycast = () => {};
    flakes.frustumCulled = false;
    scene.add(flakes);
    const wrap = (v, c, span) => c + ((v - c) % span + span * 1.5) % span - span / 2;
    const roofed = (x, z) => x > -7.5 && x < 8 && z > -4.9 && z < 17.1 && (x > -6 || z < 3) || x > 7 && x < 10 && z > 0.4 && z < 6.7 || x > 7 && x < 14.2 && z > 8.1 && z < 15.9;
    return { door, sign, victim, update(t, dt, eye, car, wide = 0) {   // wide: 0 to 1, the sky grows so you can see further on the open road
      door.update(dt); victim.update(dt);
      if (eye) { at.copy(eye); const up = ROAD.hill(eye.z), k = 1 + wide * 0.85; sky.position.set(eye.x, up, eye.z); sky.scale.setScalar(1 + wide * 0.5); moon.position.set(eye.x - 30 * k, up + 15 * k, eye.z - 13 * k); moon.scale.setScalar(6 * k); }
      for (let i = 0; i < N; i++) {
        const s = seeds[i]; s[1] -= s[3] * dt; if (s[1] < 0) s[1] += TALL;
        const x = wrap(s[0] + Math.sin(t * 0.3 + i) * 0.35, at.x, SPAN), z = wrap(s[2] + Math.sin(t * 0.7 + i) * 0.17, at.z, SPAN);
        const up = LAND.height(x, z) + s[1]; pos[i * 3] = x; pos[i * 3 + 1] = roofed(x, z) || car && s[1] < 2.2 && Math.abs(x - at.x) < 7 && car.covers(x, up, z) ? -99 : up; pos[i * 3 + 2] = z;
      }
      geo.attributes.position.needsUpdate = true;
    } };
  }

  function gravitySign(yard, snow) {
    const g = new T.Group(); yard.add(g); g.position.set(-4.8, -0.08, 19); g.rotation.y = -2.55;   // at the missing piece of ground, facing the yard
    const wood = mat("#6b4530", { emissive: "#3a2418" });
    for (const s of [-1, 1]) box(g, 0.1, 1.75, 0.1, wood, s * 0.56, 0.85, -0.05, false);
    box(g, 1.44, 1.16, 0.07, wood, 0, 1.14, 0.02, false);
    add(g, new T.PlaneGeometry(1.36, 1.08), new T.MeshBasicMaterial({ map: canvasTex(680, 540, (c, w, h) => {
      c.fillStyle = "#c99a66"; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 4; i++) { c.fillStyle = i % 2 ? "#c2925d" : "#cfa270"; c.fillRect(0, i * h / 4, w, h / 4 - 5); }
      c.fillStyle = "#3d2317"; c.font = "800 78px ui-rounded, 'Segoe UI', system-ui, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle";
      c.fillText("Secret to Gravity", w / 2, 92, w - 50);
      c.fillStyle = "#e0202c"; c.strokeStyle = "#8f0f1a"; c.lineWidth = 8; c.lineJoin = "round";
      c.beginPath(); [[-44, 170], [44, 170], [44, 340], [118, 340], [0, 500], [-118, 340], [-44, 340]].forEach(([x, y]) => c.lineTo(w / 2 + x, y)); c.closePath(); c.fill(); c.stroke();
    }) }), 0, 1.14, 0.06, false);
    const cap = ball(g, 0.5, snow("#eef3ff"), 0, 1.74, 0, 10); cap.scale.set(1.5, 0.14, 0.2); cap.castShadow = false;
    g.userData.live = true;
    return { group: bake(g), spot: new T.Vector3(-4.8, 1.1, 19) };
  }

  function snowman(p, snow, x, z, s, scarf, hat) {
    const g = new T.Group(); p.add(g);
    g.position.set(x, -0.08, z); g.scale.setScalar(s);
    g.rotation.y = Math.atan2(1.5 - x, 2 - z);          // face the house
    const [base, middle, armL, armR, wrap, head, cap] = Array.from({ length: 7 }, () => { const part = new T.Group(); g.add(part); return part; });
    const w = snow("#eef3ff"), coal = mat("#1c1c28");
    ball(base, 0.5, w, 0, 0.42, 0, 14); ball(middle, 0.36, w, 0, 1.08, 0, 14); ball(head, 0.26, w, 0, 1.58, 0, 14);
    for (const s of [-1, 1]) {
      ball(head, 0.034, coal, s * 0.09, 1.64, 0.235, 6);
      const a = cyl(s < 0 ? armL : armR, 0.014, 0.024, 0.55, mat("#5b4034"), s * 0.55, 1.22, 0, 5); a.rotation.z = -s * 1.05;
    }
    for (let i = -2; i <= 2; i++) ball(head, 0.018, coal, i * 0.045, 1.49 + Math.abs(i) * 0.014, 0.245, 5);
    for (const y of [0.98, 1.14]) ball(middle, 0.032, coal, 0, y, 0.35, 6);
    const nose = add(head, new T.ConeGeometry(0.04, 0.24, 7), mat("#f08a35", { emissive: "#6b3000" }), 0, 1.57, 0.36); nose.rotation.x = Math.PI / 2;
    const sc = mat(scarf, { emissive: scarf, emissiveIntensity: 0.25 });
    const ring = add(wrap, new T.TorusGeometry(0.23, 0.06, 6, 14), sc, 0, 1.36, 0); ring.rotation.x = Math.PI / 2;
    const tail = box(wrap, 0.11, 0.36, 0.04, sc, 0.14, 1.18, 0.33); tail.rotation.z = 0.15;
    if (hat === "tophat") { cyl(cap, 0.27, 0.27, 0.03, mat("#262338"), 0, 1.79, 0, 14); cyl(cap, 0.17, 0.18, 0.27, mat("#262338"), 0, 1.93, 0, 14); cyl(cap, 0.186, 0.186, 0.06, sc, 0, 1.84, 0, 14); }
    else { const b = ball(cap, 0.25, sc, 0, 1.69, 0, 12); b.scale.y = 0.75; ball(cap, 0.07, w, 0, 1.92, 0, 8); }
    return { g, middle, armL, armR, wrap, head, cap };
  }

  /* A snowman that falls apart when bullied, and stays that way until the page is reloaded.
     Every piece has a place to land: x, y, z, then how far it has turned. The bottom ball stays put. */
  function breakable({ g, ...parts }) {
    const plan = [                   // from: the middle of the piece while he is whole
      { part: parts.cap, from: [0, 1.69, 0], to: [0.03, 1.02, 0.02], turn: [0.2, 0.5, -0.3], wait: 0.1, hop: 0.9 },
      { part: parts.head, from: [0, 1.58, 0], to: [0.6, 0.33, 0.52], turn: [-0.5, 0, -Math.PI], wait: 0, hop: 0.35 },   // upside down, so the smile is a frown
      { part: parts.wrap, from: [0, 1.36, 0], to: [-0.03, 0.17, 0.76], turn: [0.12, 0.5, 0], wait: 0.06, hop: 0.2 },
      { part: parts.armL, from: [-0.55, 1.22, 0], to: [-0.5, 0.3, 0.72], turn: [0.25, 0, -1.3], wait: 0.04, hop: 0.5 },   // stuck in the snow
      { part: parts.armR, from: [0.55, 1.22, 0], to: [0.88, 0.14, -0.1], turn: [0, 0.6, -0.5], wait: 0.02, hop: 0.5 },
      { part: parts.middle, from: [0, 1.08, 0], to: [-0.86, 0.43, 0.3], turn: [-0.35, 0.3, 1.0], wait: 0.03, hop: 0.05 },
    ];
    for (const { part, from } of plan) {                 // turn each piece around its own middle
      part.children.forEach(o => o.position.sub(new T.Vector3(...from))); part.position.set(...from);
    }
    g.children.forEach(bake); g.userData.live = true;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches, SHAKE = still ? 0 : 0.45, DROP = 0.5, END = 2;
    let time = -1;                                       // below 0: still in one piece
    return {
      group: g, spot: new T.Vector3(g.position.x, 0.7, g.position.z),
      get broken() { return time >= 0; }, get falling() { return time >= 0 && time < END; },
      bully() { if (time < 0) time = 0; },
      update(dt) {
        if (time < 0 || time >= END) return;
        time = still ? END : Math.min(END, time + dt);
        g.rotation.z = time < SHAKE ? Math.sin(time * 50) * 0.05 * time / SHAKE : 0;
        for (const { part, from, to, turn, wait, hop } of plan) {
          const s = Math.max(0, time - SHAKE - wait), k = Math.min(1, s / DROP), b = Math.min(1, Math.max(0, s - DROP) / 0.24);
          const roll = 1 - (1 - Math.min(1, s / (DROP * 1.7))) ** 2;                         // keeps rolling a little after it lands
          part.position.set(from[0] + (to[0] - from[0]) * roll, from[1] + (to[1] - from[1]) * k * k + hop * k * (1 - k) + 0.22 * b * (1 - b), from[2] + (to[2] - from[2]) * roll);
          part.rotation.set(turn[0] * roll, turn[1] * roll, turn[2] * roll);
        }
      },
    };
  }

  // ---------- TV with a fireplace on it ----------
  function television(scene) {
    const x = -0.6, z = -ROOM.z;
    const wood = mat("#5d3a28"), dark = mat("#17151c");
    box(scene, 3.0, 0.42, 0.46, wood, x, 0.33, z + 0.3);
    for (const s of [-1.35, 1.35]) box(scene, 0.08, 0.14, 0.36, dark, x + s, 0.07, z + 0.3);
    for (let i = -1; i <= 1; i++) { box(scene, 0.92, 0.32, 0.03, mat("#734a33"), x + i * 0.98, 0.33, z + 0.54); ball(scene, 0.025, mat("#d6b25e"), x + i * 0.98, 0.38, z + 0.57, 6); }
    box(scene, 1.3, 0.09, 0.12, dark, x, 0.585, z + 0.36);
    box(scene, 2.86, 1.66, 0.09, dark, x, 1.72, z + 0.1);

    const c = document.createElement("canvas"); c.width = 192; c.height = 108;
    const g = c.getContext("2d");
    const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace;
    add(scene, new T.PlaneGeometry(2.74, 1.54), new T.MeshBasicMaterial({ map: tex, color: new T.Color(1.15, 1.25, 1.1) }), x, 1.72, z + 0.15, false);

    // Static hearth behind the flames.
    const back = document.createElement("canvas"); back.width = 192; back.height = 108;
    const b = back.getContext("2d");
    b.fillStyle = "#1a0d0b"; b.fillRect(0, 0, 192, 108);
    for (let r = 0; r < 11; r++) for (let i = -1; i < 9; i++) {
      b.fillStyle = `hsl(${10 + rnd() * 8},38%,${11 + rnd() * 6}%)`;
      b.fillRect(i * 24 + (r % 2) * 12, r * 10, 22, 8);
    }
    const v = b.createRadialGradient(96, 80, 10, 96, 70, 110);
    v.addColorStop(0, "rgba(255,120,30,.42)"); v.addColorStop(1, "rgba(0,0,0,.55)");
    b.fillStyle = v; b.fillRect(0, 0, 192, 108);

    const log = (x, y, w, a, col) => {
      g.save(); g.translate(x, y); g.rotate(a);
      g.fillStyle = col; g.beginPath(); g.roundRect(-w / 2, -6, w, 12, 6); g.fill();
      g.fillStyle = "#a8683a"; g.beginPath(); g.ellipse(w / 2 - 4, 0, 4, 5.5, 0, 0, 7); g.fill();
      g.restore();
    };
    const parts = Array.from({ length: 96 }, () => ({ life: Math.random() }));
    let wait = 0;
    return Object.assign(play, { tex });
    function play(t, dt) {
      if ((wait -= dt) > 0) return;
      const step = 1 / 20; wait = step;
      g.globalCompositeOperation = "source-over";
      g.drawImage(back, 0, 0);
      log(96, 98, 136, 0.02, "#6b3c24"); log(74, 89, 96, -0.14, "#7d4729"); log(120, 88, 92, 0.17, "#734126");
      g.globalCompositeOperation = "lighter";
      for (const p of parts) {
        p.life += step * (p.v || 1);
        if (p.life >= 1 || !p.v) {
          const off = (Math.random() + Math.random() - 1);
          Object.assign(p, { life: 0, v: 0.9 + Math.random() * 0.9, x: 96 + off * 72, h: (1 - Math.abs(off) * 0.7) * (58 + Math.random() * 30), r: 11 + Math.random() * 9, s: Math.random() * 9 });
        }
        const y = 91 - p.life * p.h, x = p.x + Math.sin(t * 5 + p.s) * 4 * p.life + (96 - p.x) * p.life * 0.4;
        const r = p.r * (1 - p.life * 0.8), a = Math.sin(Math.min(1, p.life * 1.3) * Math.PI) * 0.5;
        const q = g.createRadialGradient(x, y, 0, x, y, r);
        q.addColorStop(0, `rgba(255,${200 - p.life * 130 | 0},${70 - p.life * 60 | 0},${a})`);
        q.addColorStop(1, "rgba(255,60,0,0)");
        g.fillStyle = q; g.beginPath(); g.ellipse(x, y, r * 0.8, r * 1.5, 0, 0, 7); g.fill();
      }
      tex.needsUpdate = true;
    }
  }

  // ---------- furniture ----------
  // A plush puppy in a red scarf. Front is +Z.
  function plushDog(p, x, y, z, turn) {
    const g = new T.Group(); p.add(g); g.position.set(x, y, z); g.rotation.set(0, turn, 0);
    const felt = c => mat(c, { flatShading: false }), tan = felt("#e0a35c"), cream = felt("#fff0d8"), brown = felt("#8a5630"), ink = felt("#2a1a18"), red = felt("#cf3340"), pink = felt("#f0a096");
    const blob = (m, a, b, c, sx, sy, sz, rx = 0, ry = 0, rz = 0) => { const o = ball(g, 1, m, a, b, c, 14); o.scale.set(sx, sy, sz); o.rotation.set(rx, ry, rz); return o; };
    blob(tan, 0, 0.135, 0, 0.125, 0.14, 0.115); blob(cream, 0, 0.13, 0.04, 0.09, 0.108, 0.088);
    blob(tan, 0, 0.35, 0.02, 0.142, 0.125, 0.125); blob(cream, 0, 0.315, 0.108, 0.07, 0.052, 0.06);
    blob(ink, 0, 0.342, 0.163, 0.022, 0.016, 0.014);
    for (const s of [-1, 1]) {
      blob(ink, s * 0.052, 0.375, 0.13, 0.014, 0.018, 0.01); blob(cream, s * 0.056, 0.381, 0.1385, 0.0045, 0.005, 0.004); blob(cream, s * 0.047, 0.418, 0.112, 0.017, 0.01, 0.012, -0.5);
      blob(pink, s * 0.088, 0.33, 0.106, 0.02, 0.013, 0.01, 0, s * 0.7);
      blob(brown, s * 0.142, 0.345, 0.015, 0.03, 0.095, 0.056, 0, 0, s * 0.2);                 // floppy ears
      blob(tan, s * 0.112, 0.165, 0.075, 0.038, 0.082, 0.042, -0.75, 0, s * 0.3);              // front paws
      blob(tan, s * 0.092, 0.048, 0.12, 0.05, 0.048, 0.1, 0, s * 0.3); blob(cream, s * 0.12, 0.05, 0.212, 0.036, 0.036, 0.012, 0, s * 0.3); blob(pink, s * 0.1225, 0.046, 0.222, 0.016, 0.014, 0.005, 0, s * 0.3);
    }
    blob(brown, 0, 0.08, -0.13, 0.03, 0.03, 0.055, 0.5);
    const scarf = add(g, new T.TorusGeometry(0.088, 0.026, 8, 22), red, 0, 0.243, 0.012); scarf.rotation.x = Math.PI / 2; scarf.scale.z = 0.95;
    blob(red, 0.05, 0.236, 0.105, 0.025, 0.024, 0.02); blob(red, 0.066, 0.185, 0.122, 0.024, 0.052, 0.011, -0.12, 0.2, 0.16); blob(red, 0.032, 0.19, 0.127, 0.022, 0.045, 0.011, -0.12, 0, -0.16);
  }

  function furniture(scene) {
    const wood = mat("#6b4530"), dark = mat("#4a2f22"), cream = mat("#efe3cf");

    // Rug
    const rug = add(scene, new T.PlaneGeometry(3.9, 2.6), new T.MeshLambertMaterial({ map: canvasTex(390, 260, (g, w, h) => {
      g.fillStyle = "#e9dcc3"; g.fillRect(0, 0, w, h);
      g.fillStyle = "#355f55"; g.fillRect(10, 10, w - 20, h - 20);
      g.strokeStyle = "#e9dcc3"; g.lineWidth = 4; g.strokeRect(24, 24, w - 48, h - 48);
      g.fillStyle = "#c98b43";
      for (let x = 52; x < w - 30; x += 41) for (let y = 52; y < h - 30; y += 39) { g.save(); g.translate(x, y); g.rotate(Math.PI / 4); g.fillRect(-6, -6, 12, 12); g.restore(); }
    }) }), -0.6, 0.012, -0.9, false);
    rug.rotation.x = -Math.PI / 2;

    // Sofa, facing the TV
    const sofa = new T.Group(); scene.add(sofa); sofa.position.set(-0.6, 0, 1.25);
    const fab = mat("#46647d"), fab2 = mat("#527590");
    box(sofa, 2.5, 0.3, 0.95, fab, 0, 0.27, 0);
    box(sofa, 2.5, 0.6, 0.24, fab, 0, 0.62, 0.38);
    for (const s of [-1, 1]) {
      box(sofa, 0.24, 0.5, 0.98, fab, s * 1.25, 0.42, 0);
      box(sofa, 1.08, 0.17, 0.72, fab2, s * 0.555, 0.49, -0.12);
      box(sofa, 1.06, 0.42, 0.16, fab2, s * 0.555, 0.77, 0.24).rotation.x = 0.14;
      for (const z of [-0.38, 0.38]) box(sofa, 0.08, 0.13, 0.08, dark, s * 1.2, 0.06, z);
    }
    const p1 = box(sofa, 0.4, 0.4, 0.12, mat("#c23f4c"), -0.88, 0.76, 0.06); p1.rotation.set(0.3, 0.3, 0.12);
    const p2 = box(sofa, 0.36, 0.36, 0.12, mat("#e6b34d"), 0.9, 0.74, 0.06); p2.rotation.set(0.3, -0.3, -0.14);
    box(sofa, 0.6, 0.03, 1.02, mat("#efe3cf"), 0.35, 0.94, 0.4).scale.z = 0.3;
    box(sofa, 0.6, 0.55, 0.03, mat("#efe3cf"), 0.35, 0.68, 0.52);

    plushDog(sofa, -0.42, 0.577, -0.12, Math.PI + 0.22);

    // Coffee table with cocoa and cookies
    const tb = new T.Group(); scene.add(tb); tb.position.set(-0.6, 0, -0.85);
    box(tb, 1.4, 0.07, 0.68, wood, 0, 0.42, 0); box(tb, 1.2, 0.04, 0.5, dark, 0, 0.16, 0);
    for (const x of [-1, 1]) for (const z of [-1, 1]) box(tb, 0.07, 0.4, 0.07, wood, x * 0.62, 0.2, z * 0.27);
    cyl(tb, 0.18, 0.13, 0.03, cream, 0.32, 0.47, 0.03, 14);
    for (let i = 0; i < 5; i++) cyl(tb, 0.055, 0.055, 0.022, mat("#c4894e"), 0.32 + Math.cos(i * 1.3) * 0.085, 0.495 + (i > 3 ? 0.02 : 0), 0.03 + Math.sin(i * 1.3) * 0.085, 9);
    for (const [x, z, c] of [[-0.35, 0.1, "#c23f4c"], [-0.12, -0.12, "#3f8f7a"]]) {
      cyl(tb, 0.055, 0.045, 0.12, mat(c), x, 0.515, z, 10); cyl(tb, 0.047, 0.047, 0.012, mat("#5a3524"), x, 0.572, z, 10);
      add(tb, new T.TorusGeometry(0.034, 0.01, 5, 9), mat(c), x + 0.06, 0.515, z);
    }

    // Armchair
    const ch = new T.Group(); scene.add(ch); ch.position.set(-3.25, 0, 1.75); ch.rotation.y = 2.45;
    const mus = mat("#b9793a"), mus2 = mat("#c98a48");
    box(ch, 0.95, 0.3, 0.85, mus, 0, 0.28, 0); box(ch, 0.95, 0.72, 0.2, mus, 0, 0.72, -0.36); box(ch, 0.6, 0.15, 0.62, mus2, 0, 0.49, 0.06);
    for (const s of [-1, 1]) { box(ch, 0.18, 0.42, 0.85, mus, s * 0.42, 0.46, 0); for (const z of [-0.33, 0.33]) box(ch, 0.07, 0.13, 0.07, dark, s * 0.38, 0.065, z); }

    // Floor lamp
    cyl(scene, 0.16, 0.18, 0.04, dark, -2.3, 0.02, 2.05, 12); cyl(scene, 0.018, 0.018, 1.5, mat("#c9a24b"), -2.3, 0.77, 2.05, 6);
    cyl(scene, 0.16, 0.26, 0.32, mat("#ffe3b0", { emissive: "#ffb35c", emissiveIntensity: 1.5 }), -2.3, 1.62, 2.05, 12).castShadow = false;

    // Bookshelf on the east wall
    const bs = new T.Group(); scene.add(bs); bs.position.set(4.78, 0, 0.65); bs.rotation.y = -Math.PI / 2;
    box(bs, 1.7, 2.15, 0.04, dark, 0, 1.08, -0.17);
    for (const s of [-1, 1]) box(bs, 0.06, 2.15, 0.36, wood, s * 0.85, 1.08, 0);
    const cols = ["#c23f4c", "#3f8f7a", "#46647d", "#e0a03c", "#7b4f86", "#e8dcc6", "#9c5a3c"];
    for (let r = 0; r < 5; r++) {
      box(bs, 1.7, 0.05, 0.36, wood, 0, 0.06 + r * 0.52, 0);
      if (r === 4) break;
      let x = -0.78; const stop = r % 2 ? 0.15 : 0.45;
      while (x < stop) {
        const w = 0.045 + rnd() * 0.045, h = 0.27 + rnd() * 0.13;
        const col = cols[rnd() * cols.length | 0];
        if (r !== 2 || x + w < 0) box(bs, w, h, 0.22, mat(col), x + w / 2, 0.085 + r * 0.52 + h / 2, 0.02, false);   // shelf 3 leaves room for figures
        x += w + 0.006;
      }
    }
    cyl(bs, 0.08, 0.06, 0.14, cream, 0.62, 0.67, 0.02); ball(bs, 0.13, mat("#3c7a55"), 0.62, 0.82, 0.02, 7);
    add(bs, new T.TorusGeometry(0.1, 0.025, 6, 14), mat("#d6b25e"), 0.33, 0.745, 0.02); box(bs, 0.12, 0.03, 0.08, dark, 0.33, 0.62, 0.02);
    box(bs, 0.3, 0.2, 0.2, mat("#a56b46"), 0.55, 2.265, 0);
    const elf = figures(bs);

    // Sideboard on the north wall under frame 1, with a little village on top
    const sb = new T.Group(); scene.add(sb); sb.position.set(-3.6, 0, -3.72);
    box(sb, 2.1, 0.72, 0.44, wood, 0, 0.48, 0); box(sb, 2.2, 0.05, 0.5, dark, 0, 0.86, 0);
    for (const x of [-0.52, 0.52]) { box(sb, 0.96, 0.58, 0.03, mat("#7d5239"), x, 0.48, 0.23); ball(sb, 0.025, mat("#d6b25e"), x * 0.25, 0.5, 0.26, 6); }
    for (const x of [-0.95, 0.95]) box(sb, 0.08, 0.13, 0.36, dark, x, 0.065, 0);
    [["#c23f4c", -0.55, 0.22], ["#e8dcc6", -0.18, 0.3], ["#46647d", 0.18, 0.2], ["#e0a03c", 0.52, 0.27]].forEach(([c, x, h]) => {
      box(sb, 0.2, h, 0.18, mat(c), x, 0.885 + h / 2, 0);
      const r = add(sb, new T.ConeGeometry(0.18, 0.15, 4), mat("#f4f7ff"), x, 0.96 + h, 0); r.rotation.y = Math.PI / 4;
      box(sb, 0.06, 0.07, 0.01, new T.MeshBasicMaterial({ color: "#ffd884" }), x, 0.885 + h * 0.5, 0.095, false);
    });

    // Plant in the corner
    cyl(scene, 0.24, 0.18, 0.42, mat("#e8dcc6"), -4.4, 0.21, 3.35, 10).castShadow = false;
    for (let i = 0; i < 9; i++) {
      const l = ball(scene, 0.2, mat(i % 2 ? "#3c7a55" : "#2f6447"), -4.4 + Math.cos(i * 2.4) * 0.2, 0.75 + i * 0.085, 3.35 + Math.sin(i * 2.4) * 0.2, 6);
      l.scale.set(0.5, 1.5, 0.35); l.rotation.set(rnd() - 0.5, i * 2.4, 0.6); l.castShadow = false;
    }

    // Garland along the TV wall
    const pts = [];
    for (let i = 0; i <= 60; i++) { const u = i / 60; pts.push(new T.Vector3(-2.5 + u * 3.8, 2.98 - Math.abs(Math.sin(u * Math.PI * 3)) * 0.22, -3.9)); }
    const curve = new T.CatmullRomCurve3(pts);
    add(scene, new T.TubeGeometry(curve, 70, 0.055, 5), mat("#2f6447"), 0, 0, 0, false);
    curve.getPoints(26).forEach((p, i) => ball(scene, 0.035, mat(["#d6b25e", "#c23f4c", "#efe3cf"][i % 3]), p.x, p.y - 0.02, p.z + 0.06, 7).castShadow = false);
    return elf;
  }

  // ---------- standing desk (lowered to sitting height) and gaming PC ----------
  function desk(scene, chatImage) {
    const g = new T.Group(); scene.add(g);
    g.position.set(2.6, 0, 3.53); g.rotation.y = Math.PI;   // +z is the sitting side, -x is the sitter's left
    const TOP = 0.74, black = mat("#1b1a21"), steel = mat("#3a3a45"), grey = mat("#5a5a68");
    const lit = c => new T.MeshBasicMaterial({ color: c });

    // Top, telescoping legs with the inner column mostly retracted, feet, height control.
    box(g, 2.4, 0.045, 0.8, mat("#8a5a38"), 0, TOP - 0.022, 0);
    box(g, 1.9, 0.05, 0.09, steel, 0, TOP - 0.07, 0);
    for (const s of [-1, 1]) {
      box(g, 0.09, 0.035, 0.72, black, s * 0.88, 0.02, 0);
      box(g, 0.1, 0.5, 0.08, steel, s * 0.88, 0.28, 0);
      box(g, 0.075, 0.16, 0.058, grey, s * 0.88, 0.6, 0);
      box(g, 0.08, 0.035, 0.6, steel, s * 0.88, TOP - 0.06, 0);
    }
    box(g, 0.17, 0.035, 0.05, black, 0.72, TOP - 0.06, 0.39);
    box(g, 0.05, 0.018, 0.004, lit("#8fe3ff"), 0.68, TOP - 0.06, 0.417, false);
    for (const x of [0.735, 0.775]) box(g, 0.022, 0.016, 0.006, grey, x, TOP - 0.06, 0.417, false);

    // Large red deskmat with a stitched edge.
    box(g, 1.62, 0.008, 0.46, mat("#7d1420"), -0.05, TOP + 0.004, 0.15);
    box(g, 1.59, 0.008, 0.43, mat("#c8202f"), -0.05, TOP + 0.007, 0.15);
    const M = TOP + 0.011;

    // Keyboard, one small block per key.
    const kb = new T.Group(); g.add(kb); kb.position.set(-0.14, M, 0.2); kb.rotation.x = 0.05;
    box(kb, 0.47, 0.022, 0.17, black, 0, 0.013, 0);
    box(kb, 0.476, 0.006, 0.176, lit("#ff5a4a"), 0, 0.006, 0, false);
    const keys = [];
    for (let r = 0; r < 4; r++) for (let c = 0; c < 14; c++) keys.push([-0.208 + c * 0.032, -0.058 + r * 0.032, 0.027]);
    for (const [x, w] of [[-0.19, 0.06], [-0.118, 0.06], [0.03, 0.21], [0.175, 0.06]]) keys.push([x, 0.07, w]);
    const caps = new T.InstancedMesh(new T.BoxGeometry(1, 0.014, 0.026), new T.MeshLambertMaterial({ color: "#fff" }), keys.length), m4 = new T.Matrix4();
    keys.forEach(([x, z, w], i) => { caps.setMatrixAt(i, m4.makeScale(w, 1, 1).setPosition(x, 0.03, z)); caps.setColorAt(i, new T.Color(i % 14 === 0 || i > 55 ? "#d6404f" : "#e9e4dc")); });
    kb.add(caps);

    // Mouse
    const ms = new T.Group(); g.add(ms); ms.position.set(0.29, M, 0.2); ms.rotation.y = 0.12;
    ball(ms, 0.05, black, 0, 0.008, 0, 14).scale.set(0.68, 0.72, 1.2);
    box(ms, 0.004, 0.012, 0.045, grey, 0, 0.038, -0.03, false).rotation.x = -0.3;
    const wheel = cyl(ms, 0.011, 0.011, 0.01, lit("#ff5a4a"), 0, 0.037, -0.032, 10); wheel.rotation.z = Math.PI / 2;

    // Three monitors. The left one is turned upright.
    const night = canvasTex(512, 288, (c, w, h) => {
      const l = c.createLinearGradient(0, 0, 0, h); l.addColorStop(0, "#1c1f57"); l.addColorStop(0.6, "#8a4f8f"); l.addColorStop(1, "#f0a27a");
      c.fillStyle = l; c.fillRect(0, 0, w, h);
      c.fillStyle = "#fff"; for (let i = 0; i < 60; i++) c.fillRect(rnd() * w, rnd() * h * 0.5, 2, 2);
      c.fillStyle = "#fff3cf"; c.beginPath(); c.arc(380, 80, 24, 0, 7); c.fill();
      [["#5a4a86", 150, 60], ["#3b3a70", 190, 48], ["#e6ecff", 245, 18]].forEach(([col, y, a], k) => {
        c.fillStyle = col; c.beginPath(); c.moveTo(0, h);
        for (let x = 0; x <= w; x += 32) c.lineTo(x, y - Math.abs(Math.sin(x * 0.013 + k * 2)) * a);
        c.lineTo(w, h); c.fill();
      });
      c.fillStyle = "rgba(18,16,34,.85)"; c.fillRect(0, h - 20, w, 20);
      ["#ff6b5a", "#ffc94f", "#5fd0a0", "#6fb4ff", "#c58cff"].forEach((k, i) => { c.fillStyle = k; c.fillRect(206 + i * 21, h - 16, 12, 12); });
    });
    let chatCtx;
    const chat = canvasTex(864, 1536, c => {
      const w = 288, h = 512; chatCtx = c; c.scale(3, 3);                 // drawn at 288 x 512, stored sharper
      c.fillStyle = "#20202c"; c.fillRect(0, 0, w, h); c.fillStyle = "#17171f"; c.fillRect(0, 0, 50, h);
      for (let i = 0; i < 6; i++) { c.fillStyle = ["#d6404f", "#4f9bb8", "#e8b84a", "#4fb893", "#8d62cf", "#555566"][i]; c.beginPath(); c.arc(25, 32 + i * 42, 14, 0, 7); c.fill(); }
      for (let y = 26, i = 0; y < h - 60; i++) {
        c.fillStyle = ["#e8b84a", "#6fb4ff", "#ff8a7a"][i % 3]; c.beginPath(); c.arc(76, y + 10, 11, 0, 7); c.fill(); c.fillRect(98, y, 50 + rnd() * 30, 7);
        const n = 1 + (rnd() * 3 | 0); c.fillStyle = "#9a9aae"; for (let k = 0; k < n; k++) c.fillRect(98, y + 14 + k * 13, 70 + rnd() * 95, 6);
        y += 34 + n * 13;
      }
      c.fillStyle = "#34343f"; c.fillRect(62, h - 38, w - 74, 24);
    });
    if (chatImage) {                                     // your picture fills the messages area, right of the bar of circles
      const im = new Image(); im.crossOrigin = "anonymous";
      im.onload = () => {
        const x = 50, w = 238, h = Math.min(512, w * im.height / im.width), iw = h * im.width / im.height;
        chatCtx.fillStyle = "#353840"; chatCtx.fillRect(x, 0, w, 512);
        chatCtx.imageSmoothingQuality = "high"; chatCtx.drawImage(im, x + (w - iw) / 2, 512 - h, iw, h); chat.needsUpdate = true;
      };
      im.onerror = () => console.warn(`Monitor picture not found: ${chatImage}`);
      im.src = chatImage;
    }
    const music = canvasTex(512, 288, (c, w, h) => {
      c.fillStyle = "#14202b"; c.fillRect(0, 0, w, h);
      c.fillStyle = "#c8455a"; c.fillRect(30, 40, 150, 150); c.fillStyle = "#ffe3b0"; c.beginPath(); c.arc(105, 115, 46, 0, 7); c.fill(); c.fillStyle = "#c8455a"; c.beginPath(); c.arc(105, 115, 14, 0, 7); c.fill();
      for (let i = 0; i < 6; i++) { c.fillStyle = i === 1 ? "#5fd0a0" : "#7f93a5"; c.fillRect(210, 46 + i * 25, 130 + rnd() * 100, 8); c.fillRect(462, 46 + i * 25, 22, 8); }
      for (let i = 0; i < 46; i++) { const b = 8 + Math.abs(Math.sin(i * 0.7) * Math.cos(i * 0.23)) * 40; c.fillStyle = i < 19 ? "#5fd0a0" : "#3a4d5c"; c.fillRect(30 + i * 10, 240 - b / 2, 6, b); }
    });
    const monitor = (x, z, ry, w, h, y, tex) => {
      const o = new T.Group(); g.add(o); o.position.set(x, TOP, z); o.rotation.y = ry;
      box(o, 0.24, 0.014, 0.17, black, 0, 0.008, -0.05); box(o, 0.045, y, 0.03, steel, 0, y / 2, -0.07);
      box(o, w, h, 0.03, black, 0, y, 0); box(o, w * 0.5, h * 0.5, 0.03, steel, 0, y, -0.025);
      add(o, new T.PlaneGeometry(w - 0.022, h - 0.022), new T.MeshBasicMaterial({ map: tex, color: "#d8d8d8" }), 0, y, 0.0165, false);
    };
    monitor(-0.645, -0.135, 0.38, 0.39, 0.67, 0.37, chat);
    monitor(-0.1, -0.21, 0, 0.68, 0.39, 0.35, night);
    monitor(0.565, -0.09, -0.36, 0.68, 0.39, 0.35, music);

    // Gaming PC: mesh front with three lit fans, glass panel on the monitor side.
    const pc = new T.Group(); g.add(pc); pc.position.set(1.05, TOP, -0.08);
    const cw = 0.23, ch = 0.5, cd = 0.5;
    for (const s of [-1, 1]) box(pc, 0.03, 0.02, cd * 0.85, steel, s * 0.08, 0.01, 0);
    box(pc, cw, ch, cd, black, 0, ch / 2 + 0.02, 0);
    box(pc, cw - 0.03, ch - 0.04, 0.004, mat("#0d0c12"), 0, ch / 2 + 0.02, cd / 2 + 0.002, false);
    const glow = [];
    const fan = (x, y, z, ry, r) => {
      const f = new T.Group(); pc.add(f); f.position.set(x, y, z); f.rotation.y = ry;
      const m = lit("#fff"); m.userData.live = true; glow.push(m);
      add(f, new T.TorusGeometry(r, 0.0065, 6, 24), m, 0, 0, 0, false);
      const spin = new T.Group(); f.add(spin);
      for (let i = 0; i < 7; i++) { const b = box(spin, r * 0.7, r * 0.3, 0.004, grey, Math.cos(i * 0.898) * r * 0.5, Math.sin(i * 0.898) * r * 0.5, 0, false); b.rotation.z = i * 0.898; }
      ball(f, r * 0.2, black, 0, 0, 0.003, 8);
      bake(spin).userData.live = true; return spin;
    };
    const fans = [0, 1, 2].map(i => fan(0, 0.105 + i * 0.155, cd / 2 + 0.008, 0, 0.066));
    const gx = -cw / 2 - 0.003;
    box(pc, 0.004, ch - 0.06, cd - 0.06, mat("#1d2030"), gx, ch / 2 + 0.02, 0, false);
    box(pc, 0.006, 0.06, 0.3, grey, gx - 0.004, 0.2, -0.02, false);
    const strip = lit("#fff"); strip.userData.live = true; glow.push(strip); box(pc, 0.008, 0.01, 0.3, strip, gx - 0.004, 0.238, -0.02, false);
    fans.push(fan(gx - 0.004, 0.38, -0.02, -Math.PI / 2, 0.06));
    box(pc, 0.05, 0.006, 0.02, lit("#ffffff"), 0.05, ch + 0.022, 0.2, false);

    // Large brushed-metal water bottle with a carry handle.
    const metal = new T.MeshLambertMaterial({ emissive: "#ffffff", emissiveIntensity: 0.16, map: canvasTex(128, 8, (c, w, h) => {
      const l = c.createLinearGradient(0, 0, w, 0);
      ["#8b929c", "#e9eef3", "#9aa2ac", "#c9d0d8", "#7b828c", "#f4f7fa", "#959da7", "#8b929c"].forEach((k, i) => l.addColorStop(i / 7, k));
      c.fillStyle = l; c.fillRect(0, 0, w, h);
    }) });
    const wb = new T.Group(); g.add(wb); wb.position.set(-1.02, TOP, 0.16); wb.rotation.y = 0.35;
    cyl(wb, 0.062, 0.062, 0.25, metal, 0, 0.125, 0, 20); cyl(wb, 0.042, 0.062, 0.045, metal, 0, 0.272, 0, 20);
    cyl(wb, 0.063, 0.063, 0.018, steel, 0, 0.009, 0, 20); cyl(wb, 0.046, 0.046, 0.045, black, 0, 0.315, 0, 16);
    add(wb, new T.TorusGeometry(0.046, 0.0105, 7, 16, Math.PI), black, 0, 0.332, 0).scale.y = 1.25;

    const c = new T.Color();
    return t => {
      glow.forEach((m, i) => m.color.copy(c.setHSL((t * 0.05 + i * 0.09) % 1, 0.85, 0.62)));
      fans.forEach(f => { f.rotation.z = -t * 5; });
    };
  }

  // ---------- sculpting helpers for the small characters ----------
  const soft = (c, side) => new T.MeshLambertMaterial({ color: c, emissive: c, emissiveIntensity: 0.52, side: side || T.FrontSide });
  const V = (x, y, z) => new T.Vector3(x, y, z), skin = soft("#ffe0ca"), white = soft("#fbf5ea");
  // Tube through `pts` whose thickness follows `rad(u)`, for limbs and locks of hair.
  const taper = (p, pts, rad, m, seg = 18, sides = 9) => {
    const curve = new T.CatmullRomCurve3(pts.map(a => V(...a))), geo = new T.TubeGeometry(curve, seg, 1, sides), q = geo.attributes.position, c = V(0, 0, 0);
    for (let i = 0; i < q.count; i++) {
      const u = Math.floor(i / (sides + 1)) / seg, k = rad(u); curve.getPointAt(u, c);
      q.setXYZ(i, c.x + (q.getX(i) - c.x) * k, c.y + (q.getY(i) - c.y) * k, c.z + (q.getZ(i) - c.z) * k);
    }
    geo.computeVertexNormals(); return add(p, geo, m);
  };
  const lerp = (...v) => u => { const x = u * (v.length - 1), i = Math.min(v.length - 2, x | 0); return v[i] + (v[i + 1] - v[i]) * (x - i); };
  const lathe = (p, pts, m, pleat = 0, start = 0, len = Math.PI * 2, n = 11) => {
    const geo = new T.LatheGeometry(pts.map(a => new T.Vector2(...a)), 66, start, len), q = geo.attributes.position, y0 = pts[0][1], y1 = pts.at(-1)[1];
    for (let i = 0; i < q.count; i++) { const x = q.getX(i), z = q.getZ(i), k = 1 + Math.cos(Math.atan2(x, z) * n) * pleat * (q.getY(i) - y0) / (y1 - y0); q.setX(i, x * k); q.setZ(i, z * k); }
    geo.computeVertexNormals(); return add(p, geo, m);
  };
  // Head with a soft pointed chin, and a drawn face wrapped over the front.
  const headShape = (r, chin, ...arc) => {
    const geo = new T.SphereGeometry(r, 24, 18, ...arc), q = geo.attributes.position;
    for (let i = 0; i < q.count; i++) { const d = Math.max(0, -q.getY(i) / r), k = 1 - d * d * chin; q.setX(i, q.getX(i) * k); q.setZ(i, q.getZ(i) * (1 - d * d * chin * 0.45)); q.setY(i, q.getY(i) * (1 + d * chin * 0.25)); }
    geo.computeVertexNormals(); return geo;
  };
  const head = (p, r, chin, draw) => {
    add(p, headShape(r, chin), skin);
    p.add(new T.Mesh(headShape(r * 1.02, chin, Math.PI / 2 - 0.95, 1.9, 0.95, 1.45), new T.MeshBasicMaterial({ transparent: true, map: canvasTex(256, 256, c => { c.lineCap = "round"; draw(c); }) })));
  };
  const stroke = (c, col, w, path) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); path(); c.stroke(); };
  const blot = (c, col, x, y, a, b) => { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, a, b, 0, 0, 7); c.fill(); };

  // Joins the still meshes under `g` into a few big ones, so there is far less to draw.
  // Anything with userData.live moves or loads later, and is left alone.
  const shared = {};
  function bake(g) {
    g.updateWorldMatrix(true, true);
    const inv = g.matrixWorld.clone().invert(), sets = new Map();
    const collect = o => {
      if (o.userData.live) return;
      o.children.forEach(collect);
      const m = o.material;
      if (!o.isMesh || o.isInstancedMesh || o.children.length || !o.visible || o.renderOrder || m.transparent || m.vertexColors) return;
      // Plain colours move into the mesh itself, so differently coloured things can be joined too.
      const plain = !m.map && !m.userData.live;
      const look = plain ? [m.type, m.side, m.flatShading, m.emissive ? m.emissive.getHex() + "/" + m.emissiveIntensity : ""].join() : m.uuid;
      const key = [look, o.castShadow, o.receiveShadow, o.matrixWorld.elements[12] < -5.3].join();   // the yard stays separate from the room
      if (!sets.has(key)) sets.set(key, { look, plain, list: [] });
      sets.get(key).list.push(o);
    };
    g.children.forEach(collect);
    for (const { look, plain, list } of sets.values()) {
      if (list.length < 2) continue;
      const pos = [], nor = [], uv = [], col = [], idx = [], first = list[0];
      for (const o of list) {
        const geo = o.geometry.clone().applyMatrix4(inv.clone().multiply(o.matrixWorld)), at = geo.attributes, n = at.position.count, base = pos.length / 3, c = o.material.color;
        for (const x of at.position.array) pos.push(x);
        for (const x of at.normal.array) nor.push(x);
        if (plain) for (let i = 0; i < n; i++) col.push(c.r, c.g, c.b); else for (const x of at.uv.array) uv.push(x);
        if (geo.index) for (const i of geo.index.array) idx.push(base + i); else for (let i = 0; i < n; i++) idx.push(base + i);
        o.removeFromParent();
      }
      const geo = new T.BufferGeometry(), put = (k, v, n) => geo.setAttribute(k, new T.Float32BufferAttribute(v, n));
      put("position", pos, 3); put("normal", nor, 3); if (plain) put("color", col, 3); else put("uv", uv, 2);
      geo.setIndex(idx);
      let m = first.material;
      if (plain && !(m = shared[look])) { m = shared[look] = first.material.clone(); m.color.set("#fff"); m.vertexColors = true; }
      const o = new T.Mesh(geo, m); o.castShadow = first.castShadow; o.receiveShadow = first.receiveShadow; g.add(o);
    }
    return g;
  }

  // ---------- shelf figures: the elf mage and two original characters ----------
  function figures(bs) {
    const stand = (p, r, col) => { cyl(p, r, r * 1.05, 0.05, mat("#26222c"), 0, -0.025, 0, 28); cyl(p, r * 0.93, r * 0.93, 0.012, soft(col), 0, 0.003, 0, 28); };

    // Warm strips light the two display bays.
    for (const [x, y, w] of [[0.5, 2.108, 0.6], [0.41, 1.588, 0.74]]) box(bs, w, 0.012, 0.02, new T.MeshBasicMaterial({ color: "#ffe2ae" }), x, y, 0.13, false);

    // --- 1. The elf mage from elf.js, casting out of the shelf ---
    const elf = window.buildElf ? buildElf() : null;
    if (elf) { bs.add(elf.root); elf.root.position.set(0.45, 1.633, 0.0); elf.root.scale.setScalar(0.41); elf.root.rotation.y = -1.55; }

    // Shared body for the two chibis
    const small = (x, ry, base, suit, shoe) => {
      const g = new T.Group(); bs.add(g); g.position.set(x, 1.133, 0.03); g.scale.setScalar(0.4); g.rotation.y = ry;
      stand(g, 0.19, base);
      for (const s of [-1, 1]) { taper(g, [[s * 0.045, 0.12, 0], [s * 0.05, 0.03, 0]], () => 0.033, suit, 6); ball(g, 0.04, shoe, s * 0.052, 0.028, 0.015, 10).scale.set(1, 0.75, 1.3); }
      const h = new T.Group(); g.add(h); h.position.y = 0.4;
      return [g, h];
    };

    // --- 2. The strawberry baker: cream curls, pink beret, cocoa dress ---
    {
      const cream = soft("#f3e3c3"), pink = soft("#ee8fa6"), cocoa = soft("#6d4433");
      const [g, h] = small(0.21, 0.12, "#ee8fa6", white, cocoa);
      lathe(g, [[0.05, 0.27], [0.075, 0.2], [0.135, 0.075]], soft("#6d4433", T.DoubleSide), 0.05);
      lathe(g, [[0.055, 0.265], [0.081, 0.2], [0.137, 0.09]], soft("#fbf5ea", T.DoubleSide), 0.05, -0.75, 1.5);
      for (const s of [-1, 1]) { taper(g, [[s * 0.055, 0.235, 0], [s * 0.105, 0.17, 0.055], [s * 0.045, 0.165, 0.125]], lerp(0.026, 0.027, 0.024), cocoa); ball(g, 0.023, skin, s * 0.036, 0.165, 0.135, 8); }
      const b = ball(g, 0.043, soft("#e5384a"), 0, 0.185, 0.15, 12); b.scale.set(1, 1.15, 0.9);
      for (let i = 0; i < 5; i++) { const l = ball(g, 0.016, soft("#4fa866"), Math.cos(i * 1.257) * 0.02, 0.232, 0.15 + Math.sin(i * 1.257) * 0.02, 6); l.scale.y = 0.45; }
      head(h, 0.15, 0.08, c => {
        for (const s of [-1, 1]) { stroke(c, "#5a3527", 10, () => c.arc(128 + s * 52, 144, 21, Math.PI + 0.25, -0.25)); blot(c, "rgba(240,110,120,.5)", 128 + s * 82, 170, 18, 11); }
        c.fillStyle = "#a63e43"; c.beginPath(); c.arc(128, 168, 13, 0, Math.PI); c.fill();
      });
      ball(h, 0.163, cream, 0, 0.02, -0.024, 18);
      for (let i = 0; i < 6; i++) { const a = -0.8 + i * 0.32; ball(h, 0.04, cream, Math.sin(a) * 0.14, 0.095 - Math.abs(a) * 0.035, Math.cos(a) * 0.115, 10); }
      for (const s of [-1, 1]) [[0.155, -0.03, 0.05, 0.045], [0.172, -0.085, 0.03, 0.052], [0.155, -0.14, 0.02, 0.042]].forEach(([x, y, z, r]) => ball(h, r, cream, s * x, y, z, 10));
      const beret = ball(h, 0.155, pink, 0.035, 0.155, -0.02, 18); beret.scale.set(1.1, 0.42, 1.05); beret.rotation.z = -0.22;
      taper(h, [[0.05, 0.21, -0.02], [0.062, 0.25, -0.02]], () => 0.011, pink, 4);
    }

    // --- 3. The little astronaut: navy bob, white and orange suit, bubble helmet ---
    {
      const navy = soft("#2d3a66"), orange = soft("#ee7d33"), suit = soft("#eef1f6");
      const [g, h] = small(0.6, -0.12, "#4f78b8", suit, orange);
      const t = ball(g, 0.092, suit, 0, 0.175, 0, 16); t.scale.set(1, 1.08, 0.88);
      box(g, 0.13, 0.15, 0.06, soft("#b9c0cc"), 0, 0.19, -0.095);
      const belt = add(g, new T.TorusGeometry(0.09, 0.012, 6, 20), orange, 0, 0.14, 0); belt.rotation.x = Math.PI / 2; belt.scale.y = 0.9;
      box(g, 0.06, 0.042, 0.012, soft("#3c465c"), 0, 0.2, 0.082); for (const [i, c] of ["#ff6b5a", "#ffd35a", "#6fdca4"].entries()) ball(g, 0.0075, new T.MeshBasicMaterial({ color: c }), -0.017 + i * 0.017, 0.2, 0.09, 6);
      taper(g, [[0.075, 0.225, 0], [0.15, 0.2, 0.03], [0.205, 0.285, 0.05]], lerp(0.03, 0.031, 0.029), suit); ball(g, 0.033, orange, 0.212, 0.305, 0.052, 9);        // waving
      taper(g, [[-0.075, 0.225, 0], [-0.125, 0.165, 0.03], [-0.115, 0.1, 0.06]], lerp(0.03, 0.031, 0.029), suit); ball(g, 0.032, orange, -0.113, 0.085, 0.065, 9);
      head(h, 0.145, 0.08, c => {
        for (const s of [-1, 1]) {
          const x = 128 + s * 52; blot(c, "#1d2747", x, 134, 21, 30); const l = c.createLinearGradient(0, 106, 0, 164); l.addColorStop(0, "#2459a8"); l.addColorStop(1, "#7fd6f2"); blot(c, l, x, 137, 16, 24);
          blot(c, "#fff", x - 6, 122, 7, 9); blot(c, "#fff", x + 6, 150, 4, 4); stroke(c, "#2d3a66", 6, () => { c.moveTo(x - 14, 88); c.lineTo(x + 14, 88 - s * 3); }); blot(c, "rgba(240,120,100,.4)", 128 + s * 84, 174, 16, 9);
        }
        c.fillStyle = "#a63e43"; c.beginPath(); c.arc(128, 172, 14, 0, Math.PI); c.fill();
      });
      ball(h, 0.157, navy, 0, 0.018, -0.022, 18);
      [[-0.095, 0.05], [-0.035, 0.075], [0.03, 0.06], [0.09, 0.078]].forEach(([x, y]) => taper(h, [[x * 0.5, 0.155, 0.05], [x, 0.115, 0.118 - Math.abs(x) * 0.3], [x * 1.15, y - 0.01, 0.148 - Math.abs(x) * 0.42]], lerp(0.03, 0.04, 0.003), navy, 12));
      for (const s of [-1, 1]) taper(h, [[s * 0.13, 0.06, 0.03], [s * 0.155, -0.04, 0.04], [s * 0.125, -0.12, 0.06]], lerp(0.036, 0.036, 0.004), navy, 12);
      const ring = add(h, new T.TorusGeometry(0.105, 0.02, 8, 24), orange, 0, -0.145, 0); ring.rotation.x = Math.PI / 2;
      const glass = add(h, new T.SphereGeometry(0.215, 24, 18), new T.MeshLambertMaterial({ color: "#cfe9ff", emissive: "#9fd0ff", emissiveIntensity: 0.3, transparent: true, opacity: 0.16, depthWrite: false }), 0, 0.02, 0, false); glass.renderOrder = 2;
      const shine = add(h, new T.TorusGeometry(0.185, 0.006, 5, 14, 0.75), new T.MeshBasicMaterial({ color: "#fff", transparent: true, opacity: 0.8 }), 0, 0.02, 0.105, false); shine.rotation.z = 1.95;
    }
    return elf;
  }

  // ---------- office chair: grey mesh on a black frame ----------
  function officeChair(scene) {
    const REST = -0.28, chair = new T.Group(); scene.add(chair);
    chair.position.set(2.72, 0, 2.76);
    let g = new T.Group(); chair.add(g); g.rotation.y = REST;   // the part that swivels; +z faces the desk
    const black = mat("#19191e"), joint = mat("#2c2c34");
    const weave = canvasTex(128, 128, (c, w, h) => {
      c.fillStyle = "rgba(150,156,166,.62)"; c.fillRect(0, 0, w, h);
      c.strokeStyle = "#aeb4be"; c.lineWidth = 5;
      for (let i = -128; i < 256; i += 16) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i + 128, 128); c.moveTo(i + 128, 0); c.lineTo(i, 128); c.stroke(); }
    });
    weave.wrapS = weave.wrapT = T.RepeatWrapping; weave.repeat.set(5, 5);
    const mesh = new T.MeshLambertMaterial({ map: weave, transparent: true, side: T.DoubleSide, depthWrite: false });

    // A rounded mesh panel bent by `at(u, v)` (u and v run from -1 to 1), with a frame around its edge.
    const panel = (at, thick) => {
      const sq = a => [Math.cos(a), Math.sin(a)].map(n => Math.sign(n) * Math.sqrt(Math.abs(n)));
      const geo = new T.RingGeometry(0.001, 1, 40, 7), p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const r = Math.hypot(p.getX(i), p.getY(i)), [u, v] = sq(Math.atan2(p.getY(i), p.getX(i)));
        p.setXYZ(i, ...at(u * r, v * r));
      }
      geo.computeVertexNormals(); add(g, geo, mesh);
      const rim = Array.from({ length: 36 }, (_, i) => new T.Vector3(...at(...sq(i / 36 * Math.PI * 2 + 0.01))));
      add(g, new T.TubeGeometry(new T.CatmullRomCurve3(rim, true), 72, thick, 6, true), black);
    };
    const back = (u, v) => [u * (0.235 - v * 0.015), 0.87 + v * 0.29, -0.245 - v * 0.055 + u * u * 0.07 + Math.exp(-((v + 0.45) ** 2) * 6) * 0.035];
    panel(back, 0.016);
    panel((u, v) => [u * 0.255, 0.475 - Math.max(0, v - 0.55) * 0.09 + u * u * 0.022, 0.02 + v * 0.235], 0.017);
    panel((u, v) => [u * 0.15, 1.285 + v * 0.065, -0.3 + u * u * 0.055 - v * 0.012], 0.012);

    const rod = (a, b, r, m = black) => {
      const A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A);
      const o = cyl(g, r, r, d.length(), m, 0, 0, 0, 8);
      o.position.copy(A).addScaledVector(d, 0.5); o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize());
    };
    // Spine, lumbar support and headrest stem
    rod([0, 0.4, -0.08], [0, 0.5, -0.31], 0.024); rod([0, 0.5, -0.31], [0, 0.86, -0.315], 0.022);
    for (const s of [-1, 1]) { rod([0, 0.84, -0.315], [s * 0.21, 1.06, -0.24], 0.013); rod([0, 0.62, -0.31], [s * 0.2, 0.64, -0.175], 0.013); }
    box(g, 0.3, 0.085, 0.018, joint, 0, 0.73, -0.262);
    rod([0, 1.13, -0.31], [0, 1.27, -0.318], 0.014); rod([0, 0.86, -0.315], [0, 1.14, -0.312], 0.012);
    // Armrests
    for (const s of [-1, 1]) {
      rod([s * 0.1, 0.42, -0.02], [s * 0.3, 0.44, -0.02], 0.017); rod([s * 0.3, 0.43, -0.02], [s * 0.3, 0.64, -0.02], 0.019);
      box(g, 0.075, 0.026, 0.25, joint, s * 0.295, 0.655, 0.01);
    }
    // Tilt unit, gas lift, five-star base and casters
    box(g, 0.2, 0.06, 0.24, joint, 0, 0.42, -0.02); rod([0.1, 0.41, 0.04], [0.24, 0.4, 0.05], 0.007, joint);
    const top = g; g = new T.Group(); chair.add(g); g.rotation.y = REST;   // the part that stays put
    cyl(g, 0.022, 0.022, 0.2, mat("#8c9098"), 0, 0.32, 0, 10); cyl(g, 0.034, 0.04, 0.16, black, 0, 0.18, 0, 10);
    for (let i = 0; i < 5; i++) {
      const a = i / 5 * Math.PI * 2 + 0.3, c = Math.cos(a), n = Math.sin(a);
      rod([0, 0.125, 0], [c * 0.31, 0.078, n * 0.31], 0.02);
      for (const o of [-0.016, 0.016]) { const w = cyl(g, 0.032, 0.032, 0.02, joint, c * 0.31 - n * o, 0.032, n * 0.31 + c * o, 10); w.rotation.set(Math.PI / 2, -a, 0, "YXZ"); }
    }
    bake(top); bake(g); chair.userData.live = true;
    let goal = REST;
    return {
      group: chair, spot: new T.Vector3(2.72, 1.17, 2.76),    // where your eyes are when sitting
      get moving() { return Math.abs(goal - top.rotation.y) > 0.002; },
      face(angle = REST) { goal = top.rotation.y + Math.atan2(Math.sin(angle - top.rotation.y), Math.cos(angle - top.rotation.y)); },   // the short way round
      update(dt) { top.rotation.y += (goal - top.rotation.y) * Math.min(1, dt * 7); },
    };
  }

  // ---------- cat tower with a sleeping cat on level 2, who can be petted ----------
  function catTower(scene) {
    const g = new T.Group(); scene.add(g); g.position.set(4.48, 0, 3.52);
    const plush = mat("#d9cbb6"), edge = mat("#b8a68c");
    const rope = canvasTex(32, 64, (c, w, h) => { for (let y = 0; y < h; y += 8) { c.fillStyle = "#cfa873"; c.fillRect(0, y, w, 8); c.fillStyle = "#a57f4e"; c.fillRect(0, y + 6, w, 2); } });
    rope.wrapS = rope.wrapT = T.RepeatWrapping; rope.repeat.set(1, 3);
    const sisal = new T.MeshLambertMaterial({ map: rope });
    const deck = (w, d, x, y, z) => { box(g, w, 0.05, d, plush, x, y, z); box(g, w + 0.012, 0.016, d + 0.012, edge, x, y - 0.018, z); };
    const post = (x, z, y0, y1) => cyl(g, 0.045, 0.045, y1 - y0, sisal, x, (y0 + y1) / 2, z, 12);

    deck(0.66, 0.62, 0, 0.03, 0);
    // Level 1, with a hideaway underneath
    box(g, 0.4, 0.36, 0.44, plush, 0.1, 0.235, 0.06);
    const hole = add(g, new T.CircleGeometry(0.115, 20), mat("#2b2320"), -0.102, 0.22, 0.06, false); hole.rotation.y = -Math.PI / 2;
    const ring = add(g, new T.TorusGeometry(0.117, 0.012, 6, 20), edge, -0.104, 0.22, 0.06, false); ring.rotation.y = -Math.PI / 2;
    deck(0.62, 0.56, 0, 0.44, 0.01);
    post(-0.24, -0.21, 0.05, 0.42);
    // Level 2 holds the bed; the small top perch sits at the back so it never hides the cat
    for (const [x, z] of [[-0.22, 0.2], [0.24, -0.18], [0.24, 0.2]]) post(x, z, 0.46, 0.9);
    deck(0.64, 0.6, 0, 0.92, 0);
    post(0.25, 0.23, 0.94, 1.5);
    for (const o of [cyl(g, 0.15, 0.15, 0.045, plush, 0.17, 1.52, 0.15, 18), cyl(g, 0.155, 0.155, 0.016, edge, 0.17, 1.503, 0.15, 18)]) o.castShadow = false;
    // Hanging toy
    cyl(g, 0.003, 0.003, 0.2, edge, 0.06, 1.4, 0.08, 4); ball(g, 0.028, mat("#c23f4c"), 0.06, 1.29, 0.08, 8);

    // Round bed
    const bed = new T.Group(); g.add(bed); bed.position.set(-0.045, 0.945, -0.045); bed.rotation.y = -2.36;   // +z faces the room
    cyl(bed, 0.23, 0.22, 0.03, mat("#a34f3c"), 0, 0.015, 0, 24); cyl(bed, 0.2, 0.2, 0.02, mat("#f0dcc0"), 0, 0.038, 0, 24);
    const rim = add(bed, new T.TorusGeometry(0.215, 0.044, 8, 28), mat("#bb5f49"), 0, 0.052, 0); rim.rotation.x = Math.PI / 2;

    // The cat: white with grey patches, curled up, eyes closed
    const cat = new T.Group(); bed.add(cat); cat.position.y = 0.045;
    const WHITE = new T.Color("#f7f3ee"), GREY = new T.Color("#5d636e");
    const fur = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true, emissive: "#ffffff", emissiveIntensity: 0.04 });
    fur.color.setScalar(1.7);                            // brighter than the shaded corner, so white reads as white
    const paint = (geo, isGrey) => {
      const p = geo.attributes.position, c = [];
      for (let i = 0; i < p.count; i++) c.push(...(isGrey(p.getX(i), p.getY(i), p.getZ(i), i) ? GREY : WHITE).toArray());
      geo.setAttribute("color", new T.Float32BufferAttribute(c, 3)); return geo;
    };
    // A tube along an arc whose thickness changes along its length.
    const limb = (a0, a1, R, y, radius, isGrey, seg = 30) => {
      const D = Math.PI / 180, pts = [];
      for (let i = 0; i <= 24; i++) { const u = i / 24, a = (a0 + (a1 - a0) * u) * D, r = R(u); pts.push(new T.Vector3(Math.cos(a) * r, y(u), Math.sin(a) * r)); }
      const curve = new T.CatmullRomCurve3(pts), geo = new T.TubeGeometry(curve, seg, 1, 12), p = geo.attributes.position, c = new T.Vector3();
      const along = [];
      for (let i = 0; i < p.count; i++) {
        const u = Math.floor(i / 13) / seg; curve.getPointAt(u, c); const k = radius(u); along.push(u);
        p.setXYZ(i, c.x + (p.getX(i) - c.x) * k, c.y + (p.getY(i) - c.y) * k, c.z + (p.getZ(i) - c.z) * k);
      }
      paint(geo, (x, yy, z, i) => isGrey(along[i], yy)); geo.computeVertexNormals();
      return add(cat, geo, fur);
    };
    const round = (u, a, b) => Math.sqrt(Math.max(0, Math.min(1, u / a, (1 - u) / b)));
    const body = limb(52, -232, u => 0.094, () => 0.076, u => 0.002 + (0.062 + Math.sin(u * Math.PI) * 0.024) * round(u, 0.13, 0.1),
      (u, y) => y > 0.072 && ((u > 0.05 && u < 0.36) || (u > 0.47 && u < 0.76)));
    const tail = limb(30, 172, u => 0.165 - u * 0.012, () => 0.03, u => 0.001 + 0.023 * round(u, 0.05, 0.12), u => u < 0.78);
    for (const s of [0, 1]) limb(118 - s * 9, 74 - s * 6, () => 0.128 + s * 0.022, () => 0.028, u => 0.001 + 0.02 * round(u, 0.2, 0.2), () => false, 10);   // paws under the chin

    const head = new T.Group(); cat.add(head); head.position.set(-0.012, 0.098, 0.105); head.rotation.set(-0.3, 0.1, 0.24);
    const hg = new T.SphereGeometry(0.066, 18, 14);
    const skull = add(head, paint(hg, (x, y, z) => y > 0.008 && Math.abs(x) > 0.013 - z * 0.03), fur); skull.scale.set(1.12, 0.9, 0.98);
    const cheek = add(head, paint(new T.SphereGeometry(0.03, 12, 9), () => false), fur, 0, -0.018, 0.048); cheek.scale.set(1.25, 0.75, 0.8);
    ball(head, 0.0065, mat("#e79a98"), 0, -0.006, 0.072, 7).scale.set(1.3, 0.8, 0.7);
    const line = new T.MeshBasicMaterial({ color: "#3b3438" }), iris = new T.MeshBasicMaterial({ color: "#4aa8f0" }), shine = new T.MeshBasicMaterial({ color: "#fff" });
    const lids = [], eyes = [];
    for (const s of [-1, 1]) {
      const lid = add(head, new T.TorusGeometry(0.0125, 0.0026, 5, 12, Math.PI), line, s * 0.031, 0.011, 0.0565, false); lid.rotation.set(0, s * 0.5, Math.PI);
      lid.userData.live = true; lids.push(lid);
      const eye = new T.Group(); head.add(eye); eye.position.set(s * 0.031, 0.012, 0.0535); eye.rotation.y = s * 0.5; eye.visible = false; eye.userData.live = true; eyes.push(eye);
      ball(eye, 0.0135, line, 0, 0, 0, 14).scale.z = 0.5; ball(eye, 0.0118, iris, 0, 0, 0.0022, 14).scale.z = 0.5;
      ball(eye, 0.0072, line, 0, 0, 0.0052, 12).scale.set(0.8, 1.15, 0.5); ball(eye, 0.0026, shine, 0.003, 0.0045, 0.0088, 8);
      const ear = add(head, new T.ConeGeometry(0.026, 0.046, 4), mat("#8d939e"), s * 0.044, 0.062, -0.004); ear.rotation.set(-0.1, Math.PI / 4, -s * 0.32); ear.scale.z = 0.6;
      const inner = add(head, new T.ConeGeometry(0.015, 0.03, 3), mat("#eab0ab"), s * 0.043, 0.057, 0.008, false); inner.rotation.set(-0.1, 0, -s * 0.32); inner.scale.z = 0.35;
    }
    bake(head).userData.live = true; body.userData.live = true;

    // The hand that does the petting: a knitted mitten, only there while it is needed.
    const hand = new T.Group(); cat.add(hand); hand.visible = false; hand.userData.live = true;
    const wool = soft("#c23f4c"), knit = soft("#f4ead8");
    ball(hand, 0.05, wool, 0, 0, 0, 16).scale.set(0.84, 0.5, 1.15);
    ball(hand, 0.02, wool, -0.036, -0.002, 0.018, 10).scale.set(0.9, 0.8, 1.6);
    taper(hand, [[0.004, 0.002, 0.035], [0.012, 0.012, 0.075]], lerp(0.034, 0.03), wool, 6, 14);
    taper(hand, [[0.01, 0.01, 0.066], [0.02, 0.02, 0.1]], lerp(0.037, 0.039), knit, 4, 14);
    taper(hand, [[0.018, 0.018, 0.094], [0.02, 0.06, 0.32], [0.0, 0.13, 0.7]], lerp(0.033, 0.037, 0.042), soft("#3f6f63"), 12, 14);
    bake(hand); hand.scale.setScalar(1.25);

    const heartMap = canvasTex(64, 64, c => { c.fillStyle = "#ff7d95"; c.beginPath(); c.moveTo(32, 56); c.bezierCurveTo(-8, 28, 10, 2, 32, 20); c.bezierCurveTo(54, 2, 72, 28, 32, 56); c.fill(); });
    const hearts = Array.from({ length: 6 }, () => {
      const h = new T.Sprite(new T.SpriteMaterial({ map: heartMap, transparent: true, depthWrite: false })); h.visible = false; cat.add(h); return h;
    });

    const LENGTH = 6.2, smooth = T.MathUtils.smoothstep, mix = T.MathUtils.lerp;
    let clock = LENGTH;                                  // seconds since petting began
    const pet = {
      tower: g, LENGTH,
      get time() { return clock; },
      get petting() { return clock < LENGTH; },
      start() { clock = 0; },
      update(t, dt) {
        clock = Math.min(LENGTH, clock + dt);
        const k = clock, on = k < LENGTH, breath = Math.sin(t * 1.5);
        // Every movement is added on top of the sleeping pose and scaled by `awake`, so at 0 the cat is exactly where it started.
        const awake = on ? smooth(k, 0.4, 1.2) * (1 - smooth(k, 4.7, 5.8)) : 0;
        const reach = on ? smooth(k, 0.3, 1.2) * (1 - smooth(k, 4.2, 4.9)) : 0;
        const stroke = Math.max(0, Math.min(3, k - 1.2)), u = stroke % 1, push = smooth(u, 0, 0.7), back = smooth(u, 0.7, 1);   // three strokes, one a second
        const along = push - back, lift = Math.sin(back * Math.PI), press = reach * (1 - lift) * Math.sin(Math.min(1, push + 0.25) * Math.PI);
        const happy = k > 1.35 && k < 4.35;

        body.scale.y = 1 + breath * 0.028 + press * 0.05;
        head.position.set(-0.012 + awake * 0.004, 0.098 + breath * 0.0016 + awake * 0.036 + press * 0.007, 0.105 + awake * 0.004);
        head.rotation.set(-0.3 - awake * 0.12 - press * 0.12, 0.1 - awake * 0.05, 0.24 - awake * (0.2 - Math.sin(k * 3.1) * 0.09));
        tail.rotation.y = awake * Math.sin(k * 4) * 0.13;
        const open = happy ? 0 : smooth(awake, 0.35, 0.95);
        eyes.forEach(e => { e.visible = open > 0.12; e.scale.y = Math.max(0.12, open); });
        lids.forEach(l => { l.visible = open <= 0.12; l.rotation.z = happy ? 0 : Math.PI; l.position.y = happy ? 0.007 : 0.011; });

        hand.visible = reach > 0;
        if (hand.visible) {
          const away = 1 - reach;                        // slides over the head and down the back, then lifts to come round again
          hand.position.set(mix(0.02, 0.05, along) + away * 0.45, mix(0.208, 0.19, along) + Math.sin(along * Math.PI) * 0.004 + lift * 0.045 + away * 0.14, mix(0.105, -0.05, along) + away * 0.08);
          hand.rotation.set(0.1, 1.25 - along * 0.2, 0, "YXZ");
        }
        hearts.forEach((h, i) => {
          const age = (k - 1.6 - i * 0.48) / 1.5;
          h.visible = on && age > 0 && age < 1; if (!h.visible) return;
          h.position.set([-0.09, 0.03, -0.14, -0.03, -0.1, 0.06][i] + Math.sin(age * 5 + i) * 0.014, 0.2 + age * 0.19, 0.06);
          h.scale.setScalar(0.042 * smooth(age, 0, 0.2)); h.material.opacity = 1 - smooth(age, 0.55, 1);
        });
      },
    };
    cat.updateWorldMatrix(true, false);
    pet.spot = cat.localToWorld(new T.Vector3(0, 0.1, 0.03));      // what to look at
    pet.front = new T.Vector3(0, 0, 1).transformDirection(cat.matrixWorld);   // the way the cat faces
    return pet;
  }

  function wreath(p, x, y, z, r) {
    add(p, new T.TorusGeometry(r, r * 0.3, 6, 16), mat("#2f6447"), x, y, z, false);
    for (let i = 0; i < 9; i++) ball(p, r * 0.12, mat(i % 2 ? "#c23f4c" : "#d6b25e"), x + Math.cos(i * 0.7) * r, y + Math.sin(i * 0.7) * r, z + r * 0.28, 6).castShadow = false;
    box(p, r * 0.7, r * 0.3, r * 0.2, mat("#c23f4c"), x, y - r, z + r * 0.3, false);
  }

  // Loads a still picture, or an animated GIF or WebP, as a texture.
  const moving = [];
  function picture(src, done, failed) {
    const still = () => new T.TextureLoader().load(src, tex => { tex.colorSpace = T.SRGBColorSpace; done(tex); }, undefined, failed);
    if (!/\.(gif|webp)(\?|$)/i.test(src)) return still();
    fetch(src).then(r => { if (!r.ok) throw r.status; return r.arrayBuffer(); }).then(async data => {
      const anim = Animated.parse(data);
      if (!anim) return still();
      const p = Animated.player(anim);
      await p.fetchNext();
      const tex = new T.CanvasTexture(p.canvas); tex.colorSpace = T.SRGBColorSpace;
      moving.push(t => { if (p.update(t)) tex.needsUpdate = true; });
      done(tex);
    }).catch(still);
  }

  // ---------- picture frames ----------
  function frames(scene, walls) {
    const Q = Math.PI / 2;
    const slots = {
      north1: [-3.6, 2.05, -3.97, 0, 1.3, 1.1], north2: [1.62, 1.95, -3.97, 0, 0.9, 1.1],
      west1: [-4.97, 1.85, 2.3, Q, 1.3, 1.1], east1: [4.97, 1.85, 2.42, -Q, 1.1, 1.1],
      south1: [0.35, 1.85, 3.97, 2 * Q, 1.2, 1.1], south2: [1.95, 2.05, 3.97, 2 * Q, 1.2, 1.0], south3: [3.6, 2.05, 3.97, 2 * Q, 1.2, 1.0],
      piano1: [4.88, 2.03, 6.24, 0, 0.65, 0.91], piano2: [5.74, 2.03, 6.24, 0, 0.65, 0.91],
    };
    Object.entries(slots).forEach(([key, [x, y, z, ry, mw, mh]], i) => {
      const entry = walls ? walls[key] : "";
      if (entry === null) return;
      const src = entry && entry.image || (typeof entry === "string" ? entry : ""), glow = !!(entry && entry.glow), back = entry && entry.background || "#cfe6f2";
      const g = new T.Group(); scene.add(g); g.position.set(x, y, z); g.rotation.y = ry; g.userData.live = true;
      const build = (w, h, map) => {
        g.clear();
        box(g, w + 0.14, h + 0.14, 0.05, mat("#c9a24b"), 0, 0, 0, false);
        box(g, w + 0.06, h + 0.06, 0.02, mat("#5a3c1c"), 0, 0, 0.02, false);
        add(g, new T.PlaneGeometry(w, h), new T.MeshLambertMaterial({ map, transparent: true, emissive: "#fff", emissiveMap: map, emissiveIntensity: glow ? 0.8 : src ? 0.45 : 0.25 }), 0, 0, 0.035, false);
        box(g, w, h, 0.002, new T.MeshLambertMaterial({ color: back, emissive: back, emissiveIntensity: 0.4 }), 0, 0, 0.032, false);   // shows through see-through pictures
        if (glow) {                                      // soft light spilling onto the wall
          const m = new T.MeshBasicMaterial({ map: glowTex, color: "#ffc46b", transparent: true, opacity: 0.55, depthWrite: false, blending: T.AdditiveBlending });
          add(g, new T.PlaneGeometry(w * 2.3, h * 2.3), m, 0, 0, 0.004, false).renderOrder = -1;
        }
      };
      const tall = mh > mw * 1.3, numbered = () => build(tall ? mw : mw * 0.85, tall ? mh : mh * 0.75, canvasTex(tall ? 200 : 256, tall ? 280 : 200, (c, w, h) => {
        const hue = [205, 160, 28, 345, 265, 190, 40, 320, 100][i];
        c.fillStyle = `hsl(${hue},38%,72%)`; c.fillRect(0, 0, w, h);
        c.fillStyle = `hsl(${hue},30%,90%)`; c.beginPath(); c.ellipse(70, 210, 150, 70, 0, 0, 7); c.ellipse(210, 220, 120, 80, 0, 0, 7); c.fill();
        c.fillStyle = `hsl(${hue},35%,38%)`; c.font = "700 84px sans-serif"; c.textAlign = "center"; c.fillText(i + 1, w / 2, 120);
      }));
      if (!src) numbered();                              // a chosen picture never flashes its number first
      else picture(src, tex => {
        const a = tex.image.width / tex.image.height, w = Math.min(mw, mh * a);
        build(w, w / a, tex);
      }, () => { console.warn(`Wall picture not found: ${src}`); numbered(); });
    });
  }

  // ---------- Christmas tree ----------
  function tree(scene, topperImage) {
    const g = new T.Group(); scene.add(g); g.position.set(TREE.x, 0, TREE.z);
    const skirt = cyl(g, 0.95, 1.05, 0.03, mat("#b63644"), 0, 0.016, 0, 20); skirt.castShadow = false;
    const hem = add(g, new T.TorusGeometry(1.03, 0.045, 5, 24), mat("#f4ead8"), 0, 0.03, 0, false); hem.rotation.x = Math.PI / 2;
    cyl(g, 0.24, 0.2, 0.26, mat("#8a5a3a"), 0, 0.14, 0, 10); cyl(g, 0.09, 0.1, 0.5, mat("#5b3b28"), 0, 0.4, 0, 8);

    const tiers = [[0.42, 1.2, 0.78], [0.82, 1.02, 0.74], [1.21, 0.8, 0.7], [1.58, 0.58, 0.62], [1.92, 0.36, 0.55]];
    const greens = ["#25593f", "#2a6447", "#2f6e4e", "#357955", "#3b845d"];
    const palette = ["#d6404f", "#e8b84a", "#f2e8d8", "#4f9bb8", "#d6404f", "#e8b84a"];
    const lights = [[], [], [], []];
    tiers.forEach(([y, r, h], k) => {
      const n = 13 - k, geo = new T.ConeGeometry(r, h, n, 3), p = geo.attributes.position;
      const seen = {};
      for (let i = 0; i < p.count; i++) {
        const key = [p.getX(i), p.getY(i), p.getZ(i)].map(n => Math.round(n * 1000) + 0).join();   // same key on both sides of the seam
        const j = seen[key] || (seen[key] = [0.93 + rnd() * 0.14, (rnd() - 0.5) * 0.07]);
        p.setXYZ(i, p.getX(i) * j[0], p.getY(i) + (p.getY(i) < h / 2 - 0.01 ? j[1] : 0), p.getZ(i) * j[0]);
      }
      geo.computeVertexNormals();
      add(g, geo, greens[k], 0, y + h / 2, 0);
      const at = (u, a) => [Math.cos(a) * r * (1 - u) * 1.02, y + h * u, Math.sin(a) * r * (1 - u) * 1.02];
      const m = 11 - k * 2;
      for (let i = 0; i < m; i++) {
        const a = (i / m) * 6.283 + k * 0.5, [bx, by, bz] = at(0.04, a);
        ball(g, 0.062 - k * 0.004, palette[(i + k) % 6], bx, by - 0.05, bz, 9).castShadow = false;
        lights[(i + k) % 4].push(...at(0.2, a + 0.28));
        lights[(i + k + 2) % 4].push(...at(0.02, a + 0.3));
      }
      const beads = 34 - k * 6;                         // gold bead garland
      for (let i = 0; i < beads; i++) {
        const a = (i / beads) * 6.283, [bx, by, bz] = at(0.36 + Math.sin(a * 4 + k) * 0.05, a);
        ball(g, 0.018, "#e8c25a", bx * 1.04, by, bz * 1.04, 5).castShadow = false;
      }
    });
    const bulbs = lights.map((list, i) => {
      const geo = new T.BufferGeometry(); geo.setAttribute("position", new T.Float32BufferAttribute(list, 3));
      const m = new T.PointsMaterial({ map: glowTex, color: new T.Color(["#ffd27a", "#ff7a6b", "#8fd8ff", "#ffe9b8"][i]).multiplyScalar(1.8), size: 0.2, transparent: true, depthWrite: false, blending: T.AdditiveBlending });
      g.add(new T.Points(geo, m));
      return m;
    });

    const top = topperImage ? pictureTopper(topperImage) : modelTopper();
    top.position.y += 2.4; top.rotation.y = -0.98; top.userData.live = true; g.add(top);

    // Ordinary presents. These are only decoration.
    [[-1.25, 0.35, 0.34, 0.26, 0.34, "#3f8f7a", "#f2e8d8", 0.3], [-1.0, -0.55, 0.42, 0.2, 0.3, "#e0a03c", "#c23f4c", -0.2],
     [0.3, 1.3, 0.36, 0.34, 0.36, "#46647d", "#e8b84a", 0.5], [0.85, 0.95, 0.44, 0.18, 0.32, "#c23f4c", "#f2e8d8", -0.4],
     [-1.3, -0.1, 0.2, 0.18, 0.2, "#7b4f86", "#e8b84a", 0.8], [-0.12, 1.62, 0.22, 0.16, 0.26, "#f2e8d8", "#3f8f7a", 0.1],
     [-0.95, -0.53, 0.24, 0.16, 0.22, "#c23f4c", "#e8b84a", 0.5, 0.2]].forEach(([x, z, w, h, d, c, r, ry, y = 0]) => {
      const p = new T.Group(); g.add(p); p.position.set(x, y + 0.03, z); p.rotation.y = ry;
      box(p, w, h, d, mat(c), 0, h / 2, 0); box(p, w + 0.01, h + 0.01, 0.045, mat(r), 0, h / 2, 0); box(p, 0.045, h + 0.012, d + 0.01, mat(r), 0, h / 2, 0);
      for (const s of [-1, 1]) { const l = add(p, new T.TorusGeometry(0.035, 0.012, 5, 9), mat(r), s * 0.035, h + 0.03, 0); l.rotation.set(0.5, s * 0.4, s * 0.5); }
    });
    return { bulbs, top };
  }

  // The figure from topper.js, scaled to sit on the tip of the tree and joined into one mesh.
  function modelTopper() {
    if (!window.buildTopper) return starKeeper();
    const g = new T.Group(), m = window.buildTopper();
    m.scale.setScalar(0.22); m.position.y = -0.05; g.add(m);
    // Santa hat, sitting behind the crown so the gold still shows
    const cloth = c => new T.MeshLambertMaterial({ color: new T.Color(c).multiplyScalar(1.5), side: T.DoubleSide }), fur = cloth("#fff6ea");
    taper(m, [[0, 3.62, -0.6], [0, 3.95, -0.62], [0.1, 4.28, -0.58], [0.4, 4.46, -0.5], [0.76, 4.24, -0.4]], lerp(0.47, 0.41, 0.31, 0.19, 0.07), cloth("#cf2436"), 20, 16);
    const brim = add(m, new T.TorusGeometry(0.47, 0.12, 8, 24), fur, 0, 3.66, -0.6); brim.rotation.x = Math.PI / 2;
    ball(m, 0.15, fur, 0.82, 4.14, -0.37, 12);
    return bake(g);
  }

  function pictureTopper(src) {
    const g = new T.Group();
    picture(src, tex => {
      const s = new T.Sprite(new T.SpriteMaterial({ map: tex, alphaTest: 0.1, transparent: true }));
      const a = tex.image.width / tex.image.height, h = Math.min(0.85, 0.9 / a);
      s.scale.set(h * a, h, 1); s.position.y = h / 2 - 0.03; g.add(s);
    }, () => { console.warn(`Topper picture not found: ${src}`); g.add(modelTopper()); });
    return g;
  }

  /* The spare topper, used if topper.js is missing: Tansy, an original character. A star keeper with
     lavender hair in two buns, an ivory gown that sits over the tip of the tree,
     and a big gold star behind her. */
  function starKeeper() {
    const g = new T.Group(); g.scale.setScalar(1.25);
    const glow = (c, k, side) => new T.MeshLambertMaterial({ color: c, emissive: c, emissiveIntensity: k, side: side || T.FrontSide });
    const hair = glow("#a78bd8", 0.34), ivory = glow("#fff3dc", 0.3, T.DoubleSide), honey = glow("#f0a23c", 0.3, T.DoubleSide), gold = glow("#ffcb45", 0.5), rose = glow("#d9577a", 0.35);
    const shine = new T.MeshBasicMaterial({ color: "#fff0a8" });
    const starGeo = (r, r2, depth) => {
      const s = new T.Shape();
      for (let i = 0; i < 10; i++) { const k = i % 2 ? r2 : r, a = i * Math.PI / 5 + Math.PI / 2; s[i ? "lineTo" : "moveTo"](Math.cos(a) * k, Math.sin(a) * k); }
      return new T.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: r * 0.05, bevelThickness: depth * 0.6, bevelSegments: 1 });
    };

    // Star behind her, with a paler one set into it
    add(g, starGeo(0.33, 0.165, 0.02), gold, 0, 0.4, -0.2);
    add(g, starGeo(0.255, 0.128, 0.012), shine, 0, 0.4, -0.18);

    // Gown, sash and short cape
    lathe(g, [[0.045, 0.27], [0.062, 0.2], [0.1, 0.12], [0.155, 0.04], [0.2, -0.05]], ivory, 0.07);
    const hem = add(g, new T.TorusGeometry(0.2, 0.019, 8, 40), gold, 0, -0.046, 0); hem.rotation.x = Math.PI / 2;
    const sash = add(g, new T.TorusGeometry(0.066, 0.014, 6, 20), rose, 0, 0.185, 0); sash.rotation.x = Math.PI / 2;
    for (const s of [-1, 1]) taper(g, [[s * 0.01, 0.185, 0.07], [s * 0.025, 0.12, 0.112], [s * 0.04, 0.05, 0.165]], lerp(0.012, 0.015, 0.019), rose, 8, 6);
    lathe(g, [[0.04, 0.275], [0.09, 0.235], [0.122, 0.165]], honey, 0.06, 0.42, Math.PI * 2 - 0.84, 9);

    // Arms, holding up a small light
    for (const s of [-1, 1]) {
      taper(g, [[s * 0.06, 0.235, 0.01], [s * 0.115, 0.17, 0.07], [s * 0.04, 0.165, 0.14]], lerp(0.024, 0.028, 0.034), ivory, 12, 8);
      ball(g, 0.021, skin, s * 0.027, 0.17, 0.158, 8);
    }
    add(g, starGeo(0.045, 0.021, 0.012), shine, 0, 0.205, 0.16);

    const h = new T.Group(); g.add(h); h.position.y = 0.405; h.rotation.x = 0.1;
    head(h, 0.15, 0.12, c => {
      for (const s of [-1, 1]) {
        const x = 128 + s * 50;
        blot(c, "#fff", x, 136, 23, 30);
        const l = c.createLinearGradient(0, 106, 0, 166); l.addColorStop(0, "#1f5a55"); l.addColorStop(1, "#74e0bd"); blot(c, l, x, 138, 19, 28);
        blot(c, "#123733", x, 135, 9, 14); blot(c, "#fff", x - 7, 123, 7, 9); blot(c, "#d8fff0", x + 6, 153, 5, 5);
        stroke(c, "#4a3566", 9, () => { c.moveTo(x - s * 23, 118); c.quadraticCurveTo(x, 94, x + s * 24, 116); c.lineTo(x + s * 32, 109); });
        stroke(c, "#8468b4", 5, () => { c.moveTo(x - s * 13, 82); c.quadraticCurveTo(x + s * 5, 74, x + s * 20, 81); });
        blot(c, "rgba(240,110,120,.42)", 128 + s * 80, 174, 18, 10);
      }
      c.fillStyle = "#a63e43"; c.beginPath(); c.arc(128, 175, 12, 0, Math.PI); c.fill();
    });
    ball(h, 0.164, hair, 0, 0.022, -0.026, 22);
    // Swept fringe, parted to one side
    [[-0.105, 0.03], [-0.062, 0.058], [-0.015, 0.075], [0.04, 0.07], [0.09, 0.045]].forEach(([x, y]) =>
      taper(h, [[0.03 + x * 0.35, 0.168, 0.045], [x * 0.95, 0.125, 0.13 - Math.abs(x) * 0.35], [x * 1.2, y, 0.153 - Math.abs(x) * 0.45]], lerp(0.03, 0.036, 0.024, 0.002), hair, 12));
    // Buns with gold bands, and long waves that curl out at the ends
    for (const s of [-1, 1]) {
      ball(h, 0.062, hair, s * 0.115, 0.158, -0.03, 14);
      const band = add(h, new T.TorusGeometry(0.044, 0.011, 6, 18), gold, s * 0.092, 0.122, -0.026); band.rotation.set(Math.PI / 2, s * -0.62, 0);
      taper(h, [[s * 0.128, 0.07, 0.05], [s * 0.158, -0.05, 0.062], [s * 0.138, -0.15, 0.08], [s * 0.172, -0.225, 0.085]], lerp(0.03, 0.034, 0.026, 0.002), hair, 18);
      taper(h, [[s * 0.1, 0.02, -0.08], [s * 0.17, -0.12, -0.075], [s * 0.15, -0.25, -0.06], [s * 0.235, -0.345, -0.03]], lerp(0.06, 0.056, 0.05, 0.003), hair, 22);
    }
    for (const x of [-0.06, 0.06]) taper(h, [[x, 0, -0.12], [x * 1.3, -0.16, -0.13], [x * 1.1, -0.33, -0.12]], lerp(0.07, 0.066, 0.004), hair, 16);
    add(h, starGeo(0.03, 0.014, 0.008), gold, 0.108, 0.085, 0.128).rotation.y = 0.6;     // hair clip
    return bake(g);
  }

  // ---------- put it together ----------
  window.buildRoom = function (cfg) {
    const scene = new T.Scene();
    scene.background = new T.Color("#0b1030"); scene.fog = new T.Fog("#3f5698", 1e4, 2e4);   // the fog is only noticeable on the open road
    const floor = shell(scene);
    const yard = backyard(scene), { door, sign, victim } = yard, fire = television(scene);
    const elf = furniture(scene);
    const pc = desk(scene, cfg.leftMonitor), cat = catTower(scene);
    const chair = officeChair(scene);
    frames(scene, cfg.walls);
    const tr = tree(scene, cfg.topperImage);

    // Moonlight has its own shadows: these only exist for the moon, so the warm light indoors passes as before.
    const moon = new T.DirectionalLight("#9fbcff", 1.25);
    const moonOnly = o => {
      o.castShadow = true;
      o.onBeforeShadow = (r, ob, c, from, geo) => { if (from !== moon.shadow.camera) geo.setDrawRange(0, 0); };
      o.onAfterShadow = (r, ob, c, from, geo) => geo.setDrawRange(0, Infinity);
    };
    door.leaves.forEach(l => l.traverse(o => { if (o.isMesh && !o.material.transparent) moonOnly(o); }));
    const house = window.buildHouse(scene, { mat, add, box, cyl, ball, canvasTex, glowTex, bake, wreath, floor, moonOnly, patio: DOOR }), { front, back } = house; house.burn(fire.tex);
    bake(scene);

    const hemi = new T.HemisphereLight("#ffe6cf", "#6b4442", 1); scene.add(hemi);
    const key = new T.DirectionalLight("#ffdfb8", 1.1);
    key.position.set(0.5, 6, 9.5); key.target.position.set(2, 0, 6); scene.add(key.target); key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.02; key.shadow.radius = 4;
    Object.assign(key.shadow.camera, { left: -11, right: 11, top: 11.5, bottom: -11.5, near: 0.1, far: 17 });
    scene.add(key);
    moon.position.set(-12, 10.5, -1.5); moon.target.position.set(-2, 0, 5); scene.add(moon, moon.target); moon.castShadow = true;
    moon.shadow.mapSize.set(2048, 2048); moon.shadow.bias = -0.0008; moon.shadow.normalBias = 0.03; moon.shadow.radius = 3;
    Object.assign(moon.shadow.camera, { left: -19, right: 19, top: 19, bottom: -14, near: -4, far: 42 });
    const fireLight = new T.PointLight("#ff9a4a", 8, 7.5); fireLight.position.set(-0.6, 1.15, -3.05); scene.add(fireLight);
    fireLight.castShadow = true; fireLight.shadow.mapSize.set(512, 512); fireLight.shadow.bias = -0.004; fireLight.shadow.normalBias = 0.04; fireLight.shadow.radius = 3; fireLight.shadow.camera.near = 0.1;
    const lamp = new T.PointLight("#ffbf73", 5, 5.5); lamp.position.set(-2.3, 1.75, 2.05); scene.add(lamp);
    const treeLight = new T.PointLight("#ffd08a", 4.5, 5); treeLight.position.set(2.2, 1.7, -1.3); scene.add(treeLight);
    // Real lamps are costly, so five of them are shared: they go where you can see them, fading out and in. [colour, power, reach, x, y, z]
    const LAMPS = {
      hallWest: ["#ffc07a", 5, 4.6, -1.7, 2.1, 5.1], hallEast: ["#ffc07a", 6.5, 5.6, 4.3, 2.1, 5.1], kitchen: ["#ffd09a", 6.5, 6.5, -1.7, 2.45, 8], backPorch: ["#ffb765", 7, 6, -6.2, 2.15, -1.2],
      frontPorch: ["#ffb765", 8, 6.5, 8.3, 2.1, 4.2], gate: ["#ffc98a", 6, 6.5, 12.2, 1.6, 17.05], rear: ["#ffc98a", 5, 6, -13.4, 2.1, 5.1], street: ["#ffc07a", 26, 13, 21.2, 2.5, 5.4], drive: ["#ffd09a", 15, 9, 16.2, 2.1, 12],
      bath: ["#ffe6c2", 5, 4, 6.2, 2.2, 2.6], tub: ["#ffe0b8", 5, 4, 6.2, 2.2, -0.2],
      utility: ["#fff0d8", 4.5, 4.2, 6.2, 1.75, 14.3],
      hearth: ["#ffa868", 7.5, 7.5, 0.1, 4.5, -1.6], attic: ["#ffbf7a", 8, 8, 1.6, 5.9, 2.2],
      loft: ["#ffb068", 7, 7.5, 2.6, 5.5, 10], screen: ["#8fa4ff", 5, 6, 1.9, 4.5, 7.5],
      wing: ["#ffc98c", 8.5, 7, 4.9, 2.2, 9.3], garage: ["#fff0d2", 10, 8.5, 9.3, 1.55, 11.3], head: ["#eef3ff", 15, 12, 0, 0, 0], sight: ["#fff", 30, 20, 0, 0, 0], small: ["#ffcf94", 5.5, 5, 3.4, 2.2, 14.5], master: ["#ffc68a", 9, 7.5, -2.9, 2.2, 12.5], ensuite: ["#ffe6c6", 5.5, 4.4, 0.2, 2.2, 14.4],
    };
    const inner = { ...house.doors, side: house.gates.side, rear: house.gates.rear }, pool = Array.from({ length: 5 }, () => { const l = new T.PointLight("#fff", 0, 5); scene.add(l); return { l, name: null, k: 0 }; });
    function visible(x, z, y = 0) {                             // which lamps matter from here, most important first
      if (y > 3.9 && x > -1.6 && x < 7.1 && z > 6.5 && z < 12.7) return ["loft", "screen", ...(z < 9 && house.attic.open ? ["attic"] : []), "wing"];
      if (y > 3.9 && window.LOFT_PLAN.attic(x, z)) return ["hearth", "attic", ...(z > 3 && house.attic.open ? ["loft"] : [])];
      if (PLAN.atAttic(x, z, y)) return ["hearth", "attic", "backPorch", "hallWest"];
      if (PLAN.inUtility(x, z)) return ["utility", ...(inner.utility.open ? ["garage"] : [])];
      if (PLAN.inGarage(x, z)) return ["garage", ...(inner.utility.open ? ["utility"] : []), ...(inner.garage.open ? ["wing"] : []), "drive"];
      if (!PLAN.inHouse(x, z)) return x > 12.8 || x > 7 && z < 9 ? ["street", "drive", "frontPorch", "gate", "garage"] : z > 15 && x > -4 ? ["gate", "small", "ensuite", "drive"] : ["backPorch", "rear", "kitchen", "master", "hallWest"];
      if (x > 5.2 && z < 4.1) return z > 1.2 ? ["bath", ...(inner.tub.open ? ["tub"] : []), ...(inner.bath.open ? ["hallEast"] : [])] : ["tub", ...(inner.tub.open ? ["bath"] : [])];
      if (z < 4.1) return ["hallWest", "kitchen", "backPorch", "hallEast"];
      if (z < 6.1) return ["hallWest", "hallEast", "kitchen", x > 0.5 ? "frontPorch" : "backPorch", ...(inner.bath.open ? ["bath"] : []), ...(inner.hall.open ? ["wing"] : [])];
      if (x < 1.9 && z < 10.3) return ["kitchen", "hallWest", "hallEast", "backPorch"];
      if (x > 2.9 && z < 12.7) return ["wing", ...(z > 9 ? ["loft"] : []), ...(inner.hall.open ? ["hallEast"] : []), ...["garage", "small", "master"].filter(n => inner[n].open)];
      if (x > -1.3 && x < 1.7 && z > 12.7) return ["ensuite", ...(inner.ensuite.open ? ["master"] : [])];
      return x > 1.7 && z > 12.7 ? ["small", ...(inner.small.open ? ["wing"] : [])] : ["master", ...(inner.ensuite.open ? ["ensuite"] : []), ...(inner.master.open ? ["wing"] : [])];
    }
    function lamps(x, z, y, k, dt, far) {
      const auto = house.car; if (auto.driving) { const n = auto.nose; LAMPS.head.splice(3, 3, n.x, n.y, n.z); for (const p of pool) if (p.name === "head") { p.l.position.copy(n); p.l.distance = 12 + far * 14; } LAMPS.head[1] = 15 + far * 30; }   // headlights
      for (const p of pool) if (p.name === "sight") { p.l.position.copy(house.road.lamp.p); p.l.color.copy(house.road.lamp.c); }
      const want = far > 0.5 ? [...(auto.driving ? ["head"] : []), ...(house.road.lit ? ["sight"] : [])] : [...(auto.driving ? ["head"] : []), ...visible(x, z, y)].slice(0, pool.length), first = pool.every(p => !p.name);
      for (const p of pool) {
        const stay = want.includes(p.name); p.k = Math.max(0, Math.min(1, p.k + (stay ? dt : -dt) * 4));
        if (!stay && p.k === 0) {
          p.name = want.find(n => !pool.some(q => q.name === n)) || null;
          if (p.name) { const [c, , reach, a, b, d] = LAMPS[p.name]; p.l.color.set(c); p.l.distance = reach; p.l.position.set(a, b, d); if (first) p.k = 1; }
        }
        p.l.intensity = p.name ? LAMPS[p.name][1] * p.k * k : 0;
      }
    }

    const obstacles = [                                  // x0, z0, x1, z1
      [-2.1, -4, 0.9, -3.4], [-2.0, 0.72, 0.8, 1.8], [-1.35, -1.25, 0.15, -0.45], [-3.85, 1.15, -2.65, 2.35],
      [-2.5, 1.85, -2.1, 2.25], [4.5, -0.25, 5, 1.55], [-4.7, -4, -2.5, -3.46], [1.4, 3.13, 3.8, 4], [2.38, 2.42, 3.06, 3.13], [4.12, 3.15, 5, 4], [-4.75, 3.0, -4.05, 3.7],
      [-5.95, -3.9, -5, -2.7], [-5.95, 0.3, -5, 1.5],    // the open door leaves
      ...[[-8.35, -3.25, -7.65, -2.55], [-10.1, -5.4, -9.1, -4.4], [-7.85, -0.85, -7.35, -0.35]].map(o => Object.assign(o, { kind: "snowman" })), [-5.35, 18.55, -4.3, 19.45],   // snowmen and the sign
      ...house.obstacles,
    ];
    // Where you can stand indoors: living room, openings, hall, kitchen.
    const ROOMS = [[-4.6, -3.6, 4.6, 3.6], [PLAN.arch.a + 0.3, 3.5, PLAN.arch.b - 0.3, 6.7], [-4.6, 4.5, 6.6, 5.7], [-4.6, 6.5, 1.45, 9.9],
      [3.32, 6.5, 6.68, 12.3], [2.1, 13.1, 4.7, 15.9], [-4.6, 10.7, -1.68, 15.9], [-1.8, 10.7, 2.5, 12.3], [-0.9, 13.1, 1.3, 15.9], [7.55, 9, 13.2, 15.05], [5.5, 1.6, 6.72, 3.7], [5.5, -1.4, 6.72, 0.8], [5.5, 13.1, 6.72, 15.6]];   // second hallway, bedrooms, garage, bathroom, utility closet
    const UP = window.LOFT_PLAN, hits = (list, x, z) => list.some(o => x > o[0] - R && x < o[2] + R && z > o[1] - R && z < o[3] + R);   // stairs and loft, see loft.js
    // Hundreds of trees and posts: sorted into squares of 2 by 2 metres, so only the close ones are checked
    const squares = new Map(), key2 = (i, j) => i * 1000 + j, gates = [inner.side, inner.rear];
    for (const o of obstacles) for (let i = Math.floor((o[0] - 0.3) / 2); i <= Math.floor((o[2] + 0.3) / 2); i++) for (let j = Math.floor((o[1] - 0.3) / 2); j <= Math.floor((o[3] + 0.3) / 2); j++) { const k = key2(i, j); if (!squares.has(k)) squares.set(k, []); squares.get(k).push(o); }
    const nearby = (x, z) => { const list = squares.get(key2(Math.floor(x / 2), Math.floor(z / 2))); return !!list && hits(list, x, z); };
    const through = (d, x, a, b, z) => d.passable && x > a && x < b && z > PLAN.door.a + (d === front ? 0.28 : 0.34) && z < PLAN.door.b - (d === front ? 0.34 : 0.28);
    const R = 0.28;
    let dim = 0, alarm = 0, whirl = 0, hidden = null;
    // Hides everything but the lights, the sky, the falling snow, the car and the road
    const keep = o => o.isLight || o.isPoints || o.userData.far || o === house.car.body || o === house.road.group;
    function hide(o) { for (const c of o.children) { if (keep(c) || !c.visible) continue; let any = false; c.traverse(q => { any = any || keep(q); }); if (any) hide(c); else { c.visible = false; hidden.push(c); } } }
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    // The alarm only recolours the lights that are already there.
    const RED = new T.Color("#ff1408"), alarmed = [hemi.color, hemi.groundColor, key.color, lamp.color, treeLight.color].map(c => [c, c.clone()]);
    return {
      scene, floor, tree: tr, TREE, ROOM, LAND, cat, chair, door, front, back, inner, attic: house.attic, piano: house.piano, car: house.car, inGarage: PLAN.inGarage, ground: (x, z, g = 0) => UP.ground(x, z, g) ?? PLAN.ground(x, z), inHouse: PLAN.inHouse, landing: UP.landing, wooden: PLAN.wooden, sign, victim, picture, elf,
      screen: { center: new T.Vector3(2.7, 1.09, 3.7235), w: 0.658, h: 0.368 },   // the middle monitor, which faces -z
      // Everything near here that can stop the car
      solids(x, z) {
        const list = new Set([...house.walls, ...[...gates, inner.overhead].filter(d => !d.passable).map(d => d.bar)]), a = Math.floor(x / 2), b = Math.floor(z / 2);
        for (let i = a - 2; i <= a + 2; i++) for (let j = b - 2; j <= b + 2; j++) for (const o of squares.get(key2(i, j)) || []) list.add(o); return house.road.solids(x, z, [...list]);
      },
      shakeTree: house.shakeTree, ice: house.road.ice,
      offMap: (x, z) => !PLAN.walls(x, z) && LAND.empty(x, z),
      // `loose`: walking by hand, which nothing stops at the end of the ground. Click-to-walk stays on it.
      // Are you on the stairs or in the loft? Hills outside can be just as high.
      upstairs: (x, z, g) => g > 1.05 && x > -1.6 && x < 7.1 && z > 6 && z < 12.7 || g > 2.4 && UP.attic(x, z),
      blocked(x, z, loose, up) {
        if (up) return ![...UP.rects, ...(house.attic.passable ? [UP.doorway] : [])].some(r => x >= r[0] && x <= r[2] && z >= r[1] && z <= r[3]) || hits(UP.obstacles, x, z);
        if (hits(UP.below, x, z)) return true;
        const indoors = ROOMS.some(r => x >= r[0] && x <= r[2] && z >= r[1] && z <= r[3]);
        const doorway = door.passable && x < -ROOM.x + 0.5 && x > -6.3 && z > DOOR.z0 + 0.34 && z < DOOR.z1 - 0.34
          || through(back, x, -6.3, -ROOM.x + 0.5, z) || through(front, x, PLAN.x1 - 0.5, PLAN.x1 + 1.1, z)
          || Object.values(inner).some(d => d.passable && x > d.gap[0] && x < d.gap[2] && z > d.gap[1] && z < d.gap[3]);
        const outside = !PLAN.walls(x, z) && (loose || !LAND.empty(x, z, 0.3));
        if (!indoors && !doorway && !outside) return true;
        if (doorway && !outside) return false;
        if (Math.hypot(x - TREE.x, z - TREE.z) < 1.85) return true;
        return gates.some(d => !d.passable && hits([d.bar], x, z)) || nearby(x, z) || ROAD.past(z) > -2 && hits(house.road.solids(x, z, []), x, z);
      },
      setDim(v) { dim = v; },                            // 0 = normal room, 1 = darkened for the reveal
      // on: 0 to 1, how far the alarm has taken over. flash: 0 to 1, how bright the red is right now.
      setAlarm(on, flash) {
        if (!on && !alarm) return;
        alarm = on; alarmed.forEach(([c, normal]) => c.copy(normal).lerp(RED, on)); this.flash = flash;
      },
      away: ROAD.away,
      // out: you are outdoors. slow: this device needs it simple, so it gets to see less far
      update(t, dt, eye, out, slow) {
        const far = eye && out ? ROAD.away(eye.z) : 0, sees = slow ? 46 : 70;
        house.road.update(t, eye || scene.position, !!out, sees, victim.broken); scene.fog.near = far > 0.01 ? 14 / far : 1e4; scene.fog.far = far > 0.01 ? sees / far : 2e4;
        yard.update(t, dt, eye, house.car, slow ? 0 : far);
        // The house is out of sight by now, so it is neither drawn nor moved
        const gone = !!eye && !!out && ROAD.past(eye.z) > 80; if (gone !== !!hidden) { if (gone) { hidden = []; hide(scene); } else { for (const o of hidden) o.visible = true; hidden = null; } }
        if (gone) { house.car.update(dt); lamps(eye.x, eye.z, eye.y, 1, dt, far); return; }
        house.update(t, dt, eye); fire(t, dt); pc(t); cat.update(t, dt); if (elf) elf.update(t); chair.update(dt); moving.forEach(play => play(t));
        const k = 1 - dim * 0.72;
        hemi.intensity = 0.95 * k; key.intensity = 0.9 * k; lamp.intensity = 7 * k; treeLight.intensity = 5.5 * k; moon.intensity = 1.25 * k;
        const ex = eye ? eye.x : 0; lamps(ex, eye ? eye.z : 0, eye ? eye.y : 0, k, dt, far);
        if (alarm) {
          const f = this.flash;
          hemi.intensity *= 1 + alarm * (f * 2.6 - 0.65); key.intensity *= 1 - alarm * 0.8; lamp.intensity *= 1 + alarm * (f * 2 - 0.7); treeLight.intensity *= 1 + alarm * (f - 0.7);
        }
        if (elf) { const spell = elf.root.children[1]; whirl += alarm * dt * 5; spell.scale.setScalar(1 + alarm * 1.1); if (!calm) spell.rotation.z += whirl; }
        fireLight.intensity = (8 + Math.sin(t * 11) * 0.9 + Math.sin(t * 17.3) * 0.6) * k;
        tr.bulbs.forEach((m, i) => { m.opacity = 0.55 + 0.45 * Math.sin(t * 1.7 + i * 1.57); });
      },
      glowTex, canvasTex, mat, bake,
    };
  };
})();
