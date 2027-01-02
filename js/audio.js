/* Quiet effects, all generated in the browser. There are no sound files. */
(function () {
  let ctx, master, noise, fireGain, muted = false, nextPop = 0, gags, motor, band;

  function start() {                                     // browsers require a click or key first
    if (ctx) { if (ctx.state === "suspended") ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = muted ? 0 : 0.5; master.connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // Low rumble under the crackle.
    fireGain = ctx.createGain(); fireGain.gain.value = 0; fireGain.connect(master);
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noise; s.loop = true; f.type = "lowpass"; f.frequency.value = 260; g.gain.value = 0.22;
    s.connect(f).connect(g).connect(fireGain); s.start();
    gags = window.buildGags(ctx, master);                 // the car, see gags.js
  }

  function hiss(when, len, freq, vol, q = 1, to = freq, out = master) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noise; f.type = "bandpass"; f.Q.value = q;
    f.frequency.setValueAtTime(freq, when); f.frequency.exponentialRampToValueAtTime(to, when + len);
    g.gain.setValueAtTime(vol, when); g.gain.exponentialRampToValueAtTime(0.0001, when + len);
    s.connect(f).connect(g).connect(out); s.start(when, Math.random() * 1.5, len + 0.05);
  }
  function tone(when, freq, len, vol, type = "sine", to = freq) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, when); o.frequency.exponentialRampToValueAtTime(to, when + len);
    g.gain.setValueAtTime(0.0001, when); g.gain.exponentialRampToValueAtTime(vol, when + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, when + len);
    o.connect(g).connect(master); o.start(when); o.stop(when + len + 0.05);
  }

  const sounds = {
    step: t => hiss(t, 0.07, 210, 0.16, 1.5),
    jump: t => hiss(t, 0.16, 300, 0.09, 1, 800),
    land: t => hiss(t, 0.11, 170, 0.3, 1.4),
    crunch: t => { hiss(t, 0.08, 1500, 0.07, 0.8, 700); hiss(t + 0.05, 0.07, 900, 0.07, 0.9, 500); },
    door: t => { hiss(t, 0.09, 700, 0.14, 2); tone(t + 0.05, 240, 0.7, 0.014, "triangle", 330); hiss(t + 0.1, 0.9, 500, 0.06, 0.7, 1200); },
    fall: t => { hiss(t, 2.4, 350, 0.02, 0.6, 2200); hiss(t + 0.5, 1.9, 700, 0.2, 0.6, 2600); },
    sit: t => { hiss(t, 0.3, 420, 0.1, 1, 200); tone(t + 0.06, 190, 0.18, 0.018, "triangle", 150); },
    chirp: t => { tone(t, 420, 0.16, 0.045, "triangle", 760); tone(t + 0.13, 740, 0.14, 0.03, "triangle", 600); },
    purr: t => { for (let i = 0; i < 80; i++) { const at = i * 0.04, breath = 0.55 + 0.45 * Math.sin(at * 4.2); hiss(t + at, 0.036, 210 + breath * 70, 0.34 * breath * Math.min(1, i / 8, (80 - i) / 12), 1.6); } },
    pickup: t => { tone(t, 330, 0.25, 0.07, "sine", 520); hiss(t, 0.3, 500, 0.06, 1, 1400); },
    loosen: t => hiss(t, 0.28, 1400, 0.1, 1.4, 3000),
    ribbon: t => hiss(t, 0.42, 1000, 0.13, 1.2, 4600),
    tear: t => { for (let i = 0; i < 9; i++) hiss(t + i * 0.03 + Math.random() * 0.012, 0.05, 1900 + Math.random() * 2600, 0.17, 0.8); },
    crack: t => { hiss(t, 0.12, 320, 0.25, 2); tone(t + 0.05, 440, 0.7, 0.05, "sine", 660); },
    open: t => { hiss(t, 0.7, 400, 0.14, 0.8, 5000); [392, 523, 659, 784].forEach((f, i) => tone(t + i * 0.08, f, 0.9, 0.06, "triangle")); },
    tick: t => tone(t, 880, 0.05, 0.04, "triangle"),
    slow: t => { tone(t, 660, 0.14, 0.07, "triangle"); hiss(t, 0.04, 1800, 0.05, 2); },
    topple: t => { for (let i = 0; i < 5; i++) hiss(t + i * 0.09, 0.05, 900, 0.05, 1, 600); [0.95, 1.02, 1.1, 1.22].forEach((at, i) => { hiss(t + at, 0.16, 190 + i * 40, 0.32 - i * 0.05, 1.2, 120); hiss(t + at, 0.12, 1300, 0.08, 0.8, 600); }); tone(t + 1.5, 392, 0.3, 0.05, "triangle", 330); tone(t + 1.85, 311, 0.7, 0.05, "triangle", 208); },
    alarm: t => { tone(t, 233, 0.5, 0.05, "sawtooth", 175); tone(t, 116, 0.6, 0.12, "triangle", 87); },
    died: t => { hiss(t, 0.5, 2600, 0.3, 0.6, 200); tone(t, 82, 3.2, 0.3, "sine", 36); [110, 131, 156].forEach(f => tone(t + 0.35, f, 3.4, 0.07, "triangle", f * 0.94)); },
    star: t => tone(t, 1175, 0.4, 0.05, "sine", 1568),
    reveal: t => { [523, 659, 784, 1047, 1319].forEach((f, i) => { tone(t + i * 0.07, f, 1.7, 0.07, "triangle"); tone(t + i * 0.07, f * 2, 1.1, 0.02); }); hiss(t, 1.1, 3000, 0.05, 0.6, 8000); },
  };

  // The car's engine. Each turn has two strong beats and weaker ones between them, which makes it rumble and not hum.
  const GEARS = [3.6, 7.2, 14, 19, 30, 52];                  // the top speed of each, in metres a second
  function engine() {
    const out = ctx.createGain(), tone = ctx.createOscillator(), soft = ctx.createBiquadFilter(), power = ctx.createGain(), wind = ctx.createBufferSource(), air = ctx.createBiquadFilter(), road = ctx.createGain(), lump = ctx.createGain();
    const N = 33, im = new Float32Array(N), re = new Float32Array(N); for (let i = 1; i < N; i++) { const a = (i % 2 ? 0.3 : 1) / i ** 0.75, b = i * i * 2.4; re[i] = a * Math.cos(b); im[i] = a * Math.sin(b); }
    tone.setPeriodicWave(ctx.createPeriodicWave(re, im)); tone.frequency.value = 14; soft.type = air.type = "lowpass"; soft.frequency.value = 270; soft.Q.value = 0.6; air.frequency.value = 260; air.Q.value = 0.3;
    wind.buffer = noise; wind.loop = true; out.gain.value = power.gain.value = road.gain.value = 0; lump.gain.value = 9;
    tone.connect(soft).connect(power).connect(out); wind.connect(air).connect(road).connect(out); out.connect(master);
    const shake = ctx.createBiquadFilter(); shake.type = "lowpass"; shake.frequency.value = 6; wind.connect(shake).connect(lump).connect(tone.frequency);   // never perfectly steady
    tone.start(); wind.start(); document.addEventListener("visibilitychange", () => { if (document.hidden) Sound.drive(); });
    return { out, tone, soft, power, road, air, gear: 0, shift: -9 };
  }

  // The Lotl Squad plays the chorus of its own song, "Squad Up", as bebop: the tune twice, then a solo made up on the spot
  // over the same chords, never the same one twice, and round again. 32 beats each time through.
  const TUNE = [[0, 62, 1.6], [6, 60, 0.9], [7, 62, 0.9], [8, 60, 1.8], [12, 63, 0.9], [13, 62, 0.8], [14, 60, 0.9], [15, 62, 0.8],                 // tryna squad up? tryna squad up? water dog was
    [16, 58, 1.4], [18, 58, 1.4], [20, 58, 0.9], [21, 55, 0.9], [22, 58, 0.9], [23, 62, 0.8], [24, 55, 1.8], [28, 67, 0.9], [29, 67, 0.8], [30, 65, 0.9], [31, 67, 0.8],   // rhymin' from the time I was a pup. little god of
    [32, 65, 0.9], [33, 62, 0.8], [34, 62, 1.5], [36, 62, 0.9], [37, 62, 0.8], [38, 60, 0.9], [39, 62, 0.8], [40, 62, 1.8], [44, 62, 0.9], [45, 60, 0.8], [46, 60, 0.9], [47, 62, 0.8],   // monsters and you kept me in a cup. you gotta squad
    [48, 60, 1.6], [52, 62, 0.9], [53, 60, 0.8], [54, 60, 0.9], [55, 62, 0.8], [56, 60, 1.8]], PICKUP = [[62, 60, 0.9], [63, 60, 0.8]];   // up! gotta squad up
  const SHOUTS = [[4, 70, 1.2], [10, 70, 1.2], [26, 70, 1], [27, 74, 1], [42, 72, 1.2], [50, 70, 0.9], [51, 67, 1], [58, 74, 0.9], [59, 70, 1.6]];   // hey, yuh, hoo, nah, yeah, woah
  const CHORDS = [[10, "major"], [2, "minor"], [7, "minor"], [5, "seventh"], [10, "major"], [7, "minor"], [0, "minor"], [5, "seventh"]], SCALES = { minor: [0, 2, 3, 5, 7, 9, 10], seventh: [0, 2, 4, 5, 7, 9, 10, 11], major: [0, 2, 4, 5, 7, 8, 9, 11] }, TONES = { minor: [0, 3, 7, 10], seventh: [0, 4, 7, 10], major: [0, 4, 7, 11] }, QUICK = 60 / 176;
  function note(out, when, key, len, vol, type, dark) {
    const o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain(), hz = 440 * 2 ** ((key - 69) / 12); o.type = type; o.frequency.setValueAtTime(hz * 0.965, when); o.frequency.exponentialRampToValueAtTime(hz, when + 0.035); f.type = "lowpass"; f.Q.value = 1.5; f.frequency.setValueAtTime(dark * 1.7, when); f.frequency.exponentialRampToValueAtTime(dark, when + len);
    g.gain.setValueAtTime(0.0001, when); g.gain.exponentialRampToValueAtTime(vol, when + 0.014); g.gain.setTargetAtTime(0.0001, when + len * 0.75, 0.03); o.connect(f).connect(g).connect(out); o.start(when); o.stop(when + len + 0.15);
  }
  function play(n, t) {                                  // beat n, which starts at t. It opens with a count of four, from -4
    const turn = ((n % 128) + 128) % 128, place = turn % 32 * 2, tune = n >= 0 && turn < 64, both = turn >= 32 && turn < 64;
    const sing = (list, type, up, vol, dark) => { for (const [p, key, len] of list) if (p >> 1 === place >> 1) note(band.out, t + (p % 2) * QUICK * 0.64, key + up, len * QUICK * 0.5, vol, type, dark); };
    if (n < 0 || turn === 127 || turn === 31) sing(PICKUP, "sawtooth", 12, 0.14, 1500);
    if (n < 0) { hiss(t, 0.035, 2600, 0.25, 3, 2200, band.out); return; }
    if (tune) { sing(TUNE, "sawtooth", 12, 0.15, 1500); sing(SHOUTS, "square", 0, 0.07, 1100); if (both) sing(TUNE, "triangle", 0, 0.13, 1800); if (n % 4 === 2) { hiss(t, 0.05, 1900, 0.3, 2.5, 1500, band.out); hiss(t + 0.012, 0.07, 2400, 0.16, 2, 1700, band.out); } }   // and snaps
    const [root, mood] = CHORDS[(n >> 2) % 8], next = CHORDS[((n >> 2) + 1) % 8][0], b = n % 4, tones = TONES[mood], R = Math.random, low = 36 + root, goal = 36 + next;
    note(band.out, t, b === 0 ? low : b === 3 ? goal + (goal > low ? -1 : 1) : low + tones[b === 1 ? 1 + (R() * 2 | 0) : 2], QUICK * 0.9, 0.34, "triangle", 700);
    hiss(t, 0.16, 7600, b % 2 ? 0.1 : 0.07, 1.2, 7000, band.out); if (b % 2) { hiss(t + QUICK * 0.66, 0.1, 7600, 0.06, 1.2, 7000, band.out); hiss(t, 0.04, 4200, 0.07, 1, 4200, band.out); }
    if (tune || turn === 127) { band.rest = 1; band.left = 14; band.key = 74; return; }
    for (const off of [0, 1]) {                          // two swung notes to a beat
      if (band.rest > 0) { band.rest--; continue; }
      if (--band.left < 0) { band.left = 9 + R() * 14 | 0; band.rest = 2 + R() * 5 | 0; continue; }
      const fits = (k, list) => list.includes(((k - root) % 12 + 12) % 12), list = off ? SCALES[mood] : tones; if (R() < 0.13 || band.key > 82) band.way = -1; else if (R() < 0.13 || band.key < 62) band.way = 1;
      let k = band.key + band.way * (R() < 0.12 ? 4 : 1); while (!fits(k, list)) k += band.way; band.key = k; const at = t + off * QUICK * 0.64;
      if (!off && R() < 0.1) { note(band.out, at, k + 2, 0.06, 0.1, "sawtooth", 1500); note(band.out, at + 0.07, k, QUICK * 0.5, 0.13, "sawtooth", 1300); } else note(band.out, at, k, band.left ? QUICK * (off ? 0.34 : 0.6) : QUICK * 1.5, off ? 0.145 : 0.12, "sawtooth", 1300);
    }
  }

  window.Sound = {
    start,
    play(name) { if (ctx && !muted) sounds[name](ctx.currentTime + 0.005); },
    toggle() { muted = !muted; if (ctx) master.gain.setTargetAtTime(muted ? 0 : 0.5, ctx.currentTime, 0.03); return muted; },
    crash(kind, force) { return ctx && !muted ? gags.crash(kind, force) : null; },
    jazz(level) {                                        // called every frame near the band. Says which beat it is on, or null without sound
      if (!ctx || ctx.state !== "running") return null;
      const now = ctx.currentTime; if (!band) { band = { out: ctx.createGain(), next: 0, start: -1e4, key: 72, way: 1, left: 12, rest: 0 }; band.out.gain.value = 0; band.out.connect(master); }
      band.out.gain.setTargetAtTime(level, now, 0.15); if (level <= 0) { band.start = -1e4; band.next = 0; return now / QUICK; }   // out of earshot, so next time it starts from the top
      if (band.start + band.next * QUICK < now - 0.25) { band.start = now + 0.1 + 4 * QUICK; band.next = -4; }
      while (band.start + band.next * QUICK < now + 0.2) { play(band.next, Math.max(now, band.start + band.next * QUICK)); band.next++; }
      return Math.max(0, (now - band.start) / QUICK + 4);
    },
    horn() { if (ctx && !muted) gags.horn(); },
    holler() { if (ctx && !muted) gags.holler(); },
    // The car: a low engine with six gears, and the road and wind under it. gas: -1 to 1. slip: 1 on ice, where the road goes silent. Without a speed it goes quiet
    drive(speed, gas = 0, slip = 0) {
      if (!ctx || !motor && speed === undefined) return;
      const now = ctx.currentTime, set = (p, v, k) => p.setTargetAtTime(v, now, k);
      if (!motor) motor = engine();
      if (speed === undefined) { set(motor.out.gain, 0, 0.08); return; }
      const v = Math.abs(speed), push = v > 0.3 ? Math.max(0, gas * Math.sign(speed)) : Math.abs(gas), m = motor;   // braking is not pushing
      if (v > GEARS[m.gear] && m.gear < 5) { m.gear++; m.shift = now; } else if (m.gear && v < GEARS[m.gear - 1] * 0.78) m.gear--;
      const turns = Math.max(850 + push * 450, v / GEARS[m.gear] * 2700), load = now - m.shift < 0.2 ? 0.1 : push;   // it lets go for a moment while it changes gear
      set(m.out.gain, 1, 0.1); set(m.tone.frequency, turns / 60, 0.07); set(m.soft.frequency, 210 + turns * 0.07 + load * 230, 0.09);
      set(m.power.gain, 0.1 + load * 0.13, 0.07); set(m.road.gain, Math.min(1.5, v / 22) ** 1.4 * 0.3 * (1 - slip * 0.75), 0.1); set(m.air.frequency, 260 + v * 22, 0.2);
    },
    fire(level) {                                        // called every frame, louder near the TV
      if (!ctx || ctx.state !== "running") return;
      const now = ctx.currentTime;
      fireGain.gain.setTargetAtTime(level, now, 0.2);
      if (now > nextPop) {
        if (nextPop) hiss(now, 0.012 + Math.random() * 0.035, 900 + Math.random() * 3200, 0.12 + Math.random() * 0.35, 2, 700, fireGain);
        nextPop = now + 0.04 + Math.random() ** 2.5 * 0.7;
      }
    },
  };
})();
