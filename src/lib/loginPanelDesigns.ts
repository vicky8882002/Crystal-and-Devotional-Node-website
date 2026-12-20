import {
  DEFAULT_IMAGE_MOTION,
  sanitizeImageMotion,
  type ImageMotionConfig,
} from './imageMotion.ts';

export type LoginPortalKey = 'admin' | 'customer' | 'vendor';
export type LoginMediaType = 'none' | 'image' | 'video' | 'gif' | 'image360';

export type LoginLayoutFamily =
  | 'split-left'
  | 'split-right'
  | 'full-bleed-center'
  | 'corner-docked'
  | 'minimal-luxury'
  | 'banner-top'
  | 'offer-dual'
  | 'dark-vault'
  | 'frosted-glass'
  | 'editorial-frame';

export interface LoginPanelColors {
  pageBg: string;
  cardBg: string;
  cardBorder: string;
  panelBg: string;
  headingColor: string;
  textColor: string;
  mutedColor: string;
  accentColor: string;
  accentTextColor: string;
  inputBg: string;
  inputBorder: string;
  inputText: string;
  offerBg: string;
  offerText: string;
  offerAccent: string;
  buttonHoverBg: string;
}

export interface LoginPanelPortalConfig {
  enabled: boolean;
  presetId: number; // 1..100
  mediaType: LoginMediaType;
  mediaUrl: string;
  mediaPosterUrl?: string;
  mediaOverlayOpacity: number; // 0..90
  mediaMotion: ImageMotionConfig;
  logoUrl?: string;
  showBrandName: boolean;
  badgeText: string;
  heading: string;
  subheading: string;
  buttonText: string;
  footerText: string;
  trustPoints: string[];
  offerEnabled: boolean;
  offerKicker: string;
  offerTitle: string;
  offerDescription: string;
  offerCode: string;
  offerBannerText: string;
  offerBannerUrl: string;
  offerCtaText: string;
  offerCtaUrl: string;
  colors: LoginPanelColors;
}

export interface LoginPanelsConfig {
  admin: LoginPanelPortalConfig;
  customer: LoginPanelPortalConfig;
  vendor: LoginPanelPortalConfig;
}

export interface LoginLayoutPreset {
  id: number; // 1..100
  name: string;
  family: LoginLayoutFamily;
  familyLabel: string;
  splitRatio: '50/50' | '45/55' | '55/45' | '40/60' | '60/40' | 'none';
  cardRadius: number;
  cardShadow: 'none' | 'soft' | 'deep' | 'glow';
  mediaPosition: 'left' | 'right' | 'top' | 'background' | 'bottom';
  cardAlign: 'center' | 'left' | 'right';
  surfaceStyle: 'solid' | 'glass' | 'bordered' | 'double-frame' | 'editorial';
  recommendedColors: Pick<
    LoginPanelColors,
    'pageBg' | 'cardBg' | 'cardBorder' | 'panelBg' | 'headingColor' | 'textColor' | 'mutedColor' | 'accentColor' | 'accentTextColor' | 'offerBg' | 'offerText' | 'offerAccent'
  >;
  accentTag: string;
}

const FAMILY_CONFIGS: Array<{
  family: LoginLayoutFamily;
  familyLabel: string;
  names: string[];
  mediaPosition: LoginLayoutPreset['mediaPosition'];
  cardAlign: LoginLayoutPreset['cardAlign'];
  surfaceStyle: LoginLayoutPreset['surfaceStyle'];
  splitRatios: LoginLayoutPreset['splitRatio'][];
  radii: number[];
  shadows: LoginLayoutPreset['cardShadow'][];
  palettes: LoginLayoutPreset['recommendedColors'][];
}> = [
  {
    family: 'split-left',
    familyLabel: 'Split Media Left',
    names: [
      'Sanctum Ivory Split',
      'Obsidian Left Showcase',
      'Temple Gold Split',
      'Mineral Slate Split',
      'Sandalwood Warm Split',
      'Emerald Atelier Split',
      'Royal Indigo Split',
      'Rose Quartz Split',
      'Bronze Arch Split',
      'Nordic Linen Split',
    ],
    mediaPosition: 'left',
    cardAlign: 'center',
    surfaceStyle: 'solid',
    splitRatios: ['50/50', '55/45', '45/55', '60/40', '40/60', '50/50', '55/45', '45/55', '50/50', '45/55'],
    radii: [16, 12, 20, 8, 24, 14, 18, 22, 10, 16],
    shadows: ['soft', 'deep', 'soft', 'none', 'soft', 'deep', 'soft', 'soft', 'deep', 'soft'],
    palettes: [
      {pageBg: '#F6F3EE', cardBg: '#FFFFFF', cardBorder: '#E4DDD2', panelBg: '#1E1B18', headingColor: '#1E1B18', textColor: '#3B352E', mutedColor: '#6E6458', accentColor: '#7A241D', accentTextColor: '#FFFFFF', offerBg: '#2C221E', offerText: '#FAF7F2', offerAccent: '#E2B86B'},
      {pageBg: '#111214', cardBg: '#1A1C20', cardBorder: '#2C3036', panelBg: '#0B0C0E', headingColor: '#F5F7FA', textColor: '#D6DBE2', mutedColor: '#9AA3AF', accentColor: '#D4A853', accentTextColor: '#111214', offerBg: '#242019', offerText: '#F8F2E4', offerAccent: '#E5BF73'},
      {pageBg: '#F9F7F3', cardBg: '#FFFFFF', cardBorder: '#E5DFD3', panelBg: '#2B2118', headingColor: '#1F1812', textColor: '#3E332A', mutedColor: '#756657', accentColor: '#9A6F26', accentTextColor: '#FFFFFF', offerBg: '#3D2E1E', offerText: '#FCF7ED', offerAccent: '#F0CA7A'},
      {pageBg: '#EEF1F4', cardBg: '#FFFFFF', cardBorder: '#D5DCE4', panelBg: '#1C2733', headingColor: '#16202A', textColor: '#334150', mutedColor: '#627284', accentColor: '#1E4E79', accentTextColor: '#FFFFFF', offerBg: '#142638', offerText: '#F0F5FA', offerAccent: '#7CB8F0'},
      {pageBg: '#F5EFE7', cardBg: '#FFFCF8', cardBorder: '#E2D4C3', panelBg: '#46342A', headingColor: '#2A1F19', textColor: '#4A3930', mutedColor: '#7A6457', accentColor: '#8B4527', accentTextColor: '#FFFFFF', offerBg: '#3B2820', offerText: '#FBF4EC', offerAccent: '#E4A882'},
      {pageBg: '#EFF3F0', cardBg: '#FFFFFF', cardBorder: '#D3DED6', panelBg: '#132A22', headingColor: '#13261F', textColor: '#2E453C', mutedColor: '#5B756A', accentColor: '#1B5E46', accentTextColor: '#FFFFFF', offerBg: '#0E241C', offerText: '#ECF6F1', offerAccent: '#7FD1AE'},
      {pageBg: '#F1F2F7', cardBg: '#FFFFFF', cardBorder: '#D8DCE8', panelBg: '#192140', headingColor: '#171E3A', textColor: '#353E5E', mutedColor: '#626B8A', accentColor: '#2E4396', accentTextColor: '#FFFFFF', offerBg: '#151D38', offerText: '#EEF1FB', offerAccent: '#90A8FF'},
      {pageBg: '#F8F3F3', cardBg: '#FFFFFF', cardBorder: '#E8DADA', panelBg: '#3B1E26', headingColor: '#2B161C', textColor: '#4A2F36', mutedColor: '#7D5E66', accentColor: '#8E2B46', accentTextColor: '#FFFFFF', offerBg: '#311720', offerText: '#FCF2F4', offerAccent: '#F0A4B8'},
      {pageBg: '#F4F1EC', cardBg: '#FFFFFF', cardBorder: '#DED6C8', panelBg: '#27201A', headingColor: '#1E1813', textColor: '#3E352D', mutedColor: '#706358', accentColor: '#6E4C2B', accentTextColor: '#FFFFFF', offerBg: '#231C16', offerText: '#F7F1E8', offerAccent: '#D9B27E'},
      {pageBg: '#F4F5F3', cardBg: '#FFFFFF', cardBorder: '#DCDFD9', panelBg: '#232824', headingColor: '#1B201C', textColor: '#373E38', mutedColor: '#666E67', accentColor: '#3B4F3F', accentTextColor: '#FFFFFF', offerBg: '#1F2520', offerText: '#F3F6F3', offerAccent: '#A6C2AB'},
    ],
  },
  {
    family: 'split-right',
    familyLabel: 'Split Media Right',
    names: [
      'Form-First Classic Right',
      'Charcoal Right Gallery',
      'Alabaster Right Stage',
      'Steel Blue Right Split',
      'Cinnamon Right Studio',
      'Forest Right Frame',
      'Midnight Right Portal',
      'Plum Velvet Right',
      'Warm Brass Right',
      'Graphite Right Minimal',
    ],
    mediaPosition: 'right',
    cardAlign: 'center',
    surfaceStyle: 'solid',
    splitRatios: ['50/50', '45/55', '55/45', '40/60', '50/50', '45/55', '55/45', '50/50', '45/55', '60/40'],
    radii: [14, 10, 20, 8, 18, 16, 12, 22, 14, 6],
    shadows: ['soft', 'deep', 'soft', 'none', 'soft', 'soft', 'deep', 'soft', 'soft', 'none'],
    palettes: [
      {pageBg: '#F5F4F1', cardBg: '#FFFFFF', cardBorder: '#E2DFD9', panelBg: '#1F1B18', headingColor: '#1B1815', textColor: '#3C3732', mutedColor: '#6D665E', accentColor: '#7A241D', accentTextColor: '#FFFFFF', offerBg: '#281F1B', offerText: '#FAF6F0', offerAccent: '#E0BA72'},
      {pageBg: '#141517', cardBg: '#1E2024', cardBorder: '#30343B', panelBg: '#0D0E10', headingColor: '#F3F4F6', textColor: '#D1D5DB', mutedColor: '#9CA3AF', accentColor: '#C59A45', accentTextColor: '#141517', offerBg: '#262118', offerText: '#F8F3E6', offerAccent: '#E2BE6E'},
      {pageBg: '#FAF9F6', cardBg: '#FFFFFF', cardBorder: '#E7E3DC', panelBg: '#2C2A27', headingColor: '#1F1D1A', textColor: '#403C37', mutedColor: '#726C64', accentColor: '#2B2622', accentTextColor: '#FFFFFF', offerBg: '#262320', offerText: '#F9F7F3', offerAccent: '#D9BC84'},
      {pageBg: '#EFF2F6', cardBg: '#FFFFFF', cardBorder: '#D4DCE6', panelBg: '#142334', headingColor: '#13202F', textColor: '#314154', mutedColor: '#5D6E82', accentColor: '#1D4F85', accentTextColor: '#FFFFFF', offerBg: '#122234', offerText: '#EEF4FA', offerAccent: '#82B9F2'},
      {pageBg: '#F7F1EB', cardBg: '#FFFFFF', cardBorder: '#E4D7CA', panelBg: '#3E271E', headingColor: '#2A1A13', textColor: '#4B352C', mutedColor: '#7C6257', accentColor: '#96472A', accentTextColor: '#FFFFFF', offerBg: '#332018', offerText: '#FCF5EE', offerAccent: '#ECAB88'},
      {pageBg: '#F1F4F1', cardBg: '#FFFFFF', cardBorder: '#D7DFD7', panelBg: '#1A2D22', headingColor: '#14241B', textColor: '#31463A', mutedColor: '#5D7466', accentColor: '#26593C', accentTextColor: '#FFFFFF', offerBg: '#15261D', offerText: '#EFF6F1', offerAccent: '#87CFA3'},
      {pageBg: '#0F131D', cardBg: '#171D2B', cardBorder: '#293247', panelBg: '#090C14', headingColor: '#F3F6FC', textColor: '#CFD7E8', mutedColor: '#8E9BB5', accentColor: '#5B84E6', accentTextColor: '#FFFFFF', offerBg: '#1C253B', offerText: '#EEF3FF', offerAccent: '#8EB0FF'},
      {pageBg: '#F6F2F6', cardBg: '#FFFFFF', cardBorder: '#E2D8E2', panelBg: '#2F1D30', headingColor: '#261727', textColor: '#463247', mutedColor: '#745F75', accentColor: '#6D2E6F', accentTextColor: '#FFFFFF', offerBg: '#271728', offerText: '#F8F0F8', offerAccent: '#DFA3E1'},
      {pageBg: '#F6F3EC', cardBg: '#FFFFFF', cardBorder: '#E1D9C8', panelBg: '#2A2318', headingColor: '#1F1A12', textColor: '#3E3629', mutedColor: '#716654', accentColor: '#8F6A20', accentTextColor: '#FFFFFF', offerBg: '#241E14', offerText: '#FBF7EE', offerAccent: '#E7C572'},
      {pageBg: '#F3F4F5', cardBg: '#FFFFFF', cardBorder: '#D9DDE0', panelBg: '#212529', headingColor: '#191C1F', textColor: '#373C42', mutedColor: '#666D75', accentColor: '#212529', accentTextColor: '#FFFFFF', offerBg: '#1E2226', offerText: '#F5F6F7', offerAccent: '#C9CDD1'},
    ],
  },
  {
    family: 'full-bleed-center',
    familyLabel: 'Full-Bleed Backdrop',
    names: [
      'Cinema Center Stage',
      'Twilight Floating Card',
      'Ivory Halo Backdrop',
      'Amber Spotlight Center',
      'Deep Ocean Center',
      'Crimson Dusk Center',
      'Emerald Mist Center',
      'Obsidian Spotlight',
      'Sandstone Horizon',
      'Noir Theater Center',
    ],
    mediaPosition: 'background',
    cardAlign: 'center',
    surfaceStyle: 'solid',
    splitRatios: Array(10).fill('none'),
    radii: [18, 22, 14, 16, 20, 16, 20, 12, 18, 8],
    shadows: Array(10).fill('deep'),
    palettes: [
      {pageBg: '#161412', cardBg: '#FFFFFF', cardBorder: '#E5DDD2', panelBg: '#161412', headingColor: '#1C1814', textColor: '#3E362F', mutedColor: '#6E6359', accentColor: '#7A241D', accentTextColor: '#FFFFFF', offerBg: '#1E1A16', offerText: '#FAF6F0', offerAccent: '#E2BA6F'},
      {pageBg: '#0E1117', cardBg: '#181D26', cardBorder: '#2B3444', panelBg: '#0E1117', headingColor: '#F5F7FB', textColor: '#CFD6E3', mutedColor: '#919DB2', accentColor: '#D4A853', accentTextColor: '#11141B', offerBg: '#232018', offerText: '#F8F2E2', offerAccent: '#E6C174'},
      {pageBg: '#F4F1EC', cardBg: '#FFFFFF', cardBorder: '#E4DDD2', panelBg: '#2B241E', headingColor: '#1E1915', textColor: '#403830', mutedColor: '#72685D', accentColor: '#8B6220', accentTextColor: '#FFFFFF', offerBg: '#2E251C', offerText: '#FAF5EC', offerAccent: '#E8C57B'},
      {pageBg: '#201812', cardBg: '#FFFDF9', cardBorder: '#E5D7C3', panelBg: '#201812', headingColor: '#241A12', textColor: '#4A392C', mutedColor: '#7D6654', accentColor: '#B45309', accentTextColor: '#FFFFFF', offerBg: '#362212', offerText: '#FFF8ED', offerAccent: '#F6BA66'},
      {pageBg: '#0B1A26', cardBg: '#112536', cardBorder: '#203E56', panelBg: '#0B1A26', headingColor: '#F0F6FA', textColor: '#C9DAE8', mutedColor: '#86A3B9', accentColor: '#3B9AD9', accentTextColor: '#FFFFFF', offerBg: '#0D2130', offerText: '#EAF5FC', offerAccent: '#7CC6F5'},
      {pageBg: '#220E12', cardBg: '#FFFFFF', cardBorder: '#E6D6D9', panelBg: '#220E12', headingColor: '#2B1116', textColor: '#4D2B31', mutedColor: '#7F5960', accentColor: '#8A1C2E', accentTextColor: '#FFFFFF', offerBg: '#2E1117', offerText: '#FCF1F3', offerAccent: '#F09AA7'},
      {pageBg: '#0C1E18', cardBg: '#FFFFFF', cardBorder: '#D2E0D9', panelBg: '#0C1E18', headingColor: '#122921', textColor: '#2F4A40', mutedColor: '#5B766B', accentColor: '#166548', accentTextColor: '#FFFFFF', offerBg: '#0F2A20', offerText: '#EDF7F2', offerAccent: '#7CD3AC'},
      {pageBg: '#09090B', cardBg: '#141418', cardBorder: '#27272F', panelBg: '#09090B', headingColor: '#FAFAFA', textColor: '#D4D4DB', mutedColor: '#91919D', accentColor: '#E5E5EA', accentTextColor: '#111114', offerBg: '#1E1E24', offerText: '#F4F4F6', offerAccent: '#D4B06A'},
      {pageBg: '#2D241C', cardBg: '#FCF9F4', cardBorder: '#E2D6C5', panelBg: '#2D241C', headingColor: '#241C16', textColor: '#473B30', mutedColor: '#776757', accentColor: '#7A542E', accentTextColor: '#FFFFFF', offerBg: '#30241A', offerText: '#FAF4EB', offerAccent: '#E3B980'},
      {pageBg: '#0B0B0C', cardBg: '#161618', cardBorder: '#2A2A2E', panelBg: '#0B0B0C', headingColor: '#FFFFFF', textColor: '#D0D0D5', mutedColor: '#8D8D96', accentColor: '#9A2B24', accentTextColor: '#FFFFFF', offerBg: '#241414', offerText: '#FDF2F2', offerAccent: '#EE958E'},
    ],
  },
  {
    family: 'corner-docked',
    familyLabel: 'Anchored Corner Dock',
    names: [
      'Left Dock Gallery',
      'Right Dock Gallery',
      'Midnight Left Dock',
      'Midnight Right Dock',
      'Ivory Left Column',
      'Ivory Right Column',
      'Saffron Left Dock',
      'Sapphire Right Dock',
      'Sage Left Dock',
      'Charcoal Right Dock',
    ],
    mediaPosition: 'background',
    cardAlign: 'left',
    surfaceStyle: 'solid',
    splitRatios: Array(10).fill('none'),
    radii: [14, 14, 12, 12, 18, 18, 16, 16, 16, 10],
    shadows: Array(10).fill('deep'),
    palettes: [
      {pageBg: '#191715', cardBg: '#FFFFFF', cardBorder: '#E5DDD3', panelBg: '#191715', headingColor: '#1E1A16', textColor: '#403830', mutedColor: '#72675C', accentColor: '#7A241D', accentTextColor: '#FFFFFF', offerBg: '#2A201B', offerText: '#FAF5EE', offerAccent: '#E4BC70'},
      {pageBg: '#18181A', cardBg: '#FFFFFF', cardBorder: '#E2E2E6', panelBg: '#18181A', headingColor: '#1A1A1D', textColor: '#3E3E44', mutedColor: '#707078', accentColor: '#1F2937', accentTextColor: '#FFFFFF', offerBg: '#22242A', offerText: '#F5F6F8', offerAccent: '#D8B468'},
      {pageBg: '#0E1014', cardBg: '#161920', cardBorder: '#282E3B', panelBg: '#0E1014', headingColor: '#F3F5FA', textColor: '#CFD5E0', mutedColor: '#8D97A8', accentColor: '#D4A853', accentTextColor: '#111318', offerBg: '#221E16', offerText: '#F8F2E2', offerAccent: '#E6C276'},
      {pageBg: '#0D1114', cardBg: '#141B20', cardBorder: '#25313B', panelBg: '#0D1114', headingColor: '#F0F5F8', textColor: '#C8D4DC', mutedColor: '#8598A6', accentColor: '#4BA3C7', accentTextColor: '#0C171E', offerBg: '#10222C', offerText: '#E8F4FA', offerAccent: '#7AC7E8'},
      {pageBg: '#F4F0E9', cardBg: '#FFFFFF', cardBorder: '#E2D9CB', panelBg: '#2A231D', headingColor: '#211B16', textColor: '#423830', mutedColor: '#74665A', accentColor: '#8D6424', accentTextColor: '#FFFFFF', offerBg: '#2C231B', offerText: '#FAF5EC', offerAccent: '#E7C378'},
      {pageBg: '#F2F0EC', cardBg: '#FFFFFF', cardBorder: '#DFD9CF', panelBg: '#241F1B', headingColor: '#1D1814', textColor: '#3E3630', mutedColor: '#6E645C', accentColor: '#6B2720', accentTextColor: '#FFFFFF', offerBg: '#2A1D1B', offerText: '#FBF3F1', offerAccent: '#E8B18B'},
      {pageBg: '#291B10', cardBg: '#FFFDF8', cardBorder: '#E5D6BE', panelBg: '#291B10', headingColor: '#261A0E', textColor: '#4A3623', mutedColor: '#7B6249', accentColor: '#A1520B', accentTextColor: '#FFFFFF', offerBg: '#3A2310', offerText: '#FFF7EA', offerAccent: '#F4BC68'},
      {pageBg: '#0F1A30', cardBg: '#FFFFFF', cardBorder: '#D5DDEA', panelBg: '#0F1A30', headingColor: '#142038', textColor: '#34415C', mutedColor: '#606F8C', accentColor: '#224488', accentTextColor: '#FFFFFF', offerBg: '#132240', offerText: '#EEF3FC', offerAccent: '#8BB0F7'},
      {pageBg: '#1C2620', cardBg: '#FFFFFF', cardBorder: '#D7E0DA', panelBg: '#1C2620', headingColor: '#1B2620', textColor: '#37473E', mutedColor: '#617469', accentColor: '#2F5D44', accentTextColor: '#FFFFFF', offerBg: '#1B2C22', offerText: '#F0F6F2', offerAccent: '#90CFA9'},
      {pageBg: '#131315', cardBg: '#1C1C20', cardBorder: '#2E2E35', panelBg: '#131315', headingColor: '#F5F5F7', textColor: '#D2D2D8', mutedColor: '#91919A', accentColor: '#B84A39', accentTextColor: '#FFFFFF', offerBg: '#2A1B18', offerText: '#FCEFEA', offerAccent: '#F0A495'},
    ],
  },
  {
    family: 'minimal-luxury',
    familyLabel: 'Minimal Luxury',
    names: [
      'Gallery White Minimal',
      'Warm Paper Editorial',
      'Architectural Gridline',
      'Fine Serif Ivory',
      'Pure Monochrome',
      'Stone Hairline',
      'Champagne Minimal',
      'Quiet Slate',
      'Ink & Parchment',
      'Ultra Clean Studio',
    ],
    mediaPosition: 'top',
    cardAlign: 'center',
    surfaceStyle: 'bordered',
    splitRatios: Array(10).fill('none'),
    radii: [6, 8, 2, 12, 0, 10, 16, 8, 4, 14],
    shadows: Array(10).fill('none'),
    palettes: [
      {pageBg: '#FFFFFF', cardBg: '#FFFFFF', cardBorder: '#E6E6E6', panelBg: '#F6F6F6', headingColor: '#141414', textColor: '#363636', mutedColor: '#6B6B6B', accentColor: '#141414', accentTextColor: '#FFFFFF', offerBg: '#F5F5F5', offerText: '#1A1A1A', offerAccent: '#7A241D'},
      {pageBg: '#F9F6F1', cardBg: '#FFFFFF', cardBorder: '#E6DED2', panelBg: '#F3EDE3', headingColor: '#1F1A15', textColor: '#40372F', mutedColor: '#73685C', accentColor: '#7A241D', accentTextColor: '#FFFFFF', offerBg: '#F3ECE1', offerText: '#2A2018', offerAccent: '#8F6220'},
      {pageBg: '#F5F5F5', cardBg: '#FFFFFF', cardBorder: '#CCCCCC', panelBg: '#EAEAEA', headingColor: '#111111', textColor: '#333333', mutedColor: '#666666', accentColor: '#111111', accentTextColor: '#FFFFFF', offerBg: '#191919', offerText: '#FFFFFF', offerAccent: '#E0C078'},
      {pageBg: '#FCFBF8', cardBg: '#FFFFFF', cardBorder: '#EAE3D6', panelBg: '#F5EFE4', headingColor: '#231D16', textColor: '#453B30', mutedColor: '#786D5F', accentColor: '#6B4F23', accentTextColor: '#FFFFFF', offerBg: '#F7F1E6', offerText: '#2A2218', offerAccent: '#8F6B28'},
      {pageBg: '#F8F8F8', cardBg: '#FFFFFF', cardBorder: '#181818', panelBg: '#181818', headingColor: '#0E0E0E', textColor: '#2C2C2C', mutedColor: '#606060', accentColor: '#0E0E0E', accentTextColor: '#FFFFFF', offerBg: '#111111', offerText: '#FFFFFF', offerAccent: '#E0E0E0'},
      {pageBg: '#F1F0EE', cardBg: '#FAFAF8', cardBorder: '#D8D5CF', panelBg: '#E6E3DC', headingColor: '#22211E', textColor: '#42403B', mutedColor: '#6F6D66', accentColor: '#3F3C36', accentTextColor: '#FFFFFF', offerBg: '#2C2A26', offerText: '#F8F7F4', offerAccent: '#D8C398'},
      {pageBg: '#F7F3EC', cardBg: '#FFFFFF', cardBorder: '#E5DBCB', panelBg: '#EFE7D9', headingColor: '#241E15', textColor: '#453B2D', mutedColor: '#756857', accentColor: '#9A712B', accentTextColor: '#FFFFFF', offerBg: '#EFE6D5', offerText: '#2C2316', offerAccent: '#8C6220'},
      {pageBg: '#F2F4F7', cardBg: '#FFFFFF', cardBorder: '#D9DFE8', panelBg: '#E6EBF2', headingColor: '#17202E', textColor: '#354154', mutedColor: '#617087', accentColor: '#253957', accentTextColor: '#FFFFFF', offerBg: '#1D2C42', offerText: '#F2F6FC', offerAccent: '#90B4E8'},
      {pageBg: '#F4F1EA', cardBg: '#FFFEFC', cardBorder: '#D9D1C3', panelBg: '#1F1B16', headingColor: '#1C1712', textColor: '#3E362C', mutedColor: '#6E6356', accentColor: '#1C1712', accentTextColor: '#FAF6EE', offerBg: '#241E17', offerText: '#FAF6EE', offerAccent: '#E2BA6A'},
      {pageBg: '#FAFAFA', cardBg: '#FFFFFF', cardBorder: '#EAEAEA', panelBg: '#F2F2F2', headingColor: '#171717', textColor: '#3D3D3D', mutedColor: '#6E6E6E', accentColor: '#171717', accentTextColor: '#FFFFFF', offerBg: '#F3F3F3', offerText: '#1F1F1F', offerAccent: '#7A241D'},
    ],
  },
  {
    family: 'banner-top',
    familyLabel: 'Hero Banner Top',
    names: [
      'Wide Campaign Banner',
      'Festival Ribbon Banner',
      'Panorama 360° Header',
      'Video Stage Header',
      'Royal Burgundy Banner',
      'Ocean Mist Banner',
      'Emerald Heritage Banner',
      'Golden Arch Banner',
      'Midnight Cinema Banner',
      'Studio Lookbook Banner',
    ],
    mediaPosition: 'top',
    cardAlign: 'center',
    surfaceStyle: 'solid',
    splitRatios: Array(10).fill('none'),
    radii: [18, 16, 20, 14, 16, 18, 16, 22, 14, 12],
    shadows: Array(10).fill('soft'),
    palettes: [
      {pageBg: '#F5F2ED', cardBg: '#FFFFFF', cardBorder: '#E3DBD0', panelBg: '#1F1A16', headingColor: '#1F1A16', textColor: '#3E352D', mutedColor: '#6F6358', accentColor: '#7A241D', accentTextColor: '#FFFFFF', offerBg: '#2A211C', offerText: '#FAF6EF', offerAccent: '#E5BD72'},
      {pageBg: '#FAF4EA', cardBg: '#FFFFFF', cardBorder: '#E7D8C2', panelBg: '#4A2018', headingColor: '#2B1611', textColor: '#4D322A', mutedColor: '#7E5E53', accentColor: '#9C3121', accentTextColor: '#FFFFFF', offerBg: '#4A1F18', offerText: '#FFF6ED', offerAccent: '#F2C772'},
      {pageBg: '#F0F3F5', cardBg: '#FFFFFF', cardBorder: '#D6DEE5', panelBg: '#13222E', headingColor: '#15222D', textColor: '#334250', mutedColor: '#607180', accentColor: '#1D5678', accentTextColor: '#FFFFFF', offerBg: '#142938', offerText: '#EEF6FB', offerAccent: '#7CC0E8'},
      {pageBg: '#111214', cardBg: '#1A1C20', cardBorder: '#2C3038', panelBg: '#090A0B', headingColor: '#F6F7F9', textColor: '#D4D8DF', mutedColor: '#949CA8', accentColor: '#D4A853', accentTextColor: '#111214', offerBg: '#231F16', offerText: '#F8F2E2', offerAccent: '#E6C275'},
      {pageBg: '#F7F2F2', cardBg: '#FFFFFF', cardBorder: '#E5D6D6', panelBg: '#3D1518', headingColor: '#2B1113', textColor: '#4D2B2E', mutedColor: '#7E595C', accentColor: '#7A1F26', accentTextColor: '#FFFFFF', offerBg: '#361417', offerText: '#FBF2F2', offerAccent: '#EAB598'},
      {pageBg: '#EFF5F7', cardBg: '#FFFFFF', cardBorder: '#D3E1E6', panelBg: '#122E38', headingColor: '#12272F', textColor: '#304750', mutedColor: '#5B747E', accentColor: '#1A5F75', accentTextColor: '#FFFFFF', offerBg: '#102A33', offerText: '#ECF6F9', offerAccent: '#82D0E8'},
      {pageBg: '#F0F5F2', cardBg: '#FFFFFF', cardBorder: '#D4E2DA', panelBg: '#132E22', headingColor: '#13261E', textColor: '#31473D', mutedColor: '#5C7468', accentColor: '#1A5C3F', accentTextColor: '#FFFFFF', offerBg: '#10271D', offerText: '#ECF6F1', offerAccent: '#80D1AA'},
      {pageBg: '#F8F5EE', cardBg: '#FFFFFF', cardBorder: '#E5DEC9', panelBg: '#2E2514', headingColor: '#221B10', textColor: '#433828', mutedColor: '#746652', accentColor: '#99701F', accentTextColor: '#FFFFFF', offerBg: '#292012', offerText: '#FCF7EA', offerAccent: '#ECC872'},
      {pageBg: '#0E1015', cardBg: '#171A22', cardBorder: '#292E3B', panelBg: '#08090C', headingColor: '#F4F6FB', textColor: '#CFD4E0', mutedColor: '#9098AB', accentColor: '#C49A47', accentTextColor: '#101218', offerBg: '#211D15', offerText: '#F9F3E5', offerAccent: '#E4BF70'},
      {pageBg: '#F3F3F2', cardBg: '#FFFFFF', cardBorder: '#DDDDDA', panelBg: '#232321', headingColor: '#1B1B1A', textColor: '#3C3C39', mutedColor: '#6C6C67', accentColor: '#2C2C29', accentTextColor: '#FFFFFF', offerBg: '#20201E', offerText: '#F7F7F5', offerAccent: '#D8BC82'},
    ],
  },
  {
    family: 'offer-dual',
    familyLabel: 'Offer & Coupon Showcase',
    names: [
      'Promo First Dual Card',
      'VIP Coupon Split',
      'Festive Savings Stage',
      'Member Welcome Offer',
      'Seller Growth Offer',
      'Flash Perk Split',
      'Loyalty Rewards Split',
      'Bundle Bonus Card',
      'Gift Voucher Dual',
      'Obsidian VIP Perks',
    ],
    mediaPosition: 'left',
    cardAlign: 'center',
    surfaceStyle: 'bordered',
    splitRatios: ['45/55', '50/50', '45/55', '40/60', '45/55', '50/50', '45/55', '50/50', '40/60', '45/55'],
    radii: [18, 16, 20, 14, 16, 12, 18, 16, 20, 14],
    shadows: Array(10).fill('soft'),
    palettes: [
      {pageBg: '#F6F2EC', cardBg: '#FFFFFF', cardBorder: '#E2D8C8', panelBg: '#7A241D', headingColor: '#1E1A16', textColor: '#3F362E', mutedColor: '#706458', accentColor: '#7A241D', accentTextColor: '#FFFFFF', offerBg: '#5C1914', offerText: '#FFFFFF', offerAccent: '#F0CA7A'},
      {pageBg: '#121316', cardBg: '#1B1D22', cardBorder: '#30343D', panelBg: '#262118', headingColor: '#F5F6FA', textColor: '#D4D8E1', mutedColor: '#969DA9', accentColor: '#D4A853', accentTextColor: '#121316', offerBg: '#1E1A13', offerText: '#FBF5E6', offerAccent: '#EAC574'},
      {pageBg: '#FAF3EA', cardBg: '#FFFFFF', cardBorder: '#E7D5BE', panelBg: '#6B2A14', headingColor: '#291710', textColor: '#4A3126', mutedColor: '#7B5E50', accentColor: '#9E3E16', accentTextColor: '#FFFFFF', offerBg: '#521E0D', offerText: '#FFF6ED', offerAccent: '#F5C470'},
      {pageBg: '#EFF3F7', cardBg: '#FFFFFF', cardBorder: '#D4DDE7', panelBg: '#193554', headingColor: '#152538', textColor: '#33465C', mutedColor: '#5F748C', accentColor: '#1F4B7A', accentTextColor: '#FFFFFF', offerBg: '#122A45', offerText: '#EEF5FC', offerAccent: '#86C0FA'},
      {pageBg: '#F1F5F2', cardBg: '#FFFFFF', cardBorder: '#D3E0D7', panelBg: '#164430', headingColor: '#142920', textColor: '#314A3E', mutedColor: '#5C7769', accentColor: '#1C5E42', accentTextColor: '#FFFFFF', offerBg: '#103324', offerText: '#EDF7F2', offerAccent: '#84D9B1'},
      {pageBg: '#F6F2F4', cardBg: '#FFFFFF', cardBorder: '#E3D5DC', panelBg: '#541D35', headingColor: '#29131D', textColor: '#4A2C39', mutedColor: '#7B5A68', accentColor: '#7F234A', accentTextColor: '#FFFFFF', offerBg: '#42162A', offerText: '#FCF1F6', offerAccent: '#F2A2C2'},
      {pageBg: '#F6F4EE', cardBg: '#FFFFFF', cardBorder: '#E0D9C8', panelBg: '#2C2418', headingColor: '#1E1912', textColor: '#3E3629', mutedColor: '#706554', accentColor: '#8C6520', accentTextColor: '#FFFFFF', offerBg: '#211B12', offerText: '#FCF7ED', offerAccent: '#EBC878'},
      {pageBg: '#F3F4F6', cardBg: '#FFFFFF', cardBorder: '#D8DCE2', panelBg: '#1F242D', headingColor: '#181C23', textColor: '#383F4B', mutedColor: '#666E7C', accentColor: '#2A3342', accentTextColor: '#FFFFFF', offerBg: '#171B22', offerText: '#F5F7FA', offerAccent: '#D8B970'},
      {pageBg: '#F7F1EB', cardBg: '#FFFFFF', cardBorder: '#E3D6C9', panelBg: '#4A3122', headingColor: '#261A12', textColor: '#47362B', mutedColor: '#786254', accentColor: '#7D4D30', accentTextColor: '#FFFFFF', offerBg: '#3B261A', offerText: '#FBF4EC', offerAccent: '#E9B98A'},
      {pageBg: '#0B0B0D', cardBg: '#151519', cardBorder: '#292930', panelBg: '#1D1812', headingColor: '#FAFAFA', textColor: '#D4D4DA', mutedColor: '#91919B', accentColor: '#D4A853', accentTextColor: '#0E0E11', offerBg: '#18130D', offerText: '#FAF3E3', offerAccent: '#E8C574'},
    ],
  },
  {
    family: 'dark-vault',
    familyLabel: 'Dark Obsidian Vault',
    names: [
      'Obsidian Gold Vault',
      'Carbon Steel Console',
      'Deep Emerald Vault',
      'Midnight Indigo Vault',
      'Burgundy Noir Vault',
      'Slate Graphite Vault',
      'Espresso Leather Vault',
      'Arctic Night Vault',
      'Bronze Relic Vault',
      'Pure Pitch Vault',
    ],
    mediaPosition: 'left',
    cardAlign: 'center',
    surfaceStyle: 'bordered',
    splitRatios: ['45/55', '50/50', '45/55', '55/45', '50/50', '45/55', '50/50', '55/45', '45/55', '50/50'],
    radii: [14, 10, 16, 12, 16, 8, 18, 14, 16, 6],
    shadows: Array(10).fill('glow'),
    palettes: [
      {pageBg: '#0B0B0D', cardBg: '#141418', cardBorder: '#2A251B', panelBg: '#0F0E0B', headingColor: '#F7F3EA', textColor: '#D5CFC3', mutedColor: '#958E80', accentColor: '#D4A853', accentTextColor: '#0F0E0B', offerBg: '#1E1A12', offerText: '#FAF3E2', offerAccent: '#E9C676'},
      {pageBg: '#0E1012', cardBg: '#171A1E', cardBorder: '#2B3038', panelBg: '#101215', headingColor: '#F2F4F7', textColor: '#CDD3DB', mutedColor: '#8B94A1', accentColor: '#6EA8D9', accentTextColor: '#0C1217', offerBg: '#131D26', offerText: '#EAF2F8', offerAccent: '#82B9E8'},
      {pageBg: '#08120E', cardBg: '#102019', cardBorder: '#213D31', panelBg: '#091611', headingColor: '#EDF6F1', textColor: '#C5D8CE', mutedColor: '#809C8E', accentColor: '#58C493', accentTextColor: '#08140F', offerBg: '#0E241B', offerText: '#E8F7F0', offerAccent: '#7EDBB0'},
      {pageBg: '#0A0D18', cardBg: '#13182A', cardBorder: '#26304F', panelBg: '#0C101E', headingColor: '#F0F3FC', textColor: '#C8D0E6', mutedColor: '#8490B0', accentColor: '#7898F0', accentTextColor: '#0A0E1C', offerBg: '#141D36', offerText: '#ECF1FC', offerAccent: '#9EB6F7'},
      {pageBg: '#14090B', cardBg: '#201014', cardBorder: '#3D2027', panelBg: '#170B0D', headingColor: '#FAF0F2', textColor: '#DFC7CC', mutedColor: '#A18289', accentColor: '#D97B8A', accentTextColor: '#17090C', offerBg: '#291218', offerText: '#FCEDF0', offerAccent: '#F0A4B0'},
      {pageBg: '#111214', cardBg: '#1A1C20', cardBorder: '#2D3138', panelBg: '#141518', headingColor: '#F4F5F7', textColor: '#D0D3D8', mutedColor: '#8F959E', accentColor: '#E2E4E9', accentTextColor: '#111214', offerBg: '#22252A', offerText: '#F5F6F8', offerAccent: '#D8B978'},
      {pageBg: '#140F0B', cardBg: '#211812', cardBorder: '#3E2E22', panelBg: '#17110C', headingColor: '#FAF3EC', textColor: '#DECFC1', mutedColor: '#A08C7B', accentColor: '#D69F63', accentTextColor: '#17100A', offerBg: '#2B1F16', offerText: '#FCF4EC', offerAccent: '#EBC08E'},
      {pageBg: '#0B1218', cardBg: '#121E28', cardBorder: '#23384A', panelBg: '#0D161E', headingColor: '#EDF5FA', textColor: '#C4D5E0', mutedColor: '#8098A8', accentColor: '#69C2D9', accentTextColor: '#0A131A', offerBg: '#102430', offerText: '#EAF5FA', offerAccent: '#8CD4E6'},
      {pageBg: '#120F0B', cardBg: '#1E1912', cardBorder: '#3A3022', panelBg: '#14100B', headingColor: '#F8F2E7', textColor: '#D9CEBC', mutedColor: '#998C78', accentColor: '#C99B4E', accentTextColor: '#140F08', offerBg: '#261F15', offerText: '#FBF5EA', offerAccent: '#E5BE78'},
      {pageBg: '#050506', cardBg: '#111113', cardBorder: '#242429', panelBg: '#08080A', headingColor: '#FFFFFF', textColor: '#CFCFD5', mutedColor: '#8A8A94', accentColor: '#FFFFFF', accentTextColor: '#09090B', offerBg: '#18181C', offerText: '#F4F4F6', offerAccent: '#D4A853'},
    ],
  },
  {
    family: 'frosted-glass',
    familyLabel: 'Frosted Glass Stage',
    names: [
      'Frosted Pearl Center',
      'Smoked Obsidian Glass',
      'Warm Amber Frost',
      'Crystal Slate Glass',
      'Botanical Mist Glass',
      'Rose Silk Frost',
      'Sapphire Ice Glass',
      'Bronze Veil Glass',
      'Moonlit Frost Dock',
      'Prism Velvet Glass',
    ],
    mediaPosition: 'background',
    cardAlign: 'center',
    surfaceStyle: 'glass',
    splitRatios: Array(10).fill('none'),
    radii: [22, 20, 24, 18, 22, 24, 20, 18, 20, 22],
    shadows: Array(10).fill('deep'),
    palettes: [
      {pageBg: '#1F1B18', cardBg: 'rgba(255,255,255,0.88)', cardBorder: 'rgba(255,255,255,0.55)', panelBg: '#1F1A16', headingColor: '#1A1613', textColor: '#3A322B', mutedColor: '#665B50', accentColor: '#7A241D', accentTextColor: '#FFFFFF', offerBg: 'rgba(30,24,20,0.85)', offerText: '#FAF6EE', offerAccent: '#E8C276'},
      {pageBg: '#0D0E11', cardBg: 'rgba(20,22,27,0.84)', cardBorder: 'rgba(255,255,255,0.16)', panelBg: '#0D0E11', headingColor: '#F7F8FA', textColor: '#D6DAE2', mutedColor: '#A0A8B4', accentColor: '#D4A853', accentTextColor: '#111216', offerBg: 'rgba(36,30,20,0.85)', offerText: '#FAF3E3', offerAccent: '#E8C574'},
      {pageBg: '#2B1F14', cardBg: 'rgba(255,251,245,0.88)', cardBorder: 'rgba(255,244,226,0.6)', panelBg: '#2B1F14', headingColor: '#261A10', textColor: '#4A3625', mutedColor: '#755E4A', accentColor: '#9C5614', accentTextColor: '#FFFFFF', offerBg: 'rgba(54,34,16,0.88)', offerText: '#FFF8ED', offerAccent: '#F5C470'},
      {pageBg: '#14202C', cardBg: 'rgba(246,249,252,0.88)', cardBorder: 'rgba(255,255,255,0.55)', panelBg: '#14202C', headingColor: '#13202E', textColor: '#314254', mutedColor: '#5B6E82', accentColor: '#1D4D7B', accentTextColor: '#FFFFFF', offerBg: 'rgba(18,34,50,0.88)', offerText: '#EEF5FC', offerAccent: '#82C0F5'},
      {pageBg: '#12241D', cardBg: 'rgba(245,250,247,0.88)', cardBorder: 'rgba(255,255,255,0.55)', panelBg: '#12241D', headingColor: '#11261E', textColor: '#2E473D', mutedColor: '#567066', accentColor: '#1A5E44', accentTextColor: '#FFFFFF', offerBg: 'rgba(15,38,28,0.88)', offerText: '#ECF7F2', offerAccent: '#7ED4AE'},
      {pageBg: '#2B151D', cardBg: 'rgba(255,248,250,0.88)', cardBorder: 'rgba(255,255,255,0.55)', panelBg: '#2B151D', headingColor: '#2B121B', textColor: '#4D2B37', mutedColor: '#785461', accentColor: '#8B2446', accentTextColor: '#FFFFFF', offerBg: 'rgba(48,20,30,0.88)', offerText: '#FDF1F5', offerAccent: '#F0A2BC'},
      {pageBg: '#0E1B33', cardBg: 'rgba(16,28,52,0.84)', cardBorder: 'rgba(180,205,255,0.22)', panelBg: '#0E1B33', headingColor: '#F1F5FC', textColor: '#CDD8ED', mutedColor: '#91A3C4', accentColor: '#699CF2', accentTextColor: '#0D172B', offerBg: 'rgba(20,36,68,0.88)', offerText: '#EDF3FF', offerAccent: '#9AC0FA'},
      {pageBg: '#221A12', cardBg: 'rgba(30,24,18,0.84)', cardBorder: 'rgba(225,190,125,0.24)', panelBg: '#221A12', headingColor: '#FAF3E7', textColor: '#DCD0BE', mutedColor: '#A3947E', accentColor: '#D4A55A', accentTextColor: '#17110A', offerBg: 'rgba(42,32,20,0.88)', offerText: '#FBF4E6', offerAccent: '#EAC580'},
      {pageBg: '#0F1319', cardBg: 'rgba(22,26,34,0.86)', cardBorder: 'rgba(255,255,255,0.16)', panelBg: '#0F1319', headingColor: '#F4F6FA', textColor: '#D0D6E2', mutedColor: '#959EB0', accentColor: '#C99B4E', accentTextColor: '#12151B', offerBg: 'rgba(28,32,42,0.9)', offerText: '#F4F6FA', offerAccent: '#E2C07A'},
      {pageBg: '#1D1824', cardBg: 'rgba(24,20,30,0.85)', cardBorder: 'rgba(255,255,255,0.18)', panelBg: '#1D1824', headingColor: '#F6F3FA', textColor: '#D6CEE2', mutedColor: '#9B91AB', accentColor: '#B589D6', accentTextColor: '#181220', offerBg: 'rgba(34,26,44,0.88)', offerText: '#F5F0FC', offerAccent: '#D8B6F0'},
    ],
  },
  {
    family: 'editorial-frame',
    familyLabel: 'Double-Frame Editorial',
    names: [
      'Atelier Double Border',
      'Museum Poster Frame',
      'Heritage Plaque Left',
      'Heritage Plaque Right',
      'Broadsheet Ledger',
      'Archival Ivory Frame',
      'Gilded Frame Dark',
      'Ceremonial Frame',
      'Craftsman Blueprint',
      'Collector Edition Frame',
    ],
    mediaPosition: 'left',
    cardAlign: 'center',
    surfaceStyle: 'double-frame',
    splitRatios: ['50/50', '45/55', '50/50', '45/55', '55/45', '50/50', '45/55', '50/50', '55/45', '50/50'],
    radii: [4, 8, 12, 12, 0, 6, 8, 16, 4, 10],
    shadows: Array(10).fill('soft'),
    palettes: [
      {pageBg: '#EFEBE2', cardBg: '#FCFBF8', cardBorder: '#C7BAA5', panelBg: '#231D17', headingColor: '#1D1712', textColor: '#3E342B', mutedColor: '#6E6154', accentColor: '#7A241D', accentTextColor: '#FFFFFF', offerBg: '#241C16', offerText: '#FAF5EC', offerAccent: '#E2BA6A'},
      {pageBg: '#F4F4F2', cardBg: '#FFFFFF', cardBorder: '#262624', panelBg: '#1E1E1C', headingColor: '#161614', textColor: '#3A3A36', mutedColor: '#696963', accentColor: '#161614', accentTextColor: '#FFFFFF', offerBg: '#20201E', offerText: '#F8F8F6', offerAccent: '#D8B970'},
      {pageBg: '#F6F1E8', cardBg: '#FFFDF9', cardBorder: '#D4C3A3', panelBg: '#3D1F18', headingColor: '#261712', textColor: '#47332A', mutedColor: '#755D50', accentColor: '#7A281E', accentTextColor: '#FFFFFF', offerBg: '#331A14', offerText: '#FCF4EC', offerAccent: '#EBC272'},
      {pageBg: '#F3EFE8', cardBg: '#FFFDF9', cardBorder: '#CBBCA2', panelBg: '#1D2922', headingColor: '#1C241E', textColor: '#3A453C', mutedColor: '#667368', accentColor: '#264D38', accentTextColor: '#FFFFFF', offerBg: '#1A2920', offerText: '#F0F6F2', offerAccent: '#B5D69E'},
      {pageBg: '#ECEAE4', cardBg: '#F8F7F2', cardBorder: '#1C1B18', panelBg: '#1C1B18', headingColor: '#171614', textColor: '#383630', mutedColor: '#66625A', accentColor: '#171614', accentTextColor: '#F8F7F2', offerBg: '#1E1D19', offerText: '#F7F5EE', offerAccent: '#D4B068'},
      {pageBg: '#F8F5F0', cardBg: '#FFFFFF', cardBorder: '#DCD2C1', panelBg: '#2B251D', headingColor: '#221C15', textColor: '#42392F', mutedColor: '#736758', accentColor: '#8C6220', accentTextColor: '#FFFFFF', offerBg: '#2B231A', offerText: '#FAF5EC', offerAccent: '#E5BE70'},
      {pageBg: '#0E0D0B', cardBg: '#181612', cardBorder: '#6B5530', panelBg: '#12100C', headingColor: '#F7F0E0', textColor: '#D6CCBA', mutedColor: '#998F7C', accentColor: '#CFA34E', accentTextColor: '#120F0A', offerBg: '#221C12', offerText: '#FAF2E0', offerAccent: '#E8C572'},
      {pageBg: '#F5EFE9', cardBg: '#FFFDFB', cardBorder: '#C9B199', panelBg: '#3A1920', headingColor: '#261217', textColor: '#472E34', mutedColor: '#765B61', accentColor: '#7A2030', accentTextColor: '#FFFFFF', offerBg: '#32141B', offerText: '#FCF1F3', offerAccent: '#EBC27C'},
      {pageBg: '#ECF0F3', cardBg: '#FAFBFD', cardBorder: '#9EB1C4', panelBg: '#17293D', headingColor: '#142334', textColor: '#314459', mutedColor: '#5C7087', accentColor: '#1D4773', accentTextColor: '#FFFFFF', offerBg: '#142538', offerText: '#EEF5FC', offerAccent: '#80BCEB'},
      {pageBg: '#161412', cardBg: '#201D1A', cardBorder: '#4A3F32', panelBg: '#12100E', headingColor: '#F7F2E8', textColor: '#D6CCC0', mutedColor: '#968B7D', accentColor: '#C49A48', accentTextColor: '#14120F', offerBg: '#292218', offerText: '#FAF4E8', offerAccent: '#E3BF72'},
    ],
  },
];

export const LOGIN_LAYOUT_PRESETS: LoginLayoutPreset[] = FAMILY_CONFIGS.flatMap((fam, fIdx) =>
  fam.names.map((name, idx) => {
    const id = fIdx * 10 + idx + 1;
    return {
      id,
      name,
      family: fam.family,
      familyLabel: fam.familyLabel,
      splitRatio: fam.splitRatios[idx],
      cardRadius: fam.radii[idx],
      cardShadow: fam.shadows[idx],
      mediaPosition: fam.mediaPosition,
      cardAlign: fam.family === 'corner-docked' ? (idx % 2 === 0 ? 'left' : 'right') : fam.cardAlign,
      surfaceStyle: fam.surfaceStyle,
      recommendedColors: fam.palettes[idx],
      accentTag: `Format ${String(id).padStart(2, '0')}`,
    };
  }),
);

export const LOGIN_LAYOUT_FAMILIES: Array<{id: LoginLayoutFamily | 'all'; label: string}> = [
  {id: 'all', label: 'All 100 Formats'},
  ...FAMILY_CONFIGS.map((f) => ({id: f.family, label: f.familyLabel})),
];

export function getLoginLayoutPreset(presetId?: number): LoginLayoutPreset {
  const num = Number(presetId);
  const found = LOGIN_LAYOUT_PRESETS.find((p) => p.id === num);
  return found || LOGIN_LAYOUT_PRESETS[0];
}

export function createDefaultPortalConfig(portal: LoginPortalKey): LoginPanelPortalConfig {
  const preset =
    portal === 'admin'
      ? getLoginLayoutPreset(71)
      : portal === 'vendor'
        ? getLoginLayoutPreset(61)
        : getLoginLayoutPreset(1);
  const rc = preset.recommendedColors;
  const isDark = rc.cardBg.startsWith('#1') || rc.cardBg.startsWith('#0') || rc.cardBg.startsWith('rgba(1') || rc.cardBg.startsWith('rgba(2');

  if (portal === 'admin') {
    return {
      enabled: true,
      presetId: preset.id,
      mediaType: 'none',
      mediaUrl: '',
      mediaPosterUrl: '',
      mediaOverlayOpacity: 45,
      mediaMotion: {...DEFAULT_IMAGE_MOTION},
      logoUrl: '',
      showBrandName: true,
      badgeText: 'Store Administration',
      heading: 'Merchant Admin Sign In',
      subheading: 'Manage catalog, orders, SEO, themes, media 360° tools, and live store settings from one console.',
      buttonText: 'Sign In to Admin Panel',
      footerText: 'Protected by encrypted session cookies & optional two-factor authentication.',
      trustPoints: ['Role-Based Access Control', 'Automated Daily Backups', '2FA Authenticator Ready'],
      offerEnabled: false,
      offerKicker: 'System Notice',
      offerTitle: 'Scheduled Store Update Ready',
      offerDescription: 'Keep your catalog, backups, and SEO sitemap synced from the Admin Panel.',
      offerCode: '',
      offerBannerText: '',
      offerBannerUrl: '',
      offerCtaText: '',
      offerCtaUrl: '',
      colors: {
        ...rc,
        inputBg: isDark ? '#0F1013' : '#FAF7F2',
        inputBorder: isDark ? '#32353D' : '#DED6C8',
        inputText: isDark ? '#F5F6F8' : '#1F1A16',
        buttonHoverBg: isDark ? '#E4BC6F' : '#5E1A15',
      },
    };
  }

  if (portal === 'vendor') {
    return {
      enabled: true,
      presetId: preset.id,
      mediaType: 'none',
      mediaUrl: '',
      mediaPosterUrl: '',
      mediaOverlayOpacity: 40,
      mediaMotion: {...DEFAULT_IMAGE_MOTION},
      logoUrl: '',
      showBrandName: true,
      badgeText: 'Marketplace Partner',
      heading: 'Seller Partner Sign In',
      subheading: 'Launch your dedicated storefront, manage SKUs, fulfill orders, and track transparent commission payouts.',
      buttonText: 'Sign In to Vendor Dashboard',
      footerText: 'Dedicated partner support with automated sub-order payouts.',
      trustPoints: ['Dedicated Storefront URL', 'Bulk CSV Catalog Tools', 'Transparent Payout Ledger'],
      offerEnabled: true,
      offerKicker: 'Partner Welcome Offer',
      offerTitle: '0% Commission for Your First 30 Days',
      offerDescription: 'Approved sellers receive reduced marketplace fees and featured homepage placement during launch.',
      offerCode: 'PARTNER30',
      offerBannerText: 'New sellers enjoy 0% commission for the first 30 days after KYC approval.',
      offerBannerUrl: '',
      offerCtaText: 'Apply Now',
      offerCtaUrl: '',
      colors: {
        ...rc,
        inputBg: isDark ? '#111214' : '#FAF7F2',
        inputBorder: isDark ? '#30343C' : '#DED6C8',
        inputText: isDark ? '#F5F6F8' : '#1F1A16',
        buttonHoverBg: '#5C1914',
      },
    };
  }

  return {
    enabled: true,
    presetId: preset.id,
    mediaType: 'none',
    mediaUrl: '',
    mediaPosterUrl: '',
    mediaOverlayOpacity: 35,
    mediaMotion: {...DEFAULT_IMAGE_MOTION},
    logoUrl: '',
    showBrandName: true,
    badgeText: 'Member Account',
    heading: 'Welcome Back',
    subheading: 'Sign in to track orders, save favorites, download invoices, and access exclusive member offers.',
    buttonText: 'Sign In',
    footerText: 'Fast encrypted checkout with order tracking & verified reviews.',
    trustPoints: ['Insured Pan-India & Global Shipping', 'Verified Customer Reviews', 'Instant Order Tracking'],
    offerEnabled: true,
    offerKicker: 'Member Exclusive',
    offerTitle: 'Enjoy 10% Off Your Next Order',
    offerDescription: 'Sign in or register today to unlock curated festival offers and priority dispatch.',
    offerCode: 'WELCOME10',
    offerBannerText: 'Members get early access to festival drops & free shipping on prepaid orders.',
    offerBannerUrl: '',
    offerCtaText: 'Explore Catalog',
    offerCtaUrl: '/',
    colors: {
      ...rc,
      inputBg: '#FAF7F2',
      inputBorder: '#E0D6C6',
      inputText: '#1F1A16',
      buttonHoverBg: '#5E1A15',
    },
  };
}

export const DEFAULT_LOGIN_PANELS_CONFIG: LoginPanelsConfig = {
  admin: createDefaultPortalConfig('admin'),
  customer: createDefaultPortalConfig('customer'),
  vendor: createDefaultPortalConfig('vendor'),
};

function sanitizeColor(value: unknown, fallback: string): string {
  const s = String(value ?? '').trim();
  if (/^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(s)) return s;
  if (/^rgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}(\s*,\s*(0|1|0?\.\d+))?\s*\)$/i.test(s)) {
    return s;
  }
  return fallback;
}

const VALID_MEDIA_TYPES = new Set<string>(['none', 'image', 'video', 'gif', 'image360']);

export function sanitizeLoginPortalConfig(
  portal: LoginPortalKey,
  raw?: Partial<LoginPanelPortalConfig>,
  existing?: Partial<LoginPanelPortalConfig>,
): LoginPanelPortalConfig {
  const def = createDefaultPortalConfig(portal);
  const base = {...def, ...(existing || {})};
  const baseColors = {...def.colors, ...(existing?.colors || {})};
  const rawColors = (raw?.colors || {}) as Partial<LoginPanelColors>;
  const presetIdNum = Number(raw?.presetId ?? base.presetId);
  const validPresetId =
    Number.isFinite(presetIdNum) && presetIdNum >= 1 && presetIdNum <= 100
      ? Math.round(presetIdNum)
      : def.presetId;
  const mediaType =
    typeof raw?.mediaType === 'string' && VALID_MEDIA_TYPES.has(raw.mediaType)
      ? (raw.mediaType as LoginMediaType)
      : base.mediaType;
  const opacityNum = Number(raw?.mediaOverlayOpacity ?? base.mediaOverlayOpacity);
  const trustRaw = Array.isArray(raw?.trustPoints) ? raw.trustPoints : base.trustPoints;
  return {
    enabled: typeof raw?.enabled === 'boolean' ? raw.enabled : base.enabled !== false,
    presetId: validPresetId,
    mediaType,
    mediaUrl: String(raw?.mediaUrl ?? base.mediaUrl ?? '').trim().slice(0, 800),
    mediaPosterUrl: String(raw?.mediaPosterUrl ?? base.mediaPosterUrl ?? '').trim().slice(0, 800),
    mediaOverlayOpacity: Number.isFinite(opacityNum) ? Math.max(0, Math.min(90, Math.round(opacityNum))) : 40,
    mediaMotion: sanitizeImageMotion(raw?.mediaMotion ?? base.mediaMotion),
    logoUrl: String(raw?.logoUrl ?? base.logoUrl ?? '').trim().slice(0, 800),
    showBrandName: typeof raw?.showBrandName === 'boolean' ? raw.showBrandName : base.showBrandName !== false,
    badgeText: String(raw?.badgeText ?? base.badgeText ?? '').trim().slice(0, 80),
    heading: String(raw?.heading ?? base.heading ?? '').trim().slice(0, 140),
    subheading: String(raw?.subheading ?? base.subheading ?? '').trim().slice(0, 320),
    buttonText: String(raw?.buttonText ?? base.buttonText ?? '').trim().slice(0, 60),
    footerText: String(raw?.footerText ?? base.footerText ?? '').trim().slice(0, 220),
    trustPoints: trustRaw
      .map((t) => String(t ?? '').trim().slice(0, 120))
      .filter(Boolean)
      .slice(0, 6),
    offerEnabled: typeof raw?.offerEnabled === 'boolean' ? raw.offerEnabled : Boolean(base.offerEnabled),
    offerKicker: String(raw?.offerKicker ?? base.offerKicker ?? '').trim().slice(0, 60),
    offerTitle: String(raw?.offerTitle ?? base.offerTitle ?? '').trim().slice(0, 140),
    offerDescription: String(raw?.offerDescription ?? base.offerDescription ?? '').trim().slice(0, 320),
    offerCode: String(raw?.offerCode ?? base.offerCode ?? '').trim().slice(0, 40),
    offerBannerText: String(raw?.offerBannerText ?? base.offerBannerText ?? '').trim().slice(0, 220),
    offerBannerUrl: String(raw?.offerBannerUrl ?? base.offerBannerUrl ?? '').trim().slice(0, 600),
    offerCtaText: String(raw?.offerCtaText ?? base.offerCtaText ?? '').trim().slice(0, 50),
    offerCtaUrl: String(raw?.offerCtaUrl ?? base.offerCtaUrl ?? '').trim().slice(0, 600),
    colors: {
      pageBg: sanitizeColor(rawColors.pageBg, baseColors.pageBg),
      cardBg: sanitizeColor(rawColors.cardBg, baseColors.cardBg),
      cardBorder: sanitizeColor(rawColors.cardBorder, baseColors.cardBorder),
      panelBg: sanitizeColor(rawColors.panelBg, baseColors.panelBg),
      headingColor: sanitizeColor(rawColors.headingColor, baseColors.headingColor),
      textColor: sanitizeColor(rawColors.textColor, baseColors.textColor),
      mutedColor: sanitizeColor(rawColors.mutedColor, baseColors.mutedColor),
      accentColor: sanitizeColor(rawColors.accentColor, baseColors.accentColor),
      accentTextColor: sanitizeColor(rawColors.accentTextColor, baseColors.accentTextColor),
      inputBg: sanitizeColor(rawColors.inputBg, baseColors.inputBg),
      inputBorder: sanitizeColor(rawColors.inputBorder, baseColors.inputBorder),
      inputText: sanitizeColor(rawColors.inputText, baseColors.inputText),
      offerBg: sanitizeColor(rawColors.offerBg, baseColors.offerBg),
      offerText: sanitizeColor(rawColors.offerText, baseColors.offerText),
      offerAccent: sanitizeColor(rawColors.offerAccent, baseColors.offerAccent),
      buttonHoverBg: sanitizeColor(rawColors.buttonHoverBg, baseColors.buttonHoverBg),
    },
  };
}

export function sanitizeLoginPanelsConfig(
  raw?: Partial<LoginPanelsConfig>,
  existing?: Partial<LoginPanelsConfig>,
): LoginPanelsConfig {
  return {
    admin: sanitizeLoginPortalConfig('admin', raw?.admin, existing?.admin),
    customer: sanitizeLoginPortalConfig('customer', raw?.customer, existing?.customer),
    vendor: sanitizeLoginPortalConfig('vendor', raw?.vendor, existing?.vendor),
  };
}
