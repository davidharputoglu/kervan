import { useEffect, useRef } from 'react';
import type { Engine } from '../game/sim';
import { getModel } from '../game/sim';
import { CARGO_INFO, COMPANY_COLORS, INDUSTRY_INFO, MODE_NET, STATION_INFO } from '../data';
import type { Climate, TransportMode } from '../types';
import type { ViewApi } from './ThreeView';
import { HSTEP } from './ThreeView';

interface Props {
  engine: Engine;
  toolActive: boolean;
  grid: boolean;
  contours: boolean;
  classic?: boolean;
  apiRef: React.MutableRefObject<ViewApi | null>;
  onTileDown: (x: number, y: number) => void;
  onTileUp: (x: number, y: number) => void;
}

const ISO_PALETTE: Record<Climate, string[]> = {
  temperate: ['#3f7d45', '#4f8f4f', '#6b9a5b', '#8aa06a', '#c9c2b2', '#f1f5f9'],
  subarctic: ['#5b7a63', '#6f8a6d', '#8e9f84', '#b9c0b2', '#e2e8f0', '#ffffff'],
  subtropical: ['#c9ae72', '#b7a35f', '#9a9a52', '#a58a5f', '#b08a66', '#d6c2a0'],
  industrial: ['#66705c', '#737a63', '#7f8069', '#8b8773', '#a39e8d', '#c2bcab'],
};

function landColor(h: number, climate: Climate, contours: boolean): string {
  const cols = ISO_PALETTE[climate];
  const t = Math.max(0, Math.min(0.999, (h - 1) / 18));
  const idx = Math.min(cols.length - 1, Math.floor(t * cols.length));
  let c = cols[idx];
  if (contours && h % 3 === 0) c = shade(c, -16);
  return c;
}

function shade(hex: string, amt: number): string {
  const n = parseInt(hex.replace('#', ''), 16);
  const r = Math.max(0, Math.min(255, ((n >> 16) & 255) + amt));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amt));
  const b = Math.max(0, Math.min(255, (n & 255) + amt));
  return `rgb(${r},${g},${b})`;
}

function hash2(x: number, y: number, s = 1): number {
  let h = (x * 374761393 + y * 668265263 + s * 2246822519) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 3266489917) >>> 0;
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

const NET_COLORS: Record<number, string> = {
  1: '#7c8ea3', 2: '#3b4757', 3: '#16a34a', 4: '#b45309', 5: '#8b5cf6', 6: '#0ea5e9',
};

const MODE_ISO: Record<TransportMode, { w: number; h: number }> = {
  train: { w: 16, h: 9 }, bus: { w: 13, h: 8 }, truck: { w: 13, h: 8 }, taxi: { w: 10, h: 6 },
  bike: { w: 7, h: 5 }, plane: { w: 18, h: 6 }, ship: { w: 18, h: 8 }, hovercraft: { w: 16, h: 7 },
  tram: { w: 16, h: 9 }, airship: { w: 16, h: 7 }, monorail: { w: 16, h: 8 },
};

export function IsoView({ engine, toolActive, grid, contours, classic, apiRef, onTileDown, onTileUp }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const propsRef = useRef({ engine, toolActive, grid, contours, classic, onTileDown, onTileUp });
  propsRef.current = { engine, toolActive, grid, contours, classic, onTileDown, onTileUp };

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let camX = engine.state.size / 2;
    let camY = engine.state.size / 2;
    let zoom = 1;
    let W = 36;
    let H = 18;
    let HZ = 11;

    let width = wrap.clientWidth || 800;
    let height = wrap.clientHeight || 600;
    const resize = () => {
      width = wrap.clientWidth || 800;
      height = wrap.clientHeight || 600;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = width + 'px';
      canvas.style.height = height + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);

    const isoPos = (tx: number, ty: number, h: number) => {
      const sx = (tx - ty) * (W / 2) - (camX - camY) * (W / 2) + width / 2;
      const sy = (tx + ty) * (H / 2) - (camX + camY) * (H / 2) - h * HZ + height / 2;
      return { sx, sy };
    };

    apiRef.current = {
      focusTile: (tx: number, ty: number) => {
        camX = tx + 0.5;
        camY = ty + 0.5;
      },
    };

    // --- Interaction ---
    let pointerDown: { x: number; y: number; button: number; moved: boolean; tile: [number, number] | null } | null = null;
    const S0 = engine.state.size;

    const unproject = (px: number, py: number): [number, number] | null => {
      const rx = px - width / 2;
      const ry = py - height / 2;
      const txBase = (rx / W + ry / H) + camX;
      const tyBase = (ry / H - rx / W) + camY;
      // Cherche la meilleure tuile autour de l'estimation (compense la hauteur)
      let best: [number, number] | null = null;
      let bestScore = -Infinity;
      const gx = Math.round(txBase);
      const gy = Math.round(tyBase);
      for (let dy = -4; dy <= 4; dy++) {
        for (let dx = -4; dx <= 4; dx++) {
          const tx = gx + dx;
          const ty = gy + dy;
          if (tx < 0 || ty < 0 || tx >= S0 || ty >= S0) continue;
          const h = engine.state.heights[ty * S0 + tx];
          const p = isoPos(tx, ty, h);
          // point dans le losange supérieur ?
          const nx = Math.abs(px - p.sx) / (W / 2);
          const ny = Math.abs(py - (p.sy)) / (H / 2);
          if (nx + ny <= 1.02) {
            const score = tx + ty + h * 0.01;
            if (score > bestScore) { bestScore = score; best = [tx, ty]; }
          }
        }
      }
      if (best) return best;
      const fx = Math.floor(txBase);
      const fy = Math.floor(tyBase);
      if (fx >= 0 && fy >= 0 && fx < S0 && fy < S0) return [fx, fy];
      return null;
    };

    const onPointerDown = (ev: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const px = ev.clientX - rect.left;
      const py = ev.clientY - rect.top;
      const flying = propsRef.current.toolActive;
      const wantPan = ev.button === 1 || ev.button === 2 || (ev.button === 0 && !flying);
      pointerDown = { x: px, y: py, button: ev.button, moved: false, tile: null };
      if (wantPan) {
        canvas.setPointerCapture(ev.pointerId);
      } else if (ev.button === 0) {
        const t = unproject(px, py);
        pointerDown.tile = t;
        if (t) propsRef.current.onTileDown(t[0], t[1]);
      }
    };
    const onPointerMove = (ev: PointerEvent) => {
      if (!pointerDown) return;
      const rect = canvas.getBoundingClientRect();
      const px = ev.clientX - rect.left;
      const py = ev.clientY - rect.top;
      const dx = px - pointerDown.x;
      const dy = py - pointerDown.y;
      if (Math.hypot(dx, dy) > 4) pointerDown.moved = true;
      const flying = propsRef.current.toolActive;
      const wantPan = pointerDown.button === 1 || pointerDown.button === 2 || (pointerDown.button === 0 && !flying);
      if (wantPan && pointerDown.moved) {
        camX -= dx / W + dy / H;
        camY -= dy / H - dx / W;
        camX = Math.max(-5, Math.min(S0 + 5, camX));
        camY = Math.max(-5, Math.min(S0 + 5, camY));
        pointerDown.x = px;
        pointerDown.y = py;
      }
    };
    const onPointerUp = (ev: PointerEvent) => {
      if (!pointerDown) return;
      const rect = canvas.getBoundingClientRect();
      const px = ev.clientX - rect.left;
      const py = ev.clientY - rect.top;
      const flying = propsRef.current.toolActive;
      if (pointerDown.button === 0 && flying) {
        const t = unproject(px, py);
        if (t) propsRef.current.onTileUp(t[0], t[1]);
      }
      pointerDown = null;
    };
    const onWheel = (ev: WheelEvent) => {
      ev.preventDefault();
      zoom = Math.max(0.42, Math.min(2.6, zoom * (ev.deltaY < 0 ? 1.12 : 0.89)));
    };
    const onContext = (ev: Event) => ev.preventDefault();
    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('wheel', onWheel, { passive: false });
    canvas.addEventListener('contextmenu', onContext);

    // --- Rendu ---
    let raf = 0;
    let lastT = performance.now();
    const drawDiamond = (sx: number, sy: number, fill: string, stroke?: string) => {
      ctx.beginPath();
      ctx.moveTo(sx, sy - H / 2);
      ctx.lineTo(sx + W / 2, sy);
      ctx.lineTo(sx, sy + H / 2);
      ctx.lineTo(sx - W / 2, sy);
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      if (stroke) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    };

    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.1, (now - lastT) / 1000);
      lastT = now;
      const eng = propsRef.current.engine;
      eng.advance(dt);
      const st = eng.state;
      const S = st.size;
      W = 36 * zoom;
      H = 18 * zoom;
      HZ = 11 * zoom;
      const col = COMPANY_COLORS[st.company.colorId % 16].hex;

      // Fond
      ctx.fillStyle = '#061c26';
      ctx.fillRect(0, 0, width, height);
      const grad = ctx.createLinearGradient(0, 0, 0, height);
      grad.addColorStop(0, 'rgba(34,211,238,0.08)');
      grad.addColorStop(1, 'rgba(0,0,0,0.25)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      // Bornes visibles (inverse des coins)
      const corners = [
        unproject(0, 0), unproject(width, 0), unproject(0, height), unproject(width, height),
      ].filter(Boolean) as [number, number][];
      let minX = S, maxX = 0, minY = S, maxY = 0;
      for (const [cx, cy] of corners) {
        minX = Math.min(minX, cx); maxX = Math.max(maxX, cx);
        minY = Math.min(minY, cy); maxY = Math.max(maxY, cy);
      }
      const margin = 6;
      const x0 = Math.max(0, Math.floor(minX) - margin);
      const x1 = Math.min(S - 1, Math.ceil(maxX) + margin);
      const y0 = Math.max(0, Math.floor(minY) - margin);
      const y1 = Math.min(S - 1, Math.ceil(maxY) + margin);

      // Tri par profondeur (x+y croissant)
      for (let sum = x0 + y0; sum <= x1 + y1; sum++) {
        const xs = Math.max(x0, sum - y1);
        const xe = Math.min(x1, sum - y0);
        for (let tx = xs; tx <= xe; tx++) {
          const ty = sum - tx;
          const i = ty * S + tx;
          const h = st.heights[i];
          const p = isoPos(tx, ty, h);
          if (p.sx < -W || p.sx > width + W || p.sy < -H * 3 || p.sy > height + H * 12) continue;
          const baseY = p.sy;
          // faces visibles
          if (h > 0) {
            const hE = tx + 1 < S ? st.heights[i + 1] : 0;
            const hS = ty + 1 < S ? st.heights[i + S] : 0;
            const top = landColor(h, st.climate, propsRef.current.contours);
            if (hE < h) {
              ctx.beginPath();
              ctx.moveTo(p.sx + W / 2, baseY);
              ctx.lineTo(p.sx, baseY + H / 2);
              ctx.lineTo(p.sx, baseY + H / 2 + (h - hE) * HZ);
              ctx.lineTo(p.sx + W / 2, baseY + (h - hE) * HZ);
              ctx.closePath();
              ctx.fillStyle = shade(top, -34);
              ctx.fill();
            }
            if (hS < h) {
              ctx.beginPath();
              ctx.moveTo(p.sx - W / 2, baseY);
              ctx.lineTo(p.sx, baseY + H / 2);
              ctx.lineTo(p.sx, baseY + H / 2 + (h - hS) * HZ);
              ctx.lineTo(p.sx - W / 2, baseY + (h - hS) * HZ);
              ctx.closePath();
              ctx.fillStyle = shade(top, -18);
              ctx.fill();
            }
            drawDiamond(p.sx, baseY, top);
          } else {
            const wob = hash2(tx, ty, 4) > 0.7 ? '#0d5673' : '#0e5b78';
            drawDiamond(p.sx, baseY, wob);
            if (propsRef.current.grid) drawDiamond(p.sx, baseY, 'rgba(0,0,0,0)', 'rgba(103,232,249,0.13)');
          }

          if (propsRef.current.grid && h > 0) {
            drawDiamond(p.sx, baseY, 'rgba(0,0,0,0)', 'rgba(255,255,255,0.06)');
          }

          // Réseau
          const nv = st.network[i];
          if (nv) {
            const c = NET_COLORS[nv] || '#fff';
            ctx.save();
            ctx.beginPath();
            ctx.moveTo(p.sx, baseY - H / 2 + 1);
            ctx.lineTo(p.sx + W / 2 - 2, baseY);
            ctx.lineTo(p.sx, baseY + H / 2 - 1);
            ctx.lineTo(p.sx - W / 2 + 2, baseY);
            ctx.closePath();
            ctx.fillStyle = c;
            ctx.globalAlpha = 0.92;
            ctx.fill();
            if (nv === 1 || nv === 4 || nv === 5) {
              ctx.strokeStyle = 'rgba(255,255,255,0.55)';
              ctx.lineWidth = Math.max(1, zoom * 1.2);
              ctx.beginPath();
              ctx.moveTo(p.sx - W / 4, baseY);
              ctx.lineTo(p.sx, baseY - H / 4);
              ctx.moveTo(p.sx + W / 4, baseY);
              ctx.lineTo(p.sx, baseY + H / 4);
              ctx.stroke();
            }
            ctx.restore();
          }
          // Arbres
          if (st.trees[i]) {
            const ts = Math.max(1.4, zoom * 1.9);
            ctx.fillStyle = hash2(tx, ty, 8) > 0.5 ? '#1f6b3a' : '#2d7d46';
            ctx.beginPath();
            ctx.moveTo(p.sx, baseY - H * 0.9);
            ctx.lineTo(p.sx + ts * 1.3, baseY - H * 0.12);
            ctx.lineTo(p.sx - ts * 1.3, baseY - H * 0.12);
            ctx.closePath();
            ctx.fill();
          }
        }
      }

      // --- Entités triées par profondeur ---
      type Ent = { depth: number; draw: () => void };
      const ents: Ent[] = [];

      for (const town of st.towns) {
        ents.push({
          depth: town.x + town.y + 0.2,
          draw: () => {
            const h = st.heights[town.y * S + town.x];
            const p = isoPos(town.x, town.y, h);
            const n = Math.min(9, 3 + Math.floor(town.population / 900));
            for (let k = 0; k < n; k++) {
              const ang = (k / n) * Math.PI * 2 + town.id;
              const ox = Math.cos(ang) * W * 0.28;
              const oy = Math.sin(ang) * H * 0.28;
              const bh = (6 + hash2(town.id, k, 3) * 12) * zoom;
              const bw = Math.max(3, 5 * zoom);
              ctx.fillStyle = ['#d9c8a9', '#c9b08c', '#b8c4c9', '#e2d7c0'][k % 4];
              ctx.fillRect(p.sx + ox - bw / 2, p.sy + oy - bh, bw, bh);
              ctx.fillStyle = '#0f172a';
              ctx.fillRect(p.sx + ox - bw / 2, p.sy + oy - bh, bw * 0.4, bh * 0.25);
            }
            // Hôtel de ville
            const ch = 17 * zoom;
            ctx.fillStyle = col;
            ctx.fillRect(p.sx - 3 * zoom, p.sy - ch, 6 * zoom, ch);
            // Étiquette
            if (zoom > 0.8) {
              ctx.font = `600 ${Math.round(10 * zoom)}px Segoe UI, sans-serif`;
              ctx.textAlign = 'center';
              ctx.fillStyle = 'rgba(0,0,0,0.55)';
              const tw = ctx.measureText(town.name).width + 8;
              ctx.fillRect(p.sx - tw / 2, p.sy - ch - 15 * zoom, tw, 13 * zoom);
              ctx.fillStyle = '#e0f7fa';
              ctx.fillText(town.name, p.sx, p.sy - ch - 5 * zoom);
            }
          },
        });
      }

      for (const ind of st.industries) {
        ents.push({
          depth: ind.x + ind.y + 0.25,
          draw: () => {
            const h = st.heights[ind.y * S + ind.x];
            const p = isoPos(ind.x, ind.y, h);
            const info = INDUSTRY_INFO[ind.type];
            const bw = 14 * zoom, bh = 12 * zoom;
            ctx.fillStyle = info.color;
            ctx.fillRect(p.sx - bw / 2, p.sy - bh, bw, bh);
            ctx.fillStyle = 'rgba(0,0,0,0.35)';
            ctx.fillRect(p.sx - bw / 2, p.sy - bh, bw, bh * 0.22);
            ctx.fillStyle = '#9ca3af';
            ctx.fillRect(p.sx + bw * 0.22, p.sy - bh - 8 * zoom, 2.5 * zoom, 8 * zoom);
            if (zoom > 0.85) {
              ctx.font = `600 ${Math.round(9 * zoom)}px Segoe UI, sans-serif`;
              ctx.textAlign = 'center';
              ctx.fillStyle = '#e0f7fa';
              ctx.strokeStyle = 'rgba(0,0,0,0.75)';
              ctx.lineWidth = 3;
              ctx.strokeText(info.name, p.sx, p.sy + 11 * zoom);
              ctx.fillText(info.name, p.sx, p.sy + 11 * zoom);
            }
          },
        });
      }

      for (const station of st.stations) {
        ents.push({
          depth: station.x + station.y + 0.3,
          draw: () => {
            const h = st.heights[station.y * S + station.x];
            const p = isoPos(station.x, station.y, h);
            const info = STATION_INFO[station.type];
            const bw = Math.max(7, (station.type === 'airport' ? 22 : 12) * zoom);
            const bh = Math.max(5, (station.type === 'airport' ? 6 : 11) * zoom);
            ctx.fillStyle = col;
            ctx.fillRect(p.sx - bw / 2, p.sy - bh, bw, bh);
            ctx.fillStyle = 'rgba(255,255,255,0.75)';
            ctx.fillRect(p.sx - bw / 2, p.sy - bh, bw, Math.max(1.5, 2 * zoom));
            ctx.font = `${Math.round(10 * zoom)}px Segoe UI, sans-serif`;
            ctx.textAlign = 'center';
            ctx.fillText(info.icon, p.sx, p.sy - bh - 3 * zoom);
          },
        });
      }

      // Dépôts, siège
      for (const d of st.depots) {
        ents.push({
          depth: d.x + d.y + 0.2,
          draw: () => {
            const p = isoPos(d.x, d.y, st.heights[d.y * S + d.x]);
            ctx.fillStyle = '#64748b';
            ctx.fillRect(p.sx - 5 * zoom, p.sy - 9 * zoom, 10 * zoom, 9 * zoom);
          },
        });
      }
      if (st.company.hqBuilt && st.company.hq) {
        const hq = st.company.hq;
        ents.push({
          depth: hq.x + hq.y + 0.35,
          draw: () => {
            const p = isoPos(hq.x, hq.y, st.heights[hq.y * S + hq.x]);
            const bh = 30 * zoom;
            ctx.fillStyle = '#eab308';
            ctx.fillRect(p.sx - 6 * zoom, p.sy - bh, 12 * zoom, bh);
            ctx.fillStyle = col;
            ctx.beginPath();
            ctx.moveTo(p.sx - 7 * zoom, p.sy - bh);
            ctx.lineTo(p.sx, p.sy - bh - 10 * zoom);
            ctx.lineTo(p.sx + 7 * zoom, p.sy - bh);
            ctx.closePath();
            ctx.fill();
          },
        });
      }

      // Véhicules
      for (const v of st.vehicles) {
        const model = getModel(v.modelId);
        if (!model) continue;
        ents.push({
          depth: v.x + v.z + 0.4,
          draw: () => {
            const tx = Math.max(0, Math.min(S - 1, Math.floor(v.x)));
            const ty = Math.max(0, Math.min(S - 1, Math.floor(v.z)));
            const th = st.heights[ty * S + tx];
            const net = MODE_NET[model.mode];
            const alt = net === 'air' ? Math.max(1.2, 8) : net === 'sea' ? 0.15 : 0.35;
            const sx = (v.x - v.z) * (W / 2) - (camX - camY) * (W / 2) + width / 2;
            const sy = (v.x + v.z - 1) * (H / 2) - (camX + camY) * (H / 2) - th * HZ + height / 2 - alt * 11 * zoom;
            const sz = MODE_ISO[model.mode];
            const w = Math.max(4, sz.w * zoom * 0.8);
            const hh = Math.max(3, sz.h * zoom * 0.8);
            ctx.save();
            ctx.translate(sx, sy);
            if (net === 'air') {
              ctx.fillStyle = 'rgba(0,0,0,0.25)';
              ctx.beginPath();
              ctx.ellipse(0, 22 * zoom, w * 0.5, hh * 0.25, 0, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.fillStyle = v.state === 'breakdown' ? '#9ca3af' : col;
            ctx.strokeStyle = 'rgba(0,0,0,0.55)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.ellipse(0, 0, w / 2, hh / 2, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = 'rgba(255,255,255,0.8)';
            ctx.fillRect(-w * 0.18, -hh / 2 + 1, w * 0.36, Math.max(1.5, hh * 0.28));
            // cargaison
            const cargoEntry = Object.entries(v.cargo).find(([, n]) => (n || 0) > 0);
            if (cargoEntry) {
              ctx.fillStyle = CARGO_INFO[cargoEntry[0] as keyof typeof CARGO_INFO].color;
              ctx.beginPath();
              ctx.arc(w * 0.42, -hh * 0.4, Math.max(1.5, 2.2 * zoom), 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.restore();
          },
        });
      }

      ents.sort((a, b) => a.depth - b.depth);
      for (const e of ents) e.draw();

      // Indice d'outil actif
      if (propsRef.current.toolActive) {
        ctx.strokeStyle = 'rgba(34,211,238,0.55)';
        ctx.lineWidth = 2;
        ctx.strokeRect(1, 1, width - 2, height - 2);
      }
      void classic;
    };
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('wheel', onWheel);
      canvas.removeEventListener('contextmenu', onContext);
      apiRef.current = null;
    };
  }, [engine]);

  return (
    <div ref={wrapRef} className="absolute inset-0 overflow-hidden" style={{ cursor: toolActive ? 'crosshair' : 'grab' }}>
      <canvas ref={canvasRef} style={{ display: 'block', width: '100%', height: '100%' }} />
    </div>
  );
}

export { HSTEP };
