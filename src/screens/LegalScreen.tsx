import { useState } from 'react';
import { t, getLang } from '../i18n';
import { LEGAL_TABS } from '../data/legal';
import { APP_VERSION } from '../version';

export default function LegalScreen({ onBack }: { onBack: () => void }) {
  const [tab, setTab] = useState(LEGAL_TABS[0].id);
  const active = LEGAL_TABS.find((x) => x.id === tab) || LEGAL_TABS[0];
  const lang = getLang();

  return (
    <div className="flex h-full w-full flex-col overflow-hidden">
      <header className="flex items-center justify-between border-b border-line px-5 py-3">
        <button className="btn btn-sm" onClick={onBack}>← {t('back')}</button>
        <h1 className="text-lg font-bold title-grad">📜 {t('legalTitle')}</h1>
        <span className="chip">{lang.toUpperCase()}</span>
      </header>

      <div className="flex flex-1 flex-col gap-4 overflow-hidden p-5 lg:flex-row">
        <nav className="flex shrink-0 flex-row gap-2 overflow-x-auto lg:w-64 lg:flex-col">
          {LEGAL_TABS.map((x) => (
            <button
              key={x.id}
              onClick={() => setTab(x.id)}
              className={`btn justify-start text-left ${tab === x.id ? 'btn-primary' : ''}`}
            >
              <span>{x.icon}</span>
              <span>{t(x.titleKey)}</span>
            </button>
          ))}
        </nav>

        <article className="card flex-1 overflow-y-auto p-6">
          {lang !== 'fr' && (
            <div className="mb-4 rounded-lg border border-line bg-black/25 p-3 text-xs text-muted">
              ℹ️ Ce texte juridique fait foi en français. La traduction complète n’est pas fournie dans cette version.
            </div>
          )}
          <h2 className="text-xl font-black title-grad">{t(active.titleKey)}</h2>
          <div className="mt-4 space-y-5">
            {active.blocks.map((b, i) => (
              <section key={i}>
                {b.heading && <h3 className="mb-1.5 text-sm font-bold text-title">{b.heading}</h3>}
                <p className="whitespace-pre-line text-sm leading-relaxed text-base">{b.body}</p>
              </section>
            ))}
          </div>
          <div className="mt-6 divider" />
          <p className="mt-3 text-[11px] text-muted">
            © 2026 David HARPUTOGLU — Kervan, Simulateur de Transport & Logistique · v{APP_VERSION} · Licence MIT · Inspiré par OpenTTD et Transport Tycoon, sans affiliation.
          </p>
        </article>
      </div>
    </div>
  );
}
