import { useMemo, useState } from 'react';
import { t } from '../i18n';
import type {
  Climate, Company, Difficulty, GameState, Landform, MapGenOptions, PortraitConfig, Relief, Scenario,
} from '../types';
import {
  COMPANY_COLORS, DENSITY_KEYS, MAP_SIZES, genCeoName, genCompanyName, randomPortrait,
} from '../data';
import { RNG } from '../utils/rng';
import { createNewGame } from '../game/mapgen';
import {
  Portrait, LiveryPreview, SKINS, HAIR_COLORS, IRIS_COLORS, HAIR_STYLES_MALE, HAIR_STYLES_FEMALE,
  JAW_NAMES, EYE_SHAPES, NOSE_SHAPES, MOUTH_SHAPES, FACIAL_HAIR, GLASSES, SUIT_NAMES, TIE_NAMES,
} from '../components/Portrait';

interface Props {
  preset: Scenario | null;
  difficulty: Difficulty;
  engineKind?: string;
  onStart: (state: GameState) => void;
  onBack: () => void;
}

const START_CASH: Record<Difficulty, number> = { easy: 750000, medium: 550000, hard: 350000 };

export default function NewGame({ preset, difficulty, onStart, onBack }: Props) {
  const rngInit = useMemo(() => new RNG((Date.now() ^ 0x9e3779b9) >>> 0), []);

  const [size, setSize] = useState(preset?.size ?? 128);
  const [seed, setSeed] = useState(preset?.seed ?? rngInit.int(1, 999999));
  const [climate, setClimate] = useState<Climate>(preset?.climate ?? 'temperate');
  const [landform, setLandform] = useState<Landform>(preset?.landform ?? 'original');
  const [relief, setRelief] = useState<Relief>(preset?.relief ?? 'hilly');
  const [rivers, setRivers] = useState(preset?.rivers ?? true);
  const [waterRatio, setWaterRatio] = useState(preset?.waterRatio ?? 0.14);
  const [townDensity, setTownDensity] = useState(preset?.townDensity ?? 4);
  const [industryDensity, setIndustryDensity] = useState(preset?.industryDensity ?? 3);
  const [startYear, setStartYear] = useState(preset?.startYear ?? 1950);

  const [name, setName] = useState(() => genCompanyName(preset?.startYear ?? 1950, new RNG(seed + 17)));
  const [ceoName, setCeoName] = useState(() => {
    const g = rngInit.chance(0.5) ? 'male' : 'female';
    return genCeoName(g, new RNG(seed + 31));
  });
  const [gender, setGender] = useState<'male' | 'female'>(() => (rngInit.chance(0.5) ? 'male' : 'female'));
  const [colorId, setColorId] = useState(() => rngInit.int(0, 15));
  const [portrait, setPortrait] = useState<PortraitConfig>(() => randomPortrait(new RNG(seed + 53)));
  const [livery, setLivery] = useState<'train' | 'bus'>('train');

  const startCash = preset?.cash ?? START_CASH[difficulty];
  const colorHex = COMPANY_COLORS[colorId].hex;

  const regenName = () => setName(genCompanyName(startYear, new RNG(Math.floor(Math.random() * 1e9))));
  const regenCeo = () => setCeoName(genCeoName(gender, new RNG(Math.floor(Math.random() * 1e9))));
  const randomFace = () => setPortrait(randomPortrait(new RNG(Math.floor(Math.random() * 1e9))));

  const setPortraitField = <K extends keyof PortraitConfig>(key: K, value: PortraitConfig[K]) => {
    setPortrait((p) => ({ ...p, [key]: value }));
  };

  const launch = () => {
    const opts: MapGenOptions = {
      size, seed: Math.max(1, Math.floor(seed)), climate, landform, relief, rivers, waterRatio, townDensity, industryDensity,
    };
    const company: Company = {
      name: name.trim() || genCompanyName(startYear, rngInit),
      ceoName: ceoName.trim() || 'Henri Moreau',
      gender,
      colorId,
      cash: startCash,
      loan: 0,
      hqBuilt: false,
      portrait: { ...portrait },
    };
    const state = createNewGame(opts, company, startYear, startCash, difficulty);
    onStart(state);
  };

  const hairStyles = gender === 'male' ? HAIR_STYLES_MALE : HAIR_STYLES_FEMALE;
  const hairAdjusted = Math.min(portrait.hairStyle, hairStyles.length - 1);

  const selects: { label: string; value: number; options: string[]; onChange: (v: number) => void }[] = [
    { label: 'Teint de peau', value: portrait.skin, options: SKINS.map((x) => x.name), onChange: (v) => setPortraitField('skin', v) },
    { label: 'Forme du visage', value: portrait.jaw, options: JAW_NAMES, onChange: (v) => setPortraitField('jaw', v) },
    { label: 'Coiffure', value: hairAdjusted, options: hairStyles, onChange: (v) => setPortraitField('hairStyle', v) },
    { label: 'Couleur des cheveux', value: portrait.hairColor, options: HAIR_COLORS.map((x) => x.name), onChange: (v) => setPortraitField('hairColor', v) },
    { label: 'Forme des yeux', value: portrait.eyeShape, options: EYE_SHAPES, onChange: (v) => setPortraitField('eyeShape', v) },
    { label: 'Couleur des iris', value: portrait.irisColor, options: IRIS_COLORS.map((x) => x.name), onChange: (v) => setPortraitField('irisColor', v) },
    { label: 'Forme du nez', value: portrait.nose, options: NOSE_SHAPES, onChange: (v) => setPortraitField('nose', v) },
    { label: 'Expression', value: portrait.mouth, options: MOUTH_SHAPES, onChange: (v) => setPortraitField('mouth', v) },
    { label: 'Pilosité faciale', value: portrait.facialHair, options: FACIAL_HAIR, onChange: (v) => setPortraitField('facialHair', v) },
    { label: 'Lunettes / Monocle', value: portrait.glasses, options: GLASSES, onChange: (v) => setPortraitField('glasses', v) },
    { label: 'Style de costume', value: portrait.suit, options: SUIT_NAMES, onChange: (v) => setPortraitField('suit', v) },
    { label: 'Cravate / Foulard', value: portrait.tie, options: TIE_NAMES, onChange: (v) => setPortraitField('tie', v) },
  ];

  return (
    <div className="flex h-full w-full flex-col overflow-hidden">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-5 py-3">
        <button className="btn btn-sm" onClick={onBack}>← {t('back')}</button>
        <h1 className="text-lg font-bold title-grad">
          🚀 {preset ? preset.name : t('newGame')}
        </h1>
        <button className="btn btn-primary" onClick={launch}>▶ {t('startGame')}</button>
      </header>

      <div className="flex-1 overflow-y-auto p-5">
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-5 xl:grid-cols-[1.05fr_0.95fr]">
          {/* Colonne gauche : carte */}
          <div className="space-y-5">
            {preset && (
              <div className="card border-accent p-4 text-sm">
                <div className="font-bold text-title">🗺️ {preset.name}</div>
                <p className="mt-1 text-xs text-muted">{preset.description}</p>
              </div>
            )}

            <section className="card p-5">
              <h2 className="mb-4 text-base font-black title-grad">🌍 {t('mapGeneration')}</h2>

              <label className="label">{t('mapSize')}</label>
              <div className="mb-4 grid grid-cols-4 gap-2">
                {MAP_SIZES.map((s) => (
                  <button
                    key={s}
                    onClick={() => setSize(s)}
                    className={`btn ${size === s ? 'btn-primary' : ''}`}
                  >
                    {s}×{s}
                    {s === 128 && <span className="text-[10px] opacity-80">★</span>}
                  </button>
                ))}
              </div>
              <p className="-mt-2 mb-4 text-[11px] text-muted">128×128 est recommandé. Les grandes cartes (256, 512) demandent plus de ressources.</p>

              <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="label">{t('seed')}</label>
                  <div className="flex gap-2">
                    <input
                      className="field"
                      type="number"
                      value={seed}
                      onChange={(e) => setSeed(Number(e.target.value) || 1)}
                    />
                    <button className="btn" onClick={() => setSeed(Math.floor(Math.random() * 999999) + 1)} title="Graine aléatoire">🎲</button>
                  </div>
                </div>
                <div>
                  <label className="label">{t('startYear')}</label>
                  <input
                    className="field"
                    type="number"
                    min={1950}
                    max={2060}
                    value={startYear}
                    onChange={(e) => setStartYear(Math.max(1950, Math.min(2060, Number(e.target.value) || 1950)))}
                  />
                </div>
              </div>

              <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="label">{t('climate')}</label>
                  <select className="field" value={climate} onChange={(e) => setClimate(e.target.value as Climate)}>
                    <option value="temperate">{t('climateTemperate')}</option>
                    <option value="subarctic">{t('climateSubarctic')}</option>
                    <option value="subtropical">{t('climateSubtropical')}</option>
                    <option value="industrial">{t('climateIndustrial')}</option>
                  </select>
                </div>
                <div>
                  <label className="label">{t('landform')}</label>
                  <select className="field" value={landform} onChange={(e) => setLandform(e.target.value as Landform)}>
                    <option value="original">{t('landOriginal')}</option>
                    <option value="continental">{t('landContinental')}</option>
                    <option value="archipelago">{t('landArchipelago')}</option>
                    <option value="plateau">{t('landPlateau')}</option>
                  </select>
                </div>
                <div>
                  <label className="label">{t('relief')}</label>
                  <select className="field" value={relief} onChange={(e) => setRelief(e.target.value as Relief)}>
                    <option value="very_flat">{t('reliefVeryFlat')}</option>
                    <option value="flat">{t('reliefFlat')}</option>
                    <option value="hilly">{t('reliefHilly')}</option>
                    <option value="mountainous">{t('reliefMountainous')}</option>
                    <option value="alpine">{t('reliefAlpine')}</option>
                  </select>
                </div>
              </div>

              <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="label">{t('waterRatio')} : {Math.round(waterRatio * 100)} %</label>
                  <input
                    type="range"
                    min={0}
                    max={0.6}
                    step={0.02}
                    value={waterRatio}
                    onChange={(e) => setWaterRatio(Number(e.target.value))}
                    className="w-full"
                  />
                </div>
                <div className="flex items-end">
                  <label className="flex w-full cursor-pointer items-center justify-between rounded-lg border border-line bg-black/20 px-3 py-2">
                    <span className="text-sm font-semibold">🌊 {t('rivers')}</span>
                    <input type="checkbox" className="h-4 w-4" checked={rivers} onChange={(e) => setRivers(e.target.checked)} />
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="label">{t('townDensity')}</label>
                  <select className="field" value={townDensity} onChange={(e) => setTownDensity(Number(e.target.value))}>
                    {DENSITY_KEYS.map((k, i) => (
                      <option key={i} value={i}>{t(k)}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label">{t('industryDensity')}</label>
                  <select className="field" value={industryDensity} onChange={(e) => setIndustryDensity(Number(e.target.value))}>
                    {DENSITY_KEYS.map((k, i) => (
                      <option key={i} value={i}>{t(k)}</option>
                    ))}
                  </select>
                </div>
              </div>
            </section>

            {/* Identité de l'entreprise */}
            <section className="card p-5">
              <h2 className="mb-4 text-base font-black title-grad">🏢 {t('companyIdentity')}</h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="label">{t('companyName')}</label>
                  <div className="flex gap-2">
                    <input className="field" value={name} onChange={(e) => setName(e.target.value)} />
                    <button className="btn" onClick={regenName} title={t('genName')}>🎲</button>
                  </div>
                </div>
                <div>
                  <label className="label">{t('ceoName')}</label>
                  <div className="flex gap-2">
                    <input className="field" value={ceoName} onChange={(e) => setCeoName(e.target.value)} />
                    <button className="btn" onClick={regenCeo} title={t('genName')}>🎲</button>
                  </div>
                </div>
              </div>

              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="label">{t('gender')}</label>
                  <div className="flex gap-2">
                    <button className={`btn flex-1 ${gender === 'male' ? 'btn-primary' : ''}`} onClick={() => setGender('male')}>👨 {t('male')}</button>
                    <button className={`btn flex-1 ${gender === 'female' ? 'btn-primary' : ''}`} onClick={() => setGender('female')}>👩 {t('female')}</button>
                  </div>
                </div>
                <div>
                  <label className="label">{t('color')} : {COMPANY_COLORS[colorId].name}</label>
                  <div className="grid grid-cols-8 gap-1.5">
                    {COMPANY_COLORS.map((c, i) => (
                      <button
                        key={i}
                        title={c.name}
                        onClick={() => setColorId(i)}
                        className="h-7 rounded-md border transition-all"
                        style={{
                          background: c.hex,
                          borderColor: i === colorId ? '#fff' : 'rgba(0,0,0,0.4)',
                          transform: i === colorId ? 'scale(1.14)' : undefined,
                          boxShadow: i === colorId ? `0 0 10px ${c.hex}` : undefined,
                        }}
                      />
                    ))}
                  </div>
                </div>
              </div>

              <div className="mt-4 rounded-xl border border-line bg-black/20 p-3">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-bold text-title">🚆 {t('liveryPreview')}</span>
                  <div className="flex gap-1">
                    <button className={`btn btn-sm ${livery === 'train' ? 'btn-primary' : ''}`} onClick={() => setLivery('train')}>{t('modeTrain')}</button>
                    <button className={`btn btn-sm ${livery === 'bus' ? 'btn-primary' : ''}`} onClick={() => setLivery('bus')}>{t('modeBus')}</button>
                  </div>
                </div>
                <div className="flex items-center justify-center overflow-hidden rounded-lg bg-black/25 py-1">
                  <LiveryPreview color={colorHex} kind={livery} width={300} />
                </div>
                <p className="mt-2 text-[11px] text-muted">{t('liveryNote')}</p>
              </div>
            </section>
          </div>

          {/* Colonne droite : portrait */}
          <div className="space-y-5">
            <section className="card p-5">
              <div className="mb-3 flex items-center justify-between gap-2">
                <h2 className="text-base font-black title-grad">🖼️ {t('portrait')}</h2>
                <button className="btn btn-sm" onClick={randomFace}>🎲 {t('randomFace')}</button>
              </div>

              <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start">
                <div className="shrink-0">
                  <Portrait config={{ ...portrait, hairStyle: hairAdjusted }} gender={gender} companyColor={colorHex} size={210} />
                </div>
                <div className="min-w-0 flex-1 text-center sm:text-left">
                  <div className="text-lg font-black title-grad">{ceoName || '—'}</div>
                  <div className="text-xs text-muted">{t('ceoRole')} · {name || t('newCompany')}</div>
                  <div className="mt-2 flex flex-wrap justify-center gap-1.5 sm:justify-start">
                    <span className="chip" style={{ borderColor: colorHex }}>● {COMPANY_COLORS[colorId].name}</span>
                    <span className="chip">{t('cash')} : {Math.round(startCash / 1000)} k €</span>
                  </div>
                  <p className="mt-3 text-xs leading-relaxed text-muted">{t('portraitVectorNote')}</p>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {selects.map((s) => (
                  <div key={s.label}>
                    <label className="label">{s.label}</label>
                    <select className="field" value={s.value} onChange={(e) => s.onChange(Number(e.target.value))}>
                      {s.options.map((opt, i) => (
                        <option key={i} value={i}>{opt}</option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
            </section>

            <section className="card p-5">
              <h2 className="mb-2 text-base font-black title-grad">🎮 {t('readyToPlay')}</h2>
              <ul className="space-y-1.5 text-xs text-muted">
                <li>▸ {t('difficulty')} : <span className="font-semibold text-base">{t(difficulty)}</span></li>
                <li>▸ {t('initialCash')} : <span className="font-semibold text-base">{startCash.toLocaleString('fr-FR')} €</span></li>
                <li>▸ {t('goalNote')}</li>
              </ul>
              <button className="btn btn-primary mt-4 w-full py-3" onClick={launch}>▶ {t('startGame')}</button>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
