import type {
  CargoId, GameState, Industry, IndustryType, Station, StationType, TransportMode,
  Vehicle, VehicleModel, Town, Difficulty,
} from '../types';
import {
  CARGO_INFO, DIFFICULTY_INFO, FREIGHT_CARGO, INDUSTRY_INFO, MODE_NET, MODE_NET as _MN,
  NET_INFO, STATION_INFO, TOWN_ACCEPTS, VEHICLE_MODELS, genTownName, gradeFor, industryName,
} from '../data';
import { RNG } from '../utils/rng';
import { t } from '../i18n';
import { tileCoords } from './mapgen';

export const DAY_SECONDS = 0.6;
export const MAX_LOAN = 2_000_000;
const CARGO_CAP = 1500;

export interface ActionResult {
  ok: boolean;
  reason?: string;
  count?: number;
  cost?: number;
}

const modelById = new Map<string, VehicleModel>(VEHICLE_MODELS.map((m) => [m.id, m]));
export function getModel(id: string): VehicleModel | undefined {
  return modelById.get(id);
}

function pathLength(path: number[], size: number): number {
  let len = 0;
  for (let i = 0; i < path.length - 1; i++) {
    const [ax, ay] = tileCoords(path[i], size);
    const [bx, by] = tileCoords(path[i + 1], size);
    len += Math.hypot(bx - ax, by - ay);
  }
  return len;
}

function locateOnPath(path: number[], size: number, pos: number): { x: number; z: number; heading: number } {
  if (path.length === 0) return { x: 0, z: 0, heading: 0 };
  let remaining = Math.max(0, pos);
  for (let i = 0; i < path.length - 1; i++) {
    const [ax, ay] = tileCoords(path[i], size);
    const [bx, by] = tileCoords(path[i + 1], size);
    const x0 = ax + 0.5, y0 = ay + 0.5, x1 = bx + 0.5, y1 = by + 0.5;
    const seg = Math.hypot(x1 - x0, y1 - y0) || 1;
    if (remaining <= seg || i === path.length - 2) {
      const f = Math.max(0, Math.min(1, remaining / seg));
      return { x: x0 + (x1 - x0) * f, z: y0 + (y1 - y0) * f, heading: Math.atan2(y1 - y0, x1 - x0) };
    }
    remaining -= seg;
  }
  const [lx, ly] = tileCoords(path[path.length - 1], size);
  return { x: lx + 0.5, z: ly + 0.5, heading: 0 };
}

// --- Tas binaire pour A* ---
class MinHeap {
  private items: { f: number; idx: number }[] = [];
  push(f: number, idx: number) {
    this.items.push({ f, idx });
    let i = this.items.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (this.items[p].f <= this.items[i].f) break;
      [this.items[p], this.items[i]] = [this.items[i], this.items[p]];
      i = p;
    }
  }
  pop(): { f: number; idx: number } | undefined {
    if (this.items.length === 0) return undefined;
    const top = this.items[0];
    const last = this.items.pop()!;
    if (this.items.length > 0) {
      this.items[0] = last;
      let i = 0;
      const n = this.items.length;
      for (;;) {
        const l = i * 2 + 1, r = l + 1;
        let s = i;
        if (l < n && this.items[l].f < this.items[s].f) s = l;
        if (r < n && this.items[r].f < this.items[s].f) s = r;
        if (s === i) break;
        [this.items[s], this.items[i]] = [this.items[i], this.items[s]];
        i = s;
      }
    }
    return top;
  }
  get size() {
    return this.items.length;
  }
}

export interface ScoreInfo {
  score: number;
  grade: string;
  fleet: number;
  stations: number;
  profit: number;
  loan: number;
  hq: number;
}

export function computeScore(state: GameState): ScoreInfo {
  let fleet = 0;
  for (const v of state.vehicles) {
    const m = getModel(v.modelId);
    if (m) fleet += m.price * Math.max(0.35, 1 - v.age / 9000) * 0.6;
  }
  const stations = state.stations.length * 30000;
  const hq = state.company.hqBuilt ? 150000 : 0;
  const last = state.finance[state.finance.length - 1];
  const profit = last ? last.profit : state.monthIncome - state.monthExpenses;
  const value = state.company.cash + fleet + stations + hq + 80000 + profit * 8 - state.company.loan * 0.6;
  const score = Math.max(0, Math.min(1000, Math.round(value / 9000)));
  return { score, grade: gradeFor(score), fleet, stations, profit, loan: state.company.loan, hq };
}

export class Engine {
  state: GameState;
  speed = 1;
  uiVersion = 0;
  private listeners = new Set<() => void>();
  private pathCache = new Map<string, number[] | null>();
  private rng: RNG;
  private dayAcc = 0;
  private warned = new Set<number>();

  constructor(state: GameState) {
    this.state = state;
    this.rng = new RNG((state.seed ^ 0x5f3759df) + state.nextId);
  }

  subscribe(fn: () => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  notify() {
    this.uiVersion++;
    this.listeners.forEach((l) => l());
  }

  addMessage(text: string, kind: 'info' | 'good' | 'bad' = 'info') {
    const s = this.state;
    s.messages.push({ id: s.nextId++, text, kind });
    if (s.messages.length > 30) s.messages.splice(0, s.messages.length - 30);
  }

  // ---------- Utilitaires de carte ----------
  idx(x: number, y: number): number {
    return y * this.state.size + x;
  }
  inBounds(x: number, y: number): boolean {
    return x >= 0 && y >= 0 && x < this.state.size && y < this.state.size;
  }
  costOf(base: number): number {
    return Math.round(base * DIFFICULTY_INFO[this.state.difficulty].build);
  }
  stationAt(x: number, y: number): Station | undefined {
    return this.state.stations.find((s) => s.x === x && s.y === y);
  }

  private passable(mode: TransportMode, tileIdx: number): boolean {
    const net = MODE_NET[mode];
    if (net === 'air') return true;
    if (net === 'sea') return this.state.heights[tileIdx] === 0 || this.state.network[tileIdx] === 6;
    const v = NET_INFO[net].netMap;
    return this.state.network[tileIdx] === v;
  }

  findPath(mode: TransportMode, fromIdx: number, toIdx: number): number[] | null {
    const net = MODE_NET[mode];
    if (net === 'air') return [fromIdx, toIdx];
    if (fromIdx === toIdx) return [fromIdx, toIdx];
    const S = this.state.size;
    const N = S * S;
    const gScore = new Float32Array(N).fill(Infinity);
    const cameFrom = new Int32Array(N).fill(-1);
    const closed = new Uint8Array(N);
    const tx = toIdx % S;
    const ty = Math.floor(toIdx / S);
    const heap = new MinHeap();
    gScore[fromIdx] = 0;
    const h0 = Math.abs((fromIdx % S) - tx) + Math.abs(Math.floor(fromIdx / S) - ty);
    heap.push(h0, fromIdx);
    let found = false;
    while (heap.size > 0) {
      const cur = heap.pop()!;
      const i = cur.idx;
      if (closed[i]) continue;
      if (i === toIdx) { found = true; break; }
      closed[i] = 1;
      const x = i % S;
      const y = Math.floor(i / S);
      const g = gScore[i];
      // 4 voisins
      if (x > 0) { const ni = i - 1; this.relax(i, ni, g, closed, gScore, cameFrom, heap, tx, ty); }
      if (x < S - 1) { const ni = i + 1; this.relax(i, ni, g, closed, gScore, cameFrom, heap, tx, ty); }
      if (y > 0) { const ni = i - S; this.relax(i, ni, g, closed, gScore, cameFrom, heap, tx, ty); }
      if (y < S - 1) { const ni = i + S; this.relax(i, ni, g, closed, gScore, cameFrom, heap, tx, ty); }
    }
    if (!found) return null;
    const path: number[] = [];
    let cur = toIdx;
    let guard = 0;
    while (cur !== -1 && guard++ < N) {
      path.push(cur);
      if (cur === fromIdx) break;
      cur = cameFrom[cur];
    }
    if (path[path.length - 1] !== fromIdx) return null;
    path.reverse();
    return path;
  }

  private relax(
    from: number, to: number, g: number, closed: Uint8Array, gScore: Float32Array,
    cameFrom: Int32Array, heap: MinHeap, tx: number, ty: number,
  ) {
    if (closed[to] || !this.passable(this.currentMode!, to)) return;
    const ng = g + 1;
    if (ng < gScore[to]) {
      gScore[to] = ng;
      cameFrom[to] = from;
      const S = this.state.size;
      const h = Math.abs((to % S) - tx) + Math.abs(Math.floor(to / S) - ty);
      heap.push(ng + h, to);
    }
  }
  private currentMode: TransportMode | null = null;

  pathForVehicle(v: Vehicle): number[] | null {
    const s = this.state;
    const m = getModel(v.modelId);
    if (!m || v.orders.length < 2) return null;
    const n = v.orders.length;
    const fromSt = s.stations.find((st) => st.id === v.orders[(v.orderIndex - 1 + n) % n]);
    const toSt = s.stations.find((st) => st.id === v.orders[v.orderIndex]);
    if (!fromSt || !toSt) return null;
    const fromIdx = this.idx(fromSt.x, fromSt.y);
    const toIdx = this.idx(toSt.x, toSt.y);
    const key = `${m.mode}|${fromIdx}|${toIdx}|${s.netVersion}`;
    if (this.pathCache.has(key)) return this.pathCache.get(key) ?? null;
    this.currentMode = m.mode;
    const path = this.findPath(m.mode, fromIdx, toIdx);
    this.currentMode = null;
    this.pathCache.set(key, path);
    return path;
  }

  // ---------- Boucle de simulation ----------
  advance(dtReal: number) {
    if (this.speed === 0) return;
    const dt = Math.min(0.15, dtReal) * this.speed / DAY_SECONDS;
    const s = this.state;
    for (const v of s.vehicles) this.moveVehicle(v, dt);
    this.dayAcc += dt;
    let guard = 0;
    while (this.dayAcc >= 1 && guard++ < 8) {
      this.dayAcc -= 1;
      this.dailyTick();
    }
  }

  private moveVehicle(v: Vehicle, dt: number) {
    const s = this.state;
    const model = getModel(v.modelId);
    if (!model) return;
    if (v.orders.length < 2) {
      v.state = 'idle';
      return;
    }
    if (v.state === 'breakdown') {
      v.breakdownDays -= dt;
      if (v.breakdownDays <= 0) {
        v.state = v.path.length > 1 ? 'moving' : 'idle';
        v.dwell = 0.5;
      }
      return;
    }
    if (v.state === 'loading') {
      v.dwell -= dt;
      if (v.dwell <= 0) this.departVehicle(v);
      return;
    }
    if (v.state === 'idle') {
      v.dwell -= dt;
      if (v.dwell <= 0) {
        v.dwell = 1.2;
        this.departVehicle(v);
      }
      return;
    }
    // moving
    if (v.path.length < 2) {
      v.state = 'idle';
      v.dwell = 0.8;
      return;
    }
    const tpd = model.speed / 12;
    v.pathPos += dt * tpd;
    const total = pathLength(v.path, s.size);
    if (v.pathPos >= total) {
      this.arriveVehicle(v);
      return;
    }
    const loc = locateOnPath(v.path, s.size, v.pathPos);
    v.x = loc.x;
    v.z = loc.z;
    v.heading = loc.heading;
  }

  private departVehicle(v: Vehicle) {
    const s = this.state;
    const path = this.pathForVehicle(v);
    if (!path) {
      const wasIdle = v.state === 'idle';
      v.state = 'idle';
      v.dwell = 1.2;
      if (!wasIdle || !this.warned.has(v.id)) {
        this.warned.add(v.id);
        this.addMessage(t('noPath') + ` (${v.name})`, 'bad');
        this.notify();
      }
      return;
    }
    this.warned.delete(v.id);
    v.path = path;
    v.pathPos = 0;
    v.netVersion = s.netVersion;
    v.state = 'moving';
    const loc = locateOnPath(path, s.size, 0);
    v.x = loc.x; v.z = loc.z; v.heading = loc.heading;
  }

  private arriveVehicle(v: Vehicle) {
    const s = this.state;
    const n = v.orders.length;
    const arrivedStation = s.stations.find((st) => st.id === v.orders[v.orderIndex]);
    const prevStation = s.stations.find((st) => st.id === v.orders[(v.orderIndex - 1 + n) % n]);
    if (arrivedStation) {
      const [ax, ay] = [arrivedStation.x + 0.5, arrivedStation.y + 0.5];
      v.x = ax; v.z = ay;
      this.handleDelivery(v, arrivedStation, prevStation);
      v.dwell = 0.4;
      v.state = 'loading';
      v.path = [];
      v.pathPos = 0;
    } else {
      v.state = 'idle';
      v.dwell = 1;
    }
    v.orderIndex = (v.orderIndex + 1) % n;
  }

  private handleDelivery(v: Vehicle, station: Station, prev?: Station) {
    const s = this.state;
    const model = getModel(v.modelId);
    if (!model) return;
    const diff = DIFFICULTY_INFO[s.difficulty];
    const dist = prev
      ? Math.hypot(station.x - prev.x, station.y - prev.y)
      : 12;
    const factor = Math.min(2.4, 0.35 + dist / 60);
    // 1) Déchargement des cargaisons acceptées par la destination
    const cargos = Object.entries(v.cargo) as [CargoId, number][];
    for (const [cargo, units] of cargos) {
      if (!units || units <= 0) continue;
      if (!this.stationAccepts(station, cargo)) continue;
      const info = CARGO_INFO[cargo];
      const revenue = Math.round(units * info.rate * factor * 3 * diff.revenue);
      s.company.cash += revenue;
      s.monthIncome += revenue;
      v.revenueTotal += revenue;
      // croissance de la ville desservie
      const town = this.nearestTown(station.x, station.y, station.radius + 6);
      if (town) town.served += units;
      v.cargo[cargo] = 0;
    }
    // 2) Chargement
    const loadTotal = Object.values(v.cargo).reduce((a, b) => a + (b || 0), 0);
    let free = model.capacity - loadTotal;
    if (free > 0) {
      if (model.kind === 'passengers') {
        const avail = station.cargo.passengers || 0;
        const take = Math.min(free, Math.floor(avail));
        if (take > 0) {
          station.cargo.passengers = avail - take;
          v.cargo.passengers = (v.cargo.passengers || 0) + take;
          v.cargoId = 'passengers';
        }
      } else {
        const order = [...FREIGHT_CARGO].sort((a, b) => CARGO_INFO[b].rate - CARGO_INFO[a].rate);
        for (const cargo of order) {
          if (free <= 0) break;
          const avail = station.cargo[cargo] || 0;
          const take = Math.min(free, Math.floor(avail));
          if (take > 0) {
            station.cargo[cargo] = avail - take;
            v.cargo[cargo] = (v.cargo[cargo] || 0) + take;
            v.cargoId = cargo;
            free -= take;
          }
        }
      }
    }
  }

  stationAccepts(st: Station, cargo: CargoId): boolean {
    const s = this.state;
    if (TOWN_ACCEPTS.includes(cargo)) {
      for (const town of s.towns) {
        if (Math.hypot(town.x - st.x, town.y - st.y) <= st.radius + town.radius + 2) return true;
      }
    }
    for (const ind of s.industries) {
      const info = INDUSTRY_INFO[ind.type];
      if (info.inputs.includes(cargo) && Math.hypot(ind.x - st.x, ind.y - st.y) <= st.radius + 3) return true;
    }
    return false;
  }

  nearestTown(x: number, y: number, maxDist = 999): Town | undefined {
    let best: Town | undefined;
    let bestD = maxDist;
    for (const town of this.state.towns) {
      const d = Math.hypot(town.x - x, town.y - y);
      if (d < bestD) { bestD = d; best = town; }
    }
    return best;
  }

  private dailyTick() {
    const s = this.state;
    const diff = DIFFICULTY_INFO[s.difficulty];

    // Production des villes
    for (const town of s.towns) {
      const pax = Math.max(3, Math.round(town.population / 110));
      const mail = Math.max(1, Math.round(town.population / 420));
      const stations = s.stations.filter((st) => Math.hypot(st.x - town.x, st.y - town.y) <= st.radius + town.radius + 2);
      if (stations.length > 0) {
        const sharePax = Math.ceil(pax / stations.length);
        const shareMail = Math.ceil(mail / stations.length);
        for (const st of stations) {
          st.cargo.passengers = Math.min(CARGO_CAP, (st.cargo.passengers || 0) + sharePax);
          st.cargo.mail = Math.min(CARGO_CAP, (st.cargo.mail || 0) + shareMail);
        }
      }
      if (town.served > 0) {
        const growth = Math.max(0, Math.round(town.served / 700));
        town.population = Math.min(45000, town.population + growth);
        town.served = Math.floor(town.served * 0.93);
      }
    }

    // Production des industries
    for (const ind of s.industries) {
      const info = INDUSTRY_INFO[ind.type];
      const stations = s.stations.filter((st) => Math.hypot(st.x - ind.x, st.y - ind.y) <= st.radius + 3);
      for (const cargo of info.outputs) {
        const amount = info.rate * ind.productionRate * (0.8 + this.rng.next() * 0.4);
        ind.produced += amount;
        ind.stock[cargo] = Math.min(600, (ind.stock[cargo] || 0) + amount);
        if (stations.length > 0) {
          const share = Math.max(1, Math.ceil(amount / stations.length));
          for (const st of stations) {
            st.cargo[cargo] = Math.min(CARGO_CAP, (st.cargo[cargo] || 0) + share);
          }
        }
      }
    }

    // Coûts d'exploitation, vieillissement, pannes
    let runCost = 0;
    for (const v of s.vehicles) {
      const model = getModel(v.modelId);
      if (!model) continue;
      runCost += model.runCost;
      v.age += 1;
      if (v.state === 'moving' && diff.breakdown > 0 && this.rng.chance(diff.breakdown * (0.6 + model.speed / 600))) {
        v.state = 'breakdown';
        v.breakdownDays = 0.6 + this.rng.next() * 2.2;
        const msg = `${v.name} : ${t('breakdown')}`;
        this.addMessage(msg, 'bad');
      }
    }
    if (runCost > 0) {
      s.company.cash -= runCost;
      s.monthExpenses += runCost;
    }

    // Avancement de la date
    const d = s.date;
    d.day++;
    if (d.day > 30) {
      d.day = 1;
      this.closeMonth();
    }
    s.dirty++;
  }

  private closeMonth() {
    const s = this.state;
    const diff = DIFFICULTY_INFO[s.difficulty];
    const interest = Math.round((s.company.loan * diff.interest) / 12);
    if (interest > 0) {
      s.company.cash -= interest;
      s.monthExpenses += interest;
    }
    s.finance.push({
      month: s.date.month,
      year: s.date.year,
      income: Math.round(s.monthIncome),
      expenses: Math.round(s.monthExpenses),
      profit: Math.round(s.monthIncome - s.monthExpenses),
      cash: Math.round(s.company.cash),
    });
    if (s.finance.length > 360) s.finance.splice(0, s.finance.length - 360);
    s.monthIncome = 0;
    s.monthExpenses = 0;
    s.date.month++;
    if (s.date.month > 12) {
      s.date.month = 1;
      s.date.year++;
    }
  }

  // ---------- Construction ----------
  buildNetLine(net: keyof typeof NET_INFO, x0: number, y0: number, x1: number, y1: number): ActionResult {
    const s = this.state;
    const info = NET_INFO[net];
    const points: [number, number][] = [];
    let x = x0, y = y0;
    const dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let err = dx - dy;
    let guard = 0;
    while (guard++ < 2048) {
      points.push([x, y]);
      if (x === x1 && y === y1) break;
      const e2 = 2 * err;
      if (e2 > -dy) { err -= dy; x += sx; }
      if (e2 < dx) { err += dx; y += sy; }
    }
    const toBuild: number[] = [];
    let cost = 0;
    for (const [px, py] of points) {
      if (!this.inBounds(px, py)) continue;
      const i = this.idx(px, py);
      if (s.heights[i] < 1) continue;
      if (s.occupied[i] !== 0) continue;
      if (s.network[i] === info.netMap) continue;
      if (s.network[i] !== 0) continue;
      toBuild.push(i);
      cost += Math.round(info.cost * DIFFICULTY_INFO[s.difficulty].build * (1 + s.heights[i] * 0.03));
    }
    if (toBuild.length === 0) return { ok: false, count: 0, cost: 0 };
    if (s.company.cash < cost) return { ok: false, reason: 'noMoney', count: 0, cost };
    s.company.cash -= cost;
    s.monthExpenses += cost;
    for (const i of toBuild) {
      s.network[i] = info.netMap;
      s.trees[i] = 0;
    }
    s.netVersion++;
    this.pathCache.clear();
    this.warned.clear();
    this.notify();
    return { ok: true, count: toBuild.length, cost };
  }

  placeStation(type: StationType, x: number, y: number): ActionResult {
    const s = this.state;
    if (!this.inBounds(x, y)) return { ok: false };
    const i = this.idx(x, y);
    const info = STATION_INFO[type];
    if (info.onWater) {
      if (s.heights[i] !== 0) return { ok: false, reason: 'needWater' };
      if (s.occupied[i] !== 0) return { ok: false };
    } else {
      if (s.heights[i] < 1) return { ok: false, reason: 'needLand' };
      if (s.occupied[i] !== 0) return { ok: false };
      if (s.network[i] !== 0 && s.network[i] !== (info.net ? NET_INFO[info.net].netMap : -1)) return { ok: false };
    }
    const cost = this.costOf(info.cost);
    if (s.company.cash < cost) return { ok: false, reason: 'noMoney', cost };
    const st: Station = {
      id: s.nextId++,
      name: this.stationName(type, x, y),
      type, x, y,
      radius: info.radius,
      cargo: {},
      ownerColorId: s.company.colorId,
    };
    s.stations.push(st);
    s.occupied[i] = 3;
    s.trees[i] = 0;
    if (info.net) s.network[i] = NET_INFO[info.net].netMap;
    s.company.cash -= cost;
    s.monthExpenses += cost;
    s.netVersion++;
    this.pathCache.clear();
    this.warned.clear();
    this.addMessage(`${st.name} — ${t('built')}`, 'good');
    this.notify();
    return { ok: true, cost };
  }

  private stationName(type: StationType, x: number, y: number): string {
    const info = STATION_INFO[type];
    const label = t(info.key);
    const town = this.nearestTown(x, y, 14);
    if (town) {
      const count = this.state.stations.filter((st) => st.name.startsWith(town.name)).length;
      return count === 0 ? `${town.name} — ${label}` : `${town.name} ${label} ${count + 1}`;
    }
    const count = this.state.stations.filter((st) => st.name.startsWith(label)).length;
    return `${label} ${count + 1}`;
  }

  placeDepot(mode: TransportMode, x: number, y: number): ActionResult {
    const s = this.state;
    if (!this.inBounds(x, y)) return { ok: false };
    const i = this.idx(x, y);
    if (s.heights[i] < 1 || s.occupied[i] !== 0 || s.network[i] !== 0) return { ok: false };
    const cost = this.costOf(1600);
    if (s.company.cash < cost) return { ok: false, reason: 'noMoney', cost };
    s.depots.push({ id: s.nextId++, x, y, mode });
    s.occupied[i] = 4;
    s.trees[i] = 0;
    s.company.cash -= cost;
    s.monthExpenses += cost;
    this.notify();
    return { ok: true, cost };
  }

  buildHQ(x: number, y: number): ActionResult {
    const s = this.state;
    if (!this.inBounds(x, y)) return { ok: false };
    if (s.company.hqBuilt) return { ok: false, reason: 'hqExists' };
    const i = this.idx(x, y);
    if (s.heights[i] < 1 || s.occupied[i] !== 0 || s.network[i] !== 0) return { ok: false };
    const cost = this.costOf(40000);
    if (s.company.cash < cost) return { ok: false, reason: 'noMoney', cost };
    s.occupied[i] = 5;
    s.trees[i] = 0;
    s.company.hq = { x, y };
    s.company.hqBuilt = true;
    s.company.cash -= cost;
    s.monthExpenses += cost;
    this.addMessage(t('msgHqOpened'), 'good');
    this.notify();
    return { ok: true, cost };
  }

  levelTile(x: number, y: number, delta: number, free = false): ActionResult {
    const s = this.state;
    if (!this.inBounds(x, y)) return { ok: false };
    const i = this.idx(x, y);
    if (s.heights[i] < 1 || s.occupied[i] !== 0 || s.network[i] !== 0) return { ok: false };
    const nh = Math.max(1, Math.min(20, s.heights[i] + delta));
    if (nh === s.heights[i]) return { ok: false };
    const cost = free ? 0 : this.costOf(90);
    if (!free) {
      if (s.company.cash < cost) return { ok: false, reason: 'noMoney', cost };
      s.company.cash -= cost;
      s.monthExpenses += cost;
    }
    s.heights[i] = nh;
    if (nh < 1) s.heights[i] = 1;
    s.trees[i] = 0;
    s.netVersion++;
    this.pathCache.clear();
    this.notify();
    return { ok: true, cost };
  }

  bulldoze(x: number, y: number): ActionResult {
    const s = this.state;
    if (!this.inBounds(x, y)) return { ok: false };
    const i = this.idx(x, y);
    if (s.occupied[i] === 3) {
      const st = s.stations.find((v) => v.x === x && v.y === y);
      if (st) {
        const refund = Math.round(this.costOf(STATION_INFO[st.type].cost) * 0.25);
        s.company.cash += refund;
        s.stations = s.stations.filter((v) => v.id !== st.id);
        for (const v of s.vehicles) {
          if (v.orders.includes(st.id)) {
            v.orders = v.orders.filter((id) => id !== st.id);
            if (v.orders.length < 2) {
              v.state = 'idle';
              v.path = [];
            } else {
              v.orderIndex = Math.min(v.orderIndex, v.orders.length - 1);
              v.state = 'loading';
              v.dwell = 0.3;
              v.path = [];
            }
          }
        }
        s.occupied[i] = 0;
        s.network[i] = 0;
        s.netVersion++;
        this.pathCache.clear();
        this.warned.clear();
        this.notify();
        return { ok: true, cost: refund };
      }
    }
    if (s.occupied[i] === 4) {
      s.depots = s.depots.filter((d) => !(d.x === x && d.y === y));
      s.occupied[i] = 0;
      s.company.cash += Math.round(this.costOf(1600) * 0.25);
      this.notify();
      return { ok: true };
    }
    if (s.occupied[i] === 5) {
      s.occupied[i] = 0;
      s.company.hqBuilt = false;
      s.company.hq = undefined;
      this.notify();
      return { ok: true };
    }
    if (s.occupied[i] === 0 && s.network[i] > 0) {
      const netEntry = Object.entries(NET_INFO).find(([, v]) => v.netMap === s.network[i]);
      s.network[i] = 0;
      s.netVersion++;
      this.pathCache.clear();
      this.warned.clear();
      if (netEntry) s.company.cash += Math.round(this.costOf(netEntry[1].cost) * 0.25);
      this.notify();
      return { ok: true };
    }
    if (s.occupied[i] === 0 && s.trees[i] === 1) {
      s.trees[i] = 0;
      this.notify();
      return { ok: true };
    }
    return { ok: false };
  }

  // ---------- Véhicules ----------
  buyVehicle(modelId: string, orders: number[]): ActionResult {
    const s = this.state;
    const model = getModel(modelId);
    if (!model) return { ok: false };
    if (model.introYear > s.date.year) return { ok: false, reason: 'notAvailable' };
    const validOrders = orders.filter((id) => s.stations.some((st) => st.id === id));
    if (validOrders.length < 2) return { ok: false, reason: 'needStations' };
    if (s.company.cash < model.price) return { ok: false, reason: 'noMoney' };
    const first = s.stations.find((st) => st.id === validOrders[0])!;
    s.company.cash -= model.price;
    s.monthExpenses += model.price;
    const count = s.vehicles.filter((v) => v.modelId === modelId).length + 1;
    const v: Vehicle = {
      id: s.nextId++,
      modelId,
      name: `${model.name} ${count}`,
      orders: validOrders,
      orderIndex: 1 % validOrders.length,
      path: [],
      pathPos: 0,
      cargo: {},
      loadAmount: 0,
      dwell: 0.5,
      state: 'loading',
      breakdownDays: 0,
      netVersion: s.netVersion,
      x: first.x + 0.5,
      z: first.y + 0.5,
      heading: 0,
      revenueTotal: 0,
      age: 0,
    };
    s.vehicles.push(v);
    this.addMessage(`${v.name} — ${t('msgVehicleBought')}`, 'good');
    this.notify();
    return { ok: true, cost: model.price };
  }

  setOrders(vehicleId: number, orders: number[]) {
    const s = this.state;
    const v = s.vehicles.find((x) => x.id === vehicleId);
    if (!v) return;
    const valid = orders.filter((id) => s.stations.some((st) => st.id === id));
    v.orders = valid;
    v.cargo = {};
    v.path = [];
    v.pathPos = 0;
    if (valid.length >= 2) {
      const first = s.stations.find((st) => st.id === valid[0])!;
      v.x = first.x + 0.5;
      v.z = first.y + 0.5;
      v.orderIndex = 1 % valid.length;
      v.state = 'loading';
      v.dwell = 0.35;
    } else {
      v.state = 'idle';
    }
    this.warned.delete(v.id);
    this.notify();
  }

  sellVehicle(vehicleId: number): ActionResult {
    const s = this.state;
    const v = s.vehicles.find((x) => x.id === vehicleId);
    if (!v) return { ok: false };
    const model = getModel(v.modelId);
    if (model) {
      const refund = Math.round(model.price * Math.max(0.15, Math.min(0.5, 0.5 - v.age / 9000)));
      s.company.cash += refund;
      s.monthIncome += refund;
    }
    s.vehicles = s.vehicles.filter((x) => x.id !== vehicleId);
    this.notify();
    return { ok: true };
  }

  borrow(amount: number): ActionResult {
    const s = this.state;
    const a = Math.max(0, Math.round(amount));
    if (a === 0) return { ok: false };
    if (s.company.loan + a > MAX_LOAN) return { ok: false, reason: 'maxLoan' };
    s.company.cash += a;
    s.company.loan += a;
    this.addMessage(`${t('msgBorrowed')} (${a.toLocaleString('fr-FR')} €)`, 'info');
    this.notify();
    return { ok: true };
  }

  repay(amount: number): ActionResult {
    const s = this.state;
    const a = Math.min(Math.max(0, Math.round(amount)), s.company.loan);
    if (a === 0) return { ok: false };
    if (s.company.cash < a) return { ok: false, reason: 'noMoney' };
    s.company.cash -= a;
    s.company.loan -= a;
    s.monthExpenses += a;
    this.notify();
    return { ok: true };
  }

  // ---------- Éditeur de carte ----------
  editorAddTown(x: number, y: number): ActionResult {
    const s = this.state;
    if (!this.inBounds(x, y)) return { ok: false };
    const i = this.idx(x, y);
    if (s.heights[i] < 1 || s.occupied[i] !== 0) return { ok: false };
    const rng = new RNG(s.nextId * 17 + x * 31 + y);
    const name = genTownName(rng) + ' ' + (s.towns.length + 1);
    s.towns.push({ id: s.nextId++, name, x, y, population: 900, radius: 2, served: 0 });
    s.occupied[i] = 1;
    s.trees[i] = 0;
    this.notify();
    return { ok: true };
  }

  editorAddIndustry(type: IndustryType, x: number, y: number): ActionResult {
    const s = this.state;
    if (!this.inBounds(x, y)) return { ok: false };
    const i = this.idx(x, y);
    if (s.heights[i] < 1 || s.occupied[i] !== 0) return { ok: false };
    const info = INDUSTRY_INFO[type];
    const stock: Industry['stock'] = {};
    for (const o of info.outputs) stock[o] = 0;
    s.industries.push({
      id: s.nextId++, type, name: `${industryName(type)} ${s.industries.length + 1}`, x, y,
      inputs: [...info.inputs], outputs: [...info.outputs], stock, produced: 0, productionRate: 1,
    });
    s.occupied[i] = 2;
    s.trees[i] = 0;
    this.notify();
    return { ok: true };
  }

  editorPlantTree(x: number, y: number): ActionResult {
    const s = this.state;
    if (!this.inBounds(x, y)) return { ok: false };
    const i = this.idx(x, y);
    if (s.heights[i] < 1 || s.occupied[i] !== 0 || s.network[i] !== 0) return { ok: false };
    s.trees[i] = s.trees[i] ? 0 : 1;
    s.netVersion++;
    this.notify();
    return { ok: true };
  }

  editorSetWater(x: number, y: number): ActionResult {
    const s = this.state;
    if (!this.inBounds(x, y)) return { ok: false };
    const i = this.idx(x, y);
    if (s.occupied[i] !== 0 || s.network[i] !== 0) return { ok: false };
    s.heights[i] = s.heights[i] > 0 ? 0 : 2;
    s.trees[i] = 0;
    s.netVersion++;
    this.notify();
    return { ok: true };
  }

  editorTerraform(x: number, y: number, delta: number): ActionResult {
    const s = this.state;
    if (!this.inBounds(x, y)) return { ok: false };
    const i = this.idx(x, y);
    if (s.occupied[i] !== 0 || s.network[i] !== 0) return { ok: false };
    const nh = Math.max(0, Math.min(20, s.heights[i] + delta));
    s.heights[i] = nh;
    if (nh === 0) s.trees[i] = 0;
    s.netVersion++;
    this.notify();
    return { ok: true };
  }

  // ---------- Statistiques ----------
  fleetCount(): number {
    return this.state.vehicles.length;
  }
}

export function makeDefaultCompany(): import('../types').Company {
  return {
    name: 'Transports Kervan',
    ceoName: 'Henri Moreau',
    gender: 'male',
    colorId: 5,
    cash: 500000,
    loan: 0,
    hqBuilt: false,
    portrait: {
      skin: 1, jaw: 1, hairStyle: 1, hairColor: 2, eyeShape: 0, irisColor: 1,
      nose: 1, mouth: 0, facialHair: 0, glasses: 0, suit: 0, tie: 2,
    },
  };
}

export { _MN };
