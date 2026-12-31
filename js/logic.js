/* Rules with no graphics in them: config checks, the draw, and reel timing. */
(function (root) {
  const MIN_GIFTS = 2, MAX_GIFTS = 10, MAX_PITY = 89;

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
    if (cfg.startingPity !== undefined && !(Number.isInteger(cfg.startingPity) && cfg.startingPity >= 0 && cfg.startingPity <= MAX_PITY))
      out.push(`startingPity must be a whole number from 0 to ${MAX_PITY}.`);
    if (cfg.countPity !== undefined && typeof cfg.countPity !== "boolean") out.push("countPity must be true or false.");
    return out;
  }

  // Index of the winning gift. At full pity every 5 star gift is equally likely, whatever its rate.
  function pick(cfg, rnd = Math.random, pity = 0) {
    if (cfg.mode === "fixed") return cfg.fixedGift - 1;
    if (pity >= MAX_PITY) {
      const top = [...cfg.gifts.keys()].filter(i => cfg.gifts[i].rarity === 5);
      if (top.length) return top[Math.min(top.length - 1, Math.floor(rnd() * top.length))];
    }
    const total = cfg.gifts.reduce((s, g) => s + g.rate, 0);
    let r = rnd() * total, last = 0;
    for (let i = 0; i < cfg.gifts.length; i++) {
      if (cfg.gifts[i].rate <= 0) continue;
      last = i;
      if ((r -= cfg.gifts[i].rate) < 0) return i;
    }
    return last;
  }

  // Pity for the next draw, after `pulls` finished ones. It is also the number printed on the lid.
  function pity(cfg, pulls) {
    const start = cfg.startingPity ?? MAX_PITY;
    return cfg.countPity === false ? start : (start + pulls) % (MAX_PITY + 1);
  }

  // List of { at, gift }: the moment (seconds) each image appears. Starts fast,
  // slows down, ends on the winner, and never shows one image twice in a row.
  function buildReel(count, winner, seconds, rnd = Math.random) {
    const FAST = 0.1, SLOW = 0.95;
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

  root.GameLogic = { validate, pick, pity, buildReel };
  if (typeof module !== "undefined") module.exports = root.GameLogic;
})(typeof window !== "undefined" ? window : globalThis);
