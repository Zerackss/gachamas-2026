/* The piano in the hallway: keys that move, and its sound. Nothing is recorded: every third note is worked out once, string by string,
   in the background, and after that playing it costs no more than playing a sound file. */
(function () {
  const FIRST = 48, WHITES = 27, W = 0.046, STEP = [0, 2, 4, 5, 7, 9, 11], BLACK = [1, 3, 6, 8, 10];   // from C3 up to A6
  const CODES = ["KeyA", "KeyW", "KeyS", "KeyE", "KeyD", "KeyF", "KeyT", "KeyG", "KeyY", "KeyH", "KeyU", "KeyJ", "KeyK", "KeyO", "KeyL", "KeyP", "Semicolon", "Quote", "BracketRight"];   // C, C sharp, D and so on
  const LETTERS = "AWSEDFTGYHUJKOLP;']";
  const LAST = FIRST + Math.floor((WHITES - 1) / 7) * 12 + STEP[(WHITES - 1) % 7];

  // ---------- the keys ----------
  window.buildPiano = function ({ T, parent, mat }) {
    const g = new T.Group(); parent.add(g); g.userData.live = true;
    const keys = [], whites = [], blacks = [];
    for (let note = FIRST; note <= LAST; note++) {
      const n = note - FIRST, black = BLACK.includes(n % 12), list = black ? blacks : whites, x = (whites.length - (black ? 0 : -0.5) - WHITES / 2) * W;
      keys.push({ note, black, x, i: list.length, down: 0, k: 0 }); list.push(keys[n]);
    }
    const make = (list, w, h, d, color) => { const o = new T.InstancedMesh(new T.BoxGeometry(w, h, d), mat(color).clone(), list.length); o.material.color.set("#fff"); o.receiveShadow = true; g.add(o); return o; };
    const white = make(whites, W - 0.0016, 0.022, 0.2, "#f4ecdb"), black = make(blacks, 0.024, 0.026, 0.12, "#17151a");
    const m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), at = new T.Vector3(), one = new T.Vector3(1, 1, 1), c = new T.Color(), lit = new T.Color("#f2c75a"), plain = [new T.Color("#f4ecdb"), new T.Color("#17151a")];
    function put(key) {                                  // it turns on its far end
      const a = key.k * 0.045, o = key.black ? black : white; e.set(a, 0, 0); q.setFromEuler(e);
      at.set(key.x, (key.black ? 0.741 : 0.724) - key.k * (key.black ? 0.004 : 0.0045), key.black ? 0.16 : 0.2); o.setMatrixAt(key.i, m.compose(at, q, one));
      o.setColorAt(key.i, c.copy(plain[+key.black]).lerp(lit, key.k * 0.55)); o.instanceMatrix.needsUpdate = o.instanceColor.needsUpdate = true;
    }
    keys.forEach(put);

    // Which letter plays which key. Only there while you sit at it
    const paper = document.createElement("canvas"); paper.width = 1728; paper.height = 128; const tex = new T.CanvasTexture(paper); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4;
    const marks = new T.Group(); g.add(marks); marks.visible = false;
    for (const [y, z, top] of [[0.7362, 0.272, 1], [0.7547, 0.196, 0]]) {
      const geo = new T.PlaneGeometry(WHITES * W, 0.046), uv = geo.attributes.uv; for (let i = 0; i < 4; i++) uv.setY(i, (uv.getY(i) + top) / 2);
      const o = new T.Mesh(geo, new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false })); o.rotation.x = -Math.PI / 2; o.position.set(0, y, z); o.raycast = () => {}; marks.add(o);
    }
    let base = 60;
    function letters() {
      const p = paper.getContext("2d"), px = paper.width / WHITES / W; p.clearRect(0, 0, paper.width, 128); p.textAlign = "center"; p.textBaseline = "middle"; p.font = "700 40px sans-serif";
      CODES.forEach((code, i) => { const key = keys[base + i - FIRST]; if (!key) return; p.fillStyle = key.black ? "#f0dfc0" : "#7a5a48"; p.fillText(LETTERS[i], (key.x + WHITES * W / 2) * px, key.black ? 96 : 32); });
      tex.needsUpdate = true;
    }
    letters();
    return {
      keys: [white, black],
      get base() { return base; },
      octave(by) { const to = Math.max(FIRST, Math.min(72, base + by * 12)), moved = to !== base; base = to; if (moved) letters(); return moved; },
      noteOf(code) { const i = CODES.indexOf(code); return i < 0 || base + i > LAST ? null : base + i; }, owns: code => CODES.includes(code),
      noteAt(hit) { return hit ? (hit.object === black ? blacks : whites)[hit.instanceId].note : null; },
      center() { return keys[base - FIRST].x + W * 5; },
      press(note, on) { keys[note - FIRST].down = on ? 1 : 0; },
      letters(on) { marks.visible = on; },
      update(dt) { for (const key of keys) if (key.k !== key.down) { const d = key.down - key.k, s = dt * (d > 0 ? 28 : 14); key.k = Math.abs(d) <= s ? key.down : key.k + Math.sign(d) * s; put(key); } },
    };
  };

  // ---------- one note, worked out from its strings. Runs in the background, so it can use nothing from outside ----------
  function strings(note, rate) {
    const f0 = 440 * 2 ** ((note - 69) / 12), secs = Math.max(2.2, Math.min(6.5, 6.5 - (note - 48) * 0.095)), N = Math.floor(secs * rate), L = new Float32Array(N), R = new Float32Array(N);
    let seed = note * 7919 + 1; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const stiff = 0.0004 * 2 ** ((note - 60) / 9), bright = 1500 + f0 * 1.9, slow = 0.28 + 0.55 * (f0 / 262) ** 0.75;
    for (let n = 1; n <= 48; n++) {
      const f = n * f0 * Math.sqrt(1 + stiff * n * n); if (f > Math.min(11000, rate * 0.46)) break;      // stiff strings: the overtones are a little sharp
      const loud = (Math.abs(Math.sin(Math.PI * n * 0.121)) + 0.06) / n ** 0.75 * Math.exp(-f / bright) * (0.8 + rnd() * 0.4); if (loud < 1e-4) continue;
      const fade = slow + f * f * 1.3e-7 + n * 0.05;
      // Three strings never agree: together they die away fast at first, and what is left sings on and wavers
      for (const [cents, part, k] of [[0, 0.62, 3.1], [0.55, 0.27, 0.95], [-0.7, 0.2, 0.7]]) {
        const w = 2 * Math.PI * f * 2 ** (cents * (0.7 + rnd() * 0.6) / 1200) / rate, d = Math.exp(-fade * k / rate), cs = Math.cos(w) * d, sn = Math.sin(w) * d, a = loud * part, ph = rnd() * 6.283, side = (rnd() - 0.5) * 0.7, turn = (rnd() - 0.5) * 1.5;
        let x = Math.cos(ph) * a, y = Math.sin(ph) * a; const l = 1 - side, r1 = (1 + side) * Math.cos(turn), r2 = (1 + side) * Math.sin(turn), end = Math.min(N, Math.ceil(Math.log(a / 2e-5) / (fade * k) * rate));
        for (let i = 0; i < end; i++) { L[i] += y * l; R[i] += y * r1 + x * r2; const t = x * cs - y * sn; y = x * sn + y * cs; x = t; }
      }
    }
    // The hammer: felt on the strings, and a knock in the wood
    let a = 0, b = 0, c = 0; const felt = 0.1 + Math.min(0.3, f0 / 5000), K = Math.floor(rate * 0.16);
    for (let i = 0; i < K; i++) { const t = i / rate, v = rnd() * 2 - 1; a += (v - a) * 0.34; b += (a - b) * 0.05; c += (b - c) * 0.012; const s = (a - b) * felt * Math.exp(-t * 150) + (b - c) * 1.5 * Math.exp(-t * 34); L[i] += s; R[i] += s * 0.85; }
    const rise = Math.floor(rate * (0.0035 - Math.min(0.0025, f0 / 500000))), tail = Math.floor(rate * 0.25); let peak = 0;
    for (let i = 0; i < N; i++) { const k = (i < rise ? i / rise : 1) * (i > N - tail ? (N - i) / tail : 1); L[i] *= k; R[i] *= k; peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i])); }
    for (let i = 0; i < N; i++) { L[i] *= 0.8 / peak; R[i] *= 0.8 / peak; }
    return [L, R];
  }

  // ---------- playing: a few sounds at a time, through one small hall that they all share ----------
  window.buildPianoSound = function (ctx, master) {
    const RATE = 32000, GAP = 3, ready = new Map(), voices = [], order = []; let pedal = false, off = 0, joined = false;
    for (let n = FIRST + 1; n <= LAST + 1; n += GAP) order.push(n); order.sort((a, b) => Math.abs(a - 66) - Math.abs(b - 66));      // the middle first
    const keep = (note, [l, r]) => { const b = ctx.createBuffer(2, l.length, RATE); b.copyToChannel(l, 0); b.copyToChannel(r, 1); ready.set(note, b); };
    const here = () => { const n = order.find(n => !ready.has(n)); if (n === undefined) return; keep(n, strings(n, RATE)); setTimeout(here, 30); };      // without a worker: one at a time
    try {
      const url = URL.createObjectURL(new Blob([`const f=${strings};onmessage=e=>{for(const n of e.data[0]){const s=f(n,e.data[1]);postMessage([n,s],[s[0].buffer,s[1].buffer])}close()}`], { type: "text/javascript" })), w = new Worker(url);
      w.onmessage = e => { keep(...e.data); if (ready.size === order.length) URL.revokeObjectURL(url); }; w.onerror = () => { w.terminate(); here(); }; w.postMessage([order, RATE]);
    } catch { here(); }

    const gain = v => { const g = ctx.createGain(); g.gain.value = v; return g; }, bus = gain(1), out = gain(1.35), send = gain(0.2), low = ctx.createBiquadFilter(), body = ctx.createBiquadFilter(), hall = ctx.createConvolver(), even = ctx.createDynamicsCompressor();
    low.type = "highpass"; low.frequency.value = 180; body.type = "peaking"; body.frequency.value = 240; body.Q.value = 0.8; body.gain.value = 1.5;
    even.threshold.value = -16; even.ratio.value = 3; even.knee.value = 12; even.attack.value = 0.012; even.release.value = 0.22;
    // The hall: a moment of silence, a few first echoes, and a tail that gets darker
    { const len = Math.floor(ctx.sampleRate * 1.9), b = ctx.createBuffer(2, len, ctx.sampleRate), wait = Math.floor(ctx.sampleRate * 0.016);
      for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let s = 0; for (let i = wait; i < len; i++) { const t = (i - wait) / ctx.sampleRate; s += (Math.random() * 2 - 1 - s) * (0.1 + 0.5 * Math.exp(-t * 3.2)); d[i] = s * Math.exp(-t * 3.6) * Math.min(1, 0.25 + t * 25); } for (const [t, v] of [[0.019, 0.5], [0.027, 0.38], [0.041, 0.3], [0.058, 0.2]]) d[Math.floor(ctx.sampleRate * (t + ch * 0.0037))] += v; }
      hall.buffer = b; }
    bus.connect(body).connect(even).connect(out); bus.connect(low).connect(send).connect(hall).connect(out);

    const now = () => ctx.currentTime, lift = (v, k) => { if (v.gone) return; v.gone = true; v.g.gain.cancelScheduledValues(now()); v.g.gain.setTargetAtTime(0, now(), k); v.s.stop(now() + k * 9); };
    const damp = v => lift(v, v.note > 88 ? 0.5 : 0.075);      // the highest strings have no dampers
    return {
      get ready() { return ready.size === order.length; }, get voices() { return voices.length; },
      open() { clearTimeout(off); if (!joined) { out.connect(master); joined = true; } },
      close() { this.pedal(false); for (const v of voices) { v.held = false; damp(v); } clearTimeout(off); off = setTimeout(() => { out.disconnect(); joined = false; }, 4000); },      // nothing left to work out while nobody plays
      down(note, force = 0.72 + Math.random() * 0.12) {
        const near = order.reduce((a, b) => ready.has(b) && Math.abs(b - note) < Math.abs(a - note) ? b : a, 1e3); if (near === 1e3) return false;
        for (const v of voices) if (v.note === note) { v.held = false; lift(v, 0.05); }
        const on = voices.filter(v => !v.gone); if (on.length >= 24) lift(on.find(v => !v.held) || on[0], 0.03);
        const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = gain(force * 0.5); s.buffer = ready.get(near); s.playbackRate.value = 2 ** ((note - near) / 12); f.type = "lowpass"; f.Q.value = 0.3; f.frequency.value = 1400 + force * force * 9000;
        s.connect(f).connect(g).connect(bus); const v = { note, s, g, held: true, gone: false }; voices.push(v); s.onended = () => { voices.splice(voices.indexOf(v), 1); g.disconnect(); }; s.start(); return true;
      },
      up(note) { for (const v of voices) if (v.note === note && v.held) { v.held = false; if (!pedal) damp(v); } },
      pedal(on) { if (pedal === on) return; pedal = on; send.gain.setTargetAtTime(on ? 0.3 : 0.2, now(), 0.1); if (!on) for (const v of voices) if (!v.held) damp(v); },
    };
  };
})();
