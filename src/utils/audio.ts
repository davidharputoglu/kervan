// Effets sonores synthétisés avec la Web Audio API (aucun fichier externe)
let ctx: AudioContext | null = null;

export function initAudio() {
  if (!ctx && typeof window !== 'undefined') {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => undefined);
}

type SoundName = 'click' | 'build' | 'cash' | 'error' | 'demolish' | 'notify';

export function playSound(name: SoundName, volume = 0.5) {
  if (volume <= 0) return;
  initAudio();
  if (!ctx) return;
  const t0 = ctx.currentTime;
  const master = ctx.createGain();
  master.gain.value = volume * 0.25;
  master.connect(ctx.destination);

  const tone = (freq: number, start: number, dur: number, type: OscillatorType = 'sine', endFreq?: number) => {
    const osc = ctx!.createOscillator();
    const g = ctx!.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0 + start);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, t0 + start + dur);
    g.gain.setValueAtTime(0.0001, t0 + start);
    g.gain.exponentialRampToValueAtTime(0.6, t0 + start + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + start + dur);
    osc.connect(g);
    g.connect(master);
    osc.start(t0 + start);
    osc.stop(t0 + start + dur + 0.02);
  };

  switch (name) {
    case 'click': tone(720, 0, 0.06, 'triangle', 600); break;
    case 'build': tone(300, 0, 0.09, 'square', 440); tone(520, 0.07, 0.1, 'triangle', 660); break;
    case 'cash': tone(880, 0, 0.08, 'triangle'); tone(1320, 0.08, 0.14, 'triangle'); break;
    case 'error': tone(220, 0, 0.18, 'sawtooth', 140); break;
    case 'demolish': tone(260, 0, 0.12, 'square', 90); break;
    case 'notify': tone(660, 0, 0.1, 'sine', 880); break;
  }
}
