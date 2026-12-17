import { useId } from 'react';
import type { PortraitConfig } from '../types';

export const SKINS = [
  { name: 'Clair', base: '#f9dcc4', shadow: '#e2b491', light: '#ffeede' },
  { name: 'Doré', base: '#f1c27d', shadow: '#d19a5c', light: '#ffe1b8' },
  { name: 'Mat', base: '#c68642', shadow: '#a06830', light: '#e0a96b' },
  { name: 'Basané', base: '#8d5524', shadow: '#6e3f18', light: '#ab7038' },
  { name: 'Ébène', base: '#5c3317', shadow: '#41220d', light: '#7c4c2c' },
];

export const HAIR_COLORS = [
  { name: 'Noir', base: '#111827', light: '#374151' },
  { name: 'Brun foncé', base: '#3b2417', light: '#5a3a28' },
  { name: 'Châtain', base: '#6b4423', light: '#8f6038' },
  { name: 'Roux', base: '#b45309', light: '#d97706' },
  { name: 'Blond', base: '#eab308', light: '#fde047' },
  { name: 'Gris', base: '#9ca3af', light: '#d1d5db' },
  { name: 'Blanc', base: '#e5e7eb', light: '#ffffff' },
];

export const IRIS_COLORS = [
  { name: 'Bleu', base: '#2563eb', light: '#60a5fa' },
  { name: 'Vert', base: '#15803d', light: '#4ade80' },
  { name: 'Marron', base: '#92400e', light: '#c2721c' },
  { name: 'Gris', base: '#6b7280', light: '#9ca3af' },
  { name: 'Turquoise', base: '#0e7490', light: '#22d3ee' },
];

export const SUITS = [
  { name: 'Classique marine', jacket: '#1e293b', lapel: '#0f172a', shirt: '#f8fafc', vest: '#273549' },
  { name: 'Trois-pièces anthracite', jacket: '#374151', lapel: '#1f2937', shirt: '#f1f5f9', vest: '#4b5563' },
  { name: 'Col roulé noir', jacket: '#111827', lapel: '#030712', shirt: '#1f2937', vest: '#1f2937' },
  { name: 'Blazer émeraude', jacket: '#065f46', lapel: '#022c22', shirt: '#ecfdf5', vest: '#047857' },
];

export const TIES = [
  { name: 'Rouge', base: '#dc2626', dark: '#991b1b' },
  { name: 'Bleu nuit', base: '#2563eb', dark: '#1e3a8a' },
  { name: 'Or', base: '#eab308', dark: '#a16207' },
  { name: 'Vert', base: '#16a34a', dark: '#166534' },
  { name: 'Pourpre', base: '#9333ea', dark: '#6b21a8' },
  { name: 'Corail', base: '#f97316', dark: '#c2410c' },
];

export const HAIR_STYLES_MALE = ['Rise & part', 'Court', 'Gominé', 'Bouclé', 'Rasé', 'Ondulé'];
export const HAIR_STYLES_FEMALE = ['Long lisse', 'Carré (bob)', 'Queue-de-cheval', 'Chignon', 'Bouclé', 'Pixie'];
export const JAW_NAMES = ['Ovale', 'Carrée', 'Mentonnée', 'Allongée'];
export const EYE_SHAPES = ['Ronds', 'Amandes', 'Fendus', 'Grands'];
export const NOSE_SHAPES = ['Droit', 'Aquilin', 'Rond', 'Long'];
export const MOUTH_SHAPES = ['Sourire', 'Sérieux', 'Demi-sourire', 'Rieur', 'Neutre'];
export const FACIAL_HAIR = ['Rasé', 'Moustache guidon', 'Bouc', 'Barbe complète', 'Moustache fine', 'Collier'];
export const GLASSES = ['Aucune', 'Fil d’or', 'Écaille noire', 'Rondes rétro', 'Monocle doré'];
export const SUIT_NAMES = SUITS.map((s) => s.name);
export const TIE_NAMES = TIES.map((t) => t.name);

const FACE_PATHS = [
  'M 62 95 C 62 66 78 54 100 54 C 122 54 138 66 138 95 C 138 124 128 156 100 166 C 72 156 62 124 62 95 Z',
  'M 62 92 C 62 64 78 54 100 54 C 122 54 138 64 138 92 L 138 122 C 138 148 124 164 100 167 C 76 164 62 148 62 122 Z',
  'M 62 92 C 62 64 80 54 100 54 C 120 54 138 64 138 92 C 138 120 132 146 112 160 C 107 164 103 168 100 172 C 97 168 93 164 88 160 C 68 146 62 120 62 92 Z',
  'M 64 94 C 64 64 80 54 100 54 C 120 54 136 64 136 94 C 136 128 126 162 100 172 C 74 162 64 128 64 94 Z',
];

function HairBack({ gender, style, hair }: { gender: 'male' | 'female'; style: number; hair: { base: string; light: string } }) {
  if (gender === 'male') {
    if (style === 5) {
      return (
        <g>
          <path d="M 56 100 C 50 62 76 42 104 44 C 132 46 146 68 142 102 L 146 118 C 140 122 134 118 132 108 C 126 84 116 72 98 68 C 80 66 68 82 64 108 C 62 118 58 120 56 100 Z" fill={hair.base} />
          <path d="M 62 96 C 68 70 84 56 106 54 C 88 62 74 76 68 100 Z" fill={hair.light} opacity="0.4" />
        </g>
      );
    }
    return null;
  }
  switch (style % 6) {
    case 0:
      return (
        <g>
          <path d="M 52 82 C 48 42 78 38 100 38 C 122 38 152 42 148 82 L 154 188 C 142 200 122 206 100 204 C 78 206 58 200 46 188 Z" fill={hair.base} />
          <path d="M 60 80 C 66 56 84 46 102 44 C 86 54 74 70 70 96 L 62 176 C 58 142 56 108 60 80 Z" fill={hair.light} opacity="0.35" />
          <path d="M 140 80 C 134 56 116 46 98 44 C 114 54 126 70 130 96 L 138 176 C 142 142 144 108 140 80 Z" fill={hair.light} opacity="0.22" />
        </g>
      );
    case 1:
      return (
        <g>
          <path d="M 56 84 C 52 46 78 40 100 40 C 122 40 148 46 144 84 L 150 138 C 146 156 134 162 124 158 L 122 118 L 78 118 L 76 158 C 66 162 54 156 50 138 Z" fill={hair.base} />
          <path d="M 62 78 C 70 54 86 46 100 44 C 84 56 74 72 70 100 Z" fill={hair.light} opacity="0.35" />
        </g>
      );
    case 2:
      return (
        <g>
          <path d="M 132 72 C 154 66 170 86 164 114 C 160 136 146 152 130 150 C 144 134 150 112 142 94 Z" fill={hair.base} />
          <path d="M 138 78 C 152 78 160 92 156 110 C 152 102 146 92 138 86 Z" fill={hair.light} opacity="0.4" />
        </g>
      );
    case 3:
      return (
        <g>
          <circle cx="100" cy="36" r="19" fill={hair.base} />
          <path d="M 86 30 C 92 22 108 22 114 30 C 106 28 94 28 86 30 Z" fill={hair.light} opacity="0.4" />
          <rect x="88" y="50" width="24" height="7" rx="3" fill={hair.base} />
        </g>
      );
    case 4:
      return (
        <g>
          <circle cx="68" cy="82" r="18" fill={hair.base} />
          <circle cx="88" cy="56" r="20" fill={hair.base} />
          <circle cx="114" cy="54" r="20" fill={hair.base} />
          <circle cx="136" cy="74" r="18" fill={hair.base} />
          <circle cx="146" cy="102" r="15" fill={hair.base} />
          <circle cx="54" cy="106" r="15" fill={hair.base} />
          <circle cx="84" cy="60" r="10" fill={hair.light} opacity="0.35" />
          <circle cx="116" cy="56" r="9" fill={hair.light} opacity="0.3" />
        </g>
      );
    default:
      return null;
  }
}

function HairFront({ gender, style, hair }: { gender: 'male' | 'female'; style: number; hair: { base: string; light: string } }) {
  if (gender === 'male') {
    switch (style % 6) {
      case 0:
        return (
          <g>
            <path d="M 60 100 C 56 64 76 46 102 46 C 128 46 143 64 141 98 C 134 78 124 68 108 64 C 92 70 78 78 70 96 C 67 102 63 104 60 100 Z" fill={hair.base} />
            <path d="M 76 70 C 86 56 108 50 126 60 C 110 58 92 62 80 74 Z" fill={hair.light} opacity="0.42" />
            <path d="M 66 94 L 64 110 L 66 110 L 70 96 Z" fill={hair.base} />
            <path d="M 134 94 L 136 110 L 134 110 L 130 96 Z" fill={hair.base} />
          </g>
        );
      case 1:
        return (
          <g>
            <path d="M 60 96 C 58 62 78 47 100 47 C 124 47 142 62 140 96 C 136 76 122 63 100 63 C 78 63 64 76 60 96 Z" fill={hair.base} />
            <path d="M 76 66 C 86 56 106 52 122 58 C 106 58 90 62 80 72 Z" fill={hair.light} opacity="0.35" />
          </g>
        );
      case 2:
        return (
          <g>
            <path d="M 59 98 C 54 58 80 42 106 45 C 132 48 145 68 141 98 C 134 76 121 64 100 63 C 82 62 66 76 59 98 Z" fill={hair.base} />
            <path d="M 74 68 C 86 52 112 46 132 62 C 114 56 92 60 78 74 Z" fill={hair.light} opacity="0.45" />
            <path d="M 84 66 C 94 58 110 56 124 62" stroke={hair.light} strokeWidth="1.6" fill="none" opacity="0.5" />
            <path d="M 64 94 L 62 108 L 65 108 L 69 96 Z" fill={hair.base} />
            <path d="M 136 94 L 138 108 L 135 108 L 131 96 Z" fill={hair.base} />
          </g>
        );
      case 3:
        return (
          <g>
            <circle cx="74" cy="76" r="15" fill={hair.base} />
            <circle cx="95" cy="60" r="17" fill={hair.base} />
            <circle cx="118" cy="61" r="16" fill={hair.base} />
            <circle cx="134" cy="78" r="13" fill={hair.base} />
            <circle cx="65" cy="92" r="10" fill={hair.base} />
            <circle cx="138" cy="94" r="9" fill={hair.base} />
            <circle cx="76" cy="74" r="6" fill={hair.light} opacity="0.35" />
            <circle cx="116" cy="59" r="5.5" fill={hair.light} opacity="0.3" />
          </g>
        );
      case 4:
        return (
          <path d="M 62 92 C 62 64 79 52 100 52 C 121 52 138 64 138 92 C 132 72 118 62 100 62 C 82 62 68 72 62 92 Z" fill={hair.base} opacity="0.85" />
        );
      default:
        return (
          <g>
            <path d="M 58 104 C 52 62 78 44 104 46 C 132 48 146 68 141 104 C 140 96 136 92 132 96 C 130 82 120 70 100 66 C 82 64 70 78 66 98 C 64 104 60 108 58 104 Z" fill={hair.base} />
            <path d="M 74 70 C 86 54 112 48 132 64 C 114 58 92 62 78 76 Z" fill={hair.light} opacity="0.4" />
            <path d="M 60 104 C 62 116 66 124 70 128 C 66 120 66 110 68 100 Z" fill={hair.base} />
            <path d="M 142 104 C 140 116 136 124 132 128 C 136 120 136 110 134 100 Z" fill={hair.base} />
          </g>
        );
    }
  }
  switch (style % 6) {
    case 0:
      return (
        <g>
          <path d="M 60 98 C 58 60 80 46 104 46 C 128 46 144 62 140 98 C 134 78 124 68 108 64 C 96 72 80 78 70 96 C 67 102 63 104 60 98 Z" fill={hair.base} />
          <path d="M 74 72 C 86 56 110 50 128 62 C 112 58 92 64 80 78 Z" fill={hair.light} opacity="0.4" />
          <path d="M 108 62 C 112 56 120 54 128 58" stroke={hair.light} strokeWidth="1.5" fill="none" opacity="0.5" />
        </g>
      );
    case 1:
      return (
        <g>
          <path d="M 60 98 C 56 62 78 46 102 46 C 128 46 144 62 140 98 C 132 76 122 68 106 64 C 92 72 78 78 70 98 C 67 104 63 104 60 98 Z" fill={hair.base} />
          <path d="M 76 70 C 88 56 110 50 128 62 C 110 58 92 64 80 78 Z" fill={hair.light} opacity="0.4" />
          <path d="M 144 98 L 147 116 L 143 116 L 139 100 Z" fill={hair.base} />
        </g>
      );
    case 2:
      return (
        <g>
          <path d="M 60 98 C 56 62 78 46 102 46 C 128 46 144 62 140 98 C 134 78 122 68 106 64 C 92 72 78 78 70 98 Z" fill={hair.base} />
          <path d="M 78 70 C 90 56 112 50 128 62 C 110 58 92 64 82 78 Z" fill={hair.light} opacity="0.4" />
        </g>
      );
    case 3:
      return (
        <g>
          <path d="M 60 98 C 56 62 78 46 102 46 C 128 46 144 62 140 98 C 132 78 118 68 102 64 C 86 72 74 80 66 98 Z" fill={hair.base} />
          <path d="M 78 70 C 90 56 112 50 128 62 C 110 58 92 64 82 78 Z" fill={hair.light} opacity="0.42" />
        </g>
      );
    case 4:
      return (
        <g>
          <circle cx="70" cy="80" r="16" fill={hair.base} />
          <circle cx="90" cy="58" r="18" fill={hair.base} />
          <circle cx="114" cy="56" r="18" fill={hair.base} />
          <circle cx="136" cy="74" r="16" fill={hair.base} />
          <circle cx="148" cy="100" r="13" fill={hair.base} />
          <circle cx="52" cy="102" r="13" fill={hair.base} />
          <circle cx="84" cy="64" r="7" fill={hair.light} opacity="0.35" />
          <circle cx="116" cy="60" r="6" fill={hair.light} opacity="0.3" />
        </g>
      );
    default:
      return (
        <g>
          <path d="M 62 92 C 58 60 80 46 106 46 C 128 46 144 60 140 88 C 126 66 108 62 92 68 C 80 74 70 88 66 100 Z" fill={hair.base} />
          <path d="M 80 66 C 94 54 114 52 130 64 C 112 58 94 62 84 72 Z" fill={hair.light} opacity="0.4" />
        </g>
      );
  }
}

function Eyes({ config, skin, iris, gender }: { config: PortraitConfig; skin: (typeof SKINS)[number]; iris: (typeof IRIS_COLORS)[number]; gender: 'male' | 'female' }) {
  const shape = config.eyeShape % 4;
  const rx = shape === 2 ? 9 : shape === 3 ? 10 : 9;
  const ry = shape === 1 ? 6 : shape === 2 ? 5 : shape === 3 ? 9 : 8;
  const ir = shape === 2 ? 4 : shape === 3 ? 5.5 : 5;
  const browStroke = gender === 'male' ? 4.4 : 3;
  const browColor = HAIR_COLORS[config.hairColor % 7].base;
  return (
    <g>
      {/* Orbites ombrées */}
      <ellipse cx="83" cy="103" rx="12" ry="10" fill="#000" opacity="0.09" />
      <ellipse cx="117" cy="103" rx="12" ry="10" fill="#000" opacity="0.09" />
      {[83, 117].map((cx) => (
        <g key={cx}>
          <ellipse cx={cx} cy="105" rx={rx} ry={ry} fill="#fff" stroke={skin.shadow} strokeWidth="0.8" />
          <circle cx={cx} cy="105" r={ir} fill={iris.base} />
          <circle cx={cx} cy="105" r={ir} fill="none" stroke={iris.light} strokeWidth="1" opacity="0.7" />
          <circle cx={cx} cy="105" r={Math.max(1.8, ir * 0.48)} fill="#0b0b0b" />
          <circle cx={cx - ir * 0.35} cy={105 - ir * 0.35} r={Math.max(1, ir * 0.25)} fill="#fff" opacity="0.95" />
          {/* Paupière supérieure */}
          <path d={`M ${cx - rx} 105 Q ${cx} ${105 - ry - 3.5} ${cx + rx} 105`} fill="none" stroke="#2b1a12" strokeWidth="1.8" strokeLinecap="round" opacity="0.8" />
          {gender === 'female' && (
            <>
              <path d={`M ${cx + (cx < 100 ? rx : -rx)} 103 l ${cx < 100 ? 4 : -4} -3`} stroke="#1f130d" strokeWidth="1.5" strokeLinecap="round" />
              <path d={`M ${cx + (cx < 100 ? rx : -rx)} 105 l ${cx < 100 ? 4 : -4} 0.5`} stroke="#1f130d" strokeWidth="1.5" strokeLinecap="round" />
            </>
          )}
        </g>
      ))}
      {/* Sourcils */}
      <path d={`M 72 92 Q 83 ${gender === 'male' ? 85 : 87} 94 91`} fill="none" stroke={browColor} strokeWidth={browStroke} strokeLinecap="round" />
      <path d={`M 106 91 Q 117 ${gender === 'male' ? 85 : 87} 128 92`} fill="none" stroke={browColor} strokeWidth={browStroke} strokeLinecap="round" />
    </g>
  );
}

function Nose({ style, skin }: { style: number; skin: (typeof SKINS)[number] }) {
  const s = style % 4;
  if (s === 0) {
    return (
      <g stroke={skin.shadow} strokeWidth="2" fill="none" strokeLinecap="round">
        <path d="M 100 108 C 100 116 100 122 100 128 C 100 132 96 132 93 130" />
        <path d="M 100 130 C 103 132 106 131 107 129" />
        <ellipse cx="96" cy="131" rx="2.4" ry="1.6" fill={skin.shadow} stroke="none" opacity="0.75" />
      </g>
    );
  }
  if (s === 1) {
    return (
      <g stroke={skin.shadow} strokeWidth="2.1" fill="none" strokeLinecap="round">
        <path d="M 100 104 C 103 113 108 120 111 127 C 109 132 103 133 97 131 C 94 130 92 128 91 126" />
        <ellipse cx="97" cy="131" rx="2.6" ry="1.7" fill={skin.shadow} stroke="none" opacity="0.7" />
      </g>
    );
  }
  if (s === 2) {
    return (
      <g stroke={skin.shadow} strokeWidth="2" fill="none" strokeLinecap="round">
        <path d="M 100 112 C 100 118 100 122 100 126" opacity="0.6" />
        <path d="M 96 127 C 92 129 92 134 100 135 C 108 134 108 129 104 127" />
        <ellipse cx="96" cy="132" rx="2.3" ry="1.6" fill={skin.shadow} stroke="none" opacity="0.6" />
      </g>
    );
  }
  return (
    <g stroke={skin.shadow} strokeWidth="1.9" fill="none" strokeLinecap="round">
      <path d="M 100 102 C 100 113 100 123 100 132 C 98 134 95 134 93 132" />
      <path d="M 100 132 C 102 134 105 134 107 132" />
    </g>
  );
}

function Mouth({ style, skin }: { style: number; skin: (typeof SKINS)[number] }) {
  const lip = '#b5525a';
  const dark = '#7f2730';
  const s = style % 5;
  if (s === 0) {
    return (
      <g>
        <path d="M 86 141 Q 100 151 114 141" fill="none" stroke={lip} strokeWidth="3.2" strokeLinecap="round" />
        <path d="M 90 143 Q 100 150 110 143" fill="none" stroke={dark} strokeWidth="0.9" opacity="0.5" />
      </g>
    );
  }
  if (s === 1) {
    return (
      <g>
        <path d="M 88 143 L 112 143" fill="none" stroke={lip} strokeWidth="3.2" strokeLinecap="round" />
        <path d="M 94 146 Q 100 147 106 146" fill="none" stroke={skin.shadow} strokeWidth="1.2" opacity="0.7" />
      </g>
    );
  }
  if (s === 2) {
    return <path d="M 90 145 Q 102 149 116 139" fill="none" stroke={lip} strokeWidth="3.2" strokeLinecap="round" />;
  }
  if (s === 3) {
    return (
      <g>
        <path d="M 84 139 Q 100 145 116 139 Q 112 155 100 156 Q 88 155 84 139 Z" fill={dark} />
        <path d="M 87 140 Q 100 144 113 140 Q 111 146 100 147 Q 89 146 87 140 Z" fill="#fff" />
        <path d="M 92 152 Q 100 155 108 152" fill="none" stroke="#e87a84" strokeWidth="2" opacity="0.6" />
      </g>
    );
  }
  return <path d="M 92 144 Q 100 146.5 108 144" fill="none" stroke={lip} strokeWidth="3" strokeLinecap="round" />;
}

function FacialHair({ style, hair, skin }: { style: number; hair: { base: string; light: string }; skin: (typeof SKINS)[number] }) {
  const s = style % 6;
  if (s === 0) return null;
  if (s === 1) {
    return (
      <g fill={hair.base}>
        <path d="M 100 137 C 92 132 84 134 77 128 C 76 136 84 142 94 140 C 96 139 98 139 100 137 Z" />
        <path d="M 100 137 C 108 132 116 134 123 128 C 124 136 116 142 106 140 C 104 139 102 139 100 137 Z" />
        <path d="M 77 128 C 72 124 69 127 71 132 C 73 130 75 129 77 128 Z" fill={hair.base} />
        <path d="M 123 128 C 128 124 131 127 129 132 C 127 130 125 129 123 128 Z" fill={hair.base} />
      </g>
    );
  }
  if (s === 2) {
    return (
      <g fill={hair.base}>
        <path d="M 88 156 C 90 166 94 170 100 174 C 106 170 110 166 112 156 C 108 160 104 162 100 162 C 96 162 92 160 88 156 Z" />
        <path d="M 90 163 Q 100 168 110 163" stroke={hair.light} strokeWidth="1.2" fill="none" opacity="0.4" />
        <path d="M 86 137 Q 100 133 114 137 Q 100 138 86 137 Z" />
      </g>
    );
  }
  if (s === 3) {
    return (
      <g fill={hair.base}>
        <path d="M 62 116 C 64 140 78 160 100 172 C 122 160 136 140 138 116 C 132 134 122 142 114 144 C 108 152 104 154 100 156 C 96 154 92 152 86 144 C 78 142 68 134 62 116 Z" opacity="0.95" />
        <path d="M 84 137 Q 100 130 116 137 Q 110 142 100 142 Q 90 142 84 137 Z" />
      </g>
    );
  }
  if (s === 4) {
    return <path d="M 83 137 Q 100 132 117 137 Q 100 139 83 137 Z" fill={hair.base} />;
  }
  // Collier (chinstrap)
  return (
    <g fill={hair.base}>
      <path d="M 63 112 C 65 142 80 160 100 170 C 120 160 135 142 137 112 C 132 128 126 140 117 147 C 111 152 105 155 100 156 C 95 155 89 152 83 147 C 74 140 68 128 63 112 Z" />
      <path d="M 88 138 Q 100 135 112 138 Q 100 139 88 138 Z" />
    </g>
  );
}

function Glasses({ style }: { style: number }) {
  const s = style % 5;
  if (s === 0) return null;
  if (s === 1) {
    return (
      <g fill="rgba(255,255,255,0.08)" stroke="#d4af37" strokeWidth="2.2">
        <circle cx="83" cy="105" r="13" />
        <circle cx="117" cy="105" r="13" />
        <path d="M 96 104 Q 100 101 104 104" fill="none" />
        <path d="M 70 103 L 62 99" fill="none" />
        <path d="M 130 103 L 138 99" fill="none" />
        <path d="M 77 97 Q 80 95 84 95" fill="none" stroke="#fff" strokeWidth="1.2" opacity="0.7" />
      </g>
    );
  }
  if (s === 2) {
    return (
      <g fill="rgba(20,12,6,0.12)" stroke="#2a1a10" strokeWidth="5">
        <rect x="69" y="95" width="29" height="20" rx="4" />
        <rect x="102" y="95" width="29" height="20" rx="4" />
        <path d="M 98 102 Q 100 100 102 102" fill="none" strokeWidth="3.5" />
        <path d="M 69 100 L 61 97" fill="none" strokeWidth="3.5" />
        <path d="M 131 100 L 139 97" fill="none" strokeWidth="3.5" />
      </g>
    );
  }
  if (s === 3) {
    return (
      <g fill="rgba(255,255,255,0.07)" stroke="#1f2937" strokeWidth="2.6">
        <circle cx="83" cy="105" r="14.5" />
        <circle cx="117" cy="105" r="14.5" />
        <path d="M 97 104 Q 100 101 103 104" fill="none" />
        <path d="M 68.5 103 L 61 100" fill="none" />
        <path d="M 131.5 103 L 139 100" fill="none" />
      </g>
    );
  }
  // Monocle doré avec chaînette
  return (
    <g fill="rgba(255,255,255,0.08)" stroke="#eab308" strokeWidth="3">
      <circle cx="117" cy="105" r="14.5" />
      <path d="M 123 118 C 136 132 138 148 128 162 C 122 170 114 176 104 180" fill="none" strokeWidth="1.6" strokeDasharray="1 0" />
      <circle cx="104" cy="180" r="2.4" fill="#eab308" stroke="none" />
      <circle cx="128" cy="162" r="1.8" fill="#eab308" stroke="none" />
      <path d="M 110 97 Q 114 94 119 94" fill="none" stroke="#fff" strokeWidth="1.2" opacity="0.7" />
    </g>
  );
}

function Suit({ config, companyColor }: { config: PortraitConfig; companyColor: string }) {
  const suit = SUITS[config.suit % 4];
  const tie = TIES[config.tie % 6];
  const style = config.suit % 4;
  return (
    <g>
      {/* Épaules et veston */}
      <path d="M 16 240 C 20 200 52 180 86 172 L 100 196 L 114 172 C 148 180 180 200 184 240 Z" fill={suit.jacket} />
      <path d="M 16 240 C 20 200 52 180 86 172 L 84 186 C 58 194 38 212 34 240 Z" fill="#fff" opacity="0.05" />
      {/* Plastron / chemise */}
      {style === 2 ? (
        <path d="M 76 168 C 84 176 116 176 124 168 L 118 240 L 82 240 Z" fill={suit.shirt} />
      ) : (
        <path d="M 84 170 L 100 198 L 116 170 L 112 240 L 88 240 Z" fill={suit.shirt} />
      )}
      {/* Col */}
      {style === 2 ? (
        <path d="M 76 164 C 84 172 116 172 124 164 L 128 178 C 116 184 84 184 72 178 Z" fill={suit.shirt} />
      ) : (
        <>
          <path d="M 84 168 L 100 196 L 88 186 Z" fill="#e2e8f0" />
          <path d="M 116 168 L 100 196 L 112 186 Z" fill="#e2e8f0" />
        </>
      )}
      {/* Cravate ou foulard */}
      {style === 2 ? (
        <path d="M 100 198 L 112 240 L 100 246 L 88 240 Z" fill={companyColor} opacity="0.9" />
      ) : style === 3 ? (
        <path d="M 90 182 L 100 197 L 110 182 L 114 240 L 100 246 L 86 240 Z" fill={companyColor} opacity="0.92" />
      ) : (
        <>
          <path d="M 94 184 L 106 184 L 102 196 L 98 196 Z" fill={tie.dark} />
          <path d="M 98 196 L 102 196 L 107 238 L 100 246 L 93 238 Z" fill={tie.base} />
          <path d="M 99 200 L 103 222 M 97 214 L 102 234" stroke={tie.dark} strokeWidth="3" opacity="0.45" />
        </>
      )}
      {/* Revers du veston */}
      <path d="M 86 172 L 72 190 L 82 198 L 70 210 L 86 240 L 88 196 Z" fill={suit.lapel} />
      <path d="M 114 172 L 128 190 L 118 198 L 130 210 L 114 240 L 112 196 Z" fill={suit.lapel} />
      {style === 1 && (
        <>
          <path d="M 84 200 L 100 198 L 116 200 L 118 240 L 100 246 L 82 240 Z" fill="none" stroke={suit.vest} strokeWidth="2" />
          <circle cx="100" cy="212" r="2.2" fill={suit.lapel} />
          <circle cx="100" cy="224" r="2.2" fill={suit.lapel} />
        </>
      )}
      {/* Pochette aux couleurs de l'entreprise */}
      <path d="M 136 212 L 152 208 L 151 218 L 137 220 Z" fill={companyColor} />
      <path d="M 138 214 L 150 211" stroke="#fff" strokeWidth="1.2" opacity="0.35" />
    </g>
  );
}

export interface PortraitProps {
  config: PortraitConfig;
  gender: 'male' | 'female';
  companyColor: string;
  size?: number;
  frame?: boolean;
  className?: string;
}

export function Portrait({ config, gender, companyColor, size = 220, frame = true, className }: PortraitProps) {
  const rawId = useId();
  const uid = rawId.replace(/[^a-zA-Z0-9]/g, '');
  const skin = SKINS[config.skin % 5];
  const hair = HAIR_COLORS[config.hairColor % 7];
  const iris = IRIS_COLORS[config.irisColor % 5];
  const face = FACE_PATHS[config.jaw % 4];
  const hairStyle = config.hairStyle % 6;

  return (
    <svg
      viewBox="0 0 200 240"
      width={size}
      height={(size * 240) / 200}
      className={className}
      style={{ display: 'block', borderRadius: 14 }}
      role="img"
      aria-label="Portrait du PDG"
    >
      <defs>
        <radialGradient id={`bg${uid}`} cx="50%" cy="35%" r="80%">
          <stop offset="0%" stopColor={companyColor} stopOpacity="0.42" />
          <stop offset="55%" stopColor={companyColor} stopOpacity="0.14" />
          <stop offset="100%" stopColor="#04161f" stopOpacity="0.92" />
        </radialGradient>
        <linearGradient id={`skin${uid}`} x1="0.2" y1="0" x2="0.9" y2="1">
          <stop offset="0%" stopColor={skin.light} />
          <stop offset="55%" stopColor={skin.base} />
          <stop offset="100%" stopColor={skin.shadow} />
        </linearGradient>
        <linearGradient id={`neck${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={skin.shadow} />
          <stop offset="100%" stopColor={skin.base} stopOpacity="0.75" />
        </linearGradient>
        <clipPath id={`faceClip${uid}`}>
          <path d={face} />
        </clipPath>
        <radialGradient id={`glow${uid}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={companyColor} stopOpacity="0.5" />
          <stop offset="100%" stopColor={companyColor} stopOpacity="0" />
        </radialGradient>
      </defs>

      {frame && (
        <>
          <rect x="0" y="0" width="200" height="240" rx="14" fill={`url(#bg${uid})`} />
          <rect x="1" y="1" width="198" height="238" rx="13" fill="none" stroke={companyColor} strokeOpacity="0.55" strokeWidth="2" />
          <ellipse cx="100" cy="96" rx="86" ry="86" fill={`url(#glow${uid})`} opacity="0.45" />
        </>
      )}

      <Suit config={config} companyColor={companyColor} />

      {/* Cou */}
      <path d="M 84 148 L 116 148 L 118 180 C 110 188 90 188 82 180 Z" fill={`url(#neck${uid})`} />
      <ellipse cx="100" cy="161" rx="16" ry="6" fill={skin.shadow} opacity="0.6" />

      <HairBack gender={gender} style={hairStyle} hair={hair} />

      {/* Oreilles */}
      <ellipse cx="61" cy="110" rx="8" ry="12" fill={skin.base} stroke={skin.shadow} strokeWidth="1.4" />
      <ellipse cx="139" cy="110" rx="8" ry="12" fill={skin.base} stroke={skin.shadow} strokeWidth="1.4" />
      <path d="M 59 107 Q 56 111 60 116" fill="none" stroke={skin.shadow} strokeWidth="1.4" />
      <path d="M 141 107 Q 144 111 140 116" fill="none" stroke={skin.shadow} strokeWidth="1.4" />

      {/* Visage */}
      <path d={face} fill={`url(#skin${uid})`} />

      {/* Ombrations du visage */}
      <g clipPath={`url(#faceClip${uid})`}>
        <ellipse cx="100" cy="150" rx="42" ry="18" fill={skin.shadow} opacity="0.22" />
        <ellipse cx="70" cy="122" rx="9" ry="13" fill="#fff" opacity="0.1" />
        <ellipse cx="130" cy="122" rx="9" ry="13" fill="#fff" opacity="0.1" />
        <path d="M 62 92 C 70 80 84 72 100 70 C 84 78 72 88 66 102 Z" fill="#fff" opacity="0.12" />
      </g>

      <FacialHair style={config.facialHair} hair={hair} skin={skin} />

      <Eyes config={config} skin={skin} iris={iris} gender={gender} />
      <Nose style={config.nose} skin={skin} />
      <Mouth style={config.mouth} skin={skin} />
      {(config.facialHair % 6 === 1 || config.facialHair % 6 === 3 || config.facialHair % 6 === 4) && (
        <g fill={hair.base}>
          {config.facialHair % 6 === 4 ? (
            <path d="M 83 137 Q 100 132 117 137 Q 100 139 83 137 Z" />
          ) : (
            <>
              <path d="M 84 137 Q 100 130 116 137 Q 110 142 100 141 Q 90 142 84 137 Z" />
              {config.facialHair % 6 === 1 && (
                <>
                  <path d="M 84 137 C 76 134 72 128 68 124 C 70 132 76 138 84 139 Z" />
                  <path d="M 116 137 C 124 134 128 128 132 124 C 130 132 124 138 116 139 Z" />
                </>
              )}
            </>
          )}
        </g>
      )}

      <HairFront gender={gender} style={hairStyle} hair={hair} />
      <Glasses style={config.glasses} />
    </svg>
  );
}

export function LiveryPreview({ color, kind = 'bus', width = 240 }: { color: string; kind?: 'bus' | 'train'; width?: number }) {
  const isTrain = kind === 'train';
  return (
    <svg viewBox="0 0 300 130" width={width} height={(width * 130) / 300} style={{ display: 'block' }}>
      <defs>
        <linearGradient id="vehBody" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
          <stop offset="55%" stopColor={color} />
          <stop offset="100%" stopColor="#000" stopOpacity="0.45" />
        </linearGradient>
      </defs>
      <ellipse cx="150" cy="114" rx="128" ry="9" fill="#000" opacity="0.35" />
      {isTrain ? (
        <g>
          <path d="M 30 84 L 46 44 Q 52 34 68 34 L 218 34 Q 240 34 262 62 L 272 84 Z" fill="url(#vehBody)" stroke="#0b3b4a" strokeWidth="2" />
          <path d="M 30 84 L 272 84 L 272 96 L 30 96 Z" fill="#1e293b" />
          <rect x="58" y="44" width="42" height="22" rx="5" fill="#bae6fd" stroke="#0c4a6e" strokeWidth="2" />
          <rect x="110" y="44" width="42" height="22" rx="5" fill="#bae6fd" stroke="#0c4a6e" strokeWidth="2" />
          <path d="M 170 44 L 212 44 L 232 66 L 170 66 Z" fill="#bae6fd" stroke="#0c4a6e" strokeWidth="2" />
          <line x1="30" y1="76" x2="272" y2="76" stroke="#fff" strokeWidth="4" opacity="0.75" />
          <circle cx="76" cy="98" r="11" fill="#111" stroke="#9ca3af" strokeWidth="3" />
          <circle cx="222" cy="98" r="11" fill="#111" stroke="#9ca3af" strokeWidth="3" />
          <path d="M 238 74 L 258 74" stroke="#fde047" strokeWidth="5" strokeLinecap="round" />
        </g>
      ) : (
        <g>
          <rect x="38" y="30" width="224" height="66" rx="14" fill="url(#vehBody)" stroke="#0b3b4a" strokeWidth="2" />
          <rect x="50" y="40" width="52" height="26" rx="5" fill="#bae6fd" stroke="#0c4a6e" strokeWidth="2" />
          <rect x="110" y="40" width="52" height="26" rx="5" fill="#bae6fd" stroke="#0c4a6e" strokeWidth="2" />
          <rect x="170" y="40" width="52" height="26" rx="5" fill="#bae6fd" stroke="#0c4a6e" strokeWidth="2" />
          <rect x="232" y="40" width="26" height="26" rx="5" fill="#bae6fd" stroke="#0c4a6e" strokeWidth="2" />
          <line x1="38" y1="76" x2="262" y2="76" stroke="#fff" strokeWidth="5" opacity="0.75" />
          <circle cx="82" cy="98" r="13" fill="#111" stroke="#9ca3af" strokeWidth="3" />
          <circle cx="218" cy="98" r="13" fill="#111" stroke="#9ca3af" strokeWidth="3" />
          <rect x="226" y="72" width="28" height="7" rx="3" fill="#fde047" />
        </g>
      )}
    </svg>
  );
}
