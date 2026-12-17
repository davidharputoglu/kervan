import { t } from '../i18n';
import { SCENARIOS, formatMoney, densityLabel } from '../data';
import type { Scenario } from '../types';

interface Props {
  onPick: (sc: Scenario) => void;
  onBack: () => void;
}

const CLIMATE_ICON: Record<string, string> = {
  temperate: '🌳', subarctic: '❄️', subtropical: '🏜️', industrial: '🏭',
};

export default function Scenarios({ onPick, onBack }: Props) {
  return (
    <div className="flex h-full w-full flex-col overflow-hidden">
      <header className="flex items-center justify-between border-b border-line px-5 py-3">
        <button className="btn btn-sm" onClick={onBack}>← {t('back')}</button>
        <h1 className="text-lg font-bold title-grad">🗺️ {t('scenariosTitle')}</h1>
        <span className="chip">{SCENARIOS.length} scénarios</span>
      </header>

      <div className="flex-1 overflow-y-auto p-5">
        <div className="mx-auto grid max-w-5xl grid-cols-1 gap-4 lg:grid-cols-3">
          {SCENARIOS.map((sc, i) => (
            <article key={sc.id} className="card flex animate-fadeUp flex-col overflow-hidden" style={{ animationDelay: `${i * 0.06}s` }}>
              <div
                className="relative flex h-32 items-center justify-center text-6xl"
                style={{ background: 'linear-gradient(135deg, var(--primary), var(--secondary))' }}
              >
                <span>{CLIMATE_ICON[sc.climate] || '🚆'}</span>
                <span className="absolute bottom-2 right-3 rounded-full bg-black/35 px-2 py-0.5 text-xs font-bold text-white">
                  {sc.startYear}
                </span>
              </div>
              <div className="flex flex-1 flex-col p-4">
                <h2 className="text-base font-black title-grad">{sc.name}</h2>
                <p className="mt-2 flex-1 text-xs leading-relaxed text-muted">{sc.description}</p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  <span className="chip">🗺️ {sc.size}×{sc.size}</span>
                  <span className="chip">💧 {Math.round(sc.waterRatio * 100)} %</span>
                  <span className="chip">🏙️ {densityLabel(sc.townDensity)}</span>
                  <span className="chip">🏭 {densityLabel(sc.industryDensity)}</span>
                  <span className="chip">💰 {formatMoney(sc.cash, 'EUR', true)}</span>
                </div>
                <button className="btn btn-primary mt-4" onClick={() => onPick(sc)}>
                  ▶ Jouer ce scénario
                </button>
              </div>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}
