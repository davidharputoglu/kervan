import { t, LANGS } from '../i18n';
import type { Screen } from '../App';
import { CARGO_IDS, INDUSTRY_TYPES, MODE_ICON, MODES } from '../data';
import { APP_VERSION } from '../version';

interface Props {
  onQuickStart: () => void;
  onNavigate: (s: Screen) => void;
}

const MENU_ITEMS: { key: Screen; icon: string; labelKey: string; descKey: string; accent?: boolean }[] = [
  { key: 'new', icon: '🚀', labelKey: 'newGame', descKey: 'homeDescNew' },
  { key: 'scenarios', icon: '🗺️', labelKey: 'scenarios', descKey: 'homeDescScenarios' },
  { key: 'load', icon: '💾', labelKey: 'loadGame', descKey: 'homeDescLoad' },
  { key: 'editor', icon: '🛠️', labelKey: 'mapEditor', descKey: 'homeDescEditor' },
  { key: 'tutorial', icon: '🎓', labelKey: 'tutorial', descKey: 'homeDescTutorial' },
  { key: 'settings', icon: '⚙️', labelKey: 'settings', descKey: 'homeDescSettings' },
  { key: 'legal', icon: '📜', labelKey: 'legal', descKey: 'homeDescLegal' },
];

export default function Home({ onQuickStart, onNavigate }: Props) {
  return (
    <div className="h-full w-full overflow-y-auto">
      <div className="mx-auto flex min-h-full max-w-6xl flex-col px-5 py-8">
        {/* En-tête */}
        <header className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl text-2xl shadow-glow" style={{ background: 'linear-gradient(135deg, var(--primary), var(--secondary))' }}>
              🚆
            </div>
            <div>
              <div className="text-xl font-black tracking-wider title-grad">{t('appName')}</div>
              <div className="text-[11px] uppercase tracking-[0.2em] text-muted">{t('tagline')}</div>
            </div>
          </div>
          <span className="chip hidden sm:inline-flex">v{APP_VERSION}</span>
        </header>

        {/* Héros */}
        <section className="mt-10 grid grid-cols-1 items-center gap-8 lg:grid-cols-[1.15fr_0.85fr]">
          <div className="animate-fadeUp">
            <h1 className="text-4xl font-black leading-tight sm:text-5xl">
              <span className="title-grad">{t('homeWelcome')}</span>
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-muted">{t('homeSubtitle')}</p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button className="btn btn-primary animate-pulseGlow px-6 py-3 text-base" onClick={onQuickStart}>
                ⚡ {t('quickStart')}
              </button>
              <button className="btn px-5 py-3" onClick={() => onNavigate('new')}>
                {t('newGame')}
              </button>
              <button className="btn" onClick={() => onNavigate('tutorial')}>
                🎓 {t('tutorial')}
              </button>
            </div>

            <div className="mt-5 flex flex-wrap gap-2 text-xs">
              <span className="chip">🚆 {MODES.length} {t('homeChipModes')}</span>
              <span className="chip">📦 {CARGO_IDS.length} {t('homeChipCargo')}</span>
              <span className="chip">🏭 {INDUSTRY_TYPES.length} {t('industries')}</span>
              <span className="chip">🌍 {LANGS.length} {t('homeChipLangs')}</span>
              <span className="chip">💱 7 {t('homeChipCurrencies')}</span>
            </div>
          </div>

          {/* Vitrine */}
          <div className="card relative overflow-hidden p-6 animate-fadeUp">
            <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full" style={{ background: 'radial-gradient(circle, var(--glow), transparent 70%)' }} />
            <div className="relative flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-[0.25em] text-muted">{t('homeLive')}</span>
                <span className="chip">1950 → 2050+</span>
              </div>
              <div className="grid grid-cols-4 gap-2 sm:grid-cols-4">
                {MODES.slice(0, 8).map((m, i) => (
                  <div
                    key={m}
                    className="flex animate-floaty flex-col items-center justify-center gap-1 rounded-xl border border-line/60 bg-black/20 py-3"
                    style={{ animationDelay: `${i * 0.35}s` }}
                  >
                    <span className="text-2xl">{MODE_ICON[m]}</span>
                    <span className="text-[10px] font-semibold capitalize text-muted">{t(`mode${m[0].toUpperCase()}${m.slice(1)}`)}</span>
                  </div>
                ))}
              </div>
              <div className="rounded-xl border border-line/60 bg-black/20 p-3 text-xs leading-relaxed text-muted">
                <span className="font-semibold text-title">💡 {t('proTip')} :</span> {t('homeHint')}
              </div>
              {/* Mini paysage décoratif vectoriel */}
              <svg viewBox="0 0 420 110" className="w-full" style={{ filter: 'drop-shadow(0 6px 16px rgba(0,0,0,0.35))' }}>
                <defs>
                  <linearGradient id="skyG" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#0b4f6c" />
                    <stop offset="100%" stopColor="#082531" />
                  </linearGradient>
                </defs>
                <rect width="420" height="110" rx="12" fill="url(#skyG)" />
                <circle cx="345" cy="28" r="15" fill="#fde68a" opacity="0.9" />
                <path d="M 0 92 L 60 52 L 120 88 L 190 40 L 260 86 L 330 58 L 420 92 L 420 110 L 0 110 Z" fill="#0f766e" opacity="0.55" />
                <path d="M 0 98 L 90 72 L 180 96 L 280 70 L 420 98 L 420 110 L 0 110 Z" fill="#115e59" />
                <path d="M 10 102 C 90 96 150 100 410 98" stroke="#94a3b8" strokeWidth="3" fill="none" />
                <path d="M 10 102 C 90 96 150 100 410 98" stroke="#e2e8f0" strokeWidth="1" strokeDasharray="6 6" fill="none" />
                <rect x="150" y="82" width="74" height="16" rx="6" fill="#22d3ee" />
                <rect x="158" y="86" width="12" height="7" rx="2" fill="#cffafe" />
                <rect x="176" y="86" width="12" height="7" rx="2" fill="#cffafe" />
                <rect x="194" y="86" width="12" height="7" rx="2" fill="#cffafe" />
                <circle cx="168" cy="100" r="4" fill="#0f172a" />
                <circle cx="208" cy="100" r="4" fill="#0f172a" />
                <circle cx="62" cy="30" r="2" fill="#fff" opacity="0.7" />
                <circle cx="86" cy="18" r="1.4" fill="#fff" opacity="0.5" />
                <circle cx="118" cy="34" r="1.6" fill="#fff" opacity="0.6" />
              </svg>
            </div>
          </div>
        </section>

        {/* Menu principal */}
        <section className="mt-10 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {MENU_ITEMS.map((item, i) => (
            <button
              key={item.key}
              onClick={() => onNavigate(item.key)}
              className="card group flex animate-fadeUp items-start gap-3 p-4 text-left transition-all hover:-translate-y-0.5 hover:border-accent"
              style={{ animationDelay: `${i * 0.04}s` }}
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-2xl" style={{ background: 'rgba(0,0,0,0.25)' }}>
                {item.icon}
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-bold title-grad">{t(item.labelKey)}</span>
                <span className="mt-1 block text-xs leading-relaxed text-muted">{t(item.descKey)}</span>
              </span>
              <span className="ml-auto self-center text-accent opacity-0 transition-opacity group-hover:opacity-100">→</span>
            </button>
          ))}
        </section>

        <footer className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-8 text-[11px] text-muted">
          <span>v{APP_VERSION} — {t('appName')}</span>
          <span>{t('homeHint')}</span>
        </footer>
      </div>
    </div>
  );
}
