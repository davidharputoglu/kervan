import type { GameState, SaveSlot } from './types';

const SAVE_KEY = 'kervan-save-slots';

export function loadSlots(): SaveSlot[] {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw) as SaveSlot[];
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

export function persistSlots(slots: SaveSlot[]) {
  localStorage.setItem(SAVE_KEY, JSON.stringify(slots));
}

export function saveToSlot(state: GameState, name: string, id?: string): SaveSlot {
  const slots = loadSlots();
  const slot: SaveSlot = {
    id: id || 'slot-' + Date.now().toString(36),
    name,
    date: new Date().toISOString(),
    year: state.date.year,
    cash: state.company.cash,
    company: state.company.name,
    state,
  };
  const i = slots.findIndex((s) => s.id === slot.id);
  if (i >= 0) slots[i] = slot;
  else slots.unshift(slot);
  persistSlots(slots.slice(0, 12));
  return slot;
}

export function deleteSlot(id: string) {
  persistSlots(loadSlots().filter((s) => s.id !== id));
}

export function clearSlots() {
  persistSlots([]);
}

export function autosave(state: GameState) {
  try {
    saveToSlot(state, 'Sauvegarde automatique', 'autosave');
  } catch {
    /* stockage plein ou indisponible */
  }
}
