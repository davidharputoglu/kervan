// Générateur pseudo-aléatoire déterministe (Mulberry32 + hachage de coordonnées)
export function hashSeed(seed: number, x = 0, y = 0): number {
  let h = (seed ^ 0x9e3779b9) >>> 0;
  h = Math.imul(h ^ (x * 374761393), 668265263) >>> 0;
  h = Math.imul(h ^ (y * 2246822519), 3266489917) >>> 0;
  h ^= h >>> 15;
  h = Math.imul(h, 2246822519) >>> 0;
  h ^= h >>> 13;
  return h >>> 0;
}

export class RNG {
  private s: number;
  constructor(seed: number) {
    this.s = seed >>> 0 || 1;
  }
  next(): number {
    this.s = (this.s + 0x6d2b79f5) >>> 0;
    let t = this.s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  int(min: number, max: number): number {
    return Math.floor(this.next() * (max - min + 1)) + min;
  }
  pick<T>(arr: T[]): T {
    return arr[Math.floor(this.next() * arr.length)];
  }
  chance(p: number): boolean {
    return this.next() < p;
  }
}

// Bruit de valeur lissé et déterministe
export function valueNoise(seed: number, x: number, y: number, period: number): number {
  const gx = x / period;
  const gy = y / period;
  const x0 = Math.floor(gx);
  const y0 = Math.floor(gy);
  const tx = gx - x0;
  const ty = gy - y0;
  const sx = tx * tx * (3 - 2 * tx);
  const sy = ty * ty * (3 - 2 * ty);
  const n00 = hashSeed(seed, x0, y0) / 4294967296;
  const n10 = hashSeed(seed, x0 + 1, y0) / 4294967296;
  const n01 = hashSeed(seed, x0, y0 + 1) / 4294967296;
  const n11 = hashSeed(seed, x0 + 1, y0 + 1) / 4294967296;
  const a = n00 + (n10 - n00) * sx;
  const b = n01 + (n11 - n01) * sx;
  return a + (b - a) * sy;
}

export function fbm(seed: number, x: number, y: number, basePeriod: number, octaves = 4): number {
  let amp = 1;
  let freq = 1 / basePeriod;
  let sum = 0;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    sum += valueNoise(seed + i * 1013, x * freq, y * freq, 1) * amp;
    norm += amp;
    amp *= 0.5;
    freq *= 2;
  }
  return sum / norm;
}
