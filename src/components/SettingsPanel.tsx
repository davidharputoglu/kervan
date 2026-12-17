import { useEffect, useMemo, useRef, useState } from 'react';
import type { GameSettings, Lang, Currency, Difficulty, EngineKind, GraphicsQuality } from '../types';
import { t, LANGS } from '../i18n';
import {
  THEMES, THEME_CATEGORY_LABEL, allThemes, makeCustomTheme, downloadJson, rgba,
  type Theme, type ThemeColors, type ThemeCategory,
} from '../themes';
import { CURRENCIES, DIFFICULTY_INFO } from '../data';
import { playSound, initAudio } from '../utils/audio';
import { clearSlots } from '../save';
import { APP_VERSION, AUTHOR_NAME, AUTHOR_EMAIL } from '../version';

interface Props {
  settings: GameSettings;
  updateSettings: (p: Partial<GameSettings>) => void;
  customThemes: Theme[];
  setCustomThemes: (list: Theme[]) => void;
}

type Tab = 'general' | 'appearance' | 'audio' | 'data';

const COLOR_FIELDS: { key: keyof ThemeColors; labelKey: string }[] = [
  { key: 'primary', labelKey: 'primary' },
  { key: 'secondary', labelKey: 'secondary' },
  { key: 'bg', labelKey: 'background' },
  { key: 'card', labelKey: 'card' },
  { key: 'accent', labelKey: 'accent' },
  { key: 'title', labelKey: 'titles' },
];

const CATEGORY_ORDER: ThemeCategory[] = ['turquoise', 'dark', 'black', 'retro', 'custom'];

const UI_SCALES = [0.85, 1, 1.15, 1.3];
const QUALITIES: GraphicsQuality[] = ['low', 'medium', 'high'];

const DEFAULT_VALUES: Partial<GameSettings> = {
  themeId: THEMES[0].id,
  lang: 'fr',
  currency: 'EUR',
  difficulty: 'medium',
  engine: '3d',
  grid: false,
  contours: false,
  volume: 0.45,
  uiScale: 1,
  reduceMotion: false,
  quality: 'high',
  autosaveOnExit: true,
  pauseOnBlur: false,
};

function hexLuminance(hex: string): number {
  let h = (hex || '#000000').replace('#', '');
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  const n = parseInt(h, 16);
  if (Number.isNaN(n)) return 0;
  const r = ((n >> 16) & 255) / 255;
  const g = ((n >> 8) & 255) / 255;
  const b = (n & 255) / 255;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function isValidColors(c: unknown): c is ThemeColors {
  if (!c || typeof c !== 'object') return false;
  const obj = c as Record<string, unknown>;
  return ['primary', 'secondary', 'bg', 'card', 'accent', 'title'].every((k) => typeof obj[k] === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(String(obj[k])));
}

function ToggleRow({ icon, label, checked, onChange }: { icon: string; label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-line bg-black/20 px-3 py-2.5">
      <span className="text-sm font-semibold">{icon} {label}</span>
      <input type="checkbox" className="h-4 w-4 shrink-0" checked={checked} onChange={(e) => onChange(e.target.checked)} />
    </label>
  );
}

export default function SettingsPanel({ settings, updateSettings, customThemes, setCustomThemes }: Props) {
  const activeThemes = useMemo(() => allThemes(customThemes), [customThemes]);
  const currentTheme = activeThemes.find((x) => x.id === settings.themeId) || THEMES[0];

  const [tab, setTab] = useState<Tab>('general');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const importInputRef = useRef<HTMLInputElement>(null);

  const [editing, setEditing] = useState<{ id?: string; name: string; colors: ThemeColors }>(() => ({
    name: t('newTheme'),
    colors: { ...currentTheme.colors },
  }));
  const [importOpen, setImportOpen] = useState(false);
  const [importText, setImportText] = useState('');
  const [notice, setNotice] = useState<{ text: string; kind: 'good' | 'bad' } | null>(null);
  const [draftId, setDraftId] = useState<string | undefined>(undefined);

  const flash = (text: string, kind: 'good' | 'bad' = 'good') => {
    setNotice({ text, kind });
    window.setTimeout(() => setNotice(null), 2600);
  };

  useEffect(() => {
    const onFullscreen = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', onFullscreen);
    return () => document.removeEventListener('fullscreenchange', onFullscreen);
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      flash(t('fullscreen'), 'bad');
    }
  };

  const applyThemeId = (id: string) => {
    updateSettings({ themeId: id });
    playSound('click', settings.volume);
  };

  const startNewTheme = () => {
    const src = currentTheme.colors;
    setEditing({ id: undefined, name: t('newTheme'), colors: { ...src } });
    setDraftId(undefined);
  };

  const editCustom = (theme: Theme) => {
    setEditing({ id: theme.id, name: theme.name, colors: { ...theme.colors } });
    setDraftId(theme.id);
  };

  const duplicateCustom = (theme: Theme) => {
    setEditing({ id: undefined, name: theme.name + ' (copie)', colors: { ...theme.colors } });
    setDraftId(undefined);
  };

  const saveTheme = () => {
    const name = editing.name.trim() || t('themeName');
    let saved: Theme;
    if (editing.id && customThemes.some((x) => x.id === editing.id)) {
      saved = { ...(customThemes.find((x) => x.id === editing.id) as Theme), name, colors: { ...editing.colors }, category: 'custom' };
      setCustomThemes(customThemes.map((x) => (x.id === saved.id ? saved : x)));
    } else {
      saved = makeCustomTheme(name, { ...editing.colors });
      setCustomThemes([...customThemes, saved]);
    }
    setEditing({ id: saved.id, name: saved.name, colors: { ...saved.colors } });
    setDraftId(saved.id);
    updateSettings({ themeId: saved.id });
    flash(t('savedTheme'));
    playSound('notify', settings.volume);
  };

  const deleteCustom = (id: string) => {
    const list = customThemes.filter((x) => x.id !== id);
    setCustomThemes(list);
    if (settings.themeId === id) updateSettings({ themeId: THEMES[0].id });
    if (draftId === id) {
      setDraftId(undefined);
      setEditing({ id: undefined, name: t('newTheme'), colors: { ...THEMES[0].colors } });
    }
    flash(t('deletedTheme'), 'bad');
  };

  const exportTheme = () => {
    const payload = {
      name: editing.name,
      category: 'custom',
      colors: editing.colors,
      exportedAt: new Date().toISOString(),
    };
    downloadJson(`kervan-theme-${(editing.name || 'theme').replace(/[^a-z0-9]+/gi, '-').toLowerCase()}.json`, payload);
    flash('Thème exporté en JSON.');
  };

  const importThemes = () => {
    try {
      const parsed = JSON.parse(importText) as unknown;
      const items = Array.isArray(parsed) ? parsed : [parsed];
      const created: Theme[] = [];
      for (const it of items) {
        if (!it || typeof it !== 'object') throw new Error('invalid');
        const obj = it as { name?: unknown; colors?: unknown };
        if (!isValidColors(obj.colors)) throw new Error('invalid');
        const name = typeof obj.name === 'string' && obj.name.trim() ? obj.name.trim() : 'Thème importé';
        created.push(makeCustomTheme(name, { ...obj.colors }));
      }
      if (created.length === 0) throw new Error('empty');
      setCustomThemes([...customThemes, ...created]);
      setEditing({ id: created[0].id, name: created[0].name, colors: { ...created[0].colors } });
      updateSettings({ themeId: created[0].id });
      setImportOpen(false);
      setImportText('');
      flash(t('importOk'));
    } catch {
      flash(t('importErr'), 'bad');
    }
  };

  // ---------- Import / export / réinitialisation des paramètres ----------
  const exportSettingsFile = () => {
    downloadJson('kervan-settings.json', {
      app: 'Kervan',
      version: APP_VERSION,
      exportedAt: new Date().toISOString(),
      settings,
    });
    flash(t('exportSettings'));
  };

  const importSettingsFile = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as Record<string, unknown>;
      const src = (parsed.settings && typeof parsed.settings === 'object' ? parsed.settings : parsed) as Record<string, unknown>;
      const patch: Partial<GameSettings> = {};
      if (typeof src.lang === 'string' && LANGS.some((l) => l.id === src.lang)) patch.lang = src.lang as Lang;
      if (typeof src.currency === 'string' && CURRENCIES.some((c) => c.id === src.currency)) patch.currency = src.currency as Currency;
      if (src.difficulty === 'easy' || src.difficulty === 'medium' || src.difficulty === 'hard') patch.difficulty = src.difficulty;
      if (src.engine === '3d' || src.engine === 'iso' || src.engine === 'classic') patch.engine = src.engine;
      if (typeof src.themeId === 'string' && activeThemes.some((th) => th.id === src.themeId)) patch.themeId = src.themeId;
      if (typeof src.volume === 'number' && src.volume >= 0 && src.volume <= 1) patch.volume = src.volume;
      if (typeof src.uiScale === 'number' && src.uiScale >= 0.75 && src.uiScale <= 1.35) patch.uiScale = src.uiScale;
      if (src.quality === 'low' || src.quality === 'medium' || src.quality === 'high') patch.quality = src.quality;
      if (typeof src.grid === 'boolean') patch.grid = src.grid;
      if (typeof src.contours === 'boolean') patch.contours = src.contours;
      if (typeof src.reduceMotion === 'boolean') patch.reduceMotion = src.reduceMotion;
      if (typeof src.autosaveOnExit === 'boolean') patch.autosaveOnExit = src.autosaveOnExit;
      if (typeof src.pauseOnBlur === 'boolean') patch.pauseOnBlur = src.pauseOnBlur;
      if (Object.keys(patch).length === 0) throw new Error('empty');
      updateSettings(patch);
      flash(t('settingsImported'));
    } catch {
      flash(t('settingsImportErr'), 'bad');
    }
  };

  const resetSettings = () => {
    updateSettings({ ...DEFAULT_VALUES });
    flash(t('settingsReset'));
  };

  const clearLocalSaves = () => {
    if (!window.confirm(t('clearSavesConfirm'))) return;
    clearSlots();
    flash(t('savesCleared'), 'bad');
  };

  // Style du nuancier d'aperçu
  const pc = editing.colors;
  const lightBg = hexLuminance(pc.bg) > 0.55;
  const previewVars = {
    background: pc.bg,
    color: lightBg ? '#0b1220' : '#f8fafc',
    '--pbg': pc.bg,
    '--pcard': pc.card,
    '--pprimary': pc.primary,
    '--psecondary': pc.secondary,
    '--paccent': pc.accent,
    '--ptitle': pc.title,
    '--pborder': rgba(pc.primary, 0.4),
  } as React.CSSProperties;

  const TABS: { id: Tab; icon: string; label: string }[] = [
    { id: 'general', icon: '🎚️', label: `${t('display')} & ${t('gameplay')}` },
    { id: 'appearance', icon: '🎨', label: t('appearance') },
    { id: 'audio', icon: '🔊', label: t('audio') },
    { id: 'data', icon: '🗄️', label: t('dataSection') },
  ];

  return (
    <div className="space-y-5">
      {notice && (
        <div
          className="sticky top-0 z-20 rounded-lg px-4 py-2.5 text-sm font-semibold shadow-lg animate-fadeUp"
          style={{ background: notice.kind === 'good' ? 'linear-gradient(135deg, var(--primary), var(--secondary))' : '#b91c1c', color: notice.kind === 'good' ? '#041a22' : '#fff' }}
        >
          {notice.text}
        </div>
      )}

      {/* Onglets des paramètres */}
      <div className="flex flex-wrap gap-2">
        {TABS.map((tb) => (
          <button
            key={tb.id}
            className={`btn btn-sm ${tab === tb.id ? 'btn-primary' : ''}`}
            onClick={() => setTab(tb.id)}
          >
            {tb.icon} {tb.label}
          </button>
        ))}
      </div>

      {/* ============ ONGLET GÉNÉRAL ============ */}
      {tab === 'general' && (
        <>
          {/* Langue & devise */}
          <section className="card p-5">
            <h2 className="mb-3 text-base font-black title-grad">🌍 {t('language')} & {t('currency')}</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="label">{t('language')}</label>
                <select
                  className="field"
                  value={settings.lang}
                  onChange={(e) => {
                    updateSettings({ lang: e.target.value as Lang });
                    playSound('click', settings.volume);
                  }}
                >
                  <optgroup label="Français · English · Español · Italiano · Português · العربية · Deutsch">
                    {LANGS.filter((l) => !l.turkic).map((l) => (
                      <option key={l.id} value={l.id}>{l.flag} {l.label}</option>
                    ))}
                  </optgroup>
                  <optgroup label={`${t('turkicGroup')} (${LANGS.filter((l) => l.turkic).length})`}>
                    {LANGS.filter((l) => l.turkic).map((l) => (
                      <option key={l.id} value={l.id}>{l.flag} {l.label}</option>
                    ))}
                  </optgroup>
                </select>
                <p className="mt-1 text-[11px] text-muted">L’arabe et l’ouïghour activent automatiquement l’affichage de droite à gauche (RTL).</p>
              </div>
              <div>
                <label className="label">{t('currency')}</label>
                <select
                  className="field"
                  value={settings.currency}
                  onChange={(e) => updateSettings({ currency: e.target.value as Currency })}
                >
                  {CURRENCIES.map((c) => (
                    <option key={c.id} value={c.id}>{c.label}</option>
                  ))}
                </select>
                <p className="mt-1 text-[11px] text-muted">Tous les montants du jeu sont convertis dans la devise choisie.</p>
              </div>
            </div>
          </section>

          {/* Difficulté */}
          <section className="card p-5">
            <h2 className="mb-3 text-base font-black title-grad">🎚️ {t('difficulty')}</h2>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {(['easy', 'medium', 'hard'] as Difficulty[]).map((d) => {
                const info = DIFFICULTY_INFO[d];
                const active = settings.difficulty === d;
                return (
                  <button
                    key={d}
                    onClick={() => updateSettings({ difficulty: d })}
                    className="rounded-xl border p-3 text-left transition-all"
                    style={{
                      borderColor: active ? 'var(--accent)' : 'var(--border)',
                      background: active ? rgba(currentTheme.colors.accent, 0.1) : 'rgba(0,0,0,0.18)',
                    }}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold">{t(d)}</span>
                      {active && <span className="chip">✓</span>}
                    </div>
                    <ul className="mt-1.5 space-y-0.5 text-[11px] text-muted">
                      <li>{t('build')} × {info.build.toFixed(2)}</li>
                      <li>{t('interestRate')} : {Math.round(info.interest * 100)} % {t('perYear')}</li>
                      <li>{t('breakdown')} : {info.breakdown === 0 ? t('none') : `${(info.breakdown * 100).toFixed(2)} % / j`}</li>
                      <li>{t('incomeCol')} × {info.revenue.toFixed(2)}</li>
                    </ul>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Affichage : moteur, qualité, interface, animations */}
          <section className="card p-5">
            <h2 className="mb-3 text-base font-black title-grad">🖥️ {t('display')}</h2>
            <div className="label">{t('engine')}</div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {([
                { id: '3d', label: t('engine3d'), icon: '🌄', desc: t('engine3dDesc') },
                { id: 'iso', label: t('engineIso'), icon: '🧱', desc: t('engineIsoDesc') },
                { id: 'classic', label: t('engineClassic'), icon: '🕹️', desc: t('engineClassicDesc') },
              ] as { id: EngineKind; label: string; icon: string; desc: string }[]).map((e) => {
                const active = settings.engine === e.id;
                return (
                  <button
                    key={e.id}
                    onClick={() => updateSettings({ engine: e.id })}
                    className="rounded-xl border p-3 text-left transition-all"
                    style={{
                      borderColor: active ? 'var(--accent)' : 'var(--border)',
                      background: active ? rgba(currentTheme.colors.accent, 0.1) : 'rgba(0,0,0,0.18)',
                    }}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold">{e.icon} {e.label}</span>
                      {active && <span className="chip">✓</span>}
                    </div>
                    <p className="mt-1 text-[11px] text-muted">{e.desc}</p>
                  </button>
                );
              })}
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <div className="label">{t('quality')}</div>
                <div className="flex gap-2">
                  {QUALITIES.map((q) => {
                    const active = settings.quality === q;
                    return (
                      <button
                        key={q}
                        className={`btn btn-sm flex-1 ${active ? 'btn-primary' : ''}`}
                        onClick={() => updateSettings({ quality: q })}
                      >
                        {q === 'low' ? t('qualityLow') : q === 'medium' ? t('qualityMedium') : t('qualityHigh')}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div>
                <div className="label">{t('uiScale')} : {Math.round(settings.uiScale * 100)} %</div>
                <div className="flex gap-2">
                  {UI_SCALES.map((v) => {
                    const active = Math.abs(settings.uiScale - v) < 0.01;
                    return (
                      <button
                        key={v}
                        className={`btn btn-sm flex-1 ${active ? 'btn-primary' : ''}`}
                        onClick={() => updateSettings({ uiScale: v })}
                      >
                        {Math.round(v * 100)} %
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
              <ToggleRow icon="⊞" label={t('grid')} checked={settings.grid} onChange={(v) => updateSettings({ grid: v })} />
              <ToggleRow icon="🗺️" label={t('contours')} checked={settings.contours} onChange={(v) => updateSettings({ contours: v })} />
              <ToggleRow icon="🎞️" label={t('reduceMotion')} checked={settings.reduceMotion} onChange={(v) => updateSettings({ reduceMotion: v })} />
              <button className="btn justify-between" onClick={toggleFullscreen}>
                <span>⛶ {t('fullscreen')}</span>
                <span className="chip">{isFullscreen ? '✓' : 'F11'}</span>
              </button>
            </div>
          </section>

          {/* Jeu */}
          <section className="card p-5">
            <h2 className="mb-3 text-base font-black title-grad">🎮 {t('gameplay')}</h2>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <ToggleRow icon="💾" label={t('autosaveOnExit')} checked={settings.autosaveOnExit} onChange={(v) => updateSettings({ autosaveOnExit: v })} />
              <ToggleRow icon="⏸️" label={t('pauseOnBlur')} checked={settings.pauseOnBlur} onChange={(v) => updateSettings({ pauseOnBlur: v })} />
            </div>
          </section>

          {/* À propos */}
          <section className="card p-5">
            <h2 className="mb-2 text-base font-black title-grad">ℹ️ {t('about')}</h2>
            <div className="space-y-1 text-xs text-muted">
              <div><span className="font-bold text-title">{t('appName')}</span> — v{APP_VERSION} — MIT</div>
              <div>© 2026 {AUTHOR_NAME} — {AUTHOR_EMAIL}</div>
              <div>
                <a className="underline" href="https://github.com/davidharputoglu/kervan" target="_blank" rel="noreferrer">github.com/davidharputoglu/kervan</a>
              </div>
              <div>{t('settingsSavedNote')}</div>
            </div>
          </section>
        </>
      )}

      {/* ============ ONGLET APPARENCE ============ */}
      {tab === 'appearance' && (
        <section className="card p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-black title-grad">🎨 {t('appearance')}</h2>
            <span className="chip">{t('active')} : {currentTheme.name}</span>
          </div>

          {CATEGORY_ORDER.map((cat) => {
            const list = activeThemes.filter((x) => x.category === cat);
            if (list.length === 0) return null;
            return (
              <div key={cat} className="mb-4">
                <div className="label">{THEME_CATEGORY_LABEL[cat]}</div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
                  {list.map((theme) => {
                    const active = theme.id === settings.themeId;
                    return (
                      <div
                        key={theme.id}
                        className={`rounded-xl border p-3 transition-all ${active ? 'shadow-glow' : ''}`}
                        style={{
                          borderColor: active ? 'var(--accent)' : 'var(--border)',
                          background: active ? rgba(currentTheme.colors.accent, 0.08) : 'rgba(0,0,0,0.18)',
                        }}
                      >
                        <div className="flex items-center gap-2">
                          <div className="flex overflow-hidden rounded-md border border-line">
                            {[theme.colors.bg, theme.colors.card, theme.colors.primary, theme.colors.accent, theme.colors.title].map((c, i) => (
                              <span key={i} className="h-5 w-4" style={{ background: c }} />
                            ))}
                          </div>
                          <span className="min-w-0 flex-1 truncate text-sm font-bold">{theme.name}</span>
                          {theme.retro && <span className="chip">🕹️</span>}
                        </div>
                        <div className="mt-2.5 flex flex-wrap gap-1.5">
                          {active ? (
                            <span className="btn btn-primary btn-sm cursor-default">✓ {t('active')}</span>
                          ) : (
                            <button className="btn btn-sm" onClick={() => applyThemeId(theme.id)}>{t('useTheme')}</button>
                          )}
                          {theme.category === 'custom' && (
                            <>
                              <button className="btn btn-sm" onClick={() => editCustom(theme)} title={t('edit')}>✏️</button>
                              <button className="btn btn-sm" onClick={() => duplicateCustom(theme)} title={t('duplicate')}>⧉</button>
                              <button className="btn btn-sm btn-danger" onClick={() => deleteCustom(theme.id)} title={t('delete')}>🗑</button>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}

          <div className="divider my-4" />

          {/* Créateur de thèmes */}
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-title">🧪 {t('themeCreator')}</h3>
            <div className="flex flex-wrap gap-2">
              <button className="btn btn-sm" onClick={startNewTheme}>＋ {t('newTheme')}</button>
              <button className="btn btn-sm" onClick={exportTheme}>⬇ {t('exportThemes')}</button>
              <button className="btn btn-sm" onClick={() => setImportOpen(true)}>⬆ {t('importThemes')}</button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_320px]">
            <div>
              <label className="label">{t('themeName')}</label>
              <input
                className="field mb-3"
                value={editing.name}
                onChange={(e) => setEditing((p) => ({ ...p, name: e.target.value }))}
                placeholder="Ex. Aurore Boréale"
              />
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {COLOR_FIELDS.map((f) => (
                  <div key={f.key}>
                    <label className="label">{t(f.labelKey)}</label>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="color"
                        value={editing.colors[f.key]}
                        onChange={(e) => setEditing((p) => ({ ...p, colors: { ...p.colors, [f.key]: e.target.value } }))}
                        style={{ width: 42, flexShrink: 0 }}
                      />
                      <input
                        className="field px-2 py-1 font-mono text-xs"
                        value={editing.colors[f.key]}
                        onChange={(e) => setEditing((p) => ({ ...p, colors: { ...p.colors, [f.key]: e.target.value } }))}
                      />
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <button className="btn btn-primary" onClick={saveTheme}>💾 {t('save')}</button>
                {draftId && (
                  <button className="btn" onClick={() => applyThemeId(draftId)}>✓ {t('useTheme')}</button>
                )}
                <span className="self-center text-xs text-muted">{t('localSaveNote')}</span>
              </div>
            </div>

            {/* Aperçu */}
            <div>
              <div className="label">{t('preview')}</div>
              <div className="overflow-hidden rounded-xl border p-3 transition-colors" style={{ ...previewVars, borderColor: pc.primary }}>
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-sm font-black tracking-wide" style={{ color: pc.title }}>{t('appName')}</span>
                  <span className="rounded px-1.5 py-0.5 text-[10px] font-bold" style={{ background: pc.primary, color: lightBg ? '#08131a' : '#03151c' }}>v{APP_VERSION}</span>
                </div>
                <div className="rounded-lg p-3" style={{ background: pc.card, border: `1px solid ${rgba(pc.accent, 0.45)}` }}>
                  <div className="text-xs font-bold" style={{ color: pc.title }}>{t('modeTrain')} · {t('orders')}</div>
                  <p className="mt-1 text-[11px]" style={{ color: lightBg ? '#334155' : '#b6c9d1' }}>
                    {t('homeHint')}
                  </p>
                  <div className="mt-2.5 flex gap-1.5">
                    <span className="rounded px-2 py-1 text-[10px] font-bold" style={{ background: pc.primary, color: '#041a22' }}>{t('build')}</span>
                    <span className="rounded px-2 py-1 text-[10px] font-bold" style={{ background: pc.secondary, color: '#fff' }}>{t('finances')}</span>
                    <span className="rounded px-2 py-1 text-[10px] font-bold" style={{ border: `1px solid ${pc.accent}`, color: pc.accent }}>{t('accent')}</span>
                  </div>
                </div>
                <div className="mt-2 flex gap-1">
                  {[pc.primary, pc.secondary, pc.accent, pc.title].map((c, i) => (
                    <span key={i} className="h-2 flex-1 rounded-full" style={{ background: c }} />
                  ))}
                </div>
              </div>
            </div>
          </div>

          {importOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={() => setImportOpen(false)}>
              <div className="panel w-full max-w-lg p-5" onClick={(e) => e.stopPropagation()}>
                <h3 className="mb-2 text-base font-bold title-grad">⬆ {t('importThemes')}</h3>
                <p className="mb-2 text-xs text-muted">{t('importPrompt')}</p>
                <textarea
                  className="field h-40 font-mono text-xs"
                  value={importText}
                  onChange={(e) => setImportText(e.target.value)}
                  placeholder={'{\n  "name": "Mon thème",\n  "colors": { "primary": "#06b6d4", "secondary": "#0891b2", "bg": "#082531", "card": "#0d3748", "accent": "#22d3ee", "title": "#67e8f9" }\n}'}
                />
                <div className="mt-3 flex justify-end gap-2">
                  <button className="btn" onClick={() => setImportOpen(false)}>{t('cancel')}</button>
                  <button className="btn btn-primary" onClick={importThemes}>{t('import')}</button>
                </div>
              </div>
            </div>
          )}
        </section>
      )}

      {/* ============ ONGLET AUDIO ============ */}
      {tab === 'audio' && (
        <section className="card p-5">
          <h2 className="mb-3 text-base font-black title-grad">🔊 {t('audio')}</h2>
          <div className="flex flex-wrap items-center gap-4">
            <div className="min-w-[220px] flex-1">
              <label className="label">{t('volume')} : {Math.round(settings.volume * 100)} %</label>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={settings.volume}
                onChange={(e) => updateSettings({ volume: Number(e.target.value) })}
                className="w-full"
              />
            </div>
            <button
              className="btn"
              onClick={() => {
                initAudio();
                playSound('cash', Math.max(0.15, settings.volume));
                playSound('build', Math.max(0.15, settings.volume));
              }}
            >
              ▶ {t('testSound')}
            </button>
            <button className="btn" onClick={() => updateSettings({ volume: 0 })}>
              🔇 0 %
            </button>
          </div>
          <p className="mt-2 text-[11px] text-muted">{t('soundSynthNote')}</p>
        </section>
      )}

      {/* ============ ONGLET DONNÉES ============ */}
      {tab === 'data' && (
        <section className="card p-5">
          <h2 className="mb-1 text-base font-black title-grad">🗄️ {t('dataSection')}</h2>
          <p className="mb-4 text-xs text-muted">{t('settingsSavedNote')}</p>

          <div className="flex flex-wrap gap-2">
            <button className="btn" onClick={exportSettingsFile}>⬇ {t('exportSettings')}</button>
            <button className="btn" onClick={() => importInputRef.current?.click()}>⬆ {t('importSettings')}</button>
            <input
              ref={importInputRef}
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void importSettingsFile(file);
                e.target.value = '';
              }}
            />
            <button className="btn" onClick={resetSettings}>↺ {t('resetSettings')}</button>
          </div>

          <div className="divider my-4" />

          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-muted">{t('saveLocalNote')}</span>
            <button className="btn btn-danger btn-sm" onClick={clearLocalSaves}>🗑 {t('clearSaves')}</button>
          </div>
        </section>
      )}
    </div>
  );
}
