/* Driving the car: speed, steering, slopes, what it bumps into, and how much it bounces. */
(function () {
  window.buildDrive = function (room, calm) {
    const T = THREE, auto = room.car, car = auto.body, LAND = room.LAND, ROAD = window.ROAD_PLAN, BACKWARDS = -4.5, HALF = { l: 2.2, w: 0.93 };
    const home = { x: auto.home.x, z: auto.home.z, h: 0 }, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    let x = home.x, z = home.z, y = auto.home.y, h = 0, vx = 0, vz = 0, spin = 0, steer = 0, pitch = 0, roll = 0, jolt = 9, hard = 0, drop = 0, falling = false, bumps = 0, quiet = 0, slip = 0;

    // Snow that comes down when you hit something
    const N = 90, pos = new Float32Array(N * 3).fill(-99), fly = Array.from({ length: N }, () => ({ v: [0, 0, 0], t: 0 })), geo = new T.BufferGeometry(); geo.setAttribute("position", new T.BufferAttribute(pos, 3));
    const puff = new T.Points(geo, new T.PointsMaterial({ map: room.glowTex, color: "#eef3ff", size: 0.34, transparent: true, depthWrite: false })); puff.frustumCulled = false; puff.raycast = () => {}; puff.visible = false; room.scene.add(puff); let next = 0;
    function snow(px, py, pz, n, wide, up) { puff.visible = true; for (let i = 0; i < n; i++) { const k = next++ % N, a = Math.random() * 6.28, r = Math.random() * wide; pos.set([px + Math.cos(a) * r, py + Math.random() * wide, pz + Math.sin(a) * r], k * 3); fly[k].v = [Math.cos(a) * 1.3, up * Math.random(), Math.sin(a) * 1.3]; fly[k].t = 1.6; } }
    function snowing(dt) {
      if (!puff.visible) return; let any = false;
      for (let i = 0; i < N; i++) { const f = fly[i]; if (f.t <= 0) continue; f.t -= dt; f.v[1] -= 6 * dt; for (let c = 0; c < 3; c++) pos[i * 3 + c] += f.v[c] * dt; if (f.t <= 0) pos[i * 3 + 1] = -99; else any = true; }
      geo.attributes.position.needsUpdate = true; puff.visible = any;
    }

    const floor = (px, pz) => px > 7 && px < 14 && pz > 8.5 && pz < 15.5 ? auto.home.y : LAND.height(px, pz) + 0.04;   // level in the garage, and the road lies on top of the ground
    // How far the car, turned by h, is inside a box. Gives the shortest way out, or null
    function overlap([x0, z0, x1, z1], more) {
      const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, hx = (x1 - x0) / 2 + more, hz = (z1 - z0) / 2 + more, c = Math.cos(h), s = Math.sin(h), dx = x - cx, dz = z - cz; let best = null;
      for (const [ax, az] of [[1, 0], [0, 1], [c, -s], [s, c]]) {
        const d = dx * ax + dz * az, reach = hx * Math.abs(ax) + hz * Math.abs(az) + HALF.l * Math.abs(c * ax - s * az) + HALF.w * Math.abs(s * ax + c * az), deep = reach - Math.abs(d);
        if (deep <= 0) return null; if (!best || deep < best.deep) best = { deep, nx: d < 0 ? -ax : ax, nz: d < 0 ? -az : az, cx: clamp(x, x0, x1), cz: clamp(z, z0, z1) };
      }
      return best;
    }
    function collide(things) {
      let hit = null;
      for (let pass = 0; pass < 3; pass++) {
        let any = false;
        for (const o of things) {
          const q = overlap(o, o.kind === "tree" ? 0.22 : 0); if (!q) continue; any = true;
          x += q.nx * (q.deep + 0.002); z += q.nz * (q.deep + 0.002); const into = -(vx * q.nx + vz * q.nz); if (into <= 0) continue;
          const bounce = 1 + (into > 0.7 ? 0.5 : 0); vx += q.nx * into * bounce; vz += q.nz * into * bounce; vx *= 0.94; vz *= 0.94;
          const rx = q.cx - x, rz = q.cz - z; spin = clamp(spin + (rz * q.nx - rx * q.nz) * into * 0.16, -2.2, 2.2);
          if (into > 0.7 && (!hit || into > hit.into)) hit = { into, kind: o.kind || "house", tree: o.tree, x: q.cx, z: q.cz };
        }
        if (!any) break;
      }
      return hit;
    }

    function place() {
      const k = calm || jolt > 2 ? 0 : hard * Math.exp(-jolt * 3.6), wob = Math.cos(jolt * 21) * k;   // squash and stretch, like jelly
      car.position.set(x - auto.shift.x, y + Math.abs(Math.sin(jolt * 10.5)) * k * 0.22, z - auto.shift.z); car.rotation.set(roll + Math.sin(jolt * 17) * k * 0.13, h, pitch + Math.sin(jolt * 14) * k * 0.1, "YZX"); car.scale.set(1 + wob * 0.07, 1 - wob * 0.17, 1 + wob * 0.07); car.updateWorldMatrix(true, true);
    }
    return {
      get x() { return x; }, get y() { return y; }, get z() { return z; }, get heading() { return h; }, get speed() { return vx * Math.cos(h) - vz * Math.sin(h); }, get falling() { return falling; }, get bumps() { return bumps; }, get slip() { return slip; }, get pace() { return Math.hypot(vx, vz); },
      // gas and turn: -1 to 1. Returns what was hit, if it was hard enough to hear
      update(dt, gas, turn, stop, turbo) {
        jolt += dt; quiet -= dt; snowing(dt);
        if (falling) { drop += 9.8 * dt; y -= drop * dt; x += vx * dt; z += vz * dt; pitch = Math.max(-1.1, pitch - dt * 0.55); roll += dt * 0.35; place(); return null; }
        const far = ROAD.away(z), TOP = turbo ? (12 + 10.35 * far) * (1.5 + far * 0.5) : 15.6 + 17.93 * far;   // 35 mph around the house and 75 on the open road. With turbo 40 and 100
        const c0 = Math.cos(h), s0 = Math.sin(h); let f = vx * c0 - vz * s0, side = vx * s0 + vz * c0;
        slip += ((room.ice(x, z) ? 1 : 0) - slip) * Math.min(1, dt * 9); const hold = 1 - slip * 0.93;   // slip: 1 on ice, where the tires hold next to nothing
        if (stop) f -= Math.sign(f) * Math.min(Math.abs(f), 13 * hold * dt); else if (gas > 0) f += (f < 0 ? 12 : (turbo ? 15 : 7.4) * Math.max(0, 1 - f / (TOP * 1.08))) * (1 - slip * 0.6) * dt; else if (gas < 0) f -= (f > 0 ? 12 * hold : f > BACKWARDS ? 4 : 0) * dt; else f -= Math.sign(f) * Math.min(Math.abs(f), 1.4 * hold * dt);
        f = f > TOP ? Math.max(TOP, f - 11 * hold * dt) : f < BACKWARDS ? Math.min(BACKWARDS, f + 9 * hold * dt) : f; side *= Math.exp(-dt * (Math.abs(f) > 7 && Math.abs(turn) ? 3.2 : 7) * hold);   // it slides a little in fast corners
        steer += (turn * 0.62 / (1 + Math.max(0, f) * 0.075 + Math.max(0, f - 20) * 0.12) - steer) * Math.min(1, dt * 6); spin *= Math.exp(-dt * 3.2 * (1 - slip * 0.8)); spin = clamp(spin + turn * slip * Math.min(1, Math.hypot(f, side) / 7) * 3.4 * dt, -2.6, 2.6);   // on ice it keeps turning by itself
        const before = { x, z }, n = Math.max(1, Math.ceil((Math.abs(f) + Math.abs(side)) * dt / 0.1)), dd = dt / n; vx = f * Math.cos(h) + side * Math.sin(h); vz = -f * Math.sin(h) + side * Math.cos(h); const things = room.solids(x, z); let hit = null;
        for (let i = 0; i < n; i++) {
          const now = vx * Math.cos(h) - vz * Math.sin(h), sd = vx * Math.sin(h) + vz * Math.cos(h); const more = (now / 2.7 * Math.tan(steer) + spin) * dd, way = h + more * hold; h += more; vx = now * Math.cos(way) + sd * Math.sin(way); vz = -now * Math.sin(way) + sd * Math.cos(way);   // way: on ice the nose turns, but the car goes on where it was going
          x += vx * dd; z += vz * dd; const q = collide(things); if (q && (!hit || q.into > hit.into)) hit = q;
        }
        if (LAND.empty(x, z)) { falling = true; drop = 0; return { fell: true }; }
        // Lie on the ground: all four wheels
        const c = Math.cos(h), s = Math.sin(h), g = (a, b) => floor(x + c * a + s * b, z - s * a + c * b), F = g(1.35, 0), B = g(-1.35, 0), L = g(0, -0.8), R = g(0, 0.8), k = Math.min(1, dt * 11);
        y += ((F + B) / 2 - y) * k; pitch += (Math.atan2(F - B, 2.7) - pitch) * k; roll += (Math.atan2(L - R, 1.6) - roll) * k;
        auto.roll(((x - before.x) * c - (z - before.z) * s), steer);
        if (hit && quiet <= 0) { hit.force = clamp((hit.into - 0.5) / 7.5, 0.05, 1); jolt = 0; hard = 0.35 + hit.force * 0.65; quiet = 0.45; bumps++; snow(hit.x, y + 0.6, hit.z, 10 + hit.force * 16, 0.4, 2.4); if (hit.tree !== undefined) { snow(hit.x, y + 2.6, hit.z, 20 + hit.force * 26, 1.1, 0.5); room.shakeTree(hit.tree, hit.force); } } else hit = null;
        place(); return hit;
      },
      reset(to = home) { ({ x, z, h } = to); y = floor(x, z); vx = vz = spin = steer = pitch = roll = drop = slip = 0; jolt = 9; falling = false; auto.roll(0, 0); place(); },
      halt() { vx = vz = spin = 0; jolt = 9; place(); }, idle(dt) { snowing(dt); },
    };
  };
})();
