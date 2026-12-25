// Deterministic seeded PRNG and continuous 2D fractal & ridge noise.
export function createRng(seed) {
  let s = seed >>> 0;
  return {
    next() {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
    range(min, max) { return min + (max - min) * this.next(); },
    int(min, max) { return Math.floor(this.range(min, max + 1)); },
    pick(list) { return list[Math.floor(this.next() * list.length)]; },
  };
}

function hash2D(ix, iz, seed) {
  let h = (Math.imul(ix, 374761393) + Math.imul(iz, 668265263) + Math.imul(seed, 1442695041)) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export function valueNoise2D(x, z, seed = 1) {
  const ix = Math.floor(x), iz = Math.floor(z), dx = x - ix, dz = z - iz;
  const fx = dx * dx * (3 - 2 * dx), fz = dz * dz * (3 - 2 * dz);
  const a = hash2D(ix, iz, seed) + (hash2D(ix + 1, iz, seed) - hash2D(ix, iz, seed)) * fx;
  const b = hash2D(ix, iz + 1, seed) + (hash2D(ix + 1, iz + 1, seed) - hash2D(ix, iz + 1, seed)) * fx;
  return (a + (b - a) * fz) * 2 - 1;
}

export function fbm2D(x, z, seed = 1, octaves = 4) {
  let total = 0, amp = 0.5, freq = 1, norm = 0;
  for (let i = 0; i < octaves; i++) { total += valueNoise2D(x * freq, z * freq, seed + i * 97) * amp; norm += amp; amp *= 0.5; freq *= 2.04; }
  return total / norm;
}

export function ridgeNoise2D(x, z, seed = 17, octaves = 3) {
  let total = 0, amp = 0.5, freq = 1, norm = 0;
  for (let i = 0; i < octaves; i++) { const n = 1 - Math.abs(valueNoise2D(x * freq, z * freq, seed + i * 131)); total += n * n * amp; norm += amp; amp *= 0.5; freq *= 2.1; }
  return total / norm;
}
