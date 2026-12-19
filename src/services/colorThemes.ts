export type ColorSchemeId =
  | 'indigo'
  | 'emerald'
  | 'ocean'
  | 'amber'
  | 'rose'
  | 'slate'
  | 'cyber'
  | 'sand'
  | 'nord'
  | 'obsidian';

export interface ColorSchemeOption {
  id: ColorSchemeId;
  name: string;
  tagline: string;
  primarySwatch: string;
  secondarySwatch: string;
  bgLightSwatch: string;
  bgDarkSwatch: string;
  glowRgba: string;
  accentTextLight: string;
  accentTextDark: string;
}

export const COLOR_SCHEME_STORAGE_KEY = 'policypilot_color_scheme';

export const COLOR_SCHEMES: ColorSchemeOption[] = [
  {
    id: 'indigo',
    name: 'Indigo Aurora',
    tagline: 'Electric indigo on midnight navy',
    primarySwatch: '#4f46e5',
    secondarySwatch: '#7c3aed',
    bgLightSwatch: '#E4E8F0',
    bgDarkSwatch: '#060913',
    glowRgba: 'rgba(99, 102, 241, 0.28)',
    accentTextLight: '#4338ca',
    accentTextDark: '#818cf8',
  },
  {
    id: 'emerald',
    name: 'Forest Emerald',
    tagline: 'Compliance green on deep pine',
    primarySwatch: '#059669',
    secondarySwatch: '#0d9488',
    bgLightSwatch: '#DCE9E3',
    bgDarkSwatch: '#041612',
    glowRgba: 'rgba(16, 185, 129, 0.28)',
    accentTextLight: '#047857',
    accentTextDark: '#34d399',
  },
  {
    id: 'ocean',
    name: 'Ocean Abyss',
    tagline: 'Cobalt sky on sapphire depths',
    primarySwatch: '#0284c7',
    secondarySwatch: '#2563eb',
    bgLightSwatch: '#DCE8F0',
    bgDarkSwatch: '#041222',
    glowRgba: 'rgba(14, 165, 233, 0.30)',
    accentTextLight: '#0369a1',
    accentTextDark: '#38bdf8',
  },
  {
    id: 'amber',
    name: 'Sunset Warmth',
    tagline: 'Amber coral on warm espresso',
    primarySwatch: '#d97706',
    secondarySwatch: '#ea580c',
    bgLightSwatch: '#ECE3D3',
    bgDarkSwatch: '#180F06',
    glowRgba: 'rgba(245, 158, 11, 0.28)',
    accentTextLight: '#b45309',
    accentTextDark: '#fbbf24',
  },
  {
    id: 'rose',
    name: 'Crimson Velvet',
    tagline: 'Berry magenta on deep plum',
    primarySwatch: '#e11d48',
    secondarySwatch: '#c026d3',
    bgLightSwatch: '#ECE0E5',
    bgDarkSwatch: '#180711',
    glowRgba: 'rgba(244, 63, 94, 0.28)',
    accentTextLight: '#be123c',
    accentTextDark: '#fb7185',
  },
  {
    id: 'slate',
    name: 'Royal Steel',
    tagline: 'Executive steel on slate graphite',
    primarySwatch: '#334155',
    secondarySwatch: '#0284c7',
    bgLightSwatch: '#DDE3EB',
    bgDarkSwatch: '#0B111B',
    glowRgba: 'rgba(100, 116, 139, 0.30)',
    accentTextLight: '#334155',
    accentTextDark: '#94a3b8',
  },
  {
    id: 'cyber',
    name: 'Neon Synth',
    tagline: 'Purple & cyan on electric violet',
    primarySwatch: '#9333ea',
    secondarySwatch: '#06b6d4',
    bgLightSwatch: '#E4DFF0',
    bgDarkSwatch: '#0D0620',
    glowRgba: 'rgba(147, 51, 234, 0.32)',
    accentTextLight: '#7e22ce',
    accentTextDark: '#c084fc',
  },
  {
    id: 'sand',
    name: 'Warm Parchment',
    tagline: 'Bronze & teal on soft paper',
    primarySwatch: '#b45309',
    secondarySwatch: '#0f766e',
    bgLightSwatch: '#E8E0CF',
    bgDarkSwatch: '#14120D',
    glowRgba: 'rgba(180, 83, 9, 0.26)',
    accentTextLight: '#92400e',
    accentTextDark: '#fcd34d',
  },
  {
    id: 'nord',
    name: 'Arctic Frost',
    tagline: 'Frost cyan on nordic twilight',
    primarySwatch: '#0e7490',
    secondarySwatch: '#4f46e5',
    bgLightSwatch: '#DAE5EC',
    bgDarkSwatch: '#0E1621',
    glowRgba: 'rgba(14, 116, 144, 0.30)',
    accentTextLight: '#155e75',
    accentTextDark: '#67e8f9',
  },
  {
    id: 'obsidian',
    name: 'Midnight Gold',
    tagline: 'Classic gold on pure obsidian',
    primarySwatch: '#ca8a04',
    secondarySwatch: '#d97706',
    bgLightSwatch: '#E7E4DA',
    bgDarkSwatch: '#09090B',
    glowRgba: 'rgba(202, 138, 4, 0.28)',
    accentTextLight: '#a16207',
    accentTextDark: '#facc15',
  },
];

export function loadSavedColorScheme(): ColorSchemeId {
  try {
    const saved = localStorage.getItem(COLOR_SCHEME_STORAGE_KEY);
    if (COLOR_SCHEMES.some((s) => s.id === saved)) {
      return saved as ColorSchemeId;
    }
  } catch {
    // ignore storage errors
  }
  return 'indigo';
}

export function applyColorScheme(scheme: ColorSchemeId): void {
  document.documentElement.setAttribute('data-color-scheme', scheme);
  try {
    localStorage.setItem(COLOR_SCHEME_STORAGE_KEY, scheme);
  } catch {
    // ignore storage errors
  }
}

export function getColorSchemeMeta(scheme: ColorSchemeId): ColorSchemeOption {
  return COLOR_SCHEMES.find((s) => s.id === scheme) ?? COLOR_SCHEMES[0];
}
