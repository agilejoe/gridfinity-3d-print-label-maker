import { LabelConfig, SizePresetInfo } from '../types';

export const SIZE_PRESETS: SizePresetInfo[] = [
  {
    id: '1U',
    label: '1U',
    width: 36,
    height: 12,
    description: 'Standard 42mm bin label lip',
  },
  {
    id: '2U',
    label: '2U',
    width: 78,
    height: 12,
    description: '2-unit wide bin (84mm)',
  },
  {
    id: '3U',
    label: '3U',
    width: 120,
    height: 12,
    description: '3-unit wide bin (126mm)',
  },
  {
    id: '4U',
    label: '4U',
    width: 162,
    height: 12,
    description: '4-unit wide bin (168mm)',
  },
];

export const FILAMENT_SWATCHES = [
  { name: 'Matte Black', hex: '#1e1f22' },
  { name: 'Pure White', hex: '#f4f4f5' },
  { name: 'Signal Amber', hex: '#f59e0b' },
  { name: 'Bambu Green', hex: '#10b981' },
  { name: 'Slate Blue', hex: '#3b82f6' },
  { name: 'Safety Red', hex: '#ef4444' },
  { name: 'Cool Gray', hex: '#64748b' },
  { name: 'Yellow', hex: '#eab308' },
];

export interface ColorProfile {
  id: string;
  name: string;
  description: string;
  colors: LabelConfig['colors'];
  isCustom?: boolean;
}

export const COLOR_PROFILES: ColorProfile[] = [
  {
    id: 'mono-gray',
    name: '1-Color',
    description: 'Single-color fast print (Cool Gray)',
    colors: { base: '#64748b', text: '#64748b', icon: '#64748b', border: '#64748b' },
  },
  {
    id: 'black-white',
    name: 'Black / White',
    description: 'High-contrast 2-color',
    colors: { base: '#1e1f22', text: '#f4f4f5', icon: '#f4f4f5', border: '#f4f4f5' },
  },
  {
    id: 'white-black',
    name: 'White / Black',
    description: 'Clean light 2-color',
    colors: { base: '#f4f4f5', text: '#1e1f22', icon: '#1e1f22', border: '#1e1f22' },
  },
  {
    id: 'black-amber',
    name: 'Black / Amber',
    description: 'Classic workshop 3-color',
    colors: { base: '#1e1f22', text: '#f4f4f5', icon: '#f59e0b', border: '#f59e0b' },
  },
  {
    id: 'black-green',
    name: 'Black / Green',
    description: 'Dark 2-color accent',
    colors: { base: '#1e1f22', text: '#10b981', icon: '#10b981', border: '#10b981' },
  },
  {
    id: 'blue-white',
    name: 'Blue / White',
    description: 'Cool 2-color contrast',
    colors: { base: '#3b82f6', text: '#f4f4f5', icon: '#f4f4f5', border: '#f4f4f5' },
  },
];

export const DEFAULT_CONFIG: LabelConfig = {
  mountStyle: 'slide-tab',
  reliefStyle: 'inlay',
  binPreset: '1U',
  width: 36,
  height: 12,
  baseThickness: 1.8,
  reliefDepth: 0.6,
  cornerRadius: 1.2,
  showBorder: true,
  borderWidth: 0.8,
  nozzleDiameter: 0.4,
  embedPrintSettings: true,

  tabLipDepth: 1.4,
  tabLipThickness: 0.8,
  tabClearance: 0.2,

  wedgeAngle: 10,

  iconId: 'socket-head',
  customSvg: null,
  customSvgName: null,
  iconScale: 1.0,
  showStandardCode: true,
  standardCode: 'DIN 912',

  primaryText: 'M3x12',
  secondaryText: 'DIN 912',
  sections: 1,
  sectionTexts: ['M3x8', 'M3x12', 'NUT', 'WASH'],
  showDividers: true,
  layoutMode: 'icon-left',
  fontChoice: 'atkinson_bold',
  fontSize: 4.8,
  secondaryFontSize: 2.1,
  autoFitText: true,

  colors: {
    base: '#1e1f22',
    text: '#f4f4f5',
    icon: '#f59e0b',
    border: '#f59e0b',
  },
};

export interface LabelTemplate {
  name: string;
  description: string;
  patch: Partial<LabelConfig>;
}

export const QUICK_TEMPLATES: LabelTemplate[] = [
  {
    name: 'M3x12 SHCS',
    description: 'Socket Head Cap Screw (1U)',
    patch: {
      binPreset: '1U',
      width: 36,
      height: 12,
      iconId: 'socket-head',
      primaryText: 'M3x12',
      secondaryText: 'DIN 912',
      standardCode: 'DIN 912',
      showStandardCode: true,
      layoutMode: 'icon-left',
    },
  },
  {
    name: 'M3 Hex Nut',
    description: 'DIN 934 / ISO 4032 (1U)',
    patch: {
      binPreset: '1U',
      width: 36,
      height: 12,
      iconId: 'hex-nut',
      primaryText: 'M3 NUT',
      secondaryText: 'DIN 934',
      standardCode: 'DIN 934',
      showStandardCode: true,
      layoutMode: 'icon-left',
    },
  },
  {
    name: 'M3 Insert',
    description: 'Heat-set brass insert (1U)',
    patch: {
      binPreset: '1U',
      width: 36,
      height: 12,
      iconId: 'heat-insert',
      primaryText: 'M3x4',
      secondaryText: 'INSERT',
      standardCode: 'OD 4.6',
      showStandardCode: true,
      layoutMode: 'icon-left',
    },
  },
  {
    name: '10k Resistor',
    description: 'Through-hole 1/4W (2U)',
    patch: {
      binPreset: '2U',
      width: 78,
      height: 12,
      iconId: 'resistor',
      primaryText: '10k OHM',
      secondaryText: '1/4W 1%',
      standardCode: '',
      showStandardCode: true,
      layoutMode: 'icon-left',
    },
  },
  {
    name: 'Hex Keys',
    description: 'Metric Allen wrench set (2U)',
    patch: {
      binPreset: '2U',
      width: 78,
      height: 12,
      iconId: 'hex-key',
      primaryText: 'HEX KEYS',
      secondaryText: '1.5 - 6mm',
      standardCode: '',
      showStandardCode: true,
      layoutMode: 'icon-left',
    },
  },
];
