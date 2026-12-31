/* The big present: ribbon, tearable paper, box and lid. */
(function () {
  const T = THREE;
  const W = 0.8, H = 0.62, LID = 0.15, P = W / 2 + 0.03, PH = H + 0.02;
  const HALF = Math.PI / 2;
  const SIDES = ["front", "right", "back", "left"];

  window.buildPresent = function (room, home) {
    const { scene, mat, canvasTex, glowTex } = room;
    const root = new T.Group(); scene.add(root);
    root.position.copy(home.pos); root.rotation.y = home.yaw;
    const loose = [];                                    // torn paper, ribbon and lid in flight

    const mesh = (parent, geo, m, x = 0, y = 0, z = 0) => {
      const o = new T.Mesh(geo, m); o.position.set(x, y, z);
      o.castShadow = o.receiveShadow = true; parent.add(o); return o;
    };

    // ---- the box under the paper ----
    const boxMat = mat("#34306b"), goldMat = mat("#f0c050", { emissive: "#6b4a08" });
    const boxG = new T.Group(); root.add(boxG);
    const bh = H - LID;
    mesh(boxG, new T.BoxGeometry(W, bh, W), boxMat, 0, bh / 2, 0);
    for (const a of [0, 1, 2, 3]) {
      const s = new T.Group(); s.rotation.y = a * HALF; boxG.add(s);
      mesh(s, new T.BoxGeometry(0.035, bh, 0.035), goldMat, W / 2 - 0.01, bh / 2, W / 2 - 0.01);
      mesh(s, new T.BoxGeometry(W, 0.03, 0.02), goldMat, 0, 0.02, W / 2);
      const d = mesh(s, new T.OctahedronGeometry(0.1, 0), goldMat, 0, bh / 2, W / 2); d.scale.z = 0.25;
    }
    room.bake(boxG);
    const inside = mesh(boxG, new T.PlaneGeometry(W - 0.05, W - 0.05), new T.MeshBasicMaterial({ color: "#fff3c4" }), 0, bh + 0.004, 0);
    inside.rotation.x = -HALF; inside.visible = false; inside.castShadow = false;

    const lid = new T.Group(); root.add(lid); lid.position.y = bh;
    mesh(lid, new T.BoxGeometry(W + 0.04, LID - 0.01, W + 0.04), mat("#403b82"), 0, LID / 2, 0);
    mesh(lid, new T.BoxGeometry(W + 0.05, 0.03, W + 0.05), goldMat, 0, 0.02, 0);
    const gem = mesh(lid, new T.OctahedronGeometry(0.13, 0), goldMat, 0, LID, 0); gem.scale.y = 0.2;
    const note = mesh(lid, new T.PlaneGeometry(0.42, 0.084), new T.MeshBasicMaterial({ transparent: true, depthWrite: false, map: canvasTex(480, 96, (g, w, h) => {
      g.fillStyle = "#ffe9b0"; g.font = "700 62px ui-rounded, 'Segoe UI', system-ui, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(`Pity ${home.pity} :)`, w / 2, h / 2);
    }) }), 0, LID - 0.003, 0.26);                       // tiny print on the lid, seen once the paper is off
    note.rotation.x = -HALF; note.castShadow = false;

    // ---- wrapping paper: one sheet per face, split into pieces when torn ----
    const paperTex = canvasTex(512, 512, (g, w, h) => {
      g.fillStyle = "#c62f40"; g.fillRect(0, 0, w, h);
      g.fillStyle = "#d4485a"; for (let i = 0; i < 8; i += 2) g.fillRect(i * 64, 0, 64, h);
      g.strokeStyle = "#fff1da"; g.lineCap = "round";
      for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
        const r = (x + y) % 2 ? 22 : 34;
        g.save(); g.translate(x * 128 + 64, y * 128 + 64); g.lineWidth = 5;
        for (let i = 0; i < 6; i++) { g.rotate(Math.PI / 3); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, r); g.moveTo(-r * .24, r * .9); g.lineTo(0, r * .62); g.lineTo(r * .24, r * .9); g.stroke(); }
        g.restore();
      }
    });
    const paperMat = new T.MeshLambertMaterial({ map: paperTex });
    const backMat = new T.MeshLambertMaterial({ color: "#fff6ea", side: T.BackSide });
    const paper = {};
    const face = (name, h, setup) => {
      const g = new T.Group(); setup(g); root.add(g);
      const sheet = mesh(g, new T.PlaneGeometry(P * 2, h), paperMat); sheet.userData.face = name;
      paper[name] = { g, sheet, h, torn: false };
    };
    SIDES.forEach((n, i) => face(n, PH, g => { g.rotation.y = i * HALF; g.position.set(Math.sin(i * HALF) * P, PH / 2, Math.cos(i * HALF) * P); }));
    face("top", P * 2, g => { g.rotation.x = -HALF; g.position.y = PH; });

    // ---- ribbon and bow ----
    const rib = mat("#f2c75a", { emissive: "#4a3204" });
    const ribbon = new T.Group(); root.add(ribbon);
    const e = P + 0.006, rw = 0.1;
    for (const s of [-1, 1]) {
      mesh(ribbon, new T.BoxGeometry(rw, PH, 0.012), rib, 0, PH / 2, s * e);
      mesh(ribbon, new T.BoxGeometry(0.012, PH, rw), rib, s * e, PH / 2, 0);
      mesh(ribbon, new T.BoxGeometry(rw, 0.012, e), rib, 0, PH + 0.006, s * e / 2);
      mesh(ribbon, new T.BoxGeometry(e, 0.014, rw), rib, s * e / 2, PH + 0.007, 0);
    }
    const bow = new T.Group(); root.add(bow); bow.position.y = PH + 0.05;
    const loops = [], tails = [];
    const satin = mat("#f2c75a", { emissive: "#4a3204", side: T.DoubleSide, flatShading: false });
    // A strip of ribbon along `pts`. `wide(u)` is half its width, `notch` cuts a V into the far end.
    const strip = (pts, wide, notch = 0) => {
      const n = 26, c = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), pos = [], idx = [];
      for (let i = 0; i <= n; i++) for (const s of [-1, 0, 1]) { const p = c.getPoint(i / n); pos.push(p.x - (s || i < n ? 0 : notch), p.y, p.z + s * wide(i / n)); }
      for (let i = 0; i < n; i++) for (const k of [0, 1]) { const q = i * 3 + k; idx.push(q, q + 1, q + 3, q + 1, q + 4, q + 3); }
      const geo = new T.BufferGeometry(); geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals(); return geo;
    };
    const loop = strip([[0, 0, 0], [0.1, 0.085, 0], [0.2, 0.135, 0], [0.275, 0.1, 0], [0.265, 0.035, 0], [0.17, 0.005, 0], [0, 0, 0]], u => 0.022 + 0.042 * Math.sin(u * Math.PI) ** 0.7);
    const tail = strip([[0, 0, 0], [0.08, 0.012, 0], [0.17, -0.018, 0], [0.26, 0.012, 0], [0.34, -0.012, 0]], u => 0.02 + 0.026 * Math.min(1, u * 2.2), 0.045);
    for (const [turn, size, up] of [[0.12, 1, 0.012], [Math.PI - 0.12, 1, 0.012], [1.35, 0.72, 0.03], [Math.PI + 1.35, 0.72, 0.03]]) {
      const l = mesh(bow, loop, satin, 0, up, 0); l.rotation.y = turn; l.scale.setScalar(size); l.userData.size = size; loops.push(l);
    }
    for (const turn of [-0.62, Math.PI + 0.72]) { const t = mesh(bow, tail, satin, 0, -0.018, 0); t.rotation.y = turn; tails.push(t); }
    const knot = mesh(bow, new T.SphereGeometry(0.05, 12, 9), satin, 0, 0.026, 0); knot.scale.set(0.95, 0.8, 1.15);

    // ---- light that pours out of the box ----
    const beamTex = canvasTex(8, 128, (g, w, h) => {
      const l = g.createLinearGradient(0, 0, 0, h);
      l.addColorStop(0, "rgba(255,240,190,0)"); l.addColorStop(1, "rgba(255,236,170,.9)");
      g.fillStyle = l; g.fillRect(0, 0, w, h);
    });
    const beam = new T.Mesh(new T.CylinderGeometry(0.95, W * 0.5, 2.4, 24, 1, true),
      new T.MeshBasicMaterial({ map: beamTex, transparent: true, opacity: 0, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending }));
    beam.raycast = () => {};                             // light should not catch clicks
    beam.position.y = bh + 1.2; beam.visible = false; root.add(beam);
    const light = new T.PointLight("#ffdf95", 0, 6); light.position.y = H + 0.35; root.add(light);
    const halo = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: "#ffcf70", transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending }));
    halo.scale.setScalar(2.2); halo.position.y = 0.4; root.add(halo);

    // ---- red arrow that points the present out until it is picked up ----
    const arrow = new T.Group(); root.add(arrow);
    const red = mat("#e8202c", { emissive: "#e8202c", emissiveIntensity: 0.55 });
    mesh(arrow, new T.ConeGeometry(0.14, 0.2, 20), red, 0, 0.1, 0).rotation.x = Math.PI;
    mesh(arrow, new T.CylinderGeometry(0.055, 0.055, 0.22, 16), red, 0, 0.31, 0);
    arrow.children.forEach(o => { o.castShadow = false; });

    // ---- the drawn gift, floating over the open box ----
    const card = new T.Group(); card.visible = false; root.add(card);
    const CARD = 0.7, CARD_Y = 1.24;
    const slab = (size, color, z) => {
      const s = new T.Shape(), a = size / 2, r = size * 0.07;
      s.moveTo(-a + r, -a); s.lineTo(a - r, -a); s.quadraticCurveTo(a, -a, a, -a + r); s.lineTo(a, a - r); s.quadraticCurveTo(a, a, a - r, a);
      s.lineTo(-a + r, a); s.quadraticCurveTo(-a, a, -a, a - r); s.lineTo(-a, -a + r); s.quadraticCurveTo(-a, -a, -a + r, -a);
      const o = new T.Mesh(new T.ShapeGeometry(s, 5), new T.MeshBasicMaterial({ color })); o.position.z = z; card.add(o); return o;
    };
    const rim = slab(CARD, "#ffc83d", 0); slab(CARD * 0.945, "#241a3d", 0.004);
    let cardSize = 0, settled = false;
    function setCard(tex) {                              // the whole picture, fitted inside the frame
      const a = tex.image.width / tex.image.height, s = CARD * 0.9;
      const o = new T.Mesh(new T.PlaneGeometry(a > 1 ? s : s * a, a > 1 ? s / a : s), new T.MeshBasicMaterial({ map: tex, transparent: true }));
      o.position.z = 0.008; card.add(o);
    }

    // ---- loose pieces ----
    const v = new T.Vector3();
    function fling(o, vel, spin, delay = 0, life = 1.7) {
      scene.attach(o); loose.push({ o, vel, spin, delay, life, age: 0, s: o.scale.clone() });
    }
    const rand = (a, b) => a + Math.random() * (b - a);

    function tear(name, hit) {
      const f = paper[name]; f.torn = true; f.sheet.visible = false;
      const nx = 5, ny = name === "top" ? 5 : 4, w = P * 2, h = f.h;
      const pt = [];
      for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) pt.push([
        (i / nx - 0.5) * w + (i > 0 && i < nx ? rand(-0.05, 0.05) : 0),
        (j / ny - 0.5) * h + (j > 0 && j < ny ? rand(-0.045, 0.045) : 0)]);
      const from = hit ? f.g.worldToLocal(hit.clone()) : new T.Vector3(0, h / 2, 0);
      f.g.updateWorldMatrix(true, false);
      const out = new T.Vector3(0, 0, 1).transformDirection(f.g.matrixWorld);
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
        const q = [pt[j * (nx + 1) + i], pt[j * (nx + 1) + i + 1], pt[(j + 1) * (nx + 1) + i + 1], pt[(j + 1) * (nx + 1) + i]];
        const cx = q.reduce((s, p) => s + p[0], 0) / 4, cy = q.reduce((s, p) => s + p[1], 0) / 4;
        const geo = new T.BufferGeometry();
        geo.setAttribute("position", new T.Float32BufferAttribute(q.flatMap(p => [p[0] - cx, p[1] - cy, 0]), 3));
        geo.setAttribute("uv", new T.Float32BufferAttribute(q.flatMap(p => [p[0] / w + 0.5, p[1] / h + 0.5]), 2));
        geo.setIndex([0, 1, 2, 0, 2, 3]); geo.computeVertexNormals();
        const o = new T.Mesh(geo, paperMat); o.position.set(cx, cy, 0.001);
        o.add(new T.Mesh(geo, backMat)); f.g.add(o);
        const vel = out.clone().multiplyScalar(rand(0.7, 1.6)).add(v.set(rand(-0.6, 0.6), rand(0.5, 1.7), rand(-0.6, 0.6)));
        fling(o, vel, [rand(-7, 7), rand(-7, 7), rand(-4, 4)], Math.hypot(cx - from.x, cy - from.y) * 0.32);
      }
    }

    // ---- the unwrapping steps ----
    let step = 0, yawTo = null, anim = null, opened = false, glow = 0, wobble = 0;
    const remaining = () => [...SIDES, "top"].filter(n => !paper[n].torn);
    const nearest = (a, ref) => a + Math.round((ref - a) / (Math.PI * 2)) * Math.PI * 2;

    const api = {
      root, sheets: Object.values(paper).map(p => p.sheet), baseYaw: home.yaw,
      get phase() { return step < 2 ? "ribbon" : remaining().length ? "paper" : opened ? "open" : "lid"; },
      get moving() { return loose.length > 0 || !!anim || (wobble > 0 && !opened); },
      highlight(x) { glow = x; },
      hideArrow() { arrow.visible = false; },
      // Get the drawn gift ready, then show it for good once the player goes back to exploring.
      prepareGift(gift, color) {
        rim.material.color.set(color);
        room.picture(gift.image, setCard, () => {
          console.warn(`Gift picture could not be shown in the room: ${gift.image}`);
          setCard(canvasTex(512, 512, (g, w, h) => {
            g.fillStyle = "#ffe9b0"; g.font = "700 52px ui-rounded, 'Segoe UI', system-ui, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(gift.name || "Your gift", w / 2, h / 2, w - 40);
          }));
        });
      },
      keepOpen() {
        settled = true; card.visible = true;
        inside.material = new T.MeshBasicMaterial({ map: canvasTex(64, 64, g => {     // softer light, so it reads as an open box up close
          const r = g.createRadialGradient(32, 32, 4, 32, 32, 42); r.addColorStop(0, "#fff0b8"); r.addColorStop(0.5, "#e0a03c"); r.addColorStop(1, "#4a2a30");
          g.fillStyle = r; g.fillRect(0, 0, 64, 64);
        }) });
      },
      turn(dx) { root.rotation.y += dx; yawTo = null; },
      faceTo(yaw) { yawTo = nearest(yaw, root.rotation.y); },

      // Advance one step. Returns the name of what happened, for sound and hints.
      next(faceName, hit) {
        const phase = api.phase;
        if (phase === "ribbon") {
          if (++step === 1) { anim = { t: 0 }; return "loosen"; }
          for (const o of [...ribbon.children, ...tails, knot])
            fling(o, new T.Vector3(rand(-1.3, 1.3), rand(1, 2.2), rand(-1.3, 1.3)), [rand(-5, 5), rand(-5, 5), rand(-5, 5)]);
          loops.forEach(l => { l.visible = false; });
          return "ribbon";
        }
        if (phase === "paper") {
          const left = remaining(), name = left.includes(faceName) ? faceName : left[0];
          tear(name, name === faceName ? hit : null);
          const side = remaining().find(n => n !== "top");
          if (side && name !== "top") yawTo = nearest(api.baseYaw - SIDES.indexOf(side) * HALF + 0.3, root.rotation.y);
          if (!remaining().length) yawTo = nearest(api.baseYaw + 0.3, root.rotation.y);
          return "tear";
        }
        if (phase === "lid") {
          if (!wobble) { wobble = 0.001; inside.visible = true; return "crack"; }
          opened = true; beam.visible = true; lid.position.y = bh; lid.rotation.set(0, 0, 0);
          fling(lid, new T.Vector3(1.1, 3.6, -1.9), [-5, 1.5, -3.5], 0, 2);
          return "open";
        }
        return null;
      },

      update(t, dt, eye) {
        arrow.position.y = PH + 0.36 + Math.sin(t * 1.6) * 0.05;
        if (yawTo !== null) root.rotation.y += (yawTo - root.rotation.y) * Math.min(1, dt * 6);
        if (anim) {                                      // the bow comes undone
          const k = Math.min(1, (anim.t += dt) / 0.45);
          loops.forEach(l => { const z = l.userData.size; l.scale.set(z * (1 - 0.6 * k), z * (1 - 0.9 * k), z); });
          tails.forEach(o => { o.scale.x = 1 + k * 0.35; });
          if (k === 1) anim = null;
        }
        if (wobble && !opened) {
          wobble += dt;
          lid.position.y = bh + 0.035 + Math.abs(Math.sin(wobble * 9)) * 0.02; lid.rotation.z = Math.sin(wobble * 13) * 0.025; lid.rotation.x = Math.cos(wobble * 11) * 0.02;
        }
        const lightTo = settled ? 3.5 : opened ? 9 : wobble ? 3 : 0;
        light.intensity += (lightTo - light.intensity) * Math.min(1, dt * 5);
        beam.material.opacity += ((opened ? (settled ? 0.1 : 0.5) + Math.sin(t * 3) * (settled ? 0.02 : 0.07) : 0) - beam.material.opacity) * Math.min(1, dt * 3);
        if (settled) {                                   // rises out of the box, then always faces the player
          cardSize += (1 - cardSize) * Math.min(1, dt * 4);
          card.scale.setScalar(Math.max(0.001, cardSize)); card.position.y = bh + (CARD_Y - bh) * cardSize + Math.sin(t * 1.4) * 0.025;
          card.rotation.y = Math.atan2(eye.x - root.position.x, eye.z - root.position.z) - root.rotation.y;
        }
        halo.material.opacity = glow * (0.34 + Math.sin(t * 3.2) * 0.14);

        for (let i = loose.length - 1; i >= 0; i--) {
          const p = loose[i];
          if ((p.age += dt) < p.delay) continue;
          p.vel.y -= 4.6 * dt; p.vel.multiplyScalar(1 - 0.7 * dt);
          p.o.position.addScaledVector(p.vel, dt);
          p.o.rotation.x += p.spin[0] * dt; p.o.rotation.y += p.spin[1] * dt; p.o.rotation.z += p.spin[2] * dt;
          if (p.o.position.y < 0.03) { p.o.position.y = 0.03; p.vel.set(p.vel.x * 0.5, 0, p.vel.z * 0.5); p.spin = [0, 0, 0]; }
          const left = p.life + p.delay - p.age;
          if (left < 0.4) p.o.scale.copy(p.s).multiplyScalar(Math.max(0.001, left / 0.4));
          if (left <= 0) { p.o.removeFromParent(); loose.splice(i, 1); }
        }
      },
    };
    return api;
  };
})();
