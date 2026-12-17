import { fbm, hashSeed, RNG } from '../utils/rng';
import {
  INDUSTRY_INFO, INDUSTRY_TYPES, STATION_INFO, genTownName, industryName,
} from '../data';
import type {
  Company, GameState, Industry, IndustryType, MapGenOptions, Town, Difficulty,
} from '../types';

const RELIEF_AMP: Record<string, number> = {
  very_flat: 2.5, flat: 4.5, hilly: 8, mountainous: 12, alpine: 16,
};

function reliefScale(relief: string): number {
  return RELIEF_AMP[relief] ?? 5;
}

export function generateMapData(opts: MapGenOptions): Pick<GameState, 'size' | 'seed' | 'climate' | 'landform' | 'relief' | 'heights' | 'trees' | 'network' | 'occupied' | 'towns' | 'industries'> {
  const S = opts.size;
  const N = S * S;
  const rng = new RNG(opts.seed * 7919 + 13);
  const amp = reliefScale(opts.relief);

  // 1) Carte de bruit brut
  const raw = new Float32Array(N);
  let min = Infinity;
  let max = -Infinity;
  const basePeriod = Math.max(12, S / 4);
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      let n: number;
      if (opts.landform === 'archipelago') {
        const a = fbm(opts.seed + 101, x, y, basePeriod, 4);
        const b = fbm(opts.seed + 505, x, y, Math.max(8, S / 9), 3);
        n = a * 0.55 + b * 0.7 - 0.14;
        // Bandes d'îles douces
        const cx = x / S - 0.5;
        const cy = y / S - 0.5;
        n -= (cx * cx + cy * cy) * 0.35;
      } else if (opts.landform === 'continental') {
        const n0 = fbm(opts.seed, x, y, basePeriod, 5);
        const cx = x / S - 0.5;
        const cy = y / S - 0.5;
        const fall = 1 - (cx * cx + cy * cy) * 3.2;
        n = n0 * 0.7 + 0.3 + fall * 0.35;
      } else if (opts.landform === 'plateau') {
        const n0 = fbm(opts.seed, x, y, basePeriod, 4);
        n = Math.floor(n0 * 7) / 7 * 0.8 + n0 * 0.2 + 0.05;
      } else {
        n = fbm(opts.seed, x, y, basePeriod, 5) * 0.9 + 0.05;
      }
      raw[y * S + x] = n;
      if (n < min) min = n;
      if (n > max) max = n;
    }
  }

  // 2) Seuil d'eau par percentile
  const sorted = Array.from(raw).sort((a, b) => a - b);
  let wf = opts.waterRatio;
  if (opts.landform === 'archipelago') wf = Math.max(wf, 0.48);
  if (opts.landform === 'continental') wf = Math.min(wf, 0.12);
  const waterCount = Math.max(0, Math.min(N - 64, Math.floor(wf * N)));
  const threshold = waterCount > 0 ? sorted[waterCount] : min - 1;

  const heights = new Array<number>(N).fill(1);
  for (let i = 0; i < N; i++) {
    const v = raw[i];
    if (v <= threshold) {
      heights[i] = 0;
    } else {
      const t = (v - threshold) / Math.max(1e-6, max - threshold);
      const h = 1 + Math.round(Math.pow(t, 1.15) * amp);
      heights[i] = Math.max(1, Math.min(20, h));
    }
  }

  // 3) Rivières (descente depuis un point haut vers le bas / l'eau)
  if (opts.rivers) {
    const riverCount = Math.max(1, Math.round(S / 64));
    for (let r = 0; r < riverCount; r++) {
      // point de départ aléatoire sur une hauteur élevée
      let bx = rng.int(Math.floor(S * 0.2), Math.floor(S * 0.8));
      let by = rng.int(Math.floor(S * 0.2), Math.floor(S * 0.8));
      let best = heights[by * S + bx];
      for (let k = 0; k < 60; k++) {
        const x = rng.int(Math.floor(S * 0.15), Math.floor(S * 0.85));
        const y = rng.int(Math.floor(S * 0.15), Math.floor(S * 0.85));
        if (heights[y * S + x] > best) {
          best = heights[y * S + x];
          bx = x;
          by = y;
        }
      }
      let cx = bx;
      let cy = by;
      const maxSteps = S * 3;
      for (let s = 0; s < maxSteps; s++) {
        if (cx < 0 || cy < 0 || cx >= S || cy >= S) break;
        const idx = cy * S + cx;
        if (heights[idx] === 0) break;
        // creuser un peu (1 tuile de large)
        heights[idx] = 0;
        let nextX = cx;
        let nextY = cy;
        let lowest = heights[idx];
        const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]];
        // prefers downhill, small randomness
        if (rng.chance(0.25)) {
          const d = rng.pick(dirs);
          nextX = cx + d[0];
          nextY = cy + d[1];
          if (nextX >= 0 && nextY >= 0 && nextX < S && nextY < S) {
            if (heights[nextY * S + nextX] > 0 && heights[nextY * S + nextX] >= 1) {
              cx = nextX;
              cy = nextY;
              continue;
            }
          }
          continue;
        }
        let candLow = Infinity;
        for (const d of dirs) {
          const nx = cx + d[0];
          const ny = cy + d[1];
          if (nx < 0 || ny < 0 || nx >= S || ny >= S) continue;
          const h = heights[ny * S + nx];
          if (h === 0) {
            candLow = 0;
            nextX = nx;
            nextY = ny;
            break;
          }
          if (h < candLow) {
            candLow = h;
            nextX = nx;
            nextY = ny;
          }
        }
        if (candLow >= lowest && rng.chance(0.4)) {
          // méandre aléatoire
          const d = rng.pick(dirs);
          const nx = cx + d[0];
          const ny = cy + d[1];
          if (nx >= 0 && ny >= 0 && nx < S && ny < S) {
            cx = nx;
            cy = ny;
          }
        } else {
          cx = nextX;
          cy = nextY;
        }
      }
    }
    // Adoucir les rives : les tuiles terrestres collées à l'eau deviennent height 1
    for (let y = 1; y < S - 1; y++) {
      for (let x = 1; x < S - 1; x++) {
        const i = y * S + x;
        if (heights[i] > 1) {
          if (heights[i - 1] === 0 || heights[i + 1] === 0 || heights[i - S] === 0 || heights[i + S] === 0) {
            heights[i] = 1;
          }
        }
      }
    }
  }

  const trees = new Array<number>(N).fill(0);
  const network = new Array<number>(N).fill(0);
  const occupied = new Array<number>(N).fill(0);
  const towns: Town[] = [];
  const industries: Industry[] = [];
  const usedNames = new Set<string>();

  const isLand = (x: number, y: number) => x >= 0 && y >= 0 && x < S && y < S && heights[y * S + x] > 0;

  // 4) Villes
  const densityFactor = S / 128;
  const targetTowns = Math.round(opts.townDensity * 6.5 * densityFactor);
  const minTownGap = Math.max(5, S / (Math.sqrt(Math.max(1, targetTowns)) + 1) * 0.85);
  let attempts = 0;
  while (towns.length < targetTowns && attempts < 4000) {
    attempts++;
    const x = rng.int(3, S - 4);
    const y = rng.int(3, S - 4);
    if (!isLand(x, y)) continue;
    let ok = true;
    for (let dy = -1; dy <= 1 && ok; dy++) for (let dx = -1; dx <= 1; dx++) if (!isLand(x + dx, y + dy)) { ok = false; break; }
    if (!ok) continue;
    for (const t of towns) {
      const dx = t.x - x;
      const dy = t.y - y;
      if (dx * dx + dy * dy < minTownGap * minTownGap) { ok = false; break; }
    }
    if (!ok) continue;
    let name = genTownName(rng);
    let tries = 0;
    while (usedNames.has(name) && tries < 20) { name = genTownName(rng); tries++; }
    if (usedNames.has(name)) name += ' ' + (towns.length + 1);
    usedNames.add(name);
    const pop = rng.int(350, 1400) + rng.int(0, 3) * 250;
    const radius = 2 + Math.min(3, Math.floor(pop / 1200));
    const id = towns.length + 1;
    towns.push({ id, name, x, y, population: pop, radius, served: 0 });
    occupied[y * S + x] = 1;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= S || ny >= S) continue;
        if (dx === 0 && dy === 0) continue;
        if (dx * dx + dy * dy <= 2 && isLand(nx, ny) && occupied[ny * S + nx] === 0) occupied[ny * S + nx] = 1;
      }
    }
    // nettoyer les arbres autour
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
      const nx = x + dx; const ny = y + dy;
      if (nx >= 0 && ny >= 0 && nx < S && ny < S) trees[ny * S + nx] = 0;
    }
  }

  // 5) Industries
  const targetIndustries = Math.round(opts.industryDensity * 3.0 * densityFactor * densityFactor * 1.6);
  const wantTypes: IndustryType[] = [...INDUSTRY_TYPES];
  let indAttempts = 0;
  while (industries.length < Math.max(targetIndustries, opts.industryDensity > 0 ? Math.min(11, targetIndustries) : 0) && indAttempts < 5000) {
    indAttempts++;
    const x = rng.int(2, S - 3);
    const y = rng.int(2, S - 3);
    const idx = y * S + x;
    if (!isLand(x, y) || occupied[idx] !== 0) continue;
    let tooClose = false;
    for (const t of towns) {
      const dx = t.x - x; const dy = t.y - y;
      if (dx * dx + dy * dy < 9) { tooClose = true; break; }
    }
    if (tooClose) continue;
    for (const ind of industries) {
      const dx = ind.x - x; const dy = ind.y - y;
      if (dx * dx + dy * dy < 16) { tooClose = true; break; }
    }
    if (tooClose) continue;
    const type = industries.length < wantTypes.length ? wantTypes[industries.length] : rng.pick(wantTypes);
    const info = INDUSTRY_INFO[type];
    const id = industries.length + 1;
    const stock: Industry['stock'] = {};
    for (const o of info.outputs) stock[o] = 0;
    const ind: Industry = {
      id, type, name: `${industryName(type)} ${id}`, x, y,
      inputs: [...info.inputs], outputs: [...info.outputs], stock, produced: 0,
      productionRate: 0.85 + rng.next() * 0.35,
    };
    industries.push(ind);
    occupied[idx] = 2;
    // deuxième tuile pour les grandes usines
    if (info.outputs.length > 1 || info.inputs.length > 0) {
      const nx = x + 1;
      if (isLand(nx, y) && occupied[y * S + nx] === 0 && !towns.some((t) => Math.abs(t.x - nx) + Math.abs(t.y - y) < 3)) {
        occupied[y * S + nx] = 2;
      }
    }
    for (let dy = -1; dy <= 2; dy++) for (let dx = -1; dx <= 2; dx++) {
      const nx = x + dx; const ny = y + dy;
      if (nx >= 0 && ny >= 0 && nx < S && ny < S) trees[ny * S + nx] = 0;
    }
  }

  // 6) Arbres
  for (let i = 0; i < N; i++) {
    if (heights[i] >= 2 && occupied[i] === 0) {
      const h = hashSeed(opts.seed + 31337, i % S, Math.floor(i / S));
      if ((h % 1000) < 26) trees[i] = 1;
    }
  }

  return {
    size: S, seed: opts.seed, climate: opts.climate, landform: opts.landform,
    relief: opts.relief, heights, trees, network, occupied, towns, industries,
  };
}

export function createNewGame(
  opts: MapGenOptions,
  company: Company,
  startYear: number,
  startCash: number,
  difficulty: Difficulty,
): GameState {
  const map = generateMapData(opts);
  return {
    version: 1,
    ...map,
    stations: [],
    depots: [],
    vehicles: [],
    company: { ...company, cash: startCash, loan: 0, hqBuilt: false },
    date: { year: startYear, month: 1, day: 1 },
    difficulty,
    netVersion: 1,
    nextId: 1000,
    finance: [],
    monthIncome: 0,
    monthExpenses: 0,
    messages: [],
    mode: 'game',
    dirty: 0,
  };
}

export function tileCoords(index: number, size: number): [number, number] {
  return [index % size, Math.floor(index / size)];
}

export function stationIcon(type: keyof typeof STATION_INFO): string {
  return STATION_INFO[type].icon;
}
