import { useEffect, useRef } from 'react';
import type { Engine } from '../game/sim';
import { COMPANY_COLORS, INDUSTRY_INFO } from '../data';
import type { Climate } from '../types';

interface Props {
  engine: Engine;
  onFocus: (tx: number, ty: number) => void;
  size?: number;
}

const CLIMATE_RGB: Record<Climate, [number, number, number][]> = {
  temperate: [[63, 125, 69], [79, 143, 79], [107, 154, 91], [138, 160, 106], [201, 194, 178]],
  subarctic: [[91, 122, 99], [111, 138, 109], [142, 159, 132], [185, 192, 178], [241, 245, 249]],
  subtropical: [[201, 174, 114], [183, 163, 95], [154, 154, 82], [165, 138, 95], [176, 138, 102]],
  industrial: [[102, 112, 92], [115, 122, 99], [127, 128, 105], [139, 135, 115], [163, 158, 141]],
};

const NET_RGB: Record<number, [number, number, number]> = {
  1: [200, 210, 220], 2: [71, 85, 105], 3: [34, 197, 94], 4: [180, 83, 9], 5: [167, 139, 250], 6: [34, 211, 238],
};

export function Minimap({ engine, onFocus, size = 190 }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const S = engine.state.size;
    canvas.width = size;
    canvas.height = size;
    const base = document.createElement('canvas');
    base.width = S;
    base.height = S;
    const bctx = base.getContext('2d');
    let lastNet = -1;
    let raf = 0;
    let lastDraw = 0;

    const rebuildBase = () => {
      if (!bctx) return;
      const st = engine.state;
      const img = bctx.createImageData(S, S);
      const data = img.data;
      for (let i = 0; i < S * S; i++) {
        const h = st.heights[i];
        let r: number, g: number, b: number;
        if (h <= 0) {
          r = 12; g = 74; b = 100;
        } else {
          const pal = CLIMATE_RGB[st.climate];
          const idx = Math.min(pal.length - 1, Math.floor(((h - 1) / 18) * pal.length));
          [r, g, b] = pal[idx];
        }
        const nv = st.network[i];
        if (nv && NET_RGB[nv]) {
          [r, g, b] = NET_RGB[nv];
        }
        if (st.trees[i]) { r = Math.round(r * 0.8); g = Math.round(g * 0.9); b = Math.round(b * 0.8); }
        const o = i * 4;
        data[o] = r; data[o + 1] = g; data[o + 2] = b; data[o + 3] = 255;
      }
      bctx.putImageData(img, 0, 0);
    };

    rebuildBase();
    lastNet = engine.state.netVersion;

    const draw = () => {
      const st = engine.state;
      if (st.netVersion !== lastNet) {
        lastNet = st.netVersion;
        rebuildBase();
      }
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, size, size);
      ctx.drawImage(base, 0, 0, size, size);
      const k = size / S;
      const col = COMPANY_COLORS[st.company.colorId % 16].hex;
      // villes
      for (const t of st.towns) {
        ctx.fillStyle = '#fde047';
        ctx.fillRect((t.x + 0.5) * k - 1.8, (t.y + 0.5) * k - 1.8, 3.6, 3.6);
      }
      // industries
      for (const ind of st.industries) {
        ctx.fillStyle = INDUSTRY_INFO[ind.type].color;
        ctx.fillRect(ind.x * k, ind.y * k, Math.max(2.4, k), Math.max(2.4, k));
      }
      // gares
      for (const s of st.stations) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(s.x * k - 1, s.y * k - 1, Math.max(3, k * 1.6), Math.max(3, k * 1.6));
        ctx.fillStyle = col;
        ctx.fillRect(s.x * k - 0.4, s.y * k - 0.4, Math.max(2, k), Math.max(2, k));
      }
      // siège
      if (st.company.hqBuilt && st.company.hq) {
        ctx.fillStyle = '#eab308';
        ctx.fillRect(st.company.hq.x * k - 1.5, st.company.hq.y * k - 1.5, 4, 4);
      }
      // véhicules
      ctx.fillStyle = '#67e8f9';
      for (const v of st.vehicles) {
        ctx.fillRect(v.x * k - 1.2, v.z * k - 1.2, 2.4, 2.4);
      }
    };

    const loop = (t: number) => {
      raf = requestAnimationFrame(loop);
      if (t - lastDraw < 120) return;
      lastDraw = t;
      draw();
    };
    draw();
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [engine, size]);

  const handleClick = (ev: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = ev.currentTarget.getBoundingClientRect();
    const u = (ev.clientX - rect.left) / rect.width;
    const v = (ev.clientY - rect.top) / rect.height;
    const S = engine.state.size;
    onFocus(Math.max(0, Math.min(S - 1, Math.floor(u * S))), Math.max(0, Math.min(S - 1, Math.floor(v * S))));
  };

  return (
    <div ref={wrapRef} className="panel p-1.5">
      <canvas
        ref={canvasRef}
        onClick={handleClick}
        className="block cursor-pointer rounded-md"
        style={{ width: size, height: size, imageRendering: 'pixelated' }}
      />
    </div>
  );
}
