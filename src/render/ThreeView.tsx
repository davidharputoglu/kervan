import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { Engine } from '../game/sim';
import { getModel } from '../game/sim';
import { COMPANY_COLORS, INDUSTRY_INFO, STATION_INFO, MODE_NET } from '../data';
import type { Climate, GraphicsQuality, TransportMode } from '../types';

export interface ViewApi {
  focusTile(tx: number, ty: number): void;
}

interface Props {
  engine: Engine;
  toolActive: boolean;
  grid: boolean;
  contours: boolean;
  quality?: GraphicsQuality;
  apiRef: React.MutableRefObject<ViewApi | null>;
  onTileDown: (x: number, y: number) => void;
  onTileUp: (x: number, y: number) => void;
}

export const TILE = 1;
export const HSTEP = 0.32;

function hash2(x: number, y: number, s = 1): number {
  let h = (x * 374761393 + y * 668265263 + s * 2246822519) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 3266489917) >>> 0;
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

const CLIMATE_COLORS: Record<Climate, string[]> = {
  temperate: ['#3f7d45', '#4f8f4f', '#6b9a5b', '#8aa06a', '#c9c2b2', '#f1f5f9'],
  subarctic: ['#5b7a63', '#6f8a6d', '#8e9f84', '#b9c0b2', '#e2e8f0', '#ffffff'],
  subtropical: ['#c9ae72', '#b7a35f', '#9a9a52', '#a58a5f', '#b08a66', '#d6c2a0'],
  industrial: ['#66705c', '#737a63', '#7f8069', '#8b8773', '#a39e8d', '#c2bcab'],
};

function terrainColor(h: number, climate: Climate, contours: boolean, target: THREE.Color) {
  if (h <= 0) {
    target.set('#0c4a63');
    return;
  }
  const cols = CLIMATE_COLORS[climate];
  const t = Math.max(0, Math.min(1, (h - 1) / 16));
  const scaled = t * (cols.length - 1);
  const i = Math.min(cols.length - 2, Math.floor(scaled));
  const f = scaled - i;
  const c1 = new THREE.Color(cols[i]);
  const c2 = new THREE.Color(cols[i + 1]);
  c1.lerp(c2, f);
  if (contours) {
    const band = (h % 3 === 0) ? 0.86 : 1;
    c1.multiplyScalar(band);
  }
  target.copy(c1);
}

function qualityRatio(q: GraphicsQuality): number {
  if (q === 'low') return 0.8;
  if (q === 'medium') return Math.min(window.devicePixelRatio, 1.5);
  return Math.min(window.devicePixelRatio, 2);
}

export function ThreeView({ engine, toolActive, grid, contours, quality = 'high', apiRef, onTileDown, onTileUp }: Props) {
  const mountRef = useRef<HTMLDivElement>(null);
  const propsRef = useRef({ engine, toolActive, grid, contours, quality, onTileDown, onTileUp });
  propsRef.current = { engine, toolActive, grid, contours, quality, onTileDown, onTileUp };

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    const engine = propsRef.current.engine;
    const S = engine.state.size;
    const half = S / 2;

    const renderer = new THREE.WebGLRenderer({ antialias: propsRef.current.quality !== 'low', powerPreference: 'high-performance' });
    renderer.setPixelRatio(qualityRatio(propsRef.current.quality));
    renderer.setSize(mount.clientWidth, mount.clientHeight);
    renderer.shadowMap.enabled = false;
    mount.appendChild(renderer.domElement);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.touchAction = 'none';

    const scene = new THREE.Scene();
    const bgCss = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim() || '#082531';
    scene.background = new THREE.Color(bgCss);
    scene.fog = new THREE.Fog(bgCss, S * 1.15, S * 2.9);

    const camera = new THREE.PerspectiveCamera(48, mount.clientWidth / Math.max(1, mount.clientHeight), 0.1, S * 8);
    camera.position.set(half * 0.62, half * 0.72, half * 0.92);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0, 0);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.maxPolarAngle = 1.38;
    controls.minPolarAngle = 0.18;
    controls.minDistance = 4;
    controls.maxDistance = S * 2.2;
    controls.screenSpacePanning = false;
    controls.update();

    const hemi = new THREE.HemisphereLight(0xffffff, 0x28404a, 1.05);
    scene.add(hemi);
    const sun = new THREE.DirectionalLight(0xffffff, 1.35);
    sun.position.set(S * 0.5, S * 1.1, S * 0.35);
    scene.add(sun);
    const ambient = new THREE.AmbientLight(0xffffff, 0.22);
    scene.add(ambient);

    // helper monde -> coordonnées de tuile
    const toWorldX = (tileX: number) => (tileX + 0.5 - half) * TILE;
    const toWorldZ = (tileY: number) => (tileY + 0.5 - half) * TILE;

    // ---------- Terrain ----------
    const terrainGeo = new THREE.PlaneGeometry(S, S, S, S);
    terrainGeo.rotateX(-Math.PI / 2);
    const posAttr = terrainGeo.attributes.position as THREE.BufferAttribute;
    const colors = new Float32Array(posAttr.count * 3);
    terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const terrainMat = new THREE.MeshLambertMaterial({ vertexColors: true });
    const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
    terrainMesh.position.y = 0;
    scene.add(terrainMesh);

    const tmpColor = new THREE.Color();

    const updateTerrain = () => {
      const st = engine.state;
      const waterLevel = 0;
      const v = new THREE.Vector3();
      for (let i = 0; i < posAttr.count; i++) {
        v.fromBufferAttribute(posAttr, i);
        const tx = Math.max(0, Math.min(S - 1, Math.floor(v.x + half)));
        const ty = Math.max(0, Math.min(S - 1, Math.floor(v.z + half)));
        const h = st.heights[ty * S + tx];
        posAttr.setY(i, h * HSTEP);
        terrainColor(h, st.climate, propsRef.current.contours, tmpColor);
        colors[i * 3] = tmpColor.r;
        colors[i * 3 + 1] = tmpColor.g;
        colors[i * 3 + 2] = tmpColor.b;
        void waterLevel;
      }
      posAttr.needsUpdate = true;
      (terrainGeo.attributes.color as THREE.BufferAttribute).needsUpdate = true;
      terrainGeo.computeVertexNormals();
      terrainGeo.computeBoundingSphere();
      terrainGeo.computeBoundingBox();
    };
    updateTerrain();

    // Plan d'eau
    const waterMat = new THREE.MeshLambertMaterial({ color: 0x0e7490, transparent: true, opacity: 0.82 });
    const waterMesh = new THREE.Mesh(new THREE.PlaneGeometry(S, S), waterMat);
    waterMesh.rotation.x = -Math.PI / 2;
    waterMesh.position.y = 0.035 + 0.01 * HSTEP;
    scene.add(waterMesh);

    // Grille
    const gridHelper = new THREE.GridHelper(S, Math.min(S, 128), 0x67e8f9, 0x22d3ee);
    (gridHelper.material as THREE.Material).transparent = true;
    (gridHelper.material as THREE.Material).opacity = 0.16;
    gridHelper.position.y = 0.06;
    gridHelper.visible = propsRef.current.grid;
    scene.add(gridHelper);

    // Groupes dynamiques
    let treeMesh: THREE.InstancedMesh | null = null;
    let netMesh: THREE.InstancedMesh | null = null;
    let townMesh: THREE.InstancedMesh | null = null;
    const stationGroup = new THREE.Group();
    const industryGroup = new THREE.Group();
    const miscGroup = new THREE.Group();
    scene.add(stationGroup, industryGroup, miscGroup);

    const dummy = new THREE.Object3D();

    const disposeGroup = (g: THREE.Group) => {
      g.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.geometry) m.geometry.dispose();
        const mat = m.material as THREE.Material | THREE.Material[] | undefined;
        if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
        else mat?.dispose();
      });
      g.clear();
    };

    const rebuildTrees = () => {
      if (treeMesh) {
        scene.remove(treeMesh);
        treeMesh.geometry.dispose();
        (treeMesh.material as THREE.Material).dispose();
        treeMesh = null;
      }
      const st = engine.state;
      const indices: number[] = [];
      for (let i = 0; i < st.trees.length; i++) if (st.trees[i]) indices.push(i);
      if (indices.length === 0) return;
      const count = Math.min(indices.length, 9000);
      const geo = new THREE.ConeGeometry(0.24, 0.72, 5);
      geo.translate(0, 0.36, 0);
      const mat = new THREE.MeshLambertMaterial({ color: 0xffffff });
      const mesh = new THREE.InstancedMesh(geo, mat, count);
      for (let k = 0; k < count; k++) {
        const i = indices[k];
        const tx = i % S;
        const ty = Math.floor(i / S);
        const h = st.heights[i];
        dummy.position.set(toWorldX(tx), h * HSTEP, toWorldZ(ty));
        const sc = 0.8 + hash2(tx, ty, 5) * 0.7;
        dummy.scale.set(sc, sc, sc);
        dummy.rotation.set(0, hash2(tx, ty, 9) * 6.28, 0);
        dummy.updateMatrix();
        mesh.setMatrixAt(k, dummy.matrix);
        tmpColor.set(hash2(tx, ty, 3) > 0.5 ? 0x2f7d4a : 0x3c8f52);
        mesh.setColorAt(k, tmpColor);
      }
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      scene.add(mesh);
      treeMesh = mesh;
    };

    const rebuildTowns = () => {
      if (townMesh) {
        scene.remove(townMesh);
        townMesh.geometry.dispose();
        (townMesh.material as THREE.Material).dispose();
        townMesh = null;
      }
      const st = engine.state;
      type TownItem = { x: number; y: number; z: number; w: number; hh: number; d: number; c: number };
      const items2: TownItem[] = [];
      for (const town of st.towns) {
        for (let dy = -town.radius; dy <= town.radius; dy++) {
          for (let dx = -town.radius; dx <= town.radius; dx++) {
            if (dx * dx + dy * dy > town.radius * town.radius + 1) continue;
            if (dx === 0 && dy === 0) continue;
            const tx = town.x + dx;
            const ty = town.y + dy;
            if (tx < 0 || ty < 0 || tx >= S || ty >= S) continue;
            const i = ty * S + tx;
            if (st.heights[i] < 1 || st.occupied[i] === 3 || st.network[i] !== 0) continue;
            const r = hash2(tx, ty, 11);
            if (r < 0.28) continue;
            const h = st.heights[i];
            const big = r > 0.82 ? 1 : 0;
            items2.push({
              x: toWorldX(tx) + (hash2(tx, ty, 2) - 0.5) * 0.25,
              y: h * HSTEP,
              z: toWorldZ(ty) + (hash2(tx, ty, 6) - 0.5) * 0.25,
              w: big ? 0.68 : 0.56,
              hh: (big ? 0.85 : 0.38) + hash2(tx, ty, 4) * (big ? 0.7 : 0.35),
              d: big ? 0.66 : 0.55,
              c: Math.floor(hash2(tx, ty, 7) * 4),
            });
          }
        }
        const ch = st.heights[town.y * S + town.x];
        items2.push({ x: toWorldX(town.x), y: ch * HSTEP, z: toWorldZ(town.y), w: 0.62, hh: 1.2, d: 0.62, c: 4 });
      }
      if (items2.length === 0) return;
      const geo = new THREE.BoxGeometry(1, 1, 1);
      const mat = new THREE.MeshLambertMaterial({ color: 0xffffff });
      const mesh2 = new THREE.InstancedMesh(geo, mat, items2.length);
      const palette = [0xd9c8a9, 0xc9b08c, 0xb8c4c9, 0xe2d7c0, 0x7dd3fc];
      items2.forEach((it, k) => {
        dummy.position.set(it.x, it.y + it.hh / 2, it.z);
        dummy.scale.set(it.w, it.hh, it.d);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        mesh2.setMatrixAt(k, dummy.matrix);
        tmpColor.set(palette[it.c]);
        mesh2.setColorAt(k, tmpColor);
      });
      mesh2.instanceMatrix.needsUpdate = true;
      if (mesh2.instanceColor) mesh2.instanceColor.needsUpdate = true;
      scene.add(mesh2);
      townMesh = mesh2;
    };

    const rebuildIndustries = () => {
      disposeGroup(industryGroup);
      const st = engine.state;
      for (const ind of st.industries) {
        const info = INDUSTRY_INFO[ind.type];
        const h = st.heights[ind.y * S + ind.x];
        const g = new THREE.Group();
        const body = new THREE.Mesh(
          new THREE.BoxGeometry(1.5, 0.9, 1.2),
          new THREE.MeshLambertMaterial({ color: info.color }),
        );
        body.position.y = 0.45;
        g.add(body);
        const roof = new THREE.Mesh(
          new THREE.BoxGeometry(1.2, 0.18, 0.9),
          new THREE.MeshLambertMaterial({ color: 0x1f2937 }),
        );
        roof.position.y = 0.99;
        g.add(roof);
        const chimney = new THREE.Mesh(
          new THREE.CylinderGeometry(0.13, 0.17, 1.1, 8),
          new THREE.MeshLambertMaterial({ color: 0x6b7280 }),
        );
        chimney.position.set(0.48, 1.35, -0.3);
        g.add(chimney);
        g.position.set(toWorldX(ind.x), h * HSTEP, toWorldZ(ind.y));
        industryGroup.add(g);
      }
    };

    const rebuildNetworks = () => {
      if (netMesh) {
        scene.remove(netMesh);
        netMesh.geometry.dispose();
        (netMesh.material as THREE.Material).dispose();
        netMesh = null;
      }
      const st = engine.state;
      const netColors: Record<number, number> = {
        1: 0x94a3b8, 2: 0x475569, 3: 0x22c55e, 4: 0xb45309, 5: 0xa78bfa, 6: 0x22d3ee,
      };
      const items: { x: number; y: number; z: number; c: number; net: number; h: number }[] = [];
      for (let i = 0; i < st.network.length; i++) {
        const nv = st.network[i];
        if (!nv) continue;
        const tx = i % S;
        const ty = Math.floor(i / S);
        const h = st.heights[i];
        items.push({ x: toWorldX(tx), y: h * HSTEP, z: toWorldZ(ty), c: netColors[nv] || 0xffffff, net: nv, h });
      }
      if (items.length === 0) return;
      const geo = new THREE.BoxGeometry(1, 1, 1);
      const mat = new THREE.MeshLambertMaterial({ color: 0xffffff });
      const mesh = new THREE.InstancedMesh(geo, mat, items.length);
      items.forEach((it, k) => {
        if (it.net === 1) {
          dummy.position.set(it.x, it.y + 0.06, it.z);
          dummy.scale.set(0.96, 0.1, 0.2);
        } else if (it.net === 4) {
          dummy.position.set(it.x, it.y + 0.055, it.z);
          dummy.scale.set(0.9, 0.09, 0.14);
        } else if (it.net === 5) {
          dummy.position.set(it.x, it.y + 0.68, it.z);
          dummy.scale.set(0.96, 0.12, 0.22);
        } else if (it.net === 6) {
          dummy.position.set(it.x, it.y + 0.12, it.z);
          dummy.scale.set(0.92, 0.22, 0.92);
        } else if (it.net === 3) {
          dummy.position.set(it.x, it.y + 0.045, it.z);
          dummy.scale.set(0.9, 0.05, 0.28);
        } else {
          dummy.position.set(it.x, it.y + 0.045, it.z);
          dummy.scale.set(0.96, 0.06, 0.8);
        }
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        mesh.setMatrixAt(k, dummy.matrix);
        tmpColor.set(it.c);
        mesh.setColorAt(k, tmpColor);
      });
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      scene.add(mesh);
      netMesh = mesh;
    };

    const rebuildStations = () => {
      disposeGroup(stationGroup);
      disposeGroup(miscGroup);
      const st = engine.state;
      const col = COMPANY_COLORS[st.company.colorId % 16].hex;
      for (const station of st.stations) {
        const info = STATION_INFO[station.type];
        const h = st.heights[station.y * S + station.x];
        const g = new THREE.Group();
        const baseH = station.type === 'airport' ? 0.18 : station.type === 'port' ? 0.3 : 0.55;
        const box = new THREE.Mesh(
          new THREE.BoxGeometry(station.type === 'airport' ? 2.4 : 0.82, baseH, station.type === 'airport' ? 1.6 : 0.82),
          new THREE.MeshLambertMaterial({ color: col }),
        );
        box.position.y = baseH / 2;
        g.add(box);
        if (station.type === 'port') {
          const mast = new THREE.Mesh(
            new THREE.CylinderGeometry(0.05, 0.05, 0.7, 6),
            new THREE.MeshLambertMaterial({ color: 0xe5e7eb }),
          );
          mast.position.y = 0.65;
          g.add(mast);
        } else if (station.type === 'train_station' || station.type === 'monorail_stop') {
          const roof = new THREE.Mesh(
            new THREE.BoxGeometry(0.95, 0.1, 0.95),
            new THREE.MeshLambertMaterial({ color: 0xf8fafc }),
          );
          roof.position.y = 0.62;
          g.add(roof);
        } else {
          const pole = new THREE.Mesh(
            new THREE.CylinderGeometry(0.035, 0.035, 0.5, 6),
            new THREE.MeshLambertMaterial({ color: 0xf8fafc }),
          );
          pole.position.set(0.28, 0.78, 0);
          g.add(pole);
        }
        g.position.set(toWorldX(station.x), h * HSTEP, toWorldZ(station.y));
        stationGroup.add(g);
        void info;
      }
      for (const depot of st.depots) {
        const h = st.heights[depot.y * S + depot.x];
        const box = new THREE.Mesh(
          new THREE.BoxGeometry(0.7, 0.45, 0.7),
          new THREE.MeshLambertMaterial({ color: 0x64748b }),
        );
        box.position.set(toWorldX(depot.x), h * HSTEP + 0.225, toWorldZ(depot.y));
        miscGroup.add(box);
      }
      if (st.company.hqBuilt && st.company.hq) {
        const { x, y } = st.company.hq;
        const h = st.heights[y * S + x];
        const tower = new THREE.Group();
        const base = new THREE.Mesh(
          new THREE.BoxGeometry(0.9, 1.8, 0.9),
          new THREE.MeshLambertMaterial({ color: 0xeab308 }),
        );
        base.position.y = 0.9;
        tower.add(base);
        const top = new THREE.Mesh(
          new THREE.ConeGeometry(0.58, 0.7, 4),
          new THREE.MeshLambertMaterial({ color: col }),
        );
        top.position.y = 2.15;
        top.rotation.y = Math.PI / 4;
        tower.add(top);
        const spire = new THREE.Mesh(
          new THREE.CylinderGeometry(0.03, 0.03, 0.8, 5),
          new THREE.MeshLambertMaterial({ color: 0xfef08a }),
        );
        spire.position.y = 2.85;
        tower.add(spire);
        tower.position.set(toWorldX(x), h * HSTEP, toWorldZ(y));
        miscGroup.add(tower);
      }
    };

    // ---------- Véhicules ----------
    const MAX_VEH = 400;
    const vehGeo = new THREE.BoxGeometry(1, 1, 1);
    const vehMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
    const vehMesh = new THREE.InstancedMesh(vehGeo, vehMat, MAX_VEH);
    vehMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    vehMesh.count = 0;
    vehMesh.frustumCulled = false;
    scene.add(vehMesh);

    const MODE_SIZE: Record<TransportMode, [number, number, number]> = {
      train: [1.15, 0.42, 0.4], bus: [0.95, 0.46, 0.42], truck: [0.95, 0.5, 0.44],
      taxi: [0.66, 0.36, 0.36], bike: [0.34, 0.3, 0.22], plane: [1.25, 0.2, 0.9],
      ship: [1.35, 0.42, 0.48], hovercraft: [1.0, 0.34, 0.6], tram: [1.1, 0.48, 0.4],
      airship: [1.05, 0.42, 0.42], monorail: [1.1, 0.4, 0.36],
    };

    const updateVehicles = () => {
      const st = engine.state;
      const colHex = COMPANY_COLORS[st.company.colorId % 16].hex;
      tmpColor.set(colHex);
      const vs = st.vehicles;
      const n = Math.min(vs.length, MAX_VEH);
      vehMesh.count = n;
      for (let k = 0; k < n; k++) {
        const v = vs[k];
        const model = getModel(v.modelId);
        if (!model) { dummy.scale.set(0, 0, 0); dummy.position.set(0, -999, 0); dummy.updateMatrix(); vehMesh.setMatrixAt(k, dummy.matrix); continue; }
        const net = MODE_NET[model.mode];
        const tx = Math.max(0, Math.min(S - 1, Math.floor(v.x)));
        const ty = Math.max(0, Math.min(S - 1, Math.floor(v.z)));
        const th = st.heights[ty * S + tx];
        const [l, h, w] = MODE_SIZE[model.mode];
        let y: number;
        if (net === 'air') y = 6.5 + h / 2 + (model.mode === 'plane' ? 1.6 : 0.2);
        else if (net === 'sea') y = Math.max(0.12, th * HSTEP) + h / 2 + 0.02;
        else y = th * HSTEP + h / 2 + (model.mode === 'monorail' ? 0.28 : 0.03);
        dummy.position.set(toWorldX(v.x - 0.5), y, toWorldZ(v.z - 0.5));
        dummy.rotation.set(0, -v.heading, 0);
        dummy.scale.set(l, h, w);
        dummy.updateMatrix();
        vehMesh.setMatrixAt(k, dummy.matrix);
        if (v.state === 'breakdown') {
          tmpColor.set(0x9ca3af);
        } else {
          tmpColor.set(colHex);
        }
        vehMesh.setColorAt(k, tmpColor);
      }
      vehMesh.instanceMatrix.needsUpdate = true;
      if (vehMesh.instanceColor) vehMesh.instanceColor.needsUpdate = true;
    };

    // ---------- Construction initiale ----------
    rebuildTrees();
    rebuildTowns();
    rebuildIndustries();
    rebuildNetworks();
    rebuildStations();
    let lastSig = `${engine.state.netVersion}|${engine.state.stations.length}|${engine.state.depots.length}|${engine.state.towns.length}|${engine.state.industries.length}|${engine.state.company.hqBuilt ? 1 : 0}|${engine.state.company.colorId}`;
    rebuildTrees();

    // ---------- API de recentrage ----------
    apiRef.current = {
      focusTile: (tx: number, ty: number) => {
        const wx = toWorldX(tx);
        const wz = toWorldZ(ty);
        const th = engine.state.heights[ty * S + tx] || 0;
        const wy = th * HSTEP;
        const delta = new THREE.Vector3(wx - controls.target.x, wy - controls.target.y, wz - controls.target.z);
        controls.target.add(delta);
        camera.position.add(delta);
        controls.update();
      },
    };

    // ---------- Interaction pointeur → tuile ----------
    const raycaster = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    let downPos: { x: number; y: number } | null = null;
    let downTile: [number, number] | null = null;

    const pickTile = (ev: PointerEvent | MouseEvent): [number, number] | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      ndc.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      ndc.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(ndc, camera);
      const hits = raycaster.intersectObject(terrainMesh, false);
      if (hits.length === 0) return null;
      const p = hits[0].point;
      const tx = Math.floor(p.x + half);
      const ty = Math.floor(p.z + half);
      if (tx < 0 || ty < 0 || tx >= S || ty >= S) return null;
      return [tx, ty];
    };

    const onPointerDown = (ev: PointerEvent) => {
      if (ev.button !== 0) return;
      downPos = { x: ev.clientX, y: ev.clientY };
      const t = pickTile(ev);
      downTile = t;
      if (t) propsRef.current.onTileDown(t[0], t[1]);
    };
    const onPointerUp = (ev: PointerEvent) => {
      if (ev.button !== 0) return;
      const t = pickTile(ev);
      if (downPos && Math.hypot(ev.clientX - downPos.x, ev.clientY - downPos.y) < 6) {
        if (t) propsRef.current.onTileUp(t[0], t[1]);
      } else if (downTile && t) {
        // glisser : on transmet la tuile de fin, Game gère le tracé si outil actif
        propsRef.current.onTileUp(t[0], t[1]);
      } else if (downTile) {
        propsRef.current.onTileUp(downTile[0], downTile[1]);
      }
      downPos = null;
      downTile = null;
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    // ---------- Résolution ----------
    const onResize = () => {
      const w = mount.clientWidth;
      const h = Math.max(1, mount.clientHeight);
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(mount);

    // ---------- Boucle de rendu ----------
    let raf = 0;
    let lastT = performance.now();
    let lastQuality: GraphicsQuality = propsRef.current.quality;
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.1, (now - lastT) / 1000);
      lastT = now;
      if (propsRef.current.quality !== lastQuality) {
        lastQuality = propsRef.current.quality;
        renderer.setPixelRatio(qualityRatio(lastQuality));
        onResize();
      }
      engine.advance(dt);

      // Contrôles souris selon l'outil actif
      const tool = propsRef.current.toolActive;
      controls.mouseButtons = tool
        ? { LEFT: null as unknown as THREE.MOUSE, MIDDLE: THREE.MOUSE.ROTATE, RIGHT: THREE.MOUSE.PAN }
        : { LEFT: THREE.MOUSE.ROTATE, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.PAN };
      controls.enableRotate = true;
      gridHelper.visible = propsRef.current.grid;

      const st = engine.state;
      const sig = `${st.netVersion}|${st.stations.length}|${st.depots.length}|${st.towns.length}|${st.industries.length}|${st.company.hqBuilt ? 1 : 0}|${st.company.colorId}`;
      if (sig !== lastSig) {
        lastSig = sig;
        updateTerrain();
        rebuildTrees();
        rebuildTowns();
        rebuildIndustries();
        rebuildNetworks();
        rebuildStations();
      }
      updateVehicles();
      controls.update();
      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      controls.dispose();
      terrainGeo.dispose();
      terrainMat.dispose();
      waterMesh.geometry.dispose();
      waterMat.dispose();
      if (treeMesh) { treeMesh.geometry.dispose(); (treeMesh.material as THREE.Material).dispose(); }
      if (netMesh) { netMesh.geometry.dispose(); (netMesh.material as THREE.Material).dispose(); }
      if (townMesh) { townMesh.geometry.dispose(); (townMesh.material as THREE.Material).dispose(); }
      vehGeo.dispose();
      vehMat.dispose();
      disposeGroup(stationGroup);
      disposeGroup(industryGroup);
      disposeGroup(miscGroup);
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) mount.removeChild(renderer.domElement);
      apiRef.current = null;
    };
  }, [engine]);

  return <div ref={mountRef} className="absolute inset-0 overflow-hidden" style={{ cursor: toolActive ? 'crosshair' : 'grab' }} />;
}
