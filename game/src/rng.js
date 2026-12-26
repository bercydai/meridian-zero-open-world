// Seeded PRNG & 2D fractal/ridge noise.
export function createRng(seed) {
  let s = seed >>> 0;
  return {
    next() { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; },
    range(a, b) { return a + (b - a) * this.next(); }, int(a, b) { return Math.floor(this.range(a, b + 1)); },
  };
}
const h2 = (x, z, s) => { let h = (Math.imul(x, 374761393) + Math.imul(z, 668265263) + Math.imul(s, 1442695041)) >>> 0; h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export function valueNoise2D(x, z, s = 1) {
  const ix = Math.floor(x), iz = Math.floor(z), dx = x - ix, dz = z - iz, fx = dx * dx * (3 - 2 * dx), fz = dz * dz * (3 - 2 * dz);
  const a = h2(ix, iz, s) + (h2(ix + 1, iz, s) - h2(ix, iz, s)) * fx, b = h2(ix, iz + 1, s) + (h2(ix + 1, iz + 1, s) - h2(ix, iz + 1, s)) * fx;
  return (a + (b - a) * fz) * 2 - 1;
}
export function fbm2D(x, z, s = 1, o = 4) { let t = 0, a = 0.5, f = 1, n = 0; for (let i = 0; i < o; i++) { t += valueNoise2D(x * f, z * f, s + i * 97) * a; n += a; a *= 0.5; f *= 2.04; } return t / n; }
export function ridgeNoise2D(x, z, s = 17, o = 3) { let t = 0, a = 0.5, f = 1, n = 0; for (let i = 0; i < o; i++) { const v = 1 - Math.abs(valueNoise2D(x * f, z * f, s + i * 131)); t += v * v * a; n += a; a *= 0.5; f *= 2.1; } return t / n; }
