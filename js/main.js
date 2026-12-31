/* Walking, picking up the present, unwrapping, and the gacha reel. */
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
    const present = buildPresent(room, { pos: HOME, yaw: Math.atan2(TOCAM.x, TOCAM.z) + 0.3 });
    present.baseYaw = Math.atan2(TOCAM.x, TOCAM.z);

    let state = "room";
    const setState = s => { state = s; document.body.dataset.state = s; };
    let hintTimer;
    function hint(text, secs) {
      clearTimeout(hintTimer); $("hint").textContent = text; $("hint").classList.toggle("gone", !text);
      if (secs) hintTimer = setTimeout(() => $("hint").classList.add("gone"), secs * 1000);
    }

    // ---------- walking ----------
    // Start beside the glass door, facing the tree. Upright phones turn a little further so the tree is in view.
    const me = { x: -4.48, z: 0.51, yaw: innerWidth < innerHeight ? -1.27 : -1.133, pitch: -0.109, bob: 0 };
    const keys = new Set();
    let path = [], faceAtEnd = false, stepDist = 0;
    const free = (x, z) => !room.blocked(x, z);
    const clear = (a, b) => {
      const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.08);
      for (let i = 1; i <= n; i++) if (!free(a.x + (b.x - a.x) * i / n, a.z + (b.z - a.z) * i / n)) return false;
      return true;
    };
    // Breadth-first search on a coarse grid, then straighten the result.
    const C = 0.2, NX = 50, NZ = 40;
    const cell = p => [Math.floor((p.x + 5) / C), Math.floor((p.z + 4) / C)];
    const spot = (i, j) => ({ x: (i + 0.5) * C - 5, z: (j + 0.5) * C - 4 });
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
    const near = () => Math.hypot(me.x - HOME.x, me.z - HOME.z) < 2.0;
    const down = (...k) => k.some(x => keys.has(x)) ? 1 : 0;

    function walk(dt) {
      const f = down("KeyW", "ArrowUp") - down("KeyS", "ArrowDown"), s = down("KeyD") - down("KeyA");
      const turn = down("ArrowLeft", "KeyQ") - down("ArrowRight");
      me.yaw += turn * 1.9 * dt;
      let dx = 0, dz = 0;
      if (f || s) {
        path = []; faceAtEnd = false;
        const l = Math.hypot(f, s), sp = 2.5 * dt / l, sn = Math.sin(me.yaw), cs = Math.cos(me.yaw);
        dx = (-sn * f + cs * s) * sp; dz = (-cs * f - sn * s) * sp;
      } else if (path.length) {
        const p = path[0], d = Math.hypot(p.x - me.x, p.z - me.z), sp = Math.min(d, 2.5 * dt);
        if (d < 0.03) path.shift(); else { dx = (p.x - me.x) / d * sp; dz = (p.z - me.z) / d * sp; }
      }
      if (faceAtEnd) {
        turnTo(Math.atan2(-(HOME.x - me.x), -(HOME.z - me.z)), Math.min(1, dt * 3.5));
        me.pitch += ((path.length ? -0.12 : -0.38) - me.pitch) * Math.min(1, dt * 3);
        if (!path.length && Math.abs(me.pitch + 0.38) < 0.01) faceAtEnd = false;
      }
      const ox = me.x, oz = me.z;
      if (free(me.x + dx, me.z)) me.x += dx;
      if (free(me.x, me.z + dz)) me.z += dz;
      const moved = Math.hypot(me.x - ox, me.z - oz);
      me.bob += moved; stepDist += moved;
      if (stepDist > 0.85) { stepDist = 0; Sound.play("step"); }
      const isNear = near();
      present.highlight(isNear ? 1 : 0.55);
      if ($("action").hidden === isNear) {
        $("action").hidden = !isNear;
        if (isNear) hint("", 0);
      }
      camera.position.set(me.x, 1.55 + (calm ? 0 : Math.sin(me.bob * 7.4) * 0.018), me.z);
      camera.rotation.set(me.pitch, me.yaw, 0);
    }

    // ---------- pointer: drag to look or turn the present, tap to act ----------
    const ray = new T.Raycaster(), ndc = new T.Vector2();
    const cast = (e, objs) => {
      ndc.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2);
      ray.setFromCamera(ndc, camera); return ray.intersectObjects(objs, true);
    };
    const inside = (o, group) => { for (; o; o = o.parent) if (o === group) return true; return false; };
    let drag = null;
    canvas.addEventListener("pointerdown", e => {
      Sound.start(); if (drag) return;
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, far: 0 };
      try { canvas.setPointerCapture(e.pointerId); } catch {}
    });
    canvas.addEventListener("pointermove", e => {
      if (!drag) {
        if (e.pointerType === "mouse" && state === "room") canvas.classList.toggle("point", !!cast(e, [present.root]).length);
        return;
      }
      if (e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      drag.x = e.clientX; drag.y = e.clientY; drag.far += Math.hypot(dx, dy);
      if (drag.far < 7) return;
      if (state === "room") {
        faceAtEnd = false; me.yaw += dx * 0.0042; me.pitch = Math.max(-1.1, Math.min(0.9, me.pitch + dy * 0.0036));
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
        const hits = cast(e, scene.children).filter(h => !h.object.isSprite && !h.object.isPoints);
        if (!hits.length) return;
        const onPresent = cast(e, [present.root]).some(h => !h.object.isSprite && h.distance < hits[0].distance + 0.6);
        const p = hits[0].point, onTree = Math.hypot(p.x - room.TREE.x, p.z - room.TREE.z) < 1.5;
        if (onPresent && near()) return pickUp();
        faceAtEnd = onPresent || onTree;
        path = route(faceAtEnd ? STAND : p);
      } else if (state === "unwrap") {
        const h = cast(e, present.sheets.filter(s => s.visible))[0];
        advance(h && h.object.userData.face, h && h.point);
      }
    }
    addEventListener("keydown", e => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      Sound.start();
      if (e.code === "KeyM" && !e.repeat) return mute();
      const go = ["KeyE", "Space", "Enter"].includes(e.code);
      if (go && document.activeElement?.tagName === "BUTTON" && e.code !== "KeyE") return;
      if (go) { e.preventDefault(); if (e.repeat) return; if (state === "room" && near()) pickUp(); else if (state === "unwrap") advance(); return; }
      if (e.code.startsWith("Arrow")) e.preventDefault();
      keys.add(e.code);
    });
    addEventListener("keyup", e => keys.delete(e.code));
    addEventListener("blur", () => keys.clear());
    $("action").addEventListener("click", () => { Sound.start(); if (state === "room") pickUp(); });
    const mute = () => $("mute").setAttribute("aria-pressed", Sound.toggle());
    $("mute").addEventListener("click", () => { Sound.start(); mute(); });

    // ---------- close-up ----------
    const from = { pos: new T.Vector3(), quat: new T.Quaternion(), box: new T.Vector3() };
    const to = { pos: new T.Vector3(), quat: new T.Quaternion() }, look = new T.Matrix4(), aim = new T.Vector3();
    let close = 0, lift = 0, busy = 0;
    const ease = k => k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2;

    function pickUp() {
      setState("pickup"); $("action").hidden = true; hint("", 0); canvas.classList.remove("point"); canvas.focus();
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

    // ---------- the reel ----------
    let reel, winner, reelStart, shown;
    const tier = i => TIER[cfg.gifts[i].rarity] || TIER[3];
    function show(i, gap) {
      pics.forEach((im, n) => im.classList.toggle("show", n === i));
      $("reel").style.setProperty("--tier", tier(i));
      if (gap > 0.16 && !calm) pics[i].animate([{ transform: "translateY(-16%)" }, { transform: "none" }], { duration: Math.min(260, gap * 500), easing: "cubic-bezier(.2,1.4,.5,1)" });
    }
    function startReel() {
      winner = GameLogic.pick(cfg);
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
      setState("result"); document.body.dataset.gift = winner + 1;
      $("reel").classList.add("landed"); $("name").textContent = g.name || ""; pics[winner].alt = g.name || "The gift";
      const n = Math.max(0, Math.min(5, g.rarity | 0));
      $("stars").innerHTML = Array.from({ length: n }, (_, i) => `<svg viewBox="0 0 24 24" style="animation-delay:${0.35 + i * 0.13}s"><path d="M12 1.8l3.1 6.6 7.1 1-5.200 5 1.300 7.200-6.300-3.500-6.300 3.500 1.300-7.200-5.200-5 7.100-1z"/></svg>`).join("");
      Sound.play("reveal"); for (let i = 0; i < n; i++) setTimeout(() => Sound.play("star"), 350 + i * 130);
      confetti();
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
    // Shadows are only redrawn while the present, or a piece of it, is moving.
    let shadowAt = Infinity, wasMoving = false;
    function shadows() {
      const r = present.root, p = r.position, at = p.x + p.y * 7 + p.z * 31 + r.rotation.y * 101, moving = present.moving;
      if (moving || wasMoving || Math.abs(at - shadowAt) > 0.002) { renderer.shadowMap.needsUpdate = true; shadowAt = at; }
      wasMoving = moving;
    }
    let last = performance.now();
    renderer.setAnimationLoop(now => {
      const dt = Math.min(0.1, Math.max(0, (now - last) / 1000)); last = now;
      const t = now / 1000; busy -= dt;
      if (state === "room") walk(dt); else closeUp(dt);
      if (state === "reel") spin();
      room.update(t, dt); present.update(t, dt); effects(dt);
      Sound.fire(state === "room" ? Math.max(0.12, 0.5 - Math.hypot(me.x + 0.6, me.z + 3.6) * 0.055) : 0.16);
      shadows(); adapt(dt);
      renderer.render(scene, camera);
    });
    setState("room");
    const touch = matchMedia("(pointer: coarse)").matches;
    hint(touch ? "Drag to look around. Tap to walk." : "Drag to look around. Walk with WASD or click where to go.", 9);
    canvas.focus();
  }
})();
