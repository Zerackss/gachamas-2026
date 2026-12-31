/* Rules with no graphics in them: config checks, the draw, and reel timing. */
(function (root) {
  const MIN_GIFTS = 2, MAX_GIFTS = 10;

  // Returns a list of problems in plain words. Empty list = config is fine.
  function validate(cfg) {
    const out = [];
    const gifts = cfg && cfg.gifts;
    if (!Array.isArray(gifts)) return ["config.js needs a `gifts` list."];
    if (gifts.length < MIN_GIFTS || gifts.length > MAX_GIFTS)
      out.push(`There must be ${MIN_GIFTS} to ${MAX_GIFTS} gifts, but there are ${gifts.length}.`);
    gifts.forEach((g, i) => {
      if (!g.image) out.push(`Gift ${i + 1} has no image.`);
      if (typeof g.rate !== "number" || !isFinite(g.rate) || g.rate < 0)
        out.push(`Gift ${i + 1} needs a rate that is 0 or more.`);
    });
    if (cfg.mode === "fixed") {
      if (!Number.isInteger(cfg.fixedGift) || !gifts[cfg.fixedGift - 1])
        out.push(`fixedGift must be a whole number from 1 to ${gifts.length}.`);
    } else if (cfg.mode === "random") {
      if (!gifts.some(g => g.rate > 0)) out.push("At least one gift needs a rate above 0.");
    } else out.push('mode must be "random" or "fixed".');
    return out;
  }

  // Index of the winning gift.
  function pick(cfg, rnd = Math.random) {
    if (cfg.mode === "fixed") return cfg.fixedGift - 1;
    const total = cfg.gifts.reduce((s, g) => s + g.rate, 0);
    let r = rnd() * total, last = 0;
    for (let i = 0; i < cfg.gifts.length; i++) {
      if (cfg.gifts[i].rate <= 0) continue;
      last = i;
      if ((r -= cfg.gifts[i].rate) < 0) return i;
    }
    return last;
  }

  // List of { at, gift }: the moment (seconds) each image appears. Starts fast,
  // slows down, ends on the winner, and never shows one image twice in a row.
  function buildReel(count, winner, seconds, rnd = Math.random) {
    const FAST = 0.085, SLOW = 0.95;
    const gaps = [];
    let sum = 0;
    // Gaps built from the end backwards, so the landing always feels the same.
    for (let g = SLOW; g > FAST; g *= 0.76) { gaps.unshift(g); sum += g; }
    while (sum + FAST < seconds) { gaps.unshift(FAST); sum += FAST; }
    const scale = seconds / sum;

    const order = [winner];
    let bag = [];
    while (order.length < gaps.length + 1) {
      if (!bag.length) {
        bag = [...Array(count).keys()];
        for (let i = count - 1; i > 0; i--) {
          const j = Math.floor(rnd() * (i + 1));
          [bag[i], bag[j]] = [bag[j], bag[i]];
        }
      }
      let k = bag.findIndex(g => g !== order[0]);
      if (k < 0) { bag = []; continue; }
      order.unshift(bag.splice(k, 1)[0]);
    }
    let at = 0;
    return order.map((gift, i) => {
      const step = { at, gift };
      at += (gaps[i] || 0) * scale;
      return step;
    });
  }

  root.GameLogic = { validate, pick, buildReel };
  if (typeof module !== "undefined") module.exports = root.GameLogic;
})(typeof window !== "undefined" ? window : globalThis);
