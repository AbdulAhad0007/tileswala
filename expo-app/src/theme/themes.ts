export type AppThemeMode = 'dark' | 'light' | 'system';

export const ACCENT_COLORS = {
  primary: '#8C78D9',
  onPrimary: '#151820',
  secondary: '#5DBDB2',
  onSecondary: '#151820',
  success: '#72C79A',
  warning: '#F2BD68',
  error: '#E87983',
  tileInk: '#151820',
};

export const PASTEL_TILES = [
  '#C4B5FD', // Lavender
  '#A7F3D0', // Mint
  '#BAE6FD', // Sky
  '#FED7AA', // Peach
  '#FECACA', // Coral
  '#FEF08A', // Yellow
  '#99F6E4', // Turquoise
  '#DDD6FE', // Muted Purple
];

export interface ThemePalette {
  isDark: boolean;
  surface: string;
  surfaceContainerLow: string;
  surfaceContainer: string;
  surfaceContainerHigh: string;
  surfaceContainerHighest: string;
  onSurface: string;
  onSurfaceVariant: string;
  outline: string;
  outlineVariant: string;
  gridCell: string;
  gridCellBorder: string;
}

export const DARK_PALETTE: ThemePalette = {
  isDark: true,
  surface: '#151820',
  surfaceContainerLow: '#1B1F2A',
  surfaceContainer: '#202631',
  surfaceContainerHigh: '#252C38',
  surfaceContainerHighest: '#2F3847',
  onSurface: '#F3F5FA',
  onSurfaceVariant: '#A8B0C2',
  outline: '#495368',
  outlineVariant: '#313A4B',
  gridCell: '#1D222D',
  gridCellBorder: '#2E3646',
};

export const LIGHT_PALETTE: ThemePalette = {
  isDark: false,
  surface: '#F5F3EF',
  surfaceContainerLow: '#ECE9E2',
  surfaceContainer: '#FFFFFF',
  surfaceContainerHigh: '#E5E1D8',
  surfaceContainerHighest: '#DAD5CA',
  onSurface: '#151820',
  onSurfaceVariant: '#4D5566',
  outline: '#9BA3B4',
  outlineVariant: '#D5D0C5',
  gridCell: '#EAE6DD',
  gridCellBorder: '#D5D0C5',
};

export interface BoardThemeSpec {
  id: string;
  name: string;
  subtitle: string;
  costCoins: number;
  boardBg: string;
  cellBg: string;
  cellBorder: string;
  tileColors: string[];
}

export const BOARD_THEMES: BoardThemeSpec[] = [
  {
    id: 'classic',
    name: 'Classic',
    subtitle: 'Warm minimalist pastel arcade',
    costCoins: 0,
    boardBg: '#1B1F2A',
    cellBg: '#1D222D',
    cellBorder: '#2E3646',
    tileColors: PASTEL_TILES,
  },
  {
    id: 'midnight',
    name: 'Midnight',
    subtitle: 'Deep slate & cool twilight pastels',
    costCoins: 120,
    boardBg: '#0F131C',
    cellBg: '#161B26',
    cellBorder: '#273042',
    tileColors: ['#A5B4FC', '#93C5FD', '#86EFAC', '#C4B5FD', '#67E8F9', '#FDE68A', '#FCA5A5', '#D8B4FE'],
  },
  {
    id: 'ocean',
    name: 'Ocean',
    subtitle: 'Seafoam, laguna & coral reef',
    costCoins: 150,
    boardBg: '#0F222D',
    cellBg: '#152C39',
    cellBorder: '#24475B',
    tileColors: ['#99F6E4', '#BAE6FD', '#A7F3D0', '#7DD3FC', '#FECACA', '#FED7AA', '#6EE7B7', '#A5F3FC'],
  },
  {
    id: 'candy',
    name: 'Candy',
    subtitle: 'Soft strawberry, lemon & mint',
    costCoins: 180,
    boardBg: '#281B27',
    cellBg: '#322231',
    cellBorder: '#4C344B',
    tileColors: ['#FBCFE8', '#FEF08A', '#A7F3D0', '#DDD6FE', '#FED7AA', '#FECACA', '#BAE6FD', '#FDE68A'],
  },
  {
    id: 'neon_city',
    name: 'Neon City',
    subtitle: 'High-contrast synth pastels',
    costCoins: 220,
    boardBg: '#141122',
    cellBg: '#1D1931',
    cellBorder: '#342D57',
    tileColors: ['#C084FC', '#5EEAD4', '#7DD3FC', '#F472B6', '#FBBF24', '#86EFAC', '#A78BFA', '#FB7185'],
  },
  {
    id: 'crystal',
    name: 'Crystal',
    subtitle: 'Frosted quartz & glacial tones',
    costCoins: 250,
    boardBg: '#19222C',
    cellBg: '#212C38',
    cellBorder: '#354558',
    tileColors: ['#E0F2FE', '#CCFBF1', '#EDE9FE', '#D1FAE5', '#FCE7F3', '#FEF3C7', '#E0E7FF', '#CFFAFE'],
  },
  {
    id: 'space',
    name: 'Space',
    subtitle: 'Nebula violet & starlight gold',
    costCoins: 300,
    boardBg: '#11111B',
    cellBg: '#191928',
    cellBorder: '#2D2D46',
    tileColors: ['#C4B5FD', '#FDE047', '#93C5FD', '#F9A8D4', '#6EE7B7', '#FDBA74', '#A5B4FC', '#5EEAD4'],
  },
];

export function getBoardTheme(id: string): BoardThemeSpec {
  return BOARD_THEMES.find((t) => t.id === id) ?? BOARD_THEMES[0];
}
