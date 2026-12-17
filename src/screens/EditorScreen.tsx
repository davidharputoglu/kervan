import { useEffect, useMemo, useRef, useState } from 'react';
import { t } from '../i18n';
import type { Climate, EngineKind, GameState, GraphicsQuality, IndustryType } from '../types';
import { Engine, makeDefaultCompany } from '../game/sim';
import { generateMapData } from '../game/mapgen';
import { INDUSTRY_INFO, INDUSTRY_TYPES, MAP_SIZES, genCeoName, genCompanyName, randomPortrait } from '../data';
import { RNG } from '../utils/rng';
import { ThreeView, type ViewApi } from '../render/ThreeView';
import { IsoView } from '../render/IsoView';
import { Minimap } from '../render/Minimap';

interface Props {
  engineKind: EngineKind;
  grid: boolean;
  contours: boolean;
  quality?: GraphicsQuality;
  onPlay: (state: GameState) => void;
  onBack: () => void;
}

type EdTool = 'raise' | 'lower' | 'water' | 'tree' | 'town' | 'industry' | 'bulldoze';

function makeEditorEngine(size: number, seed: number, climate: Climate): Engine {
  const map = generateMapData({
    size, seed, climate, landform: 'original', relief: 'hilly', rivers: true,
    waterRatio: 0.14, townDensity: 0, industryDensity: 0,
  });
  const state: GameState = {
    version: 1, ...map,
    stations: [], depots: [], vehicles: [],
    company: makeDefaultCompany(),
    date: { year: 1950, month: 1, day: 1 },
    difficulty: 'medium', netVersion: 1, nextId: 1000,
    finance: [], monthIncome: 0, monthExpenses: 0, messages: [], mode: 'editor', dirty: 0,
  };
  return new Engine(state);
}

export default function EditorScreen({ engineKind, grid, contours, quality = 'high', onPlay, onBack }: Props) {
  const [size, setSize] = useState(128);
  const [climate, setClimate] = useState<Climate>('temperate');
  const [seed, setSeed] = useState(() => Math.floor(Math.random() * 999999) + 1);
  const [engine, setEngine] = useState<Engine>(() => makeEditorEngine(128, seed, 'temperate'));
  const [tool, setTool] = useState<EdTool>('raise');
  const [industryType, setIndustryType] = useState<IndustryType>('coal_mine');
  const apiRef = useRef<ViewApi | null>(null);
  const downRef = useRef<[number, number] | null>(null);
  const [, setRev] = useState(0);

  const newMap = (newSize = size, newClimate = climate, newSeed = seed) => {
    const s = newSeed || Math.floor(Math.random() * 999999) + 1;
    setSeed(s);
    setEngine(makeEditorEngine(newSize, s, newClimate));
  };

  useEffect(() => {
    const unsub = engine.subscribe(() => setRev((v) => v + 1));
    const iv = window.setInterval(() => setRev((v) => v + 1), 400);
    return () => { unsub(); window.clearInterval(iv); };
  }, [engine]);

  const onTileDown = (x: number, y: number) => {
    downRef.current = [x, y];
    // terrassement continu au clic-glisser
    if (tool === 'raise' || tool === 'lower' || tool === 'water' || tool === 'tree') {
      apply(tool, x, y);
    }
  };
  const onTileUp = (x: number, y: number) => {
    if (tool === 'raise' || tool === 'lower' || tool === 'water' || tool === 'tree') return;
    apply(tool, x, y);
  };

  const apply = (tl: EdTool, x: number, y: number) => {
    if (tl === 'raise') engine.editorTerraform(x, y, 1);
    else if (tl === 'lower') engine.editorTerraform(x, y, -1);
    else if (tl === 'water') engine.editorSetWater(x, y);
    else if (tl === 'tree') engine.editorPlantTree(x, y);
    else if (tl === 'town') engine.editorAddTown(x, y);
    else if (tl === 'industry') engine.editorAddIndustry(industryType, x, y);
    else if (tl === 'bulldoze') engine.bulldoze(x, y);
    setRev((v) => v + 1);
  };

  const focus = (x: number, y: number) => apiRef.current?.focusTile(x, y);

  const playMap = () => {
    const st = engine.state;
    // Identité d'entreprise générée pour la partie
    const rng = new RNG((st.seed + 77) >>> 0);
    const gender = rng.chance(0.5) ? 'male' : 'female';
    const company = makeDefaultCompany();
    company.name = genCompanyName(1950, rng);
    company.ceoName = genCeoName(gender, rng);
    company.gender = gender;
    company.colorId = rng.int(0, 15);
    company.portrait = randomPortrait(rng);
    company.cash = 550000;
    company.loan = 0;
    company.hqBuilt = false;
    company.hq = undefined;
    st.company = company;
    st.mode = 'game';
    st.date = { year: 1950, month: 1, day: 1 };
    onPlay(st);
  };

  const tools: { id: EdTool; icon: string; label: string }[] = useMemo(() => [
    { id: 'raise', icon: '⛰️', label: t('raise') },
    { id: 'lower', icon: '🕳️', label: t('lower') },
    { id: 'water', icon: '💧', label: t('water') },
    { id: 'tree', icon: '🌲', label: t('trees') },
    { id: 'town', icon: '🏙️', label: t('addTown') },
    { id: 'industry', icon: '🏭', label: t('addIndustry') },
    { id: 'bulldoze', icon: '🚜', label: t('bulldoze') },
  ], []);

  const st = engine.state;

  return (
    <div className="flex h-full w-full flex-col overflow-hidden">
      <header className="z-30 flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-2.5" style={{ background: 'linear-gradient(180deg, var(--card-hi), var(--card))' }}>
        <div className="flex items-center gap-2">
          <button className="btn btn-sm" onClick={onBack}>← {t('back')}</button>
          <h1 className="text-base font-bold title-grad">🛠️ {t('editorTitle')}</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            className="field w-auto py-1.5 text-xs"
            value={size}
            onChange={(e) => {
              const v = Number(e.target.value);
              setSize(v);
              newMap(v, climate, seed);
            }}
          >
            {MAP_SIZES.map((s) => <option key={s} value={s}>{s}×{s}</option>)}
          </select>
          <select
            className="field w-auto py-1.5 text-xs"
            value={climate}
            onChange={(e) => {
              const v = e.target.value as Climate;
              setClimate(v);
              newMap(size, v, seed);
            }}
          >
            <option value="temperate">{t('climateTemperate')}</option>
            <option value="subarctic">{t('climateSubarctic')}</option>
            <option value="subtropical">{t('climateSubtropical')}</option>
            <option value="industrial">{t('climateIndustrial')}</option>
          </select>
          <button className="btn btn-sm" onClick={() => newMap(size, climate, 0)}>🎲 {t('newMap')}</button>
          <button className="btn btn-primary btn-sm" onClick={playMap}>▶ {t('playMap')}</button>
        </div>
      </header>

      <div className="relative flex-1 overflow-hidden">
        {engineKind === '3d' ? (
          <ThreeView engine={engine} toolActive={true} grid={grid} contours={contours} quality={quality} apiRef={apiRef} onTileDown={onTileDown} onTileUp={onTileUp} />
        ) : (
          <IsoView engine={engine} toolActive={true} grid={grid} contours={contours} classic={engineKind === 'classic'} apiRef={apiRef} onTileDown={onTileDown} onTileUp={onTileUp} />
        )}

        {/* Barre d'outils éditeur */}
        <div className="pointer-events-auto absolute left-3 top-3 flex max-w-[calc(100%-1.5rem)] flex-wrap items-center gap-1.5 rounded-xl p-2 panel">
          {tools.map((tl) => (
            <button
              key={tl.id}
              className={`tool-btn ${tool === tl.id ? 'active' : ''}`}
              onClick={() => setTool(tl.id)}
              title={tl.label}
            >
              <span className="text-lg leading-none">{tl.icon}</span>
              <span>{tl.label}</span>
            </button>
          ))}
          {tool === 'industry' && (
            <select className="field w-auto py-1.5 text-xs" value={industryType} onChange={(e) => setIndustryType(e.target.value as IndustryType)}>
              {INDUSTRY_TYPES.map((it) => (
                <option key={it} value={it}>{INDUSTRY_INFO[it].icon} {INDUSTRY_INFO[it].name}</option>
              ))}
            </select>
          )}
        </div>

        {/* Infos carte */}
        <div className="absolute bottom-3 left-3 max-w-[280px] panel p-3 text-xs">
          <div className="font-bold text-title">{t('editorHint')}</div>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            <span className="chip">🌱 Seed {st.seed}</span>
            <span className="chip">🗺️ {st.size}×{st.size}</span>
            <span className="chip">🏙️ {st.towns.length} villes</span>
            <span className="chip">🏭 {st.industries.length} industries</span>
          </div>
        </div>

        {/* Minimap */}
        <div className="absolute bottom-3 right-3">
          <Minimap engine={engine} onFocus={focus} size={170} />
        </div>
      </div>
    </div>
  );
}
