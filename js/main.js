/* Walking, going outside, falling off the map, sitting, using the computer, petting the cat, annoying the elf, bullying a snowman, picking up the present, unwrapping, and the gacha reel. */
(function () {
  const T = THREE, cfg = window.GAME_CONFIG, $ = id => document.getElementById(id);
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const TIER = { 3: "#58a6ff", 4: "#b77bff", 5: "#ffc83d" };

  function problem(list) {
    const h = document.createElement("h1"), ul = document.createElement("ul");
    h.textContent = "The game could not start";
    list.forEach(s => { const li = document.createElement("li"); li.textContent = s; ul.append(li); });
    $("problem").replaceChildren(h, ul); $("problem").hidden = false;
  }
  const bad = GameLogic.validate(cfg);
  if (bad.length) return problem(bad);

  // Load every gift picture up front so the reel never stutters.
  const pics = cfg.gifts.map(g => {
    const im = new Image(); im.alt = ""; im.src = g.image; $("pics").append(im); return im;
  });
  Promise.allSettled(pics.map(im => im.decode())).then(res => {
    const missing = res.map((r, i) => r.status === "rejected" && `Picture for gift ${i + 1} did not load: ${cfg.gifts[i].image}`).filter(Boolean);
    if (missing.length) return problem(missing);
    try { run(); } catch (e) { console.error(e); problem(["This browser could not start 3D graphics (WebGL)."]); }
  });

  function run() {
    const canvas = $("view");
    const renderer = new T.WebGLRenderer({ canvas, antialias: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
    const room = buildRoom(cfg), scene = room.scene;
    const camera = new T.PerspectiveCamera(65, 1, 0.05, 80); camera.rotation.order = "YXZ";

    const HOME = new T.Vector3(2.3, 0.03, -1.35), STAND = { x: 1.2, z: -0.35 };
    const STAGE = new T.Vector3(1.75, 0.03, -0.75), TOCAM = new T.Vector3(-0.62, 0, 0.785);
    const AFTER = { x: 0.85, z: 0.36 };                  // where you stand after the draw
    // How many draws this browser has finished.
    const pulls = () => { try { return Math.max(0, parseInt(localStorage.getItem("pulls"), 10) || 0); } catch { return 0; } };
    const pity = GameLogic.pity(cfg, pulls());           // for this visit's draw, and printed on the lid
    const present = buildPresent(room, { pity, pos: HOME, yaw: Math.atan2(TOCAM.x, TOCAM.z) + 0.3 });
    present.baseYaw = Math.atan2(TOCAM.x, TOCAM.z);

    let state = "room", drawn = false;                    // drawn: the present has been opened
    const setState = s => { state = s; document.body.dataset.state = s; if (s !== "room") $("action").classList.remove("danger"); };
    let hintTimer;
    function hint(text, secs) {
      clearTimeout(hintTimer); $("hint").textContent = text; $("hint").classList.toggle("gone", !text);
      if (secs) hintTimer = setTimeout(() => $("hint").classList.add("gone"), secs * 1000);
    }

    // ---------- walking ----------
    // Start beside the glass door, facing the tree. Upright phones turn a little further so the tree is in view.
    const START = { x: -4.48, z: 0.51, yaw: innerWidth < innerHeight ? -1.27 : -1.133, pitch: -0.109 };
    const me = { ...START, bob: 0, y: 0, vy: 0, g: 0 };     // g: height of the ground, y: how far above it
    const keys = new Set();
    let path = [], facing = null, stepDist = 0;          // facing: what to turn to while walking, { x, z, pitch }
    // The present is solid too, wherever it stands. If you are somehow inside it, you can still walk out. Upstairs it is under the floor, so not in the way.
    const toPresent = (x, z) => Math.hypot(x - present.root.position.x, z - present.root.position.z);
    const upstairs = () => room.upstairs(me.x, me.z, me.g), free = (x, z, loose, up = upstairs()) => !room.blocked(x, z, loose, up) && (up || !room.car.blocks(x, z, me) && (toPresent(x, z) > 0.72 || toPresent(x, z) > toPresent(me.x, me.z)));
    const clear = (a, b, up) => {
      const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.08);
      for (let i = 1; i <= n; i++) if (!free(a.x + (b.x - a.x) * i / n, a.z + (b.z - a.z) * i / n, false, up)) return false;
      return true;
    };
    // Breadth-first search on a coarse grid, then straighten the result. Two layers of cells: 0 is the ground,
    // 1 the stairs and the loft. They meet on the landing. Only the area around you and the target is looked at.
    const C = 0.2, X0 = -41, Z0 = -37, NX = 470, NZ = 400;
    const cell = p => [Math.floor((p.x - X0) / C), Math.floor((p.z - Z0) / C)];
    const spot = (i, j) => ({ x: (i + 0.5) * C + X0, z: (j + 0.5) * C + Z0 });
    function route(to) {
      const [mi, mj] = cell(me), [ti, tj] = cell(to), PAD = 70, beyond = mi < 0 || mj < 0 || mi >= NX || mj >= NZ, fit = (v, n) => beyond ? v : Math.max(0, Math.min(n - 1, v));   // beyond: out on the endless road
      const i0 = fit(Math.min(mi, ti) - PAD, NX), i1 = fit(Math.max(mi, ti) + PAD, NX), j0 = fit(Math.min(mj, tj) - PAD, NZ), j1 = fit(Math.max(mj, tj) + PAD, NZ), W = i1 - i0 + 1, SIZE = W * (j1 - j0 + 1);
      const known = new Int8Array(SIZE * 2), prev = new Int32Array(SIZE * 2).fill(-1), queue = new Int32Array(SIZE * 2), want = room.upstairs(to.x, to.z, to.y || 0) ? 1 : 0;
      const where = n => { const c = n % SIZE; return { ...spot(c % W + i0, ((c / W) | 0) + j0), up: n >= SIZE ? 1 : 0 }; };
      const ok = n => { if (!known[n]) { const p = where(n); known[n] = free(p.x, p.z, false, !!p.up) ? 1 : 2; } return known[n] === 1; };
      const start = (fit(mj, NZ) - j0) * W + fit(mi, NX) - i0 + (upstairs() ? SIZE : 0); let head = 0, tail = 0, goal = -1, best = Infinity;
      queue[tail++] = start; prev[start] = start;
      while (head < tail) {
        const n = queue[head++], up = n >= SIZE ? SIZE : 0, c = n - up, i = c % W, j = (c / W) | 0, p = spot(i + i0, j + j0), d = Math.hypot(p.x - to.x, p.z - to.z) + (!!up === !!want ? 0 : 6);
        if (d < best) { best = d; goal = n; if (d < C * 0.71) break; }
        if (room.landing(p.x, p.z)) { const m = up ? c : c + SIZE; if (prev[m] < 0 && ok(m)) { prev[m] = n; queue[tail++] = m; } }
        for (let k = 0; k < 8; k++) {
          const a = k < 2 ? 1 - k * 2 : k < 4 ? 0 : k < 6 ? 1 : -1, b = k < 2 ? 0 : k < 4 ? 5 - k * 2 : k % 2 ? -1 : 1, x = i + a, y = j + b, m = y * W + x + up;
          if (x < 0 || y < 0 || x >= W || y > j1 - j0 || prev[m] >= 0 || !ok(m)) continue;
          if (a && b && (!ok(j * W + x + up) || !ok(y * W + i + up))) continue;
          prev[m] = n; queue[tail++] = m;
        }
      }
      const pts = []; for (let n = goal; n !== start; n = prev[n]) pts.unshift(where(n));
      if (best < C && free(to.x, to.z, false, !!want)) pts.push({ x: to.x, z: to.z, up: want });
      const out = []; let at = { x: me.x, z: me.z, up: upstairs() ? 1 : 0 };
      while (pts.length) {                               // straighten, but never across the change of level
        let k = pts.findIndex(p => p.up !== at.up) - 1; if (k < -1) k = pts.length - 1; k = Math.max(0, k);
        while (k > 0 && !clear(at, pts[k], !!at.up)) k = k > 24 ? k - 6 : k - 1;
        at = pts[k]; out.push(at); pts.splice(0, k + 1);
      }
      return out;
    }
    const ROAD = window.ROAD_PLAN;
    const turnTo = (yaw, k) => { let d = (yaw - me.yaw) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; me.yaw += d * k; };
    const cat = room.cat, chair = room.chair, door = room.door, front = room.front, rear = room.back, victim = room.victim;
    const outdoors = () => !room.inHouse(me.x, me.z) && !room.inGarage(me.x, me.z);
    // Things you can use: how close you must be, how to look at them, and where to stand after clicking one from afar.
    const PRESENT = { x: HOME.x, z: HOME.z, range: 2, pitch: -0.38, stand: STAND, label: "Pick up the present", use: () => pickUp() };
    const CAT = { x: cat.spot.x, z: cat.spot.z, range: 1.69, pitch: -0.52, stand: { x: 3.95, z: 2.74 }, label: "Pet the cat", use: () => petCat() };
    const CHAIR = { x: chair.spot.x, z: chair.spot.z, range: 1.2, pitch: -0.5, stand: { x: 2.66, z: 1.95 }, label: "Sit down", use: () => sitDown() };
    const DOOR = {
      door, inWay: () => me.x < -4.6 && me.x > -6.3,
      x: door.spot.x, z: door.spot.z, range: 1.75, pitch: -0.1, get stand() { return { x: outdoors() ? -6.6 : -4.1, z: door.spot.z }; },
      get label() { return door.open ? "Close the doors" : "Open the doors"; }, use: () => { door.toggle(); Sound.play("door"); },
    };
    const PIANO = { x: 5.31, z: 7.02, range: 1.25, pitch: -0.45, stand: { x: 5.31, z: 7.62 }, label: "Play the piano", use: () => playPiano() };
    const atPiano = p => p.x > 4.56 && p.x < 6.06 && p.z > 6.2 && p.z < 7.3 && p.y < 1.3;
    const SNOWMAN = {
      x: victim.spot.x, z: victim.spot.z, range: 1.5, pitch: -0.8, stand: { x: -6.55, z: -0.3 }, label: "Bully", ready: () => !victim.broken,
      use: () => { canvas.focus(); victim.bully(); Sound.play("topple"); path = []; facing = SNOWMAN; },
    };
    // Every single door works the same way. `axis` is the way its wall runs.
    const single = (d, name, axis = "z", range = 1.6) => {
      const across = axis === "z" ? "x" : "z", step = range - 0.3;
      return {
        x: d.spot.x, z: d.spot.z, range, pitch: -0.1, door: d, get stand() { const p = { x: d.spot.x, z: d.spot.z }; p[across] += Math.sign(me[across] - d.spot[across]) * step; if (d.up) p.y = d.spot.y; return p; },
        get label() { return `${d.open ? "Close" : "Open"} the ${name}`; }, use: () => { d.toggle(); Sound.play("door"); },
        inWay: () => Math.abs(me[across] - d.spot[across]) < 0.6 && Math.abs(me[axis] - d.spot[axis]) < 0.5,
      };
    };
    const DOORS = [single(front, "front door"), single(rear, "back door"), ...[...Object.values(room.inner), room.attic].map(d => single(d, d.name, d.axis, d.range || 1.35))];
    // The car: its door, and once that is open, the driver's seat.
    const auto = room.car, CARDOOR = {
      door: auto, inWay: () => false, get x() { return auto.spot.x; }, get z() { return auto.spot.z; }, range: 1.45, pitch: -0.5, get stand() { return auto.stand; },
      get label() { return `${auto.open ? "Close" : "Open"} the car door`; },
      use: () => { auto.toggle(); Sound.play("door"); if (auto.open && auto.hit(me.x, me.z)) { facing = DRIVER; path = route(auto.stand); } },   // step out of its way
    };
    const DRIVER = { get x() { return auto.seat.x; }, get z() { return auto.seat.z; }, range: 1.7, pitch: -0.5, get stand() { return auto.stand; }, label: "Get in", ready: () => auto.ready(me.x, me.z), use: () => getIn() };
    DOORS.push(CARDOOR);
    // The big door does not close on the car, or on you
    const big = room.inner.overhead; big.guard = () => {
      const c = auto.body.getWorldPosition(new T.Vector3()), on = Math.abs(c.x - 13.6) < 2.5 && c.z > 8 && c.z < 16 || Math.abs(me.x - 13.6) < 0.5 && Math.abs(me.z - 12) < 2.4;
      if (on) hint("Something is in the way of the door.", 2.5); return on;
    };
    // No button for this one. Clicking the sign when close to it is the way off the map without a keyboard.
    const SIGN = {
      x: room.sign.spot.x, z: room.sign.spot.z, range: 2.6, pitch: -0.2, stand: { x: -5.9, z: 17.4 },
      use: () => { const o = room.LAND.HOLE; me.vy = 3.4; me.y = 0.001; Sound.play("jump"); fall(((o.x0 + o.x1) / 2 - me.x) / 0.7, ((o.z0 + o.z1) / 2 - me.z) / 0.7); },
    };
    // The little elf mage on the shelf. The first poke needs you right in front of her. While she is angry the second one reaches much further.
    const ELF = {
      x: 4.78, z: 1.1, pitch: 0.36, stand: { x: 4.1, z: 1.1 }, use: () => annoy(),
      get range() { return anger > 0 ? 3.5 : 1.1; }, get label() { return anger > 0 ? "Poke again" : "Poke"; }, get danger() { return anger > 0; },
    };
    const yawTo = p => Math.atan2(-(p.x - me.x), -(p.z - me.z));
    const reach = o => (o !== PRESENT || !drawn) && (!o.ready || o.ready()) && !(o.door?.open && o.inWay()) && !!o.door?.up === (upstairs() && me.g > 1.3) && Math.hypot(me.x - o.x, me.z - o.z) < o.range;
    const facingIt = o => Math.cos(yawTo(o) - me.yaw);
    // What can be used from here, or undefined. Between two things, it is the one you are looking at.
    // Nothing while the snowman is falling, so a second press does not shut the doors.
    const near = () => victim.falling ? undefined : [PRESENT, CAT, CHAIR, PIANO, DRIVER, DOOR, SNOWMAN, ...DOORS, ...(room.elf ? [ELF] : [])].filter(reach).sort((a, b) => facingIt(b) - facingIt(a))[0];
    const view = (pos, quat) => {                        // where the camera is when standing at `me`
      pos.set(me.x, 1.55 + me.g + me.y + (calm ? 0 : Math.sin(me.bob * 7.4) * 0.018), me.z); quat.setFromEuler(new T.Euler(me.pitch, me.yaw, 0, "YXZ"));
    };
    function jump() {
      if (state !== "room" || me.y > 0) return;
      me.vy = 3.1; me.y = 0.001; Sound.play("jump");
    }
    const down = (...k) => k.some(x => keys.has(x)) ? 1 : 0;

    function walk(dt) {
      const f = down("KeyW", "ArrowUp") - down("KeyS", "ArrowDown"), s = down("KeyD") - down("KeyA");
      const turn = down("ArrowLeft", "KeyQ") - down("ArrowRight");
      me.yaw += turn * 1.9 * dt;
      let dx = 0, dz = 0;
      if (f || s) {
        path = []; facing = null;
        const l = Math.hypot(f, s), sp = 2.5 * dt / l, sn = Math.sin(me.yaw), cs = Math.cos(me.yaw);
        dx = (-sn * f + cs * s) * sp; dz = (-cs * f - sn * s) * sp;
      } else if (path.length) {
        const p = path[0], d = Math.hypot(p.x - me.x, p.z - me.z), sp = Math.min(d, 2.5 * dt);
        if (d < 0.03) path.shift(); else { dx = (p.x - me.x) / d * sp; dz = (p.z - me.z) / d * sp; }
      }
      if (facing) {
        turnTo(yawTo(facing), Math.min(1, dt * 3.5));
        me.pitch += ((path.length ? -0.12 : facing.pitch) - me.pitch) * Math.min(1, dt * 3);
        if (!path.length && Math.abs(me.pitch - facing.pitch) < 0.01) facing = null;
      }
      if (me.y > 0) {
        me.y += me.vy * dt - 4.9 * dt * dt; me.vy -= 9.8 * dt;
        if (me.y <= 0 && !room.offMap(me.x, me.z)) { me.y = me.vy = 0; stepDist = 0; Sound.play("land"); }
      }
      const ox = me.x, oz = me.z;
      const loose = !path.length;
      if (free(me.x + dx, me.z, loose)) me.x += dx;
      if (free(me.x, me.z + dz, loose)) me.z += dz;
      if (me.y <= 0) {
        if (room.offMap(me.x, me.z)) return fall((me.x - ox) / dt || 0, (me.z - oz) / dt || 0);
        me.y = 0;
      }
      if (ROAD.past(drive.z) > 80 && room.inHouse(me.x, me.z)) { if (auto.open) auto.toggle(); parkCar(); }   // you came home without the car
      const moved = Math.hypot(me.x - ox, me.z - oz);
      me.g += (room.ground(me.x, me.z, me.g) - me.g) * Math.min(1, dt * 12);
      if (!me.y) { me.bob += moved; stepDist += moved; }
      if (stepDist > 0.85) { stepDist = 0; Sound.play(outdoors() && !room.wooden(me.x, me.z) ? "crunch" : "step"); }
      const what = near();
      present.highlight(drawn ? 0 : what === PRESENT ? 1 : 0.55);
      if (what && $("action").textContent !== what.label) $("action").textContent = what.label;
      $("action").classList.toggle("danger", !!what?.danger);
      if ($("action").hidden === !!what) {
        $("action").hidden = !what;
        if (what) hint("", 0);
      }
      view(camera.position, camera.quaternion);
    }

    function soar(dt) {
      const f = down("KeyW", "ArrowUp") - down("KeyS", "ArrowDown"), s = down("KeyD") - down("KeyA"), u = down("Space") - down("KeyC"), sp = (down("ShiftLeft", "ShiftRight") ? 14 : 5) * dt;
      me.yaw += (down("ArrowLeft", "KeyQ") - down("ArrowRight")) * 1.9 * dt;
      const sn = Math.sin(me.yaw), cs = Math.cos(me.yaw), cp = Math.cos(me.pitch), keep = (v, a, b) => Math.max(a, Math.min(b, v));
      me.z += (-cs * cp * f - sn * s) * sp; const far = room.away(me.z), mid = ROAD.at(me.z);   // out of town you can fly on along the road
      me.x = keep(me.x + (-sn * cp * f + cs * s) * sp, -42 + far * (mid - 2), 48 + far * (mid - 4)); me.g = keep(me.g + (Math.sin(me.pitch) * f + u) * sp, ROAD.past(me.z) > 0 ? room.ground(me.x, me.z) : -14, 28);
      view(camera.position, camera.quaternion);
    }
    function soarToggle() {
      if (state === "room") {
        setState("fly"); $("action").hidden = true; hint("", 0); canvas.classList.remove("point"); canvas.focus();
        path = []; facing = null; me.g += me.y; me.y = me.vy = 0; return;
      }
      const h = me.g; let best = null, far = Infinity;     // come down on the nearest spot you can stand on
      if (ROAD.past(me.z) > 0) for (let d = 0; d < 60 && !best; d += 0.4) for (let i = 0, n = d ? 24 : 1; i < n && !best; i++) { const x = me.x + Math.cos(i / n * 6.283) * d, z = me.z + Math.sin(i / n * 6.283) * d; if (free(x, z, false, false)) best = { x, z, up: false }; }
      if (!best)
      for (const up of room.upstairs(me.x, me.z, h) && h > 2 ? [true, false] : [false]) {
        if (free(me.x, me.z, false, up)) { best = { x: me.x, z: me.z, up }; break; }
        for (let j = 0; j < NZ; j += 2) for (let i = 0; i < NX; i += 2) { const p = spot(i, j), d = Math.hypot(p.x - me.x, p.z - me.z) + (up ? 0 : 0.5); if (d < far && free(p.x, p.z, false, up)) { far = d; best = { ...p, up }; } }
      }
      me.x = best.x; me.z = best.z; me.g = room.ground(me.x, me.z, best.up ? 3 : 0); me.y = Math.max(0, h - me.g); me.vy = 0; me.pitch = Math.max(-1.1, Math.min(0.9, me.pitch)); setState("room");
    }

    // ---------- pointer: drag to look or turn the present, tap to act ----------
    const ray = new T.Raycaster(), ndc = new T.Vector2();
    const cast = (e, objs) => {
      ndc.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2);
      ray.setFromCamera(ndc, camera); return ray.intersectObjects(objs, true);
    };
    const inside = (o, group) => { for (; o; o = o.parent) if (o === group) return true; return false; };
    const visible = o => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
    const onTower = p => Math.abs(p.x - cat.tower.position.x) < 0.42 && Math.abs(p.z - cat.tower.position.z) < 0.4 && p.y > 0.05 && p.y < 1.6;
    const solid = e => cast(e, scene.children).filter(h => !h.object.isSprite && !h.object.isPoints && visible(h.object));
    // The cat, chair, doors, sign or snowman under the pointer, if any.
    const itemAt = h => !h ? null : onTower(h.point) ? CAT : atPiano(h.point) ? PIANO : inside(h.object, chair.group) ? CHAIR : auto.holds(h.point) ? DRIVER : inside(h.object, door.group) ? DOOR : inside(h.object, room.sign.group) ? SIGN : !victim.broken && inside(h.object, victim.group) ? SNOWMAN : room.elf && inside(h.object, room.elf.root) ? ELF : DOORS.find(o => inside(h.object, o.door.group)) || null;
    let drag = null, hovered = 0;
    canvas.addEventListener("pointerdown", e => {
      Sound.start(); if (state === "piano") { try { canvas.setPointerCapture(e.pointerId); } catch {} return finger(e); } if (drag) return;
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, far: 0 };
      try { canvas.setPointerCapture(e.pointerId); } catch {}
    });
    canvas.addEventListener("pointermove", e => {
      if (state === "piano") { if (fingers.has(e.pointerId)) finger(e); return; }
      if (!drag) {
        if (e.pointerType === "mouse" && state === "room" && performance.now() - hovered > 70) hovered = performance.now(), canvas.classList.toggle("point", !drawn && !!cast(e, [present.root]).length || !!itemAt(solid(e)[0]));
        return;
      }
      if (e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      drag.x = e.clientX; drag.y = e.clientY; drag.far += Math.hypot(dx, dy);
      if (drag.far < 7) return;
      if (["room", "sit", "fall", "fly", "drive"].includes(state)) {
        looked = performance.now();
        facing = null; tilt = false; me.yaw += dx * 0.0042; me.pitch = state === "fly" ? Math.max(-1.5, Math.min(1.5, me.pitch + dy * 0.0036)) : Math.max(-1.1, Math.min(0.9, me.pitch + dy * 0.0036));
      } else if (state === "unwrap") present.turn(dx * 0.009);
    });
    const release = (e, tapped) => {
      if (fingers.has(e.pointerId)) { key(e.pointerId, null); fingers.delete(e.pointerId); }
      if (!drag || e.pointerId !== drag.id) return;
      const wasTap = tapped && drag.far < 7; drag = null;
      if (wasTap) tap(e);
    };
    canvas.addEventListener("pointerup", e => release(e, true));
    canvas.addEventListener("pointercancel", e => release(e, false));

    function tap(e) {
      if (state === "room") {
        const hits = solid(e);
        if (!hits.length || hits[0].distance > 25) return;     // nothing there, or the sky
        const onPresent = !drawn && cast(e, [present.root]).some(h => !h.object.isSprite && h.distance < hits[0].distance + 0.6);
        const p = hits[0].point, onTree = !drawn && Math.hypot(p.x - room.TREE.x, p.z - room.TREE.z) < 1.5;
        const item = onPresent ? PRESENT : itemAt(hits[0]);
        if (item && reach(item)) return item.use();
        facing = item || (onTree ? PRESENT : null);
        path = route(facing ? facing.stand : p);
      } else if (state === "drive") Sound.horn();
      else if (state === "computer") frame?.focus();
      else if (state === "unwrap") {
        const h = cast(e, present.sheets.filter(s => s.visible))[0];
        advance(h && h.object.userData.face, h && h.point);
      }
    }
    addEventListener("keydown", e => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      Sound.start();
      if (e.code === "KeyM" && !e.repeat) return mute();
      if (e.shiftKey && e.code === "KeyV" && !e.repeat && (state === "room" || state === "fly")) return soarToggle();
      if (state === "drive") {
        if (e.code === "Space" || e.code.startsWith("Arrow")) e.preventDefault(); if (e.repeat) return;
        if (e.code === "Space") Sound.horn(); else if (e.code === "KeyC") chase = !chase; else if (e.code === "KeyR" && !drive.falling) { drive.reset(); me.yaw = ahead(); me.pitch = -0.2; Sound.play("pickup"); } else if (e.code === "KeyE" || e.code === "Enter") { e.preventDefault(); leaveCar(); } else keys.add(e.code);
        return;
      }
      if (state === "piano") {
        const note = room.piano.noteOf(e.code), by = ["KeyX", "ArrowRight"].includes(e.code) - ["KeyZ", "ArrowLeft"].includes(e.code);
        if (e.code !== "Tab") e.preventDefault(); if (e.repeat) return;
        if (e.code === "Escape" || e.code === "Enter") leavePiano(); else if (e.code === "Space") Sound.piano?.pedal(true); else if (by) room.piano.octave(by); else if (note !== null) key(e.code, note);
        return;
      }
      if (state === "fly") { if (e.code === "Space" || e.code.startsWith("Arrow")) e.preventDefault(); keys.add(e.code); return; }
      const go = e.code === "KeyE" || e.code === "Enter";
      if (["Space", "Enter"].includes(e.code) && document.activeElement?.tagName === "BUTTON") return;   // the button handles it
      if (e.code === "Space") { e.preventDefault(); if (!e.repeat) jump(); return; }
      if (state === "computer") { if (e.code === "Escape" && !e.repeat) logOff(); return; }
      if (go) { e.preventDefault(); if (e.repeat) return; if (state === "room") near()?.use(); else if (state === "sit") standUp(); else if (state === "unwrap") advance(); else if (!$("leave").hidden) leave(); return; }
      if (e.code.startsWith("Arrow")) e.preventDefault();
      if (state === "sit" && !e.repeat && ["KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowDown"].includes(e.code)) standUp();
      keys.add(e.code);
    });
    addEventListener("keyup", e => { keys.delete(e.code); if (playing.has(e.code)) key(e.code, null); if (state === "piano" && e.code === "Space") Sound.piano?.pedal(false); });
    addEventListener("blur", () => { keys.clear(); hush(); });
    $("action").addEventListener("click", () => { Sound.start(); if (state === "room") near()?.use(); else if (state === "drive") { leaveCar(); canvas.focus(); } else if (state === "computer") logOff(); else if (state === "piano") leavePiano(); else standUp(); });
    for (const b of document.querySelectorAll("#pedals button")) {   // held down on a touch screen
      const key = b.dataset.key, up = () => keys.delete(key); b.addEventListener("pointerdown", e => { e.preventDefault(); Sound.start(); if (key === "KeyC") chase = !chase; else { keys.add(key); try { b.setPointerCapture(e.pointerId); } catch {} } }); for (const n of ["pointerup", "pointercancel", "lostpointercapture"]) b.addEventListener(n, up);
    }
    $("leave").addEventListener("click", () => leave());
    const mute = () => $("mute").setAttribute("aria-pressed", Sound.toggle());
    // After a mouse click the keyboard goes back to the game, so Space jumps instead of pressing the button again.
    $("mute").addEventListener("click", e => { Sound.start(); mute(); if (e.detail) canvas.focus(); });

    // ---------- close-up ----------
    const from = { pos: new T.Vector3(), quat: new T.Quaternion(), box: new T.Vector3() };
    const to = { pos: new T.Vector3(), quat: new T.Quaternion() }, look = new T.Matrix4(), aim = new T.Vector3();
    let close = 0, lift = 0, busy = 0;
    const ease = k => k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2;

    function stopWalking(next) {
      setState(next); $("action").hidden = true; hint("", 0); canvas.classList.remove("point"); canvas.focus();
      path = []; facing = null; me.y = me.vy = 0;
    }

    // ---------- petting the cat: lean in, three strokes, lean back ----------
    let leaning = false, tilt = false;                   // tilt: look up at the map while falling
    function petCat() {
      stopWalking("pet"); leaning = true;
      from.pos.copy(camera.position); from.quat.copy(camera.quaternion);
      const away = 0.62 + Math.max(0, 1 - camera.aspect) * 0.25;
      to.pos.copy(cat.spot).addScaledVector(cat.front, away); to.pos.y += 0.3;
      aim.copy(cat.spot); aim.y += 0.05;
      look.lookAt(to.pos, aim, camera.up); to.quat.setFromRotationMatrix(look);
      me.yaw = yawTo(CAT); me.pitch = CAT.pitch;         // you end up looking at the cat from where you stood
      cat.start(); setTimeout(() => Sound.play("chirp"), 700); setTimeout(() => Sound.play("purr"), 1250);
    }
    function petting() {
      if (!cat.petting) return setState("room");
      if (leaning && cat.time > cat.LENGTH / 2) { leaning = false; view(from.pos, from.quat); }
      const k = ease(Math.min(1, cat.time / 1.1, (cat.LENGTH - cat.time) / 1.1));
      camera.position.lerpVectors(from.pos, to.pos, k); camera.quaternion.slerpQuaternions(from.quat, to.quat, k);
    }

    // ---------- off the map: the ground just ends, you drop, and you are back in the living room ----------
    let driftX = 0, driftZ = 0, fallFrom = 0;
    function fall(vx, vz) {
      setState("fall"); $("action").hidden = true; hint("", 0); canvas.classList.remove("point"); canvas.focus();
      path = []; facing = null; driftX = vx; driftZ = vz; fallFrom = performance.now(); tilt = true; Sound.play("fall");
    }
    function falling(dt) {
      me.y += me.vy * dt - 4.9 * dt * dt; me.vy = Math.max(-16, me.vy - 9.8 * dt);
      me.x += driftX * dt; me.z += driftZ * dt;
      if (me.y < 0) { driftX *= 1 - Math.min(1, dt); driftZ *= 1 - Math.min(1, dt); }
      if (tilt) me.pitch += (0.8 - me.pitch) * Math.min(1, dt * 1.6);
      if (performance.now() - fallFrom > 2700) { Object.assign(me, START, { y: 1.1, vy: 0, g: 0 }); setState("room"); }
      view(camera.position, camera.quaternion);
    }

    // ---------- driving ----------
    const drive = window.buildDrive(room, calm), tip2 = new T.Quaternion(), level = new T.Quaternion(), UPWARD = new T.Vector3(0, 1, 0), behind = new T.Vector3();
    let chase = false, looked = 0, leavingCar = false, fellFor = 0, hinted = false, toldRoad = false;   // chase: seen from outside. looked: when you last looked around yourself
    const ahead = () => drive.heading - Math.PI / 2;
    function parkCar() { drive.reset(); auto.cable.visible = true; auto.show(0, "P", -1); auto.moves(false); }   // back on its charger
    function startCar() {
      setState("drive"); auto.driving = true; leavingCar = false; fellFor = 0; looked = 0; auto.wake(true); if (auto.cable.visible) { auto.cable.visible = false; Sound.play("loosen"); }
      if (auto.open) { auto.toggle(); Sound.play("door"); } if (!big.open) { big.toggle(); Sound.play("door"); }
      $("action").textContent = "Get out"; $("action").hidden = false;
      if (!hinted) { hinted = true; hint(matchMedia("(pointer: coarse)").matches ? "Hold the arrows to drive. Tap the screen to honk." : "WASD to drive, Shift for turbo. Space to honk. C for the outside view, R to return to the garage, E to get out.", 11); }
    }
    // Where you can get out: on the driver's side if there is room, else anywhere around the car
    const exits = () => [[-0.25, -1.62], [-1.1, -1.62], [0.2, 1.6], [-0.8, 1.6], [-2.95, 0], [2.95, 0]].map(([a, b]) => auto.beside(a, b)).find(p => free(p.x, p.z, false, false));
    function leaveCar() { if (state === "drive" && !drive.falling) { leavingCar = true; $("action").hidden = true; } }
    let wide = 0;                                        // the view opens up when you go very fast
    function widen(dt) { const want = calm || state !== "drive" ? 0 : Math.min(18, Math.max(0, Math.abs(drive.speed) - 23) * 0.85); if (wide === want) return; wide = Math.abs(want - wide) < 0.05 ? want : wide + (want - wide) * Math.min(1, dt * 5); lens(); }
    const lens = () => { camera.fov = (camera.aspect < 1 ? 74 : 62) + wide; camera.updateProjectionMatrix(); };
    const where = { x: 0, z: 0, h: 0 };                  // for the map in the car
    function driveCar(dt) {
      const gas = leavingCar ? 0 : down("KeyW", "ArrowUp") - down("KeyS", "ArrowDown"), turbo = gas > 0 && !!down("ShiftLeft", "ShiftRight"), turn = leavingCar ? 0 : down("KeyA", "ArrowLeft") - down("KeyD", "ArrowRight"), was = drive.heading, hit = drive.update(dt, gas, turn, leavingCar, turbo);
      where.x = drive.x; where.z = drive.z; where.h = drive.heading; if (!toldRoad && room.away(drive.z) > 0.3) { toldRoad = true; hint("This road never ends. R takes you back to the garage.", 7); }
      auto.speed = drive.speed; auto.moves(drive.pace > 0.05 || drive.falling); Sound.drive(drive.falling ? undefined : drive.speed, gas, drive.slip);
      if (hit?.fell) { Sound.holler(); $("action").hidden = true; hint("", 0); } else if (hit) Sound.crash(hit.kind, hit.force);
      auto.show(Math.round(Math.abs(drive.speed) * 2.23694), leavingCar ? "P" : gas < 0 && drive.speed < 0.3 || drive.speed < -0.2 ? "R" : drive.pace < 0.1 && !gas ? "P" : "D", drive.bumps, where);
      // The view turns with the car, and drifts back to the road when you leave it alone
      me.yaw += drive.heading - was; if (!drag && performance.now() - looked > 1300 && drive.pace > 0.8) { turnTo(ahead(), Math.min(1, dt * 2.6)); me.pitch += (-0.13 - me.pitch) * Math.min(1, dt * 2.6); }
      const eye = auto.eye; me.x = eye.x; me.z = eye.z; me.g = eye.y - 1.55; me.y = 0; to.quat.setFromEuler(new T.Euler(me.pitch, me.yaw, 0, "YXZ"));
      if (chase || drive.falling) {
        const indoors = room.inGarage(drive.x, drive.z), fits = (x, z) => room.inGarage(x, z) ? x > 7.6 && z > 9 && z < 15 : !room.solids(x, z).some(o => o.kind === "house" && x > o[0] - 0.3 && x < o[2] + 0.3 && z > o[1] - 0.3 && z < o[3] + 0.3);
        let d = 6.2; const sx = Math.sin(me.yaw), sz = Math.cos(me.yaw); while (d > 2.6 && !fits(drive.x + sx * d, drive.z + sz * d)) d -= 0.3;
        if (drive.falling) { fellFor += dt; camera.lookAt(drive.x, drive.y + 0.6, drive.z); }
        else {
          behind.set(drive.x + sx * d, 0, drive.z + sz * d); behind.y = indoors || room.inGarage(behind.x, behind.z) ? auto.home.y + 1.95 : Math.max(drive.y + 2.5, room.LAND.height(behind.x, behind.z) + 0.8);
          if (camera.position.distanceTo(behind) > 9) camera.position.copy(behind); else camera.position.lerp(behind, Math.min(1, dt * 9)); camera.lookAt(drive.x, drive.y + 1.15, drive.z);
        }
      } else { level.setFromAxisAngle(UPWARD, drive.heading); tip2.copy(auto.body.quaternion).multiply(level.invert()); camera.position.copy(eye); camera.quaternion.copy(to.quat); if (!calm) camera.quaternion.premultiply(tip2); }
      if (drive.falling && fellFor > 2.9) {              // back in the living room, and the car is back on its charger
        auto.driving = false; auto.speed = 0; auto.wake(false); parkCar(); seat = 0; driving = false; Object.assign(me, START, { y: 1.1, vy: 0, g: 0 }); setState("room"); return view(camera.position, camera.quaternion);
      }
      if (!leavingCar || drive.pace > 0.05) return;
      const out = exits(); leavingCar = false; if (!out) { $("action").hidden = false; return hint("There is no room to get out here.", 3); }
      drive.halt(); auto.moves(false); auto.driving = false; auto.speed = 0; Sound.drive(); Object.assign(me, out); me.g = room.ground(out.x, out.z, 0); me.yaw = ahead(); me.pitch = -0.2;
      const near1 = auto.beside(-0.25, -1.62); setState("stand"); auto.wake(false); if (!auto.open && Math.hypot(out.x - near1.x, out.z - near1.z) < 0.9) { auto.toggle(); Sound.play("door"); seatWait = true; } else seatWait = false;
    }
    let seatWait = false;                                // wait for the door before climbing out

    // ---------- the office chair and the car: step in, look around, step out. The chair swivels with you ----------
    let seat = 0, driving = false;                       // 0 = standing, 1 = seated. driving: in the car
    function sitDown() {
      driving = false;
      stopWalking("sit"); Sound.play("sit");
      from.quat.copy(camera.quaternion);
      me.yaw = Math.PI; me.pitch = -0.13;                // towards the monitors
    }
    // Into the car: duck through the door, sit down, and the door closes behind you
    const through = new T.CatmullRomCurve3([new T.Vector3(), auto.doorway, auto.eye]);
    function getIn() {
      driving = true; stopWalking("sit"); Sound.play("sit");
      from.pos.copy(camera.position); from.quat.copy(camera.quaternion); Object.assign(me, auto.stand);
      me.yaw = ahead() - 0.16; me.pitch = -0.24;         // over the wheel, towards the screen
    }
    function standUp() {
      if (state !== "sit" || seat < 1) return;
      setState("stand"); $("action").hidden = true; canvas.focus();
      chair.face(); Sound.play("sit");
    }
    function inCar(dt, up) {
      drive.idle(dt); if (!up || auto.passable || !seatWait) { if (up && seat === 1) Sound.play("sit"); seat = Math.max(0, Math.min(1, seat + (up ? -dt : dt) / 1.7)); }
      view(to.pos, to.quat); through.points[0].copy(up ? to.pos : from.pos); through.points[1].copy(auto.doorway); through.points[2].copy(auto.eye); through.getPoint(ease(seat), camera.position);
      if (up) camera.quaternion.copy(to.quat); else camera.quaternion.slerpQuaternions(from.quat, to.quat, ease(seat));
      if (!up && seat === 1) return startCar();
      if (up && seat === 0) setState("room");
    }
    function sitting(dt) {
      const up = state === "stand";
      me.yaw += (down("ArrowLeft", "KeyQ") - down("ArrowRight")) * 1.9 * dt;
      if (driving) return inCar(dt, up);
      seat = Math.max(0, Math.min(1, seat + (up ? -dt : dt) / 1.3));
      view(to.pos, to.quat);
      // Across first, then down, so the view passes over the backrest and not through it.
      const across = ease(Math.min(1, seat / 0.65)), lower = ease(Math.max(0, (seat - 0.45) / 0.55));
      camera.position.set(to.pos.x + (chair.spot.x - to.pos.x) * across, to.pos.y + (chair.spot.y - to.pos.y) * lower, to.pos.z + (chair.spot.z - to.pos.z) * across);
      if (up) camera.quaternion.copy(to.quat); else camera.quaternion.slerpQuaternions(from.quat, to.quat, ease(seat));
      if (!up) chair.face(me.yaw + Math.PI);
      if (!up && seat === 1 && cfg.computerPage) return logOn();
      if (!up && seat === 1 && $("action").hidden) { $("action").textContent = "Stand up"; $("action").hidden = false; }
      if (up && seat === 0) setState("room");
    }

    // ---------- the piano: the home row is the white keys, the row above it the black ones. Or click and tap them ----------
    const playing = new Map(), fingers = new Map();      // which key, finger or mouse holds which note
    let bench = 0, rising = false;                       // 0 = standing, 1 = seated
    function playPiano() {
      stopWalking("piano"); Sound.play("sit"); bench = 0; rising = false; Sound.piano?.open();
      from.pos.copy(camera.position); from.quat.copy(camera.quaternion);
    }
    function key(by, note) {
      const was = playing.get(by) ?? null; if (was === note) return;
      playing.delete(by); if (was !== null && ![...playing.values()].includes(was)) { room.piano.press(was, false); Sound.piano?.up(was); }
      if (note === null || rising || bench < 0.5) return;
      playing.set(by, note); room.piano.press(note, true); Sound.piano?.down(note);
    }
    function finger(e) { fingers.set(e.pointerId, true); key(e.pointerId, room.piano.noteAt(cast(e, room.piano.keys)[0])); }
    function hush() { for (const by of [...playing.keys()]) key(by, null); fingers.clear(); if (state === "piano") Sound.piano?.pedal(false); }
    function leavePiano() { if (rising) return; hush(); rising = true; room.piano.letters(false); Sound.piano?.close(); Sound.play("sit"); $("action").hidden = true; hint("", 0); canvas.focus(); }
    function atThePiano(dt) {
      const touch = matchMedia("(pointer: coarse)").matches, narrow = camera.aspect < 1.2;
      bench = Math.max(0, Math.min(1, bench + (rising ? -dt : dt) / 1.1)); room.piano.update(dt);
      to.pos.set(5.31 + (narrow ? room.piano.center() : 0), 1.27, 7.24); to.quat.setFromEuler(new T.Euler(-0.68, 0, 0)); const k = ease(bench);
      camera.position.lerpVectors(from.pos, to.pos, k); camera.quaternion.slerpQuaternions(from.quat, to.quat, k);
      if (bench === 1 && !rising && $("action").hidden) {
        $("action").textContent = "Stand up"; $("action").hidden = false; room.piano.letters(!touch);
        hint(touch ? "Tap the keys. Slide to run along them." : "The letters on the keys play them. Space is the pedal, Z and X change the octave. Enter to get up.", 12);
      }
      if (rising && bench === 0) setState("room");
    }

    // ---------- the computer: lean in, a web page sits exactly over the middle monitor, lean back and stand up ----------
    let frame = null, lean = 0, resting = false;         // resting: nothing moves, so the room is not drawn behind the page
    function logOn() {
      setState("computer"); lean = 0; resting = false;
      from.pos.copy(camera.position); from.quat.copy(camera.quaternion); atScreen();
      $("action").textContent = "Stand up"; $("action").hidden = false;
      const f = frame = document.createElement("iframe"); f.id = "computer"; f.title = "The computer";
      f.allow = "autoplay; clipboard-write; web-share"; f.src = cfg.computerPage;
      f.addEventListener("load", () => { f.dataset.loaded = ""; if (frame === f && lean === 1) f.focus(); });
      document.body.insertBefore(f, $("hint")); fit();
    }
    // Where the camera goes, and which part of the window the monitor then covers.
    function atScreen() {
      const s = room.screen, W = innerWidth, H = innerHeight, room4button = H - 96, small = W < 700 || H < 560;
      const px = Math.min(W * 0.96, room4button * 0.97 * s.w / s.h), h = px * s.h / s.w, top = Math.max(8, (room4button - h) / 2);
      const perPx = s.w / px, dist = H * perPx / 2 / Math.tan(camera.fov * Math.PI / 360);
      to.pos.set(s.center.x, s.center.y - (H / 2 - top - h / 2) * perPx, s.center.z - dist); to.quat.set(0, 1, 0, 0);
      return small ? [0, 0, W, H - 84] : [(W - px) / 2, top, px, h];   // small windows: the page takes all the space above the button
    }
    function fit() {
      const [x, y, w, h] = atScreen(); resting = false;
      Object.assign(frame.style, { left: x + "px", top: y + "px", width: w + "px", height: h + "px" });
    }
    function logOff() {
      if (!frame) return;
      frame.remove(); frame = null; resting = false; $("action").hidden = true; canvas.focus();
    }
    function atComputer(dt) {
      lean = Math.max(0, Math.min(1, lean + (frame ? dt : -dt) / 0.9));
      const k = ease(lean);
      camera.position.lerpVectors(from.pos, to.pos, k); camera.quaternion.slerpQuaternions(from.quat, to.quat, k);
      if (frame && lean === 1 && !resting) {
        resting = true; Sound.fire(0);
        if (!frame.classList.contains("on")) { frame.classList.add("on"); frame.focus(); }
      }
      if (!frame && lean === 0) { state = "sit"; standUp(); }
    }
    // Circlerest asks to be closed when Esc is pressed twice.
    addEventListener("message", e => { if (frame && e.source === frame.contentWindow && e.data === "circlerest:leave") logOff(); });

    // ---------- the elf: poke her once and she notices, poke her again before she calms down and that is that ----------
    const CALM = 6.5, died = document.createElement("div");
    let anger = 0, glare = 0, beat = 0, deadFor = 0;     // anger: seconds until she lets it go
    died.id = "died"; died.innerHTML = "<p>YOU DIED</p>"; $("hint").before(died);
    function annoy() {
      canvas.focus();                                    // so Space jumps, and does not press the button again
      if (anger > CALM - 0.4) return;                    // a double click is one poke
      if (anger > 0) return die();
      anger = CALM; beat = 0; path = []; facing = null; hint("She noticed you.", 0);
    }
    function die() {
      setState("dead"); $("action").hidden = true; hint("", 0); canvas.classList.remove("point"); canvas.focus();
      path = []; facing = null; anger = 0; deadFor = 0; me.y = me.vy = 0; Sound.play("died");
      view(from.pos, from.quat);
    }
    function dying(dt) {
      deadFor += dt;
      const k = calm ? 0 : Math.min(1, deadFor / 1.3) ** 2;   // over sideways, down to the floor
      camera.position.copy(from.pos); camera.position.y += (0.22 - from.pos.y) * k;
      camera.quaternion.copy(from.quat).multiply(tip.setFromAxisAngle(FORWARD, k * 1.35));
      if (deadFor < 5.4) return;                         // the screen has gone black by now
      Object.assign(me, START, { y: 0, vy: 0, g: 0 }); glare = 0; room.setAlarm(0, 0); view(camera.position, camera.quaternion);
      setState("room"); hint("Maybe leave her alone.", 4);
    }
    const tip = new T.Quaternion(), FORWARD = new T.Vector3(0, 0, 1);
    function mood(dt) {
      if (!anger && !glare) return;
      if (anger && state === "room") {
        if ((beat -= dt) <= 0) { beat += 1.1; Sound.play("alarm"); }
        if ((anger -= dt) <= 0) { anger = 0; hint("She let it go.", 3); }
      } else anger = 0;                                  // doing something else also calms her down
      const on = anger > 0 || state === "dead";
      glare = Math.max(0, Math.min(1, glare + (on ? dt / 0.35 : -dt / 1.2)));
      room.setAlarm(glare, calm ? 0.45 : (Math.max(0, beat) / 1.1) ** 1.5);   // one slow pulse a second, never a strobe
    }

    function pickUp() {
      stopWalking("pickup");
      from.pos.copy(camera.position); from.quat.copy(camera.quaternion); from.box.copy(present.root.position);
      present.highlight(0); present.hideArrow(); present.faceTo(present.baseYaw + 0.3); Sound.play("pickup"); close = 0;
    }
    function closeUp(dt) {
      close = Math.min(1, close + dt / 1.3);
      const showing = state === "reel" || state === "result";
      lift += ((showing ? 1 : 0) - lift) * Math.min(1, dt * 2.6);
      const k = ease(close), narrow = Math.max(0, 1 - camera.aspect), dist = 2.05 + narrow * 0.9 + lift * 0.55;
      to.pos.copy(STAGE).addScaledVector(TOCAM, dist); to.pos.y = 1.5 - lift * 0.1;
      aim.copy(STAGE); aim.y = 0.42 + lift * 0.62;
      look.lookAt(to.pos, aim, camera.up); to.quat.setFromRotationMatrix(look);
      camera.position.lerpVectors(from.pos, to.pos, k); camera.quaternion.slerpQuaternions(from.quat, to.quat, k);
      present.root.position.lerpVectors(from.box, STAGE, k); present.root.position.y += Math.sin(k * Math.PI) * 0.35;
      room.setDim(k * 0.3 + lift * 0.7);
      if (close === 1 && state === "pickup") { setState("unwrap"); stepHint(); }
    }
    const stepHint = () => hint({ ribbon: "Tap to pull the ribbon", paper: "Tap to tear the paper", lid: "Tap to lift the lid" }[present.phase] || "", 0);

    function advance(face, point) {
      if (busy > 0) return;
      const did = present.next(face, point);
      if (!did) return;
      busy = did === "crack" ? 0.6 : 0.32; Sound.play(did);
      if (navigator.vibrate) try { navigator.vibrate(12); } catch {}
      if (did === "open") { setState("opening"); hint("", 0); setTimeout(startReel, 1100); }
      else stepHint();
    }

    // ---------- back to exploring: the box stays open with the gift above it ----------
    function leave() {
      if (state !== "result") return;
      setState("leave"); $("leave").hidden = true; canvas.focus(); Sound.play("pickup");
      from.pos.copy(camera.position); from.quat.copy(camera.quaternion);
      me.x = AFTER.x; me.z = AFTER.z; me.yaw = yawTo(present.root.position); me.pitch = -0.4;
      view(to.pos, to.quat); drawn = true; close = 0; present.keepOpen();
    }
    function leaving(dt) {
      close = Math.min(1, close + dt / 1.3);
      const k = ease(close);
      camera.position.lerpVectors(from.pos, to.pos, k); camera.quaternion.slerpQuaternions(from.quat, to.quat, k);
      room.setDim(1 - k);
      if (close === 1) { $("reel").hidden = true; setState("room"); }
    }

    // ---------- the reel ----------
    let reel, winner, reelStart, shown;
    const tier = i => TIER[cfg.gifts[i].rarity] || TIER[3];
    function show(i, gap) {
      pics.forEach((im, n) => im.classList.toggle("show", n === i));
      $("reel").style.setProperty("--tier", tier(i));
      if (gap > 0.16 && !calm) pics[i].animate([{ transform: "translateY(-16%)" }, { transform: "none" }], { duration: Math.min(260, gap * 500), easing: "cubic-bezier(.2,1.4,.5,1)" });
    }
    function startReel() {
      winner = GameLogic.pick(cfg, Math.random, pity);
      reel = GameLogic.buildReel(cfg.gifts.length, winner, Math.max(3, cfg.reelSeconds || 8));
      shown = -1; $("reel").hidden = false; setState("reel"); reelStart = performance.now();
    }
    function spin() {
      const t = (performance.now() - reelStart) / 1000;
      let i = shown; while (i + 1 < reel.length && reel[i + 1].at <= t) i++;
      if (i === shown) { if (i === reel.length - 1 && t > reel[i].at + 0.55) land(); return; }
      shown = i;
      const gap = (reel[i + 1] ? reel[i + 1].at : reel[i].at + 1) - reel[i].at;
      show(reel[i].gift, gap); Sound.play(gap > 0.2 ? "slow" : "tick");
    }
    function land() {
      const g = cfg.gifts[winner];
      if (cfg.countPity !== false) try { localStorage.setItem("pulls", pulls() + 1); } catch {}
      setState("result"); document.body.dataset.gift = winner + 1;
      $("reel").classList.add("landed"); $("name").textContent = g.name || ""; pics[winner].alt = g.name || "The gift";
      const n = Math.max(0, Math.min(5, g.rarity | 0));
      $("stars").innerHTML = Array.from({ length: n }, (_, i) => `<svg viewBox="0 0 24 24" style="animation-delay:${0.35 + i * 0.13}s"><path d="M12 1.8l3.1 6.6 7.1 1-5.200 5 1.300 7.200-6.300-3.500-6.300 3.500 1.300-7.200-5.200-5 7.100-1z"/></svg>`).join("");
      Sound.play("reveal"); for (let i = 0; i < n; i++) setTimeout(() => Sound.play("star"), 350 + i * 130);
      confetti(); present.prepareGift(g, tier(winner));
      setTimeout(() => { $("leave").hidden = false; }, 1400);      // let the reveal play out first
    }

    // ---------- confetti and sparks on a flat canvas over the scene ----------
    const fx = $("fx"), g2 = fx.getContext("2d"); let bits = [], sparkWait = 0;
    function confetti() {
      const cols = [tier(winner), "#fff4dc", "#d6404f", "#4fb893", "#ffc83d"], cx = innerWidth / 2, cy = innerHeight * 0.36;
      for (let i = 0; i < (calm ? 40 : 170); i++) {
        const a = Math.random() * 6.283, v = 180 + Math.random() * 620;
        bits.push({ x: cx, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 220, g: 520, drag: 1.5, s: 5 + Math.random() * 7, r: a, vr: Math.random() * 12 - 6, life: 2.6 + Math.random() * 1.6, c: cols[i % 5] });
      }
    }
    function effects(dt) {
      if (state === "reel" || state === "result" || state === "opening") {
        if ((sparkWait -= dt) < 0) {
          sparkWait = 0.045;
          bits.push({ x: innerWidth / 2 + (Math.random() - 0.5) * innerHeight * 0.3, y: innerHeight * 0.74, vx: (Math.random() - 0.5) * 90, vy: -140 - Math.random() * 190, g: 0, drag: 0.3, s: 2 + Math.random() * 3, round: true, life: 1.6, c: "#ffe7a3" });
        }
      }
      if (!bits.length && !effects.dirty) return;
      g2.clearRect(0, 0, innerWidth, innerHeight); effects.dirty = bits.length > 0;
      bits = bits.filter(b => (b.life -= dt) > 0 && b.y < innerHeight + 30);
      for (const b of bits) {
        b.vx *= 1 - b.drag * dt; b.vy = b.vy * (1 - b.drag * dt) + b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt;
        g2.globalAlpha = Math.min(1, b.life * 1.5); g2.fillStyle = b.c;
        if (b.round) { g2.beginPath(); g2.arc(b.x, b.y, b.s, 0, 7); g2.fill(); }
        else { b.r += b.vr * dt; g2.save(); g2.translate(b.x, b.y); g2.rotate(b.r); g2.scale(1, Math.cos(b.r * 1.7)); g2.fillRect(-b.s / 2, -b.s / 3, b.s, b.s * 0.66); g2.restore(); }
      }
      g2.globalAlpha = 1;
    }

    // ---------- main loop ----------
    function resize() {
      renderer.setSize(innerWidth, innerHeight, false);
      camera.aspect = innerWidth / innerHeight; lens();
      if (frame) fit();
      const r = Math.min(devicePixelRatio || 1, 2); fx.width = innerWidth * r; fx.height = innerHeight * r; g2.setTransform(r, 0, 0, r, 0, 0);
    }
    addEventListener("resize", resize); resize();
    // The nicer light, see post.js. "auto" drops it on a device that cannot keep up.
    let post = cfg.graphics === "low" ? null : buildPost(renderer, scene, camera);
    // Slow device: first go without the nicer light, then draw at a lower resolution. If that does not help, go back and leave it alone.
    let frames = -60, spent = 0, slowBefore = 0, slowRuns = 0, settled = false, crawl = 0;
    function adapt(dt) {
      crawl = dt >= 0.1 ? crawl + 1 : 0;                 // one long frame is loading or a tab switch, many in a row is a very slow device
      if (post && crawl > 15 && cfg.graphics !== "high") { post.dispose(); post = null; frames = -30; spent = 0; return; }
      if (cfg.graphics === "high" || settled || dt >= 0.1 && crawl <= 15 || ++frames <= 0) return;                 // skip loading and tab switches
      spent += dt; if (frames < 45) return;
      const avg = spent / frames, ratio = renderer.getPixelRatio(); frames = -10; spent = 0;
      if (post) { if (avg <= 1 / 45) slowRuns = 0; else if (++slowRuns > 1) { post.dispose(); post = null; slowRuns = 0; frames = -30; } return; }
      if (slowBefore && avg > slowBefore * 0.92) { renderer.setPixelRatio(ratio / 0.8); settled = true; }
      else if (avg > 1 / 45 && ratio > 0.7 && ++slowRuns > 1) { slowBefore = avg; slowRuns = 0; renderer.setPixelRatio(ratio * 0.8); }   // slow twice in a row
      else { slowBefore = 0; if (avg <= 1 / 45) slowRuns = 0; }
    }
    // Shadows are only redrawn while the present, a piece of it, the cat or the chair is moving.
    let shadowAt = Infinity, wasMoving = false;
    function shadows() {
      const r = present.root, p = r.position, at = p.x + p.y * 7 + p.z * 31 + r.rotation.y * 101, moving = present.moving || cat.petting || chair.moving || door.moving || DOORS.some(o => o.door.moving);
      if (moving || wasMoving || Math.abs(at - shadowAt) > 0.002) { renderer.shadowMap.needsUpdate = true; shadowAt = at; }
      wasMoving = moving;
    }
    let last = performance.now();
    const loop = now => {
      const dt = Math.min(0.1, Math.max(0, (now - last) / 1000)); last = now;
      if (resting) return;                               // the page on the monitor gets the whole computer
      const t = now / 1000; busy -= dt;
      if (state === "room") walk(dt); else if (state === "fly") soar(dt); else if (state === "drive") driveCar(dt); else if (state === "fall") falling(dt); else if (state === "pet") petting(); else if (state === "sit" || state === "stand") sitting(dt); else if (state === "computer") atComputer(dt); else if (state === "piano") atThePiano(dt); else if (state === "dead") dying(dt); else if (state === "leave") leaving(dt); else closeUp(dt);
      if (state === "reel") spin();
      widen(dt); mood(dt); room.update(t, dt, camera.position, state === "drive" || outdoors(), !post); present.update(t, dt, camera.position); effects(dt);
      Sound.fire(["room", "fly", "pet", "sit", "stand", "fall", "dead", "drive", "piano"].includes(state) ? outdoors() ? door.open && state !== "fall" ? 0.07 : 0.02 : me.g > 2.9 && me.z < 6.6 ? Math.max(0.1, 0.55 - Math.hypot(me.x + 1.4, me.z + 1.6) * 0.07) : Math.max(0.12, 0.5 - Math.hypot(me.x + 0.6, me.z + 3.6) * 0.055) * (me.z > 6.1 ? 0.3 : me.z > 4 ? 0.5 : 1) : 0.16);
      shadows(); adapt(dt);
      if (post) post.render(); else renderer.render(scene, camera);
    };
    let begun = false;
    function begin() {
      if (begun) return; begun = true;
      last = performance.now(); renderer.setAnimationLoop(loop); setState("room");
      const touch = matchMedia("(pointer: coarse)").matches;
      hint(touch ? "Drag to look around. Tap to walk." : "Drag to look around. Walk with WASD or click where to go. Space to jump.", 9);
      canvas.focus();
    }
    // The graphics card gets all its programs ready at once while the page still says Loading. One by one, the first look around would stutter for seconds.
    renderer.debug.checkShaderErrors = false;            // asking for errors would make it wait for each one
    view(camera.position, camera.quaternion); renderer.setRenderTarget(post ? post.target : null);
    const ready = renderer.compileAsync(scene, camera); renderer.setRenderTarget(null);
    ready.then(begin, begin); setTimeout(begin, 10000);  // never wait for ever
  }
})();
