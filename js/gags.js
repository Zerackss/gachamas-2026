/* What a crash sounds like. Slapstick, all generated in the browser.
   crash(kind, force) picks a gag for what you hit and how hard, never one of the last few. force: 0 to 1. */
(function () {
  window.buildGags = function (ctx, out, rnd = Math.random) {
    const noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), nd = noise.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = rnd() * 2 - 1;
    const squash = ctx.createDynamicsCompressor(); squash.threshold.value = -14; squash.ratio.value = 6; squash.attack.value = 0.002; squash.release.value = 0.15; squash.connect(out);
    let bus = squash;                                    // each crash gets its own, so the one before can be faded out
    const pick = a => a[Math.floor(rnd() * a.length)], vary = (v, k = 0.08) => v * (1 + (rnd() * 2 - 1) * k);

    // ---------- building blocks ----------
    const curve = (p, t, pts) => pts.forEach(([d, v], i) => i ? p.linearRampToValueAtTime(v, t + d) : p.setValueAtTime(v, t + d));
    const env = (t, len, vol, a = 0.006, r = 0.06) => { const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + a); g.gain.setValueAtTime(vol, t + Math.max(a, len - r)); g.gain.linearRampToValueAtTime(0, t + len); g.connect(bus); return g; };
    const ping = (t, len, vol) => { const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.003); g.gain.exponentialRampToValueAtTime(0.0001, t + len); g.connect(bus); return g; };
    const osc = (t, len, type, pts, to) => { const o = ctx.createOscillator(); o.type = type; curve(o.frequency, t, pts); o.connect(to); o.start(t); o.stop(t + len + 0.05); return o; };
    const wobble = (t, len, param, rate, depth) => { const o = ctx.createOscillator(), g = ctx.createGain(); curve(o.frequency, t, [].concat(rate)[0].length ? rate : [[0, rate]]); curve(g.gain, t, [].concat(depth)[0].length ? depth : [[0, depth]]); o.connect(g).connect(param); o.start(t); o.stop(t + len + 0.05); };
    const filt = (type, f, q, to) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; };
    const hiss = (t, len, to, rate = 1) => { const s = ctx.createBufferSource(); s.buffer = noise; s.loop = true; s.playbackRate.value = rate; s.connect(to); s.start(t, rnd() * 1.5); s.stop(t + len + 0.05); };
    // A throat: a buzz through three resonances that move. vowels: [time, low, middle, high]
    function voice(t, len, pitch, vowels, vol, { vib = [6, 12], shake = 0, breath = 0.05, a = 0.03, r = 0.09, type = "sawtooth" } = {}) {
      const g = env(t, len, vol, a, r), mix = ctx.createGain(); let to = g;
      if (shake) { to = ctx.createGain(); to.gain.value = 0.55; wobble(t, len, to.gain, shake, 0.45); to.connect(g); }
      [[1, 7, 1], [2, 9, 0.75], [3, 10, 0.4]].forEach(([c, q, k]) => { const f = filt("bandpass", 500, q, to), pre = ctx.createGain(); pre.gain.value = k * 3; curve(f.frequency, t, vowels.map(v => [v[0], v[c]])); mix.connect(pre).connect(f); });
      const o = osc(t, len, type, pitch, mix); wobble(t, len, o.frequency, vib[0], vib[1]); const n = ctx.createGain(); n.gain.value = breath; n.connect(mix); hiss(t, len, n);
    }
    const A = [850, 1250, 2700], E = [560, 1900, 2600], I = [310, 2250, 3000], O = [480, 850, 2500], U = [330, 750, 2300], at = (d, v, k = 1) => [d, ...v.map(f => f * k)];
    const clang = (t, f, len, vol) => { [1, 1.51, 2.27, 2.94, 4.13].forEach((m, i) => osc(t, len, "sine", [[0, f * m]], ping(t, len / (1 + i * 0.35), vol / (1 + i * 0.5)))); hiss(t, 0.03, filt("highpass", 2500, 0.7, ping(t, 0.035, vol * 0.5))); };
    const thud = (t, k) => { osc(t, 0.3, "sine", [[0, 150], [0.12, 48]], ping(t, 0.3, 0.5 + k * 0.5)); hiss(t, 0.16, filt("lowpass", 500 + k * 900, 0.8, ping(t, 0.16, 0.3 + k * 0.5))); };

    // ---------- the gags: each plays at t and says how long it takes. k: how hard ----------
    const G = {
      bonk(t) { osc(t, 0.16, "sine", [[0, vary(820)], [0.05, 520]], ping(t, 0.2, 1.8)); osc(t, 0.1, "triangle", [[0, 1350], [0.04, 900]], ping(t, 0.12, 0.9)); return 0.16; },
      ting(t) { clang(t, 2400, 0.9, 0.34); return 0.7; },
      boing(t, k) {                                      // a spring that takes its time
        const len = 0.9 + k * 1.1, f = vary(170, 0.2), g = ping(t, len, 0.8), b = filt("peaking", 900, 2, g); b.gain.value = 12;
        const o = osc(t, len, "sawtooth", [[0, f * 0.7], [0.07, f * 1.6], [len, f * 1.15]], filt("lowpass", 1700, 3, b)); wobble(t, len, o.frequency, [[0, 17], [len, 6]], [[0, f * 0.75], [len, f * 0.1]]); return len;
      },
      squeak(t, k) {                                     // rubber duck, sat on
        const n = k > 0.5 ? 3 : 2; for (let i = 0; i < n; i++) { const s = t + i * 0.17, l = i % 2 ? 0.1 : 0.15, f = vary(i % 2 ? 1050 : 1350), g = env(s, l, 0.4, 0.01, 0.03), o = osc(s, l, "square", [[0, f * 0.75], [0.04, f * 1.25], [l, f * 0.7]], filt("bandpass", 1900, 1.6, g)); wobble(s, l, o.frequency, 55, 60); } return n * 0.17;
      },
      quack(t, k) { const n = 1 + Math.floor(rnd() * (1 + k * 3)); for (let i = 0; i < n; i++) { const s = t + i * 0.2; voice(s, 0.15, [[0, vary(330)], [0.04, 300], [0.15, 205]], [at(0, [700, 1250, 2500]), at(0.06, [1050, 1550, 2700]), at(0.15, [620, 1150, 2400])], 0.9, { shake: 62, vib: [30, 14], a: 0.008, r: 0.04 }); } return n * 0.2; },
      awooga(t) {                                        // the horn of a very old car
        const o = [[0, 190], [0.2, 250], [0.34, 520], [0.72, 560], [0.84, 300], [1.15, 170]]; voice(t, 1.15, o, [at(0, A, 0.8), at(0.3, O), at(0.5, U, 1.3), at(0.75, O), at(0.9, A), at(1.15, A, 0.7)], 0.9, { shake: 38, vib: [28, 16] }); return 1.15;
      },
      raspberry(t, k) {                                  // long, wet, and it ends on a question
        const len = 0.35 + k * 1.0 + rnd() * 0.3, g = env(t, len, 0.95, 0.01, 0.05), flap = ctx.createGain(), o = ctx.createOscillator(); o.type = "sawtooth"; flap.gain.setValueAtTime(0.6, t);
        for (let s = 0, f = vary(112, 0.15); s < len; s += 0.018 + rnd() * 0.022) { const up = s > len * 0.8 ? 1 + (s - len * 0.8) / (len * 0.2) * 1.5 : 1 - s / len * 0.35; o.frequency.setValueAtTime(f * up * (0.85 + rnd() * 0.3), t + s); flap.gain.setValueAtTime(0.35 + rnd() * 0.65, t + s); }
        o.connect(flap).connect(filt("lowpass", 850, 2.5, filt("highpass", 70, 0.7, g))); o.start(t); o.stop(t + len); hiss(t, len, filt("bandpass", 420, 1, env(t, len, 0.16))); return len;
      },
      trombone(t) {                                      // wah, wah, wah, waaaah
        let s = t; [[233, 0.3], [220, 0.3], [208, 0.3], [196, 1.15]].forEach(([f, l], i) => { const g = env(s, l, 0.5, 0.03, 0.08), w = filt("lowpass", 400, 4, g); curve(w.frequency, s, i < 3 ? [[0, 380], [0.1, 1500], [l, 420]] : [[0, 380], [0.15, 1500], [0.5, 800], [l, 330]]); const o = osc(s, l, "sawtooth", i < 3 ? [[0, f * 0.97], [0.05, f]] : [[0, f], [0.45, f * 0.99], [l, f * 0.86]], w); wobble(s, l, o.frequency, 5.5, i < 3 ? 2 : 9); s += l + 0.05; }); return s - t;
      },
      kitchen(t, k) {                                    // every pan you own, then one hubcap that will not lie down
        const n = 9 + Math.round(k * 15), span = 0.7 + k * 0.9; for (let i = 0; i < n; i++) clang(t + (i / n) ** 1.2 * span + rnd() * 0.05, 260 * 2 ** (rnd() * 2.4), 0.12 + rnd() * 0.45, 0.3 + rnd() * 0.25);
        let s = t + span + 0.1, gap = 0.24; while (gap > 0.022) { osc(s, 0.16, "triangle", [[0, 560 - gap * 700]], ping(s, 0.16, 0.24)); osc(s, 0.1, "sine", [[0, 1390 - gap * 900]], ping(s, 0.1, 0.16)); s += gap; gap *= 0.89; }
        clang(s + 0.5, 1900, 0.8, 0.18); return s + 0.9 - t;   // and a teaspoon
      },
      strike(t) {                                        // ten pins
        const r = env(t, 0.55, 0.5, 0.5, 0.03); hiss(t, 0.55, filt("lowpass", 190, 1, r)); for (let i = 0; i < 17; i++) { const s = t + 0.55 + (i < 6 ? rnd() * 0.05 : rnd() ** 1.6 * 0.8), f = 650 + rnd() * 1000; osc(s, 0.09, "triangle", [[0, f], [0.05, f * 0.8]], ping(s, 0.09, 0.5)); hiss(s, 0.03, filt("bandpass", f * 2, 2, ping(s, 0.03, 0.3))); } return 1.5;
      },
      whistle(t) {                                       // down, down, down, splat
        const o = osc(t, 1.05, "sine", [[0, 1900], [0.12, 2050], [1.05, 330]], env(t, 1.05, 0.38, 0.03, 0.04)); wobble(t, 1.05, o.frequency, 7, 28); const s = t + 1.13; hiss(s, 0.35, filt("lowpass", 900, 2, ping(s, 0.35, 1))); for (let i = 0; i < 5; i++) osc(s + 0.05 + i * 0.05 * rnd(), 0.07, "sine", [[0, 260 + rnd() * 500], [0.06, 140]], ping(s + 0.05 + i * 0.045, 0.07, 0.35)); return 1.5;
      },
      birds(t) {                                         // little birds round your head
        for (let i = 0; i < 9; i++) { const s = t + 0.18 + i * 0.19, f = [2500, 3100, 2800][i % 3], pan = ctx.createStereoPanner(), g = ctx.createGain(); pan.pan.value = Math.sin(i * 0.9) * 0.9; g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(0.5, s + 0.015); g.gain.linearRampToValueAtTime(0, s + 0.13); g.connect(pan).connect(bus); const o = osc(s, 0.13, "sine", [[0, f], [0.05, f * 1.35], [0.13, f * 0.95]], g); wobble(s, 0.13, o.frequency, 32, 220); } return 1.95;
      },
      goat(t, k) { const len = 0.75 + k * 0.7, f = vary(390, 0.12); voice(t, len, [[0, f * 0.85], [0.1, f * 1.1], [len * 0.6, f], [len, f * 0.75]], [at(0, E, 0.8), at(0.12, E, 1.1), at(len * 0.7, A), at(len, E, 0.9)], 1, { shake: vary(13.5), vib: [13, 24], breath: 0.16 }); return len; },
      scream(t, k) { const len = 0.9 + k * 0.8; voice(t, len, [[0, 290], [0.16, 560], [len * 0.55, 640], [len, 260]], [at(0, O), at(0.18, A, 1.1), at(len * 0.75, A, 1.15), at(len, O)], 1, { vib: [8.5, 34], breath: 0.1 }); return len; },
      ow(t) { voice(t, 0.34, [[0, 300], [0.07, 430], [0.34, 190]], [at(0, A), at(0.12, A, 1.05), at(0.34, U)], 1, { breath: 0.08 }); return 0.34; },
      oof(t) { voice(t, 0.24, [[0, 170], [0.05, 200], [0.24, 95]], [at(0, O), at(0.24, U)], 1, { breath: 0.2, a: 0.01 }); hiss(t + 0.16, 0.2, filt("bandpass", 1500, 0.8, ping(t + 0.16, 0.2, 0.18))); return 0.36; },
      cat(t) { voice(t, 0.85, [[0, 430], [0.2, 760], [0.45, 820], [0.85, 380]], [at(0, I), at(0.22, E, 1.15), at(0.45, A, 1.2), at(0.85, U, 1.1)], 0.9, { vib: [11, 38], breath: 0.05 }); return 0.85; },
      glass(t) {                                         // it goes on for longer than there was glass
        hiss(t, 0.3, filt("highpass", 3200, 0.7, ping(t, 0.3, 0.8))); for (let i = 0; i < 34; i++) { const s = t + rnd() ** 1.7 * 1.5; osc(s, 0.14, "sine", [[0, 2200 + rnd() * 5200]], ping(s, 0.06 + rnd() * 0.16, 0.3)); } clang(t + 2.05, 3000, 0.5, 0.3); clang(t + 2.75, 3500, 0.4, 0.22); return 3.0;
      },
      xylophone(t, k) {                                  // one fence, played end to end
        const n = 8 + Math.round(k * 7), scale = [0, 2, 4, 7, 9], step = 0.075; for (let i = 0; i <= n; i++) { const last = i === n, f = 392 * 2 ** ((Math.floor(i / 5) * 12 + scale[i % 5] + (last ? -13.5 : 0)) / 12), s = t + i * step + (last ? 0.22 : 0); osc(s, 0.35, "sine", [[0, f]], ping(s, last ? 0.5 : 0.28, 0.5)); osc(s, 0.1, "sine", [[0, f * 3.9]], ping(s, 0.08, 0.24)); hiss(s, 0.02, filt("bandpass", 1700, 1, ping(s, 0.02, 0.4))); } return n * step + 0.6;
      },
      gong(t) { [1, 1.34, 1.83, 2.41, 2.9, 3.7].forEach((m, i) => { const o = osc(t, 2.4, "sine", [[0, 148 * m * 1.05], [0.3, 148 * m]], ping(t, 2.4 - i * 0.28, 0.42 / (1 + i * 0.3))); wobble(t, 2.4, o.frequency, 4 + i, 3 + i * 2); }); return 1.7; },
      dingdong(t) { [[0, 659], [0.42, 523]].forEach(([d, f]) => { osc(t + d, 1, "sine", [[0, f]], ping(t + d, 1, 0.6)); osc(t + d, 0.5, "sine", [[0, f * 3]], ping(t + d, 0.45, 0.09)); }); return 1.1; },
      kaching(t) { for (const d of [0, 0.07]) hiss(t + d, 0.05, filt("bandpass", 2600 + d * 9000, 2, ping(t + d, 0.05, 0.7))); for (const f of [1568, 2093, 3136]) osc(t + 0.14, 0.8, "sine", [[0, f]], ping(t + 0.14, 0.75, 0.2)); return 0.8; },
      bell(t) { for (let i = 0; i < 12; i++) osc(t + i * 0.045, 0.16, "sine", [[0, i % 2 ? 2350 : 2100]], ping(t + i * 0.045, 0.16, 0.5)); return 0.7; },
      honk(t) { for (const [d, l, f] of [[0, 0.15, 400], [0.2, 0.26, 290]]) voice(t + d, l, [[0, f * 0.85], [0.04, f * 1.05], [l, f * 0.9]], [at(0, O, 1.1), at(0.05, A, 0.95), at(l, O)], 1, { shake: 75, vib: [40, 9], a: 0.012, r: 0.04, type: "square" }); return 0.48; },
      goose(t) { voice(t, 0.36, [[0, 360], [0.08, 560], [0.36, 330]], [at(0, [800, 1300, 2600]), at(0.1, [1150, 1750, 2900]), at(0.36, [750, 1250, 2500])], 1, { shake: 85, vib: [45, 25], a: 0.01 }); return 0.4; },
      // Over the edge of the world, car and all
      holler(t) { let s = t; for (const [l, a, b] of [[0.42, 300, 620], [0.3, 680, 760], [0.24, 520, 640], [0.24, 480, 600], [1.25, 640, 190]]) { voice(s, l, [[0, a], [l * 0.4, b > a ? b : a], [l, b]], [at(0, l > 1 ? A : U), at(l * 0.35, l > 1 ? A : O, 1.1), at(l, U)], 1, { vib: [7, 22], breath: 0.06, r: l > 1 ? 0.6 : 0.05 }); s += l * 0.97; } return s - t; },
    };
    const SMALL = ["squeak", "quack", "boing", "oof", "ow", "raspberry", "cat", "goat", "bell"], BIG = ["kitchen", "trombone", "awooga", "scream", "goat", "glass", "strike", "whistle", "raspberry", "birds", "boing", "cat"];
    const SUITS = { tree: ["boing", "birds", "whistle", "goat"], bush: ["squeak", "quack", "raspberry"], fence: ["xylophone", "xylophone", "xylophone", "strike"], house: ["kitchen", "glass", "scream"], garage: ["kitchen", "gong", "trombone"], stone: ["strike", "gong", "trombone"], metal: ["gong", "gong", "bell"], mailbox: ["bell", "gong"], snowman: ["oof", "scream"] };
    const TAGS = ["ting", "quack", "ow", "kaching", "squeak", "honk", "raspberry"], recent = []; let old = null, honks = 0;

    function fresh() {                                   // a new bus, and the crash before this one makes room
      const now = ctx.currentTime; if (old) { old.gain.cancelScheduledValues(now); old.gain.setTargetAtTime(0, now, 0.06); } old = ctx.createGain(); old.connect(squash); bus = old; return now + 0.005;
    }
    return {
      names: Object.keys(G),
      play(name, k = 0.6) { const t = fresh(); return G[name](t, k); },
      crash(kind, k) {
        const t = fresh(), own = SUITS[kind] || [], list = k < 0.3 ? (rnd() < 0.3 ? own : SMALL) : rnd() < 0.6 && own.length ? own : BIG;
        const choice = list.filter(n => !recent.includes(n)), name = pick(choice.length ? choice : SMALL.filter(n => !recent.includes(n))); recent.push(name); if (recent.length > 4) recent.shift();
        thud(t, k); G.bonk(t); const end = t + 0.07 + G[name](t + 0.07, k); let tag = null;
        if (k > 0.45 && rnd() < 0.5) { tag = kind === "house" && rnd() < 0.6 ? "dingdong" : pick(TAGS.filter(n => n !== name)); G[tag](end + 0.3 + rnd() * 0.25, 0.1); }   // a pause, and then
        return [name, tag];
      },
      horn() { honks++; const t = ctx.currentTime + 0.005; bus = squash; G[honks % 6 ? "honk" : honks % 12 ? "goose" : "awooga"](t, 0.5); },
      holler() { const t = fresh(); G.holler(t); thud(t + 2.75, 1); G.raspberry(t + 2.95, 0.1); },
    };
  };
})();
