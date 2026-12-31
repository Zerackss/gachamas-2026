/* Plays animated GIF and WebP files on 3D surfaces. Browsers only hand WebGL a
   still picture, so this splits the file into its frames (each one a small
   still GIF or WebP that the browser decodes) and draws them on time. */
(function () {
  const text = (b, i, n) => String.fromCharCode(...b.subarray(i, i + n));
  const u16 = (b, i) => b[i] | b[i + 1] << 8, u24 = (b, i) => u16(b, i) | b[i + 2] << 16, u32 = (b, i) => (u24(b, i) | b[i + 3] << 24) >>> 0;

  // A frame is { blob, x, y, w, h, ms, dispose: "keep" | "clear" | "restore", blend }.
  function gif(b) {
    const table = f => (f & 0x80 ? 3 << ((f & 7) + 1) : 0);
    const out = { w: u16(b, 6), h: u16(b, 8), frames: [] };
    const palette = b.subarray(13, 13 + table(b[10]));
    const skip = i => { while (b[i]) i += b[i] + 1; return i + 1; };
    let i = 13 + palette.length, control = null;
    while (i < b.length && b[i] !== 0x3b) {
      if (b[i] === 0x21) {
        const end = skip(i + 2);
        if (b[i + 1] === 0xf9) control = b.subarray(i, end);
        i = end;
      } else if (b[i] === 0x2c) {
        const end = skip(i + 10 + table(b[i + 9]) + 1), size = b.slice(i + 5, i + 9);
        const head = new Uint8Array([71, 73, 70, 56, 57, 97, ...size, b[10], 0, 0]);
        const place = new Uint8Array([0x2c, 0, 0, 0, 0, ...size]);
        const ms = control ? u16(control, 4) * 10 : 100, d = control ? control[3] >> 2 & 7 : 0;
        out.frames.push({
          blob: new Blob([head, palette, control || new Uint8Array(0), place, b.subarray(i + 9, end), new Uint8Array([0x3b])], { type: "image/gif" }),
          x: u16(b, i + 1), y: u16(b, i + 3), w: u16(b, i + 5), h: u16(b, i + 7),
          ms: ms > 10 ? ms : 100, dispose: d === 2 ? "clear" : d === 3 ? "restore" : "keep", blend: true,
        });
        control = null; i = end;
      } else break;
    }
    return out;
  }

  function webp(b) {
    const out = { w: 0, h: 0, frames: [] };
    const le = (n, size) => Array.from({ length: size }, (_, k) => n >>> k * 8 & 255);
    const chunk = (id, body) => [...id].map(c => c.charCodeAt(0)).concat(le(body.length, 4), body);
    for (let i = 12; i + 8 <= b.length;) {
      const id = text(b, i, 4), size = u32(b, i + 4), p = i + 8;
      if (id === "VP8X") { out.w = u24(b, p + 4) + 1; out.h = u24(b, p + 7) + 1; }
      if (id === "ANMF") {
        const w = u24(b, p + 6) + 1, h = u24(b, p + 9) + 1, flags = b[p + 15], data = b.subarray(p + 16, p + size);
        const extra = text(data, 0, 4) === "ALPH" ? chunk("VP8X", [0x10, 0, 0, 0, ...le(w - 1, 3), ...le(h - 1, 3)]) : [];
        const head = [82, 73, 70, 70, ...le(4 + extra.length + data.length, 4), 87, 69, 66, 80, ...extra];
        out.frames.push({
          blob: new Blob([new Uint8Array(head), data], { type: "image/webp" }),
          x: u24(b, p) * 2, y: u24(b, p + 3) * 2, w, h,
          ms: Math.max(20, u24(b, p + 12) || 100), dispose: flags & 1 ? "clear" : "keep", blend: !(flags & 2),
        });
      }
      i = p + size + (size & 1);
    }
    return out;
  }

  // Returns the frames, or null for anything that is not an animation.
  function parse(buffer) {
    const b = new Uint8Array(buffer);
    const a = text(b, 0, 3) === "GIF" ? gif(b) : text(b, 0, 4) === "RIFF" && text(b, 8, 4) === "WEBP" ? webp(b) : null;
    return a && a.frames.length > 1 ? a : null;
  }

  // Draws frames in order onto a canvas. Call update(seconds) every tick; it
  // returns true when the canvas changed. Only one frame is decoded ahead.
  function player(anim) {
    const canvas = document.createElement("canvas"); canvas.width = anim.w; canvas.height = anim.h;
    const ctx = canvas.getContext("2d", { willReadFrequently: false });
    let index = -1, ready = null, due = 0, before = null, saved = null;
    const fetchNext = () => {
      const i = (index + 1) % anim.frames.length;
      return createImageBitmap(anim.frames[i].blob).then(bmp => { ready = { i, bmp }; });
    };
    function step() {
      const { i, bmp } = ready, f = anim.frames[i]; ready = null;
      if (i === 0) ctx.clearRect(0, 0, anim.w, anim.h);
      else if (before && before.dispose === "clear") ctx.clearRect(before.x, before.y, before.w, before.h);
      else if (before && before.dispose === "restore" && saved) ctx.putImageData(saved, 0, 0);
      saved = f.dispose === "restore" ? ctx.getImageData(0, 0, anim.w, anim.h) : null;
      if (!f.blend) ctx.clearRect(f.x, f.y, f.w, f.h);
      ctx.drawImage(bmp, f.x, f.y); bmp.close();
      index = i; before = f;
      return f;
    }
    return {
      canvas, step, fetchNext,
      update(t) {
        if (!ready || t < due) return false;
        const f = step();
        due = (t - due > 0.5 ? t : due) + f.ms / 1000;   // stay on time, but do not race after a pause
        fetchNext().catch(e => console.warn("Animation stopped:", e));
        return true;
      },
    };
  }

  window.Animated = { parse, player };
})();
