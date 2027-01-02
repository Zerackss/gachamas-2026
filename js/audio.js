/* Quiet effects, all generated in the browser. There are no sound files. */
(function () {
  let ctx, master, noise, fireGain, muted = false, nextPop = 0, gags, motor;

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
    alarm: t => { tone(t, 233, 0.5, 0.05, "sawtooth", 175); tone(t, 116, 0.6, 0.12, "triangle", 87); },
    died: t => { hiss(t, 0.5, 2600, 0.3, 0.6, 200); tone(t, 82, 3.2, 0.3, "sine", 36); [110, 131, 156].forEach(f => tone(t + 0.35, f, 3.4, 0.07, "triangle", f * 0.94)); },
    star: t => tone(t, 1175, 0.4, 0.05, "sine", 1568),
    reveal: t => { [523, 659, 784, 1047, 1319].forEach((f, i) => { tone(t + i * 0.07, f, 1.7, 0.07, "triangle"); tone(t + i * 0.07, f * 2, 1.1, 0.02); }); hiss(t, 1.1, 3000, 0.05, 0.6, 8000); },
  };

  window.Sound = {
    start,
    play(name) { if (ctx && !muted) sounds[name](ctx.currentTime + 0.005); },
    toggle() { muted = !muted; if (ctx) master.gain.setTargetAtTime(muted ? 0 : 0.5, ctx.currentTime, 0.03); return muted; },
    crash(kind, force) { return ctx && !muted ? gags.crash(kind, force) : null; },
    horn() { if (ctx && !muted) gags.horn(); },
    holler() { if (ctx && !muted) gags.holler(); },
    drive(speed) {                                       // the electric hum, 0 to stop
      if (!ctx || !motor && !speed) return;
      if (!motor) { const g = ctx.createGain(), o = ["triangle", "sine"].map(type => { const q = ctx.createOscillator(); q.type = type; q.connect(g); q.start(); return q; }); g.gain.value = 0; g.connect(master); motor = { g, o }; }
      const v = Math.abs(speed), now = ctx.currentTime; motor.g.gain.setTargetAtTime(v > 0.1 ? 0.012 + v * 0.0022 : 0, now, 0.08); motor.o[0].frequency.setTargetAtTime(95 + v * 34, now, 0.06); motor.o[1].frequency.setTargetAtTime(192 + v * 71, now, 0.06);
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
