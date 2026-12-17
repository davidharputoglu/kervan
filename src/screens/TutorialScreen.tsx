import { useState } from 'react';
import { t } from '../i18n';
import { TUTORIAL_STEPS } from '../data/tutorial';

export default function TutorialScreen({ onBack }: { onBack: () => void }) {
  const [step, setStep] = useState(0);
  const total = TUTORIAL_STEPS.length;
  const s = TUTORIAL_STEPS[step];

  return (
    <div className="flex h-full w-full flex-col overflow-hidden">
      <header className="flex items-center justify-between border-b border-line px-5 py-3">
        <button className="btn btn-sm" onClick={onBack}>← {t('back')}</button>
        <h1 className="text-lg font-bold title-grad">🎓 {t('tutorialTitle')}</h1>
        <span className="chip">{t('step')} {step + 1} / {total}</span>
      </header>

      <div className="flex flex-1 items-center justify-center overflow-y-auto p-5">
        <div className="card w-full max-w-3xl p-6 animate-fadeUp" key={step}>
          <div className="flex items-start gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl text-4xl" style={{ background: 'linear-gradient(135deg, var(--primary), var(--secondary))' }}>
              {s.icon}
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="text-xl font-black title-grad">{s.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-base">{s.body}</p>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-line bg-black/20 p-4">
              <div className="mb-2 text-xs font-bold uppercase tracking-wider text-title">💡 {t('proTip')}</div>
              <ul className="space-y-2 text-sm text-base">
                {s.tips.map((tip, i) => (
                  <li key={i} className="flex gap-2">
                    <span className="text-accent">▸</span>
                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-xl border border-line bg-black/20 p-4">
              <div className="mb-2 text-xs font-bold uppercase tracking-wider text-title">⌨️ Raccourcis & commandes</div>
              <div className="flex flex-wrap gap-2">
                {s.keys.map((k, i) => (
                  <span key={i} className="chip">{k}</span>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-6 flex items-center justify-between">
            <button className="btn" onClick={() => setStep((v) => Math.max(0, v - 1))} disabled={step === 0}>
              ← {t('prev')}
            </button>
            <div className="flex gap-1.5">
              {TUTORIAL_STEPS.map((_, i) => (
                <button
                  key={i}
                  onClick={() => setStep(i)}
                  className="h-2.5 w-2.5 rounded-full transition-all"
                  style={{ background: i === step ? 'var(--accent)' : 'var(--border)', transform: i === step ? 'scale(1.25)' : undefined }}
                  aria-label={`Étape ${i + 1}`}
                />
              ))}
            </div>
            {step < total - 1 ? (
              <button className="btn btn-primary" onClick={() => setStep((v) => Math.min(total - 1, v + 1))}>
                {t('next')} →
              </button>
            ) : (
              <button className="btn btn-primary" onClick={onBack}>
                ✓ {t('finish')}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
