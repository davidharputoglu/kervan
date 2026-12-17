import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  CargoId, GameSettings, Station, StationType, ToolId, TransportMode, NetType,
} from '../types';
import type { Theme } from '../themes';
import { t } from '../i18n';
import { Engine, computeScore, getModel, type ActionResult } from '../game/sim';
import { autosave, saveToSlot } from '../save';
import {
  CARGO_INFO, CARGO_IDS, COMPANY_COLORS, DIFFICULTY_INFO, INDUSTRY_INFO, MODE_ICON,
  MODE_LABEL_KEY, MODES, NET_INFO, STATION_INFO, STATION_TYPES, VEHICLE_MODELS, dateLabel, formatMoney, industryName,
} from '../data';
import { ThreeView, type ViewApi } from '../render/ThreeView';
import { IsoView } from '../render/IsoView';
import { Minimap } from '../render/Minimap';
import { Portrait } from '../components/Portrait';
import SettingsPanel from '../components/SettingsPanel';
import { initAudio, playSound } from '../utils/audio';

interface Props {
  engine: Engine;
  settings: GameSettings;
  updateSettings: (p: Partial<GameSettings>) => void;
  customThemes: Theme[];
  setCustomThemes: (list: Theme[]) => void;
  onExit: () => void;
}

type PanelId =
  | null | 'file' | 'company' | 'finance' | 'vehicles' | 'buy' | 'orders'
  | 'towns' | 'industries' | 'stations' | 'help' | 'settings';

type ToolMenu = null | 'net' | 'station' | 'depot' | 'tool';

const NETS: NetType[] = ['rail', 'road', 'bike', 'tram', 'monorail', 'canal'];
const SPEEDS: { v: number; label: string }[] = [
  { v: 0, label: '⏸' }, { v: 1, label: '▶ ×1' }, { v: 2, label: '▶▶ ×2' }, { v: 4, label: '▶▶▶ ×4' },
];

function stationCompatible(st: Station, mode: TransportMode): boolean {
  return STATION_INFO[st.type].modes.includes(mode);
}

function cargoSummary(cargo: Partial<Record<CargoId, number>>): { cargo: CargoId; units: number }[] {
  return (Object.keys(cargo) as CargoId[])
    .map((c) => ({ cargo: c, units: Math.floor(cargo[c] || 0) }))
    .filter((x) => x.units > 0)
    .sort((a, b) => b.units - a.units);
}

export default function GameScreen({ engine, settings, updateSettings, customThemes, setCustomThemes, onExit }: Props) {
  const [, setTick] = useState(0);
  const [speed, setSpeedState] = useState<number>(engine.speed || 1);
  const [tool, setToolState] = useState<ToolId>(null);
  const [toolMenu, setToolMenu] = useState<ToolMenu>(null);
  const [panel, setPanel] = useState<PanelId>(null);
  const [inspect, setInspect] = useState<{ x: number; y: number } | null>(null);
  const apiRef = useRef<ViewApi | null>(null);
  const dragStartRef = useRef<[number, number] | null>(null);

  // Achat de véhicule
  const [buyMode, setBuyMode] = useState<TransportMode>('bus');
  const [buyModel, setBuyModel] = useState<string | null>(null);
  const [buyOrders, setBuyOrders] = useState<number[]>([]);

  // Ordres de ligne
  const [selectedVehicle, setSelectedVehicle] = useState<number | null>(null);
  const [orderDraft, setOrderDraft] = useState<number[]>([]);
  const [addStationId, setAddStationId] = useState<number | ''>('');

  // Divers
  const [saveName, setSaveName] = useState('');
  const [lastPanel, setLastPanel] = useState<PanelId>(null);

  const st = engine.state;
  const fmt = useCallback((n: number, compact = false) => formatMoney(n, settings.currency, compact), [settings.currency]);

  // Souscription au moteur + rafraîchissement périodique
  useEffect(() => {
    const unsub = engine.subscribe(() => setTick((v) => v + 1));
    const iv = window.setInterval(() => setTick((v) => v + 1), 250);
    return () => {
      unsub();
      window.clearInterval(iv);
    };
  }, [engine]);

  // Synchronisation de la difficulté
  useEffect(() => {
    engine.state.difficulty = settings.difficulty;
  }, [engine, settings.difficulty]);

  // Pause automatique quand la fenêtre perd le focus (option)
  useEffect(() => {
    if (!settings.pauseOnBlur) return;
    const pause = () => {
      if (engine.speed !== 0) {
        engine.speed = 0;
        setSpeedState(0);
      }
    };
    const onVisibility = () => {
      if (document.hidden) pause();
    };
    window.addEventListener('blur', pause);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('blur', pause);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [engine, settings.pauseOnBlur]);

  const setSpeed = (v: number) => {
    engine.speed = v;
    setSpeedState(v);
    playSound('click', settings.volume);
  };

  const pushMsg = useCallback((text: string, kind: 'info' | 'good' | 'bad' = 'info') => {
    engine.addMessage(text, kind);
    engine.notify();
  }, [engine]);

  const reasonText = useCallback((reason?: string) => {
    switch (reason) {
      case 'noMoney': return t('noMoney');
      case 'needLand': return t('errLand');
      case 'needWater': return t('errWater');
      case 'needStations': return t('needStations');
      case 'notAvailable': return t('errNotAvailable');
      case 'maxLoan': return t('errMaxLoan');
      case 'hqExists': return t('errHqExists');
      default: return t('errImpossible');
    }
  }, []);

  const selectTool = (tl: ToolId) => {
    setToolState(tl);
    setToolMenu(null);
    setInspect(null);
    playSound('click', settings.volume);
  };

  const openPanel = (p: PanelId) => {
    setToolMenu(null);
    setPanel((prev) => (prev === p ? null : p));
    playSound('click', settings.volume);
  };

  // ---------- Actions sur la carte ----------
  const onTileDown = (x: number, y: number) => {
    initAudio();
    dragStartRef.current = [x, y];
  };

  const onTileUp = (x: number, y: number) => {
    const [sx, sy] = dragStartRef.current ?? [x, y];
    if (!tool) {
      setInspect({ x, y });
      return;
    }
    let res: ActionResult = { ok: false };
    if (tool.kind === 'net') {
      res = engine.buildNetLine(tool.net, sx, sy, x, y);
      if (res.ok && res.count) {
        pushMsg(`${t('built')} ${res.count} tuile(s) — ${fmt(res.cost || 0)}`, 'good');
      }
    } else if (tool.kind === 'station') {
      res = engine.placeStation(tool.station, x, y);
    } else if (tool.kind === 'depot') {
      res = engine.placeDepot(tool.mode, x, y);
      if (res.ok) pushMsg(`${t('msgDepotBuilt')} (${t(MODE_LABEL_KEY[tool.mode])})`, 'good');
    } else if (tool.kind === 'hq') {
      res = engine.buildHQ(x, y);
    } else if (tool.kind === 'bulldoze') {
      res = engine.bulldoze(x, y);
      if (res.ok) pushMsg(t('msgDemolished'), 'info');
    } else if (tool.kind === 'raise') {
      res = engine.levelTile(x, y, 1);
    } else if (tool.kind === 'lower') {
      res = engine.levelTile(x, y, -1);
    }
    if (res.ok) {
      playSound(tool.kind === 'bulldoze' ? 'demolish' : 'build', settings.volume);
    } else if (tool.kind === 'net' && res.count === 0 && !res.reason) {
      pushMsg(t('errCantBuild'), 'bad');
      playSound('error', settings.volume);
    } else if (res.reason || tool.kind !== 'raise' && tool.kind !== 'lower' && tool.kind !== 'net') {
      pushMsg(reasonText(res.reason), 'bad');
      playSound('error', settings.volume);
    }
  };

  const focus = (x: number, y: number) => apiRef.current?.focusTile(x, y);

  // ---------- Achats & ordres ----------
  const buyModelObj = buyModel ? getModel(buyModel) : undefined;

  const toggleBuyOrder = (stationId: number) => {
    setBuyOrders((prev) => (prev.includes(stationId) ? prev.filter((x) => x !== stationId) : [...prev, stationId]));
  };

  const doBuy = () => {
    if (!buyModel) return;
    const res = engine.buyVehicle(buyModel, buyOrders);
    if (res.ok) {
      playSound('cash', settings.volume);
      pushMsg(t('msgBought'), 'good');
      setBuyOrders([]);
    } else {
      pushMsg(reasonText(res.reason), 'bad');
      playSound('error', settings.volume);
    }
  };

  const openOrders = (vehicleId: number) => {
    const v = st.vehicles.find((x) => x.id === vehicleId);
    if (!v) return;
    setSelectedVehicle(vehicleId);
    setOrderDraft([...v.orders]);
    setAddStationId('');
    setPanel('orders');
    playSound('click', settings.volume);
  };

  const applyOrders = () => {
    if (selectedVehicle == null) return;
    if (orderDraft.length < 2) {
      pushMsg(t('needStations'), 'bad');
      playSound('error', settings.volume);
      return;
    }
    engine.setOrders(selectedVehicle, orderDraft);
    pushMsg(t('msgOrdersUpdated'), 'good');
    playSound('notify', settings.volume);
  };

  const sellVehicle = (vehicleId: number) => {
    const res = engine.sellVehicle(vehicleId);
    if (res.ok) {
      playSound('cash', settings.volume);
      pushMsg(t('msgSold'), 'info');
      if (selectedVehicle === vehicleId) setSelectedVehicle(null);
    }
  };

  // ---------- Finances ----------
  const borrow = (amount: number) => {
    const res = engine.borrow(amount);
    if (res.ok) {
      playSound('cash', settings.volume);
      pushMsg(`${t('msgLoanGranted')} (${fmt(amount)})`, 'good');
    } else {
      pushMsg(reasonText(res.reason), 'bad');
      playSound('error', settings.volume);
    }
  };
  const repay = (amount: number) => {
    const res = engine.repay(amount);
    if (res.ok) {
      playSound('cash', settings.volume);
      pushMsg(t('msgLoanRepaid'), 'good');
    } else {
      pushMsg(reasonText(res.reason), 'bad');
      playSound('error', settings.volume);
    }
  };

  // ---------- Sauvegarde ----------
  const doSave = () => {
    try {
      saveToSlot(st, saveName.trim() || `${st.company.name} — ${dateLabel(st.date.year, st.date.month, st.date.day)}`);
      pushMsg(t('saveOk'), 'good');
      playSound('notify', settings.volume);
    } catch {
      pushMsg(t('saveErr'), 'bad');
      playSound('error', settings.volume);
    }
  };

  const exitToHome = () => {
    if (settings.autosaveOnExit) autosave(st);
    onExit();
  };

  // ---------- Raccourcis clavier ----------
  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      const target = ev.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) return;
      if (ev.code === 'Space') {
        ev.preventDefault();
        setSpeed(engine.speed === 0 ? 1 : 0);
      } else if (ev.key === 'Escape') {
        if (panel) setPanel(null);
        else if (toolMenu) setToolMenu(null);
        else if (tool) setToolState(null);
        else setInspect(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [engine, panel, toolMenu, tool]);

  const score = useMemo(() => computeScore(st), [st, st.vehicles.length, st.stations.length, st.company.cash, st.finance.length, st.dirty, st.date.day, st.date.month, st.date.year]);
  const colorHex = COMPANY_COLORS[st.company.colorId % 16].hex;
  const lastMsg = st.messages.length ? st.messages[st.messages.length - 1] : null;
  const year = st.date.year;

  const toolLabel = (tl: ToolId): string => {
    if (!tl) return t('inspect');
    if (tl.kind === 'net') return `${t(NET_INFO[tl.net].key)} — ${fmt(Math.round(NET_INFO[tl.net].cost * DIFFICULTY_INFO[st.difficulty].build))}/tuile`;
    if (tl.kind === 'station') return `${STATION_INFO[tl.station].icon} ${t(STATION_INFO[tl.station].key)} — ${fmt(Math.round(STATION_INFO[tl.station].cost * DIFFICULTY_INFO[st.difficulty].build))}`;
    if (tl.kind === 'depot') return `🏚️ ${t('depots')} ${t(MODE_LABEL_KEY[tl.mode])}`;
    if (tl.kind === 'hq') return `🏢 ${t('hq')} — ${fmt(Math.round(40000 * DIFFICULTY_INFO[st.difficulty].build))}`;
    if (tl.kind === 'bulldoze') return `🚜 ${t('bulldoze')}`;
    if (tl.kind === 'raise') return `⛰️ ${t('raise')} — 90/tuile`;
    return `🕳️ ${t('lower')} — 90/tuile`;
  };

  // =====================================================================
  return (
    <div className="relative flex h-full w-full flex-col overflow-hidden">
      {/* ---------- BARRE SUPÉRIEURE ---------- */}
      <header className="z-30 flex flex-wrap items-center gap-x-3 gap-y-1.5 border-b border-line px-3 py-2" style={{ background: 'linear-gradient(180deg, var(--card-hi), var(--card))' }}>
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg text-lg" style={{ background: colorHex }}>🚆</span>
          <div className="leading-tight">
            <div className="max-w-[170px] truncate text-sm font-black title-grad">{st.company.name}</div>
            <div className="text-[10px] text-muted">{st.company.ceoName} · {score.grade}</div>
          </div>
        </div>

        <div className="rounded-lg border border-line bg-black/25 px-3 py-1">
          <div className="text-[10px] uppercase tracking-wider text-muted">{t('cash')}</div>
          <div className="text-sm font-black" style={{ color: st.company.cash < 0 ? '#f87171' : 'var(--title)' }}>{fmt(st.company.cash)}</div>
        </div>

        <div className="rounded-lg border border-line bg-black/25 px-3 py-1 text-center">
          <div className="text-[10px] uppercase tracking-wider text-muted">Date</div>
          <div className="text-sm font-bold">{dateLabel(st.date.day, st.date.month, st.date.year)}</div>
        </div>

        <div className="flex items-center gap-1 rounded-lg border border-line bg-black/20 p-1">
          {SPEEDS.map((s) => (
            <button
              key={s.v}
              onClick={() => setSpeed(s.v)}
              className={`rounded-md px-2 py-1 text-xs font-bold transition-all ${speed === s.v ? 'text-[#041a22]' : 'text-base hover:bg-black/25'}`}
              style={speed === s.v ? { background: 'linear-gradient(135deg, var(--primary), var(--secondary))' } : undefined}
              title={`${t('speed')} ${s.label}`}
            >
              {s.label}
            </button>
          ))}
        </div>

        <div className="ml-auto flex flex-wrap items-center gap-1">
          <button className="btn btn-sm" onClick={() => openPanel('file')}>📁 {t('file')}</button>
          <button className="btn btn-sm" onClick={() => openPanel('company')}>🏢 {t('company')}</button>
          <button className="btn btn-sm" onClick={() => openPanel('finance')}>💰 {t('finances')}</button>
          <button className="btn btn-sm" onClick={() => openPanel('vehicles')}>🚌 {t('vehicles')}</button>
          <button className="btn btn-sm" onClick={() => openPanel('buy')}>🛒 {t('buyVehicle')}</button>
          <button className="btn btn-sm" onClick={() => openPanel('towns')}>📚 {t('directories')}</button>
          <button className="btn btn-sm" onClick={() => { setLastPanel(panel); setPanel('settings'); }}>⚙️</button>
        </div>
      </header>

      {/* ---------- ZONE DE JEU ---------- */}
      <div className="relative flex-1 overflow-hidden">
        {settings.engine === '3d' ? (
          <ThreeView engine={engine} toolActive={!!tool} grid={settings.grid} contours={settings.contours} quality={settings.quality} apiRef={apiRef} onTileDown={onTileDown} onTileUp={onTileUp} />
        ) : (
          <IsoView key={settings.engine} engine={engine} toolActive={!!tool} grid={settings.grid} contours={settings.contours} classic={settings.engine === 'classic'} apiRef={apiRef} onTileDown={onTileDown} onTileUp={onTileUp} />
        )}

        {/* Inspection de tuile */}
        {inspect && (
          <div className="panel absolute left-3 top-3 z-20 w-72 p-3 text-xs animate-fadeUp">
            <div className="mb-1.5 flex items-center justify-between">
              <span className="font-bold text-title">🔍 {t('inspection')} ({inspect.x}, {inspect.y})</span>
              <button className="btn btn-ghost btn-sm px-1.5 py-0.5" onClick={() => setInspect(null)}>✕</button>
            </div>
            <InspectContent engine={engine} x={inspect.x} y={inspect.y} fmt={fmt} onOrders={openOrders} />
          </div>
        )}

        {/* ---------- BARRE D'OUTILS (bas gauche) ---------- */}
        <div className="absolute bottom-9 left-3 z-20 flex flex-col items-start gap-2">
          {toolMenu && (
            <div className="panel max-w-[calc(100vw-2rem)] p-2 animate-fadeUp">
              {toolMenu === 'net' && (
                <div className="flex flex-wrap gap-1.5">
                  {NETS.map((n) => (
                    <button
                      key={n}
                      className={`tool-btn ${tool?.kind === 'net' && tool.net === n ? 'active' : ''}`}
                      onClick={() => selectTool({ kind: 'net', net: n })}
                    >
                      <span className="text-base leading-none">{{ rail: '🛤️', road: '🛣️', bike: '🚲', tram: '🚊', monorail: '🚝', canal: '🌊' }[n]}</span>
                      <span>{t(NET_INFO[n].key)}</span>
                      <span className="text-[10px] opacity-75">{fmt(Math.round(NET_INFO[n].cost * DIFFICULTY_INFO[st.difficulty].build))}/tuile</span>
                    </button>
                  ))}
                </div>
              )}
              {toolMenu === 'station' && (
                <div className="grid max-w-[640px] grid-cols-2 gap-1.5 sm:grid-cols-4">
                  {STATION_TYPES.map((stype) => (
                    <button
                      key={stype}
                      className={`tool-btn ${tool?.kind === 'station' && tool.station === stype ? 'active' : ''}`}
                      onClick={() => selectTool({ kind: 'station', station: stype })}
                    >
                      <span className="text-base leading-none">{STATION_INFO[stype].icon}</span>
                      <span className="text-center">{t(STATION_INFO[stype].key)}</span>
                      <span className="text-[10px] opacity-75">{fmt(Math.round(STATION_INFO[stype].cost * DIFFICULTY_INFO[st.difficulty].build))} · r{STATION_INFO[stype].radius}</span>
                    </button>
                  ))}
                </div>
              )}
              {toolMenu === 'depot' && (
                <div className="flex max-w-[560px] flex-wrap gap-1.5">
                  {MODES.map((m) => (
                    <button
                      key={m}
                      className={`tool-btn ${tool?.kind === 'depot' && tool.mode === m ? 'active' : ''}`}
                      onClick={() => selectTool({ kind: 'depot', mode: m })}
                    >
                      <span className="text-base leading-none">{MODE_ICON[m]}</span>
                      <span>{t(MODE_LABEL_KEY[m])}</span>
                    </button>
                  ))}
                </div>
              )}
              {toolMenu === 'tool' && (
                <div className="flex flex-wrap gap-1.5">
                  <button className={`tool-btn ${tool?.kind === 'hq' ? 'active' : ''}`} onClick={() => selectTool({ kind: 'hq' })}>
                    <span className="text-base leading-none">🏢</span>
                    <span>{t('hq')}</span>
                    <span className="text-[10px] opacity-75">{fmt(Math.round(40000 * DIFFICULTY_INFO[st.difficulty].build))}</span>
                  </button>
                  <button className={`tool-btn ${tool?.kind === 'raise' ? 'active' : ''}`} onClick={() => selectTool({ kind: 'raise' })}>
                    <span className="text-base leading-none">⛰️</span>
                    <span>{t('raise')}</span>
                  </button>
                  <button className={`tool-btn ${tool?.kind === 'lower' ? 'active' : ''}`} onClick={() => selectTool({ kind: 'lower' })}>
                    <span className="text-base leading-none">🕳️</span>
                    <span>{t('lower')}</span>
                  </button>
                  <button className={`tool-btn ${tool?.kind === 'bulldoze' ? 'active' : ''}`} onClick={() => selectTool({ kind: 'bulldoze' })}>
                    <span className="text-base leading-none">🚜</span>
                    <span>{t('bulldoze')}</span>
                  </button>
                  <button className="tool-btn" onClick={() => selectTool(null)}>
                    <span className="text-base leading-none">🔍</span>
                    <span>{t('inspect')}</span>
                  </button>
                </div>
              )}
            </div>
          )}

          <div className="panel flex max-w-[calc(100vw-1.5rem)] flex-wrap items-center gap-1.5 p-1.5">
            <button className={`btn btn-sm ${toolMenu === 'net' ? 'btn-primary' : ''}`} onClick={() => setToolMenu(toolMenu === 'net' ? null : 'net')}>🛤️ {t('networkLabel')} ▾</button>
            <button className={`btn btn-sm ${toolMenu === 'station' ? 'btn-primary' : ''}`} onClick={() => setToolMenu(toolMenu === 'station' ? null : 'station')}>🚉 {t('stations')} ▾</button>
            <button className={`btn btn-sm ${toolMenu === 'depot' ? 'btn-primary' : ''}`} onClick={() => setToolMenu(toolMenu === 'depot' ? null : 'depot')}>🏚️ {t('depots')} ▾</button>
            <button className={`btn btn-sm ${toolMenu === 'tool' ? 'btn-primary' : ''}`} onClick={() => setToolMenu(toolMenu === 'tool' ? null : 'tool')}>🛠️ {t('build')} ▾</button>
            <span className="mx-1 hidden h-5 w-px bg-line sm:block" />
            <span className="chip max-w-[300px] truncate" title={toolLabel(tool)}>
              {tool ? `🧰 ${toolLabel(tool)}` : `🔍 ${t('inspectTileHint')}`}
            </span>
            {tool && (
              <button className="btn btn-sm btn-ghost" onClick={() => selectTool(null)} title="Annuler l'outil">✕</button>
            )}
          </div>
        </div>

        {/* ---------- MINIMAP (bas droite) ---------- */}
        <div className="absolute bottom-9 right-3 z-20">
          <Minimap engine={engine} onFocus={focus} size={178} />
        </div>

        {/* ---------- PANNEAUX (droite) ---------- */}
        {panel && panel !== 'settings' && (
          <aside className="panel absolute right-3 top-3 z-30 flex max-h-[calc(100%-72px)] w-[390px] max-w-[calc(100vw-1.5rem)] flex-col overflow-hidden animate-fadeUp">
            <div className="flex items-center justify-between border-b border-line px-4 py-2.5">
              <h2 className="text-sm font-black title-grad">{panelTitle(panel, t)}</h2>
              <button className="btn btn-ghost btn-sm px-2 py-1" onClick={() => setPanel(null)}>✕</button>
            </div>
            {(panel === 'towns' || panel === 'industries' || panel === 'stations' || panel === 'help') && (
              <div className="flex gap-1 border-b border-line px-3 py-2">
                {([
                  { id: 'towns' as PanelId, label: `🏙️ ${t('towns')}` },
                  { id: 'industries' as PanelId, label: `🏭 ${t('industries')}` },
                  { id: 'stations' as PanelId, label: `🚉 ${t('stations')}` },
                  { id: 'help' as PanelId, label: `❓ ${t('help')}` },
                ]).map((tab) => (
                  <button
                    key={tab.id as string}
                    className={`btn btn-sm ${panel === tab.id ? 'btn-primary' : ''}`}
                    onClick={() => setPanel(tab.id)}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            )}
            <div className="flex-1 overflow-y-auto p-4 text-sm">
              {panel === 'file' && (
                <div className="space-y-4">
                  <div>
                    <label className="label">{t('saveNameLabel')}</label>
                    <input className="field" value={saveName} onChange={(e) => setSaveName(e.target.value)} placeholder={`${st.company.name} — ${dateLabel(st.date.day, st.date.month, st.date.year)}`} />
                  </div>
                  <button className="btn btn-primary w-full" onClick={doSave}>💾 {t('saveGame')}</button>
                  <div className="divider" />
                  <div className="rounded-xl border border-line bg-black/20 p-3 text-xs text-muted">
                    <div className="font-bold text-base">ℹ️ {t('currentGame')}</div>
                    <div className="mt-1">{t('seed')} : {st.seed} · {st.size}×{st.size} · {st.towns.length} {t('towns')} · {st.industries.length} {t('industries')}</div>
                    <div>{t('saveLocalNote')}</div>
                  </div>
                  <button className="btn w-full" onClick={exitToHome}>🏠 {t('mainMenu')}</button>
                  <p className="text-[11px] text-muted">{t('autosaveNote')}</p>
                </div>
              )}

              {panel === 'company' && (
                <div className="space-y-4">
                  <div className="flex items-start gap-3">
                    <div className="shrink-0">
                      <Portrait config={st.company.portrait} gender={st.company.gender} companyColor={colorHex} size={120} />
                    </div>
                    <div className="min-w-0">
                      <div className="text-base font-black title-grad">{st.company.name}</div>
                      <div className="text-xs text-muted">{t('ceoRole')} : {st.company.ceoName} ({st.company.gender === 'male' ? t('male') : t('female')})</div>
                      <div className="mt-1"><span className="chip">● {COMPANY_COLORS[st.company.colorId % 16].name}</span></div>
                    </div>
                  </div>

                  <div>
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="font-bold">{t('score')} : {score.score} / 1000</span>
                      <span className="chip">🏅 {score.grade}</span>
                    </div>
                    <div className="h-2.5 overflow-hidden rounded-full bg-black/35">
                      <div className="h-full rounded-full transition-all" style={{ width: `${Math.min(100, (score.score / 1000) * 100)}%`, background: 'linear-gradient(90deg, var(--primary), var(--accent))' }} />
                    </div>
                    <div className="mt-2 grid grid-cols-2 gap-1.5 text-[11px]">
                      <div className="rounded-lg bg-black/20 px-2 py-1.5">🚌 {t('vehicles')} : <b>{st.vehicles.length}</b> ({fmt(score.fleet, true)})</div>
                      <div className="rounded-lg bg-black/20 px-2 py-1.5">🚉 {t('stations')} : <b>{st.stations.length}</b></div>
                      <div className="rounded-lg bg-black/20 px-2 py-1.5">📈 {t('monthlyProfit')} : <b>{fmt(score.profit, true)}</b></div>
                      <div className="rounded-lg bg-black/20 px-2 py-1.5">🏦 {t('loan')} : <b>{fmt(score.loan, true)}</b></div>
                    </div>
                  </div>

                  <div className="divider" />
                  <div>
                    <div className="mb-1.5 text-xs font-bold text-title">🏢 {t('hq')}</div>
                    {st.company.hqBuilt && st.company.hq ? (
                      <div className="flex items-center justify-between rounded-lg border border-line bg-black/20 px-3 py-2">
                        <span className="text-xs">{t('hqBuiltAt')} ({st.company.hq.x}, {st.company.hq.y})</span>
                        <button className="btn btn-sm" onClick={() => focus(st.company.hq!.x, st.company.hq!.y)}>🎯 {t('hqLocate')}</button>
                      </div>
                    ) : (
                      <p className="rounded-lg border border-line bg-black/20 px-3 py-2 text-xs text-muted">
                        {t('hqNone')}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {panel === 'finance' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-2">
                    <div className="rounded-lg border border-line bg-black/20 p-2.5">
                      <div className="text-[10px] uppercase tracking-wider text-muted">{t('cash')}</div>
                      <div className="text-base font-black" style={{ color: st.company.cash < 0 ? '#f87171' : 'var(--title)' }}>{fmt(st.company.cash)}</div>
                    </div>
                    <div className="rounded-lg border border-line bg-black/20 p-2.5">
                      <div className="text-[10px] uppercase tracking-wider text-muted">{t('loan')}</div>
                      <div className="text-base font-black">{fmt(st.company.loan)}</div>
                    </div>
                    <div className="rounded-lg border border-line bg-black/20 p-2.5">
                      <div className="text-[10px] uppercase tracking-wider text-muted">{t('monthlyIncome')}</div>
                      <div className="text-sm font-bold text-emerald-300">{fmt(st.monthIncome, true)}</div>
                    </div>
                    <div className="rounded-lg border border-line bg-black/20 p-2.5">
                      <div className="text-[10px] uppercase tracking-wider text-muted">{t('monthlyExpenses')}</div>
                      <div className="text-sm font-bold text-rose-300">{fmt(st.monthExpenses, true)}</div>
                    </div>
                  </div>
                  <p className="text-[11px] text-muted">
                    {t('interestRate')} : {Math.round(DIFFICULTY_INFO[st.difficulty].interest * 100)} % {t('perYear')} ({t('perMonthCharged')}). {t('loanCap')} : {fmt(2000000, true)}.
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {[50000, 200000, 500000].map((a) => (
                      <button key={a} className="btn btn-sm" onClick={() => borrow(a)}>＋ {t('borrow')} {fmt(a, true)}</button>
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {[50000, 200000, 500000].map((a) => (
                      <button key={a} className="btn btn-sm" onClick={() => repay(a)} disabled={st.company.loan <= 0}>− {t('repay')} {fmt(a, true)}</button>
                    ))}
                  </div>
                  <div className="divider" />
                  <div>
                    <div className="mb-1.5 text-xs font-bold text-title">📊 {t('monthlyReport')}</div>
                    {st.finance.length === 0 ? (
                      <p className="text-xs text-muted">{t('firstReportNote')}</p>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-[11px]">
                          <thead>
                            <tr className="text-left text-muted">
                              <th className="py-1 pr-2">{t('monthCol')}</th>
                              <th className="py-1 pr-2 text-right">{t('incomeCol')}</th>
                              <th className="py-1 pr-2 text-right">{t('expensesCol')}</th>
                              <th className="py-1 pr-2 text-right">{t('profitCol')}</th>
                              <th className="py-1 text-right">{t('cashCol')}</th>
                            </tr>
                          </thead>
                          <tbody>
                            {[...st.finance].reverse().slice(0, 12).map((f, i) => (
                              <tr key={i} className="border-t border-line/50">
                                <td className="py-1 pr-2">{f.month}/{String(f.year).slice(2)}</td>
                                <td className="py-1 pr-2 text-right text-emerald-300">+{fmt(f.income, true)}</td>
                                <td className="py-1 pr-2 text-right text-rose-300">−{fmt(f.expenses, true)}</td>
                                <td className="py-1 pr-2 text-right font-bold" style={{ color: f.profit >= 0 ? 'var(--accent)' : '#f87171' }}>{fmt(f.profit, true)}</td>
                                <td className="py-1 text-right">{fmt(f.cash, true)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {panel === 'vehicles' && (
                <div className="space-y-2">
                  <button className="btn btn-primary w-full" onClick={() => { setPanel('buy'); setBuyOrders([]); }}>🛒 {t('buyVehicle')}</button>
                  {st.vehicles.length === 0 && (
                    <div className="rounded-xl border border-line bg-black/20 p-5 text-center text-xs text-muted">
                      {t('noVehicles')}
                    </div>
                  )}
                  {st.vehicles.map((v) => {
                    const m = getModel(v.modelId);
                    if (!m) return null;
                    const total = cargoSummary(v.cargo).reduce((a, b) => a + b.units, 0);
                    return (
                      <div key={v.id} className="rounded-xl border border-line bg-black/20 p-3">
                        <div className="flex items-center gap-2">
                          <span className="text-xl">{MODE_ICON[m.mode]}</span>
                          <div className="min-w-0 flex-1">
                            <div className="truncate text-sm font-bold">{v.name}</div>
                            <div className="text-[11px] text-muted">
                              {stateLabel(v.state)} · {total}/{m.capacity} {m.kind === 'passengers' ? 'passagers' : 'unités'} · {fmt(v.revenueTotal, true)} gagnés
                            </div>
                          </div>
                          <button className="btn btn-sm" onClick={() => focus(Math.floor(v.x), Math.floor(v.z))} title="Localiser">🎯</button>
                          <button className="btn btn-sm" onClick={() => openOrders(v.id)} title="Ordres">📋</button>
                          <button className="btn btn-sm btn-danger" onClick={() => sellVehicle(v.id)} title={t('demolish')}>💰</button>
                        </div>
                        {m.kind === 'freight' && cargoSummary(v.cargo).length > 0 && (
                          <div className="mt-1.5 flex flex-wrap gap-1">
                            {cargoSummary(v.cargo).map((c) => (
                              <span key={c.cargo} className="chip" style={{ borderColor: CARGO_INFO[c.cargo].color }}>
                                {t(CARGO_INFO[c.cargo].key)} × {c.units}
                              </span>
                            ))}
                          </div>
                        )}
                        {v.state === 'idle' && v.orders.length >= 2 && (
                          <div className="mt-1 text-[11px] font-semibold text-amber-300">⚠️ {t('routeUnreachable')}</div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {panel === 'buy' && (
                <div className="space-y-3">
                  <div>
                    <label className="label">{t('transportMode')}</label>
                    <div className="flex flex-wrap gap-1">
                      {MODES.map((m) => (
                        <button
                          key={m}
                          className={`btn btn-sm ${buyMode === m ? 'btn-primary' : ''}`}
                          onClick={() => { setBuyMode(m); setBuyModel(null); setBuyOrders([]); }}
                        >
                          {MODE_ICON[m]} {t(MODE_LABEL_KEY[m])}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="label">{t('models')} ({t(MODE_LABEL_KEY[buyMode])})</label>
                    <div className="max-h-52 space-y-1.5 overflow-y-auto pr-1">
                      {VEHICLE_MODELS.filter((m) => m.mode === buyMode)
                        .sort((a, b) => a.introYear - b.introYear)
                        .map((m) => {
                          const locked = m.introYear > year;
                          const active = buyModel === m.id;
                          return (
                            <button
                              key={m.id}
                              disabled={locked}
                              onClick={() => { setBuyModel(m.id); setBuyOrders([]); }}
                              className="flex w-full items-center gap-2 rounded-lg border px-2.5 py-2 text-left text-xs transition-all disabled:cursor-not-allowed disabled:opacity-45"
                              style={{
                                borderColor: active ? 'var(--accent)' : 'var(--line)',
                                background: active ? 'rgba(34,211,238,0.1)' : 'rgba(0,0,0,0.18)',
                              }}
                            >
                              <span className="text-lg">{MODE_ICON[m.mode]}</span>
                              <span className="min-w-0 flex-1">
                                <span className="block truncate font-bold">{m.name} {locked ? `🔒 ${m.introYear}` : ''}</span>
                                <span className="text-[11px] text-muted">{m.introYear} · {m.speed} km/h · {m.kind === 'passengers' ? '👥 voyageurs' : '📦 fret'} · cap. {m.capacity}</span>
                              </span>
                              <span className="text-right">
                                <span className="block font-bold">{fmt(m.price, true)}</span>
                                <span className="text-[10px] text-muted">{fmt(m.runCost)}/j</span>
                              </span>
                            </button>
                          );
                        })}
                    </div>
                  </div>

                  {buyModelObj && (
                    <div>
                      <label className="label">{t('orders')} — {t('ordersPickHint')}</label>
                      {st.stations.filter((s) => stationCompatible(s, buyMode)).length === 0 ? (
                        <p className="rounded-lg border border-line bg-black/20 p-3 text-xs text-muted">
                          {t('compatibleNone')}
                        </p>
                      ) : (
                        <div className="max-h-40 space-y-1 overflow-y-auto pr-1">
                          {st.stations.filter((s) => stationCompatible(s, buyMode)).map((s) => {
                            const idx = buyOrders.indexOf(s.id);
                            return (
                              <button
                                key={s.id}
                                onClick={() => toggleBuyOrder(s.id)}
                                className="flex w-full items-center gap-2 rounded-lg border border-line bg-black/20 px-2.5 py-1.5 text-left text-xs hover:border-accent"
                              >
                                <span className="flex h-5 w-5 items-center justify-center rounded-md text-[10px] font-black" style={{ background: idx >= 0 ? 'var(--accent)' : 'rgba(0,0,0,0.35)', color: idx >= 0 ? '#041a22' : 'var(--muted)' }}>
                                  {idx >= 0 ? idx + 1 : '+'}
                                </span>
                                <span className="truncate">{STATION_INFO[s.type].icon} {s.name}</span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}

                  <button className="btn btn-primary w-full" disabled={!buyModelObj || buyOrders.length < 2 || st.company.cash < (buyModelObj?.price || 0)} onClick={doBuy}>
                    🛒 {t('buy')} {buyModelObj ? `${buyModelObj.name} (${fmt(buyModelObj.price, true)})` : ''}
                  </button>
                  {buyOrders.length > 0 && buyOrders.length < 2 && (
                    <p className="text-[11px] text-amber-300">{t('selectTwoStations')}</p>
                  )}
                  <button className="btn w-full" onClick={() => setPanel('vehicles')}>← {t('vehicles')}</button>
                </div>
              )}

              {panel === 'orders' && (
                <OrdersPanel
                  engine={engine}
                  selectedVehicle={selectedVehicle}
                  orderDraft={orderDraft}
                  setOrderDraft={setOrderDraft}
                  addStationId={addStationId}
                  setAddStationId={setAddStationId}
                  onApply={applyOrders}
                  onBack={() => setPanel('vehicles')}
                  focus={focus}
                />
              )}

              {panel === 'towns' && (
                <div className="space-y-2">
                  {st.towns.length === 0 && <p className="text-xs text-muted">Aucune ville.</p>}
                  {st.towns.map((town) => (
                    <div key={town.id} className="flex items-center gap-2 rounded-xl border border-line bg-black/20 px-3 py-2">
                      <span className="text-lg">🏙️</span>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-bold">{town.name}</div>
                        <div className="text-[11px] text-muted">{town.population.toLocaleString('fr-FR')} hab. · rayon {town.radius} · {town.served > 0 ? '📦 desservie' : '— non desservie'}</div>
                      </div>
                      <button className="btn btn-sm" onClick={() => focus(town.x, town.y)}>🎯</button>
                    </div>
                  ))}
                </div>
              )}

              {panel === 'industries' && (
                <div className="space-y-2">
                  {st.industries.length === 0 && <p className="text-xs text-muted">Aucune industrie.</p>}
                  {st.industries.map((ind) => {
                    const info = INDUSTRY_INFO[ind.type];
                    return (
                      <div key={ind.id} className="rounded-xl border border-line bg-black/20 px-3 py-2">
                        <div className="flex items-center gap-2">
                          <span className="text-lg">{info.icon}</span>
                          <div className="min-w-0 flex-1">
                            <div className="truncate text-sm font-bold">{industryName(ind.type)}</div>
                            <div className="text-[11px] text-muted">
                              {info.inputs.length > 0 ? `${info.inputs.map((c) => t(CARGO_INFO[c].key)).join(' + ')} → ` : `${t('produces')} : `}
                              {info.outputs.map((c) => t(CARGO_INFO[c].key)).join(', ')}
                            </div>
                          </div>
                          <button className="btn btn-sm" onClick={() => focus(ind.x, ind.y)}>🎯</button>
                        </div>
                        <div className="mt-1.5 flex flex-wrap gap-1">
                          {info.outputs.map((c) => (
                            <span key={c} className="chip" style={{ borderColor: CARGO_INFO[c].color }}>
                              Stock {t(CARGO_INFO[c].key)} : {Math.floor(ind.stock[c] || 0)}
                            </span>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {panel === 'stations' && (
                <div className="space-y-2">
                  {st.stations.length === 0 && (
                    <p className="rounded-xl border border-line bg-black/20 p-4 text-xs text-muted">
                      Aucune gare. Choisissez « {t('stations')} » dans la barre d’outils puis cliquez sur la carte.
                    </p>
                  )}
                  {st.stations.map((s) => (
                    <div key={s.id} className="rounded-xl border border-line bg-black/20 px-3 py-2">
                      <div className="flex items-center gap-2">
                        <span className="text-lg">{STATION_INFO[s.type].icon}</span>
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-sm font-bold">{s.name}</div>
                          <div className="text-[11px] text-muted">{t('radiusLabel')} : {s.radius}</div>
                        </div>
                        <button className="btn btn-sm" onClick={() => focus(s.x, s.y)}>🎯</button>
                      </div>
                      {cargoSummary(s.cargo).length > 0 && (
                        <div className="mt-1.5 flex flex-wrap gap-1">
                          {cargoSummary(s.cargo).map((c) => (
                            <span key={c.cargo} className="chip" style={{ borderColor: CARGO_INFO[c.cargo].color }}>
                              {t(CARGO_INFO[c.cargo].key)} : {c.units}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {panel === 'help' && (
                <div className="space-y-2.5 text-xs leading-relaxed text-muted">
                  <p><b className="text-base">🛤️ Construire :</b> Réseaux → choisissez un type puis cliquez-glissez pour tracer. Reliez les gares entre elles avec le même réseau.</p>
                  <p><b className="text-base">🚉 Gares :</b> posez-les près des villes et industries. Leur rayon indique la zone de collecte.</p>
                  <p><b className="text-base">🛒 Véhicules :</b> achetez un modèle puis sélectionnez au moins deux gares compatibles dans l’ordre de la tournée.</p>
                  <p><b className="text-base">📦 Cargaisons :</b> Charbon + Fer → Aciérie → Acier → Usine → Marchandises → Villes. Forêt → Scierie → Meubles. Ferme → Agroalimentaire → Nourriture. Pétrole → Raffinerie → Carburant.</p>
                  <p><b className="text-base">✈️ Avions & dirigeables :</b> vol direct entre deux aéroports/aérodromes, aucune voie nécessaire.</p>
                  <p><b className="text-base">⌨️ Raccourcis :</b> Espace = pause/reprise · Échap = annuler l’outil ou fermer un panneau.</p>
                </div>
              )}
            </div>
          </aside>
        )}

        {/* ---------- RÉGLAGES EN JEU ---------- */}
        {panel === 'settings' && (
          <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/60 p-4">
            <div className="panel flex max-h-[90%] w-full max-w-4xl flex-col overflow-hidden">
              <div className="flex items-center justify-between border-b border-line px-5 py-3">
                <h2 className="text-base font-black title-grad">⚙️ {t('settings')}</h2>
                <button className="btn btn-sm" onClick={() => { setPanel(lastPanel); setLastPanel(null); }}>✕ {t('close')}</button>
              </div>
              <div className="flex-1 overflow-y-auto p-4">
                <SettingsPanel
                  settings={settings}
                  updateSettings={updateSettings}
                  customThemes={customThemes}
                  setCustomThemes={setCustomThemes}
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ---------- BARRE D'ÉTAT ---------- */}
      <footer className="z-30 flex items-center justify-between gap-3 border-t border-line px-3 text-[11px]" style={{ height: 30, background: 'linear-gradient(0deg, var(--card-hi), var(--card))' }}>
        <div className="flex min-w-0 items-center gap-2">
          {lastMsg ? (
            <span
              className="truncate font-semibold"
              style={{ color: lastMsg.kind === 'good' ? '#5eead4' : lastMsg.kind === 'bad' ? '#fca5a5' : 'var(--muted)' }}
            >
              {lastMsg.kind === 'good' ? '✔' : lastMsg.kind === 'bad' ? '⚠' : 'ℹ'} {lastMsg.text}
            </span>
          ) : (
            <span className="truncate text-muted">{t('welcomeBar')}</span>
          )}
        </div>
        <div className="hidden shrink-0 items-center gap-2 text-muted md:flex">
          <span>{t('seed')} {st.seed}</span>
          <span>·</span>
          <span>{st.size}×{st.size}</span>
          <span>·</span>
          <span>{st.towns.length} {t('towns')}</span>
          <span>·</span>
          <span>{st.vehicles.length} {t('vehicles')}</span>
          <span>·</span>
          <span>{speed === 0 ? '⏸ ' + t('pause') : `×${speed}`}</span>
        </div>
      </footer>
    </div>
  );
}

// ---------- Titres de panneaux ----------
function panelTitle(p: NonNullable<PanelId>, tr: (k: string) => string): string {
  switch (p) {
    case 'file': return `📁 ${tr('file')}`;
    case 'company': return `🏢 ${tr('company')}`;
    case 'finance': return `💰 ${tr('finances')}`;
    case 'vehicles': return `🚌 ${tr('vehicles')}`;
    case 'buy': return `🛒 ${tr('buyVehicle')}`;
    case 'orders': return `📋 ${tr('orders')}`;
    case 'towns': return `🏙️ ${tr('towns')}`;
    case 'industries': return `🏭 ${tr('industries')}`;
    case 'stations': return `🚉 ${tr('stations')}`;
    case 'help': return `❓ ${tr('help')}`;
    default: return '';
  }
}

function stateLabel(s: string): string {
  switch (s) {
    case 'moving': return '🚀 ' + t('moving');
    case 'loading': return '⏳ ' + t('loading');
    case 'breakdown': return '🔧 ' + t('breakdown');
    default: return '⏸ ' + t('idle');
  }
}

// ---------- Inspection ----------
function InspectContent({ engine, x, y, fmt, onOrders }: {
  engine: Engine; x: number; y: number; fmt: (n: number, c?: boolean) => string; onOrders: (id: number) => void;
}) {
  const st = engine.state;
  const i = y * st.size + x;
  const h = st.heights[i];
  const network = st.network[i];
  const station = st.stations.find((s) => s.x === x && s.y === y);
  const industry = st.industries.find((ind) => ind.x === x && ind.y === y);
  const depot = st.depots.find((d) => d.x === x && d.y === y);
  const town = engine.nearestTown(x, y, 12);
  const netNames: Record<number, string> = { 1: t('rail'), 2: t('road'), 3: t('bikePath'), 4: t('tram'), 5: t('monorail'), 6: t('canal') };

  return (
    <div className="space-y-1.5">
      <div className="text-muted">
        {h <= 0 ? `💧 ${t('waterTile')}` : `⛰️ ${t('landTile')} — ${t('altitude')} ${h}${st.trees[i] ? ` · 🌲 ${t('trees')}` : ''}`}
      </div>
      {network > 0 && <div>🛤️ {t('networkLabel')} : <b>{netNames[network] || '—'}</b></div>}
      {station && (
        <div className="rounded-lg border border-line bg-black/20 p-2">
          <div className="font-bold text-title">{STATION_INFO[station.type].icon} {station.name}</div>
          <div className="text-[11px] text-muted">{t('radiusLabel')} {station.radius} · {station.cargo && cargoSummary(station.cargo).length > 0 ? `${t('awaitingCargo')} :` : t('noCargoWaiting')}</div>
          {cargoSummary(station.cargo).length > 0 && (
            <div className="mt-1 flex flex-wrap gap-1">
              {cargoSummary(station.cargo).map((c) => (
                <span key={c.cargo} className="chip" style={{ borderColor: CARGO_INFO[c.cargo].color }}>
                  {t(CARGO_INFO[c.cargo].key)} : {c.units}
                </span>
              ))}
            </div>
          )}
          <div className="mt-1.5 flex flex-wrap gap-1">
            {st.vehicles.filter((v) => v.orders.includes(station.id)).map((v) => (
              <button key={v.id} className="btn btn-sm" onClick={() => onOrders(v.id)}>{getModel(v.modelId) ? MODE_ICON[getModel(v.modelId)!.mode] : '🚌'} {v.name}</button>
            ))}
          </div>
        </div>
      )}
      {industry && (
        <div className="rounded-lg border border-line bg-black/20 p-2">
          <div className="font-bold text-title">{INDUSTRY_INFO[industry.type].icon} {industryName(industry.type)}</div>
          <div className="text-[11px] text-muted">
            {INDUSTRY_INFO[industry.type].inputs.length > 0 && <>{t('consumes')} : {INDUSTRY_INFO[industry.type].inputs.map((c) => t(CARGO_INFO[c].key)).join(', ')}<br /></>}
            {t('produces')} : {INDUSTRY_INFO[industry.type].outputs.map((c) => `${t(CARGO_INFO[c].key)} (${Math.floor(industry.stock[c] || 0)})`).join(', ')}
          </div>
        </div>
      )}
      {depot && <div>🏚️ {t('depots')} {t(MODE_LABEL_KEY[depot.mode])}</div>}
      {st.company.hqBuilt && st.company.hq && st.company.hq.x === x && st.company.hq.y === y && (
        <div className="font-bold text-title">🏢 {t('hqOf')} {st.company.name}</div>
      )}
      {town && Math.hypot(town.x - x, town.y - y) <= town.radius + 2 && (
        <div>🏙️ {town.name} — {town.population.toLocaleString('fr-FR')} hab.</div>
      )}
      {!station && !industry && !depot && h > 0 && (
        <div className="text-[11px] text-muted">{t('noEntity')} {t('terrainValue')} : {fmt(h * 30, true)}.</div>
      )}
    </div>
  );
}

// ---------- Panneau des ordres ----------
function OrdersPanel({ engine, selectedVehicle, orderDraft, setOrderDraft, addStationId, setAddStationId, onApply, onBack, focus }: {
  engine: Engine;
  selectedVehicle: number | null;
  orderDraft: number[];
  setOrderDraft: React.Dispatch<React.SetStateAction<number[]>>;
  addStationId: number | '';
  setAddStationId: (v: number | '') => void;
  onApply: () => void;
  onBack: () => void;
  focus: (x: number, y: number) => void;
}) {
  const st = engine.state;
  const v = st.vehicles.find((x) => x.id === selectedVehicle);
  if (!v) {
    return (
      <div className="space-y-3">
                                <p className="text-xs text-muted">{t('selectVehicleHint')}</p>
        <button className="btn w-full" onClick={onBack}>← {t('vehicles')}</button>
      </div>
    );
  }
  const model = getModel(v.modelId);
  const compatible = model ? st.stations.filter((s) => stationCompatible(s, model.mode)) : [];
  const move = (idx: number, dir: -1 | 1) => {
    const next = [...orderDraft];
    const j = idx + dir;
    if (j < 0 || j >= next.length) return;
    [next[idx], next[j]] = [next[j], next[idx]];
    setOrderDraft(next);
  };

  return (
    <div className="space-y-3">
      <div className="rounded-xl border border-line bg-black/20 p-3">
        <div className="flex items-center gap-2">
          <span className="text-xl">{model ? MODE_ICON[model.mode] : '🚌'}</span>
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-bold">{v.name}</div>
            <div className="text-[11px] text-muted">{stateLabel(v.state)} · {model ? `${model.kind === 'passengers' ? '👥 voyageurs' : '📦 fret'} · cap. ${model.capacity}` : ''}</div>
          </div>
          <button className="btn btn-sm" onClick={() => focus(Math.floor(v.x), Math.floor(v.z))}>🎯</button>
        </div>
        {v.state === 'idle' && v.orders.length >= 2 && (
          <div className="mt-1.5 text-[11px] font-semibold text-amber-300">⚠️ {t('routeUnreachable')}</div>
        )}
      </div>

      <div>
        <label className="label">{t('orders')}</label>
        <p className="mb-1.5 text-[11px] text-muted">{t('ordersHint')}</p>
        <div className="space-y-1.5">
          {orderDraft.map((stationId, idx) => {
            const s = st.stations.find((x) => x.id === stationId);
            if (!s) return null;
            return (
              <div key={`${stationId}-${idx}`} className="flex items-center gap-1.5 rounded-lg border border-line bg-black/20 px-2 py-1.5 text-xs">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md text-[10px] font-black" style={{ background: 'var(--accent)', color: '#041a22' }}>{idx + 1}</span>
                <span className="min-w-0 flex-1 truncate">{STATION_INFO[s.type].icon} {s.name}</span>
                <button className="btn btn-ghost btn-sm px-1.5 py-0.5" onClick={() => move(idx, -1)} disabled={idx === 0}>↑</button>
                <button className="btn btn-ghost btn-sm px-1.5 py-0.5" onClick={() => move(idx, 1)} disabled={idx === orderDraft.length - 1}>↓</button>
                <button className="btn btn-ghost btn-sm px-1.5 py-0.5 text-rose-300" onClick={() => setOrderDraft((p) => p.filter((_, k) => k !== idx))}>✕</button>
              </div>
            );
          })}
          {orderDraft.length === 0 && <p className="rounded-lg border border-line bg-black/20 p-3 text-xs text-muted">{t('noTourStations')}</p>}
        </div>
      </div>

      <div>
        <label className="label">{t('addStation')}</label>
        <div className="flex gap-2">
          <select className="field" value={addStationId} onChange={(e) => setAddStationId(e.target.value ? Number(e.target.value) : '')}>
            <option value="">— {t('chooseStation')} —</option>
            {compatible.map((s) => (
              <option key={s.id} value={s.id}>{STATION_INFO[s.type].icon} {s.name}</option>
            ))}
          </select>
          <button
            className="btn"
            onClick={() => {
              if (addStationId !== '') {
                if (!orderDraft.includes(addStationId)) setOrderDraft((p) => [...p, addStationId]);
                setAddStationId('');
              }
            }}
          >
            ＋
          </button>
        </div>
        {compatible.length === 0 && <p className="mt-1 text-[11px] text-amber-300">{t('noCompatibleMode')}</p>}
      </div>

      <div className="flex gap-2">
        <button className="btn btn-primary flex-1" onClick={onApply}>✓ {t('apply')}</button>
        <button className="btn" onClick={onBack}>← {t('vehicles')}</button>
      </div>
    </div>
  );
}
