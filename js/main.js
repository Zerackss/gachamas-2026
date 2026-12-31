/* Walking, going outside, falling off the map, sitting, using the computer, petting the cat, annoying the elf, picking up the present, unwrapping, and the gacha reel. */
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
    const me = { ...START, bob: 0, y: 0, vy: 0 };
    const keys = new Set();
    let path = [], facing = null, stepDist = 0;          // facing: what to turn to while walking, { x, z, pitch }
    // The present is solid too, wherever it stands. If you are somehow inside it, you can still walk out.
    const toPresent = (x, z) => Math.hypot(x - present.root.position.x, z - present.root.position.z);
    const free = (x, z, loose) => !room.blocked(x, z, loose) && (toPresent(x, z) > 0.72 || toPresent(x, z) > toPresent(me.x, me.z));
    const clear = (a, b) => {
      const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.08);
      for (let i = 1; i <= n; i++) if (!free(a.x + (b.x - a.x) * i / n, a.z + (b.z - a.z) * i / n)) return false;
      return true;
    };
    // Breadth-first search on a coarse grid, then straighten the result.
    const C = 0.2, NX = 85, NZ = 158, X0 = -12, Z0 = -12.6;    // covers the room and the yard
    const cell = p => [Math.floor((p.x - X0) / C), Math.floor((p.z - Z0) / C)];
    const spot = (i, j) => ({ x: (i + 0.5) * C + X0, z: (j + 0.5) * C + Z0 });
    function route(to) {
      const ok = []; let goal = -1, best = Infinity;
      for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const p = spot(i, j); ok.push(free(p.x, p.z)); }
      const [si, sj] = cell(me), start = sj * NX + si, prev = new Map([[start, -1]]), queue = [start];
      for (let q = 0; q < queue.length; q++) {
        const n = queue[q], i = n % NX, j = (n / NX) | 0, p = spot(i, j), d = Math.hypot(p.x - to.x, p.z - to.z);
        if (d < best) { best = d; goal = n; }
        for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
          const x = i + a, y = j + b, m = y * NX + x;
          if (x < 0 || y < 0 || x >= NX || y >= NZ || !ok[m] || prev.has(m)) continue;
          if (a && b && (!ok[j * NX + x] || !ok[y * NX + i])) continue;
          prev.set(m, n); queue.push(m);
        }
      }
      const pts = [];
      for (let n = goal; n !== -1 && n !== start; n = prev.get(n)) pts.unshift(spot(n % NX, (n / NX) | 0));
      if (free(to.x, to.z) && best < C) pts.push({ x: to.x, z: to.z });
      const out = []; let at = { x: me.x, z: me.z };
      while (pts.length) {
        let k = pts.length - 1; while (k > 0 && !clear(at, pts[k])) k--;
        at = pts[k]; out.push(at); pts.splice(0, k + 1);
      }
      return out;
    }
    const turnTo = (yaw, k) => { let d = (yaw - me.yaw) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; me.yaw += d * k; };
    const cat = room.cat, chair = room.chair, door = room.door;
    const outdoors = () => me.x < -5.1;
    // Things you can use: how close you must be, how to look at them, and where to stand after clicking one from afar.
    const PRESENT = { x: HOME.x, z: HOME.z, range: 2, pitch: -0.38, stand: STAND, label: "Pick up the present", use: () => pickUp() };
    const CAT = { x: cat.spot.x, z: cat.spot.z, range: 1.69, pitch: -0.52, stand: { x: 3.95, z: 2.74 }, label: "Pet the cat", use: () => petCat() };
    const CHAIR = { x: chair.spot.x, z: chair.spot.z, range: 1.2, pitch: -0.5, stand: { x: 2.66, z: 1.95 }, label: "Sit down", use: () => sitDown() };
    const DOOR = {
      x: door.spot.x, z: door.spot.z, range: 1.75, pitch: -0.1, get stand() { return { x: outdoors() ? -6.6 : -4.1, z: door.spot.z }; },
      get label() { return door.open ? "Close the doors" : "Open the doors"; }, use: () => { door.toggle(); Sound.play("door"); },
    };
    // No button for this one. Clicking the sign when close to it is the way off the map without a keyboard.
    const SIGN = {
      x: room.sign.spot.x, z: room.sign.spot.z, range: 2.2, pitch: -0.2, stand: { x: -6.4, z: 4.9 },
      use: () => { me.vy = 3.4; me.y = 0.001; Sound.play("jump"); fall(Math.max(2.4, (room.LAND.x1 + 0.5 - me.x) / 0.6), 0); },
    };
    // The little elf mage on the shelf. The first poke needs you right in front of her. While she is angry the second one reaches much further.
    const ELF = {
      x: 4.78, z: 1.1, pitch: 0.36, stand: { x: 4.1, z: 1.1 }, use: () => annoy(),
      get range() { return anger > 0 ? 3.5 : 1.1; }, get label() { return anger > 0 ? "Poke again" : "Poke"; }, get danger() { return anger > 0; },
    };
    const yawTo = p => Math.atan2(-(p.x - me.x), -(p.z - me.z));
    const inDoorway = () => me.x < -4.6 && me.x > -6.3;
    const reach = o => (o !== PRESENT || !drawn) && (o !== DOOR || !door.open || !inDoorway()) && Math.hypot(me.x - o.x, me.z - o.z) < o.range;
    const facingIt = o => Math.cos(yawTo(o) - me.yaw);
    // What can be used from here, or undefined. Between two things, it is the one you are looking at.
    const near = () => [PRESENT, CAT, CHAIR, DOOR, ...(room.elf ? [ELF] : [])].filter(reach).sort((a, b) => facingIt(b) - facingIt(a))[0];
    const view = (pos, quat) => {                        // where the camera is when standing at `me`
      pos.set(me.x, 1.55 + me.y + (calm ? 0 : Math.sin(me.bob * 7.4) * 0.018), me.z); quat.setFromEuler(new T.Euler(me.pitch, me.yaw, 0, "YXZ"));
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
      const moved = Math.hypot(me.x - ox, me.z - oz);
      if (!me.y) { me.bob += moved; stepDist += moved; }
      if (stepDist > 0.85) { stepDist = 0; Sound.play(outdoors() ? "crunch" : "step"); }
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
    // The cat, chair, doors or sign under the pointer, if any.
    const itemAt = h => !h ? null : onTower(h.point) ? CAT : inside(h.object, chair.group) ? CHAIR : inside(h.object, door.group) ? DOOR : inside(h.object, room.sign.group) ? SIGN : room.elf && inside(h.object, room.elf.root) ? ELF : null;
    let drag = null;
    canvas.addEventListener("pointerdown", e => {
      Sound.start(); if (drag) return;
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, far: 0 };
      try { canvas.setPointerCapture(e.pointerId); } catch {}
    });
    canvas.addEventListener("pointermove", e => {
      if (!drag) {
        if (e.pointerType === "mouse" && state === "room") canvas.classList.toggle("point", !drawn && !!cast(e, [present.root]).length || !!itemAt(solid(e)[0]));
        return;
      }
      if (e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      drag.x = e.clientX; drag.y = e.clientY; drag.far += Math.hypot(dx, dy);
      if (drag.far < 7) return;
      if (["room", "sit", "fall"].includes(state)) {
        facing = null; tilt = false; me.yaw += dx * 0.0042; me.pitch = Math.max(-1.1, Math.min(0.9, me.pitch + dy * 0.0036));
      } else if (state === "unwrap") present.turn(dx * 0.009);
    });
    const release = (e, tapped) => {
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
      } else if (state === "computer") frame?.focus();
      else if (state === "unwrap") {
        const h = cast(e, present.sheets.filter(s => s.visible))[0];
        advance(h && h.object.userData.face, h && h.point);
      }
    }
    addEventListener("keydown", e => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      Sound.start();
      if (e.code === "KeyM" && !e.repeat) return mute();
      const go = e.code === "KeyE" || e.code === "Enter";
      if (["Space", "Enter"].includes(e.code) && document.activeElement?.tagName === "BUTTON") return;   // the button handles it
      if (e.code === "Space") { e.preventDefault(); if (!e.repeat) jump(); return; }
      if (state === "computer") { if (e.code === "Escape" && !e.repeat) logOff(); return; }
      if (go) { e.preventDefault(); if (e.repeat) return; if (state === "room") near()?.use(); else if (state === "sit") standUp(); else if (state === "unwrap") advance(); else if (!$("leave").hidden) leave(); return; }
      if (e.code.startsWith("Arrow")) e.preventDefault();
      if (state === "sit" && !e.repeat && ["KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowDown"].includes(e.code)) standUp();
      keys.add(e.code);
    });
    addEventListener("keyup", e => keys.delete(e.code));
    addEventListener("blur", () => keys.clear());
    $("action").addEventListener("click", () => { Sound.start(); if (state === "room") near()?.use(); else if (state === "computer") logOff(); else standUp(); });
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
      if (performance.now() - fallFrom > 2700) { Object.assign(me, START, { y: 1.1, vy: 0 }); setState("room"); }
      view(camera.position, camera.quaternion);
    }

    // ---------- the office chair: step in, look around while it swivels with you, step out ----------
    let seat = 0;                                        // 0 = standing, 1 = seated
    function sitDown() {
      stopWalking("sit"); Sound.play("sit");
      from.quat.copy(camera.quaternion);
      me.yaw = Math.PI; me.pitch = -0.13;                // towards the monitors
    }
    function standUp() {
      if (state !== "sit" || seat < 1) return;
      setState("stand"); $("action").hidden = true; canvas.focus(); chair.face(); Sound.play("sit");
    }
    function sitting(dt) {
      const up = state === "stand";
      me.yaw += (down("ArrowLeft", "KeyQ") - down("ArrowRight")) * 1.9 * dt;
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
      Object.assign(me, START, { y: 0, vy: 0 }); glare = 0; room.setAlarm(0, 0); view(camera.position, camera.quaternion);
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
      camera.aspect = innerWidth / innerHeight; camera.fov = camera.aspect < 1 ? 74 : 62; camera.updateProjectionMatrix();
      if (frame) fit();
      const r = Math.min(devicePixelRatio || 1, 2); fx.width = innerWidth * r; fx.height = innerHeight * r; g2.setTransform(r, 0, 0, r, 0, 0);
    }
    addEventListener("resize", resize); resize();
    // Slow device: draw at a lower resolution. If that does not help, go back and leave it alone.
    let frames = -60, spent = 0, slowBefore = 0, slowRuns = 0, settled = false;
    function adapt(dt) {
      if (settled || dt >= 0.1 || ++frames <= 0) return;                 // skip loading and tab switches
      spent += dt; if (frames < 45) return;
      const avg = spent / frames, ratio = renderer.getPixelRatio(); frames = -10; spent = 0;
      if (slowBefore && avg > slowBefore * 0.92) { renderer.setPixelRatio(ratio / 0.8); settled = true; }
      else if (avg > 1 / 45 && ratio > 0.7 && ++slowRuns > 1) { slowBefore = avg; slowRuns = 0; renderer.setPixelRatio(ratio * 0.8); }   // slow twice in a row
      else { slowBefore = 0; if (avg <= 1 / 45) slowRuns = 0; }
    }
    // Shadows are only redrawn while the present, a piece of it, the cat or the chair is moving.
    let shadowAt = Infinity, wasMoving = false;
    function shadows() {
      const r = present.root, p = r.position, at = p.x + p.y * 7 + p.z * 31 + r.rotation.y * 101, moving = present.moving || cat.petting || chair.moving;
      if (moving || wasMoving || Math.abs(at - shadowAt) > 0.002) { renderer.shadowMap.needsUpdate = true; shadowAt = at; }
      wasMoving = moving;
    }
    let last = performance.now();
    renderer.setAnimationLoop(now => {
      const dt = Math.min(0.1, Math.max(0, (now - last) / 1000)); last = now;
      if (resting) return;                               // the page on the monitor gets the whole computer
      const t = now / 1000; busy -= dt;
      if (state === "room") walk(dt); else if (state === "fall") falling(dt); else if (state === "pet") petting(); else if (state === "sit" || state === "stand") sitting(dt); else if (state === "computer") atComputer(dt); else if (state === "dead") dying(dt); else if (state === "leave") leaving(dt); else closeUp(dt);
      if (state === "reel") spin();
      mood(dt); room.update(t, dt); present.update(t, dt, camera.position); effects(dt);
      Sound.fire(["room", "pet", "sit", "stand", "fall", "dead"].includes(state) ? outdoors() ? door.open && state !== "fall" ? 0.07 : 0.02 : Math.max(0.12, 0.5 - Math.hypot(me.x + 0.6, me.z + 3.6) * 0.055) : 0.16);
      shadows(); adapt(dt);
      renderer.render(scene, camera);
    });
    setState("room");
    const touch = matchMedia("(pointer: coarse)").matches;
    hint(touch ? "Drag to look around. Tap to walk." : "Drag to look around. Walk with WASD or click where to go. Space to jump.", 9);
    canvas.focus();
  }
})();
