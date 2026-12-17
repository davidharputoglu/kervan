import type { Lang } from './types';
import fr from './locales/fr';
import en from './locales/en';
import es from './locales/es';
import it from './locales/it';
import pt from './locales/pt';
import ar from './locales/ar';
import de from './locales/de';
import tr from './locales/tr';
import az from './locales/az';
import tk from './locales/tk';
import uz from './locales/uz';
import kk from './locales/kk';
import ky from './locales/ky';
import tt from './locales/tt';
import ba from './locales/ba';
import ug from './locales/ug';
import sah from './locales/sah';
import cv from './locales/cv';
import crh from './locales/crh';
import gag from './locales/gag';
import kaa from './locales/kaa';
import kum from './locales/kum';
import krc from './locales/krc';
import nog from './locales/nog';
import tyv from './locales/tyv';
import kjh from './locales/kjh';
import alt from './locales/alt';

export interface LangInfo {
  id: Lang;
  label: string;
  flag: string;
  turkic?: boolean;
}

export const LANGS: LangInfo[] = [
  { id: 'fr', label: 'Français', flag: '🇫🇷' },
  { id: 'en', label: 'English', flag: '🇬🇧' },
  { id: 'es', label: 'Español', flag: '🇪🇸' },
  { id: 'it', label: 'Italiano', flag: '🇮🇹' },
  { id: 'pt', label: 'Português', flag: '🇵🇹' },
  { id: 'ar', label: 'العربية', flag: '🇸🇦' },
  { id: 'de', label: 'Deutsch', flag: '🇩🇪' },

  // Langues turciques
  { id: 'tr', label: 'Türkçe', flag: '🇹🇷', turkic: true },
  { id: 'az', label: 'Azərbaycanca', flag: '🇦🇿', turkic: true },
  { id: 'tk', label: 'Türkmençe', flag: '🇹🇲', turkic: true },
  { id: 'uz', label: 'Oʻzbekcha', flag: '🇺🇿', turkic: true },
  { id: 'kk', label: 'Қазақша', flag: '🇰🇿', turkic: true },
  { id: 'ky', label: 'Кыргызча', flag: '🇰🇬', turkic: true },
  { id: 'tt', label: 'Татарча', flag: '🌐', turkic: true },
  { id: 'ba', label: 'Башҡортса', flag: '🌐', turkic: true },
  { id: 'ug', label: 'ئۇيغۇرچە', flag: '🌐', turkic: true },
  { id: 'sah', label: 'Саха тыла', flag: '🌐', turkic: true },
  { id: 'cv', label: 'Чӑвашла', flag: '🌐', turkic: true },
  { id: 'crh', label: 'Qırımtatarca', flag: '🌐', turkic: true },
  { id: 'gag', label: 'Gagauzça', flag: '🌐', turkic: true },
  { id: 'kaa', label: 'Qaraqalpaqsha', flag: '🌐', turkic: true },
  { id: 'kum', label: 'Къумукъча', flag: '🌐', turkic: true },
  { id: 'krc', label: 'Къарачай-Малкъар', flag: '🌐', turkic: true },
  { id: 'nog', label: 'Ногайша', flag: '🌐', turkic: true },
  { id: 'tyv', label: 'Тыва дыл', flag: '🌐', turkic: true },
  { id: 'kjh', label: 'Хакас тілі', flag: '🌐', turkic: true },
  { id: 'alt', label: 'Алтай тил', flag: '🌐', turkic: true },
];

type Dict = Record<string, string>;

const DICTS: Record<Lang, Dict> = {
  fr, en, es, it, pt, ar, de,
  tr, az, tk, uz, kk, ky, tt, ba, ug, sah, cv, crh, gag, kaa, kum, krc, nog, tyv, kjh, alt,
};

const RTL_LANGS: Lang[] = ['ar', 'ug'];

let currentLang: Lang = 'fr';

export function setLang(l: Lang) {
  currentLang = l;
}
export function getLang(): Lang {
  return currentLang;
}

export function t(key: string, vars?: Record<string, string | number>): string {
  const d = DICTS[currentLang];
  let s = d?.[key] ?? en[key] ?? fr[key] ?? key;
  if (vars) {
    for (const [k, v] of Object.entries(vars)) s = s.split(`{${k}}`).join(String(v));
  }
  return s;
}

export function isRtl(l: Lang): boolean {
  return RTL_LANGS.includes(l);
}
