import { useState } from 'react';
import { t } from '../i18n';
import { deleteSlot, loadSlots } from '../save';
import { formatMoney } from '../data';
import type { GameState, SaveSlot } from '../types';

interface Props {
  onLoad: (state: GameState) => void;
  onBack: () => void;
}

export default function LoadScreen({ onLoad, onBack }: Props) {
  const [slots, setSlots] = useState<SaveSlot[]>(() => loadSlots().sort((a, b) => (a.id === 'autosave' ? -1 : b.id === 'autosave' ? 1 : b.date.localeCompare(a.date))));

  const refresh = () => setSlots(loadSlots().sort((a, b) => (a.id === 'autosave' ? -1 : b.id === 'autosave' ? 1 : b.date.localeCompare(a.date))));

  const handleLoad = (slot: SaveSlot) => {
    try {
      const clone = JSON.parse(JSON.stringify(slot.state)) as GameState;
      onLoad(clone);
    } catch {
      /* sauvegarde corrompue */
    }
  };

  return (
    <div className="flex h-full w-full flex-col overflow-hidden">
      <header className="flex items-center justify-between border-b border-line px-5 py-3">
        <button className="btn btn-sm" onClick={onBack}>← {t('back')}</button>
        <h1 className="text-lg font-bold title-grad">💾 {t('loadTitle')}</h1>
        <span className="chip">{slots.length} {t('slot')}(s)</span>
      </header>

      <div className="flex-1 overflow-y-auto p-5">
        <div className="mx-auto max-w-4xl space-y-3">
          {slots.length === 0 && (
            <div className="card p-8 text-center">
              <div className="text-5xl">🗂️</div>
              <p className="mt-3 text-sm text-muted">Aucune sauvegarde pour le moment. Lancez une partie puis utilisez Fichier → Sauvegarder la partie.</p>
            </div>
          )}
          {slots.map((slot) => (
            <div key={slot.id} className="card flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-2xl" style={{ background: 'rgba(0,0,0,0.25)' }}>
                {slot.id === 'autosave' ? '🔄' : '💾'}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-bold">{slot.id === 'autosave' ? t('autosave') : slot.name}</span>
                  <span className="chip">{slot.company}</span>
                  <span className="chip">{slot.year}</span>
                </div>
                <div className="mt-1 text-xs text-muted">
                  {formatMoney(slot.cash, 'EUR', true)} · {t('savedAt')} {new Date(slot.date).toLocaleString('fr-FR')} · {slot.state.towns.length} villes · {slot.state.vehicles.length} véhicules
                </div>
              </div>
              <div className="flex gap-2">
                <button className="btn btn-primary btn-sm" onClick={() => handleLoad(slot)}>▶ {t('loadGame')}</button>
                <button
                  className="btn btn-danger btn-sm"
                  onClick={() => {
                    deleteSlot(slot.id);
                    refresh();
                  }}
                >
                  🗑
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
