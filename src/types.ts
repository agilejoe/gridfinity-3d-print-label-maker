export type MountStyle = 'flat' | 'slide-tab' | 'angled';

export type ReliefStyle = 'embossed' | 'inlay' | 'debossed';

export type BinSizePreset = '1U' | '2U' | '3U' | '4U' | 'custom';

export type LayoutMode = 'icon-left' | 'icon-right' | 'text-only' | 'stacked';

export type FontChoice = 'atkinson_bold' | 'b612_bold' | 'barlow_condensed_bold';

export type IconCategory =
  | 'all'
  | 'screws'
  | 'nuts'
  | 'washers'
  | 'fasteners-other'
  | 'electronics'
  | 'tools'
  | 'general';

export interface HardwareIcon {
  id: string;
  name: string;
  shortName: string;
  category: Exclude<IconCategory, 'all'>;
  standard?: string; // e.g., "DIN 912 / ISO 4762"
  defaultLabel?: string; // e.g., "M3x12"
  defaultSubtitle?: string; // e.g., "ISO 4762"
  viewBox: string; // e.g., "0 0 24 24"
  /** Crisp, filled SVG paths designed for clean 3D extrusion on a 0.4mm nozzle */
  svgContent: string;
}

export interface LabelColors {
  base: string;
  text: string;
  icon: string;
  border: string;
}

export interface LabelConfig {
  // 1. Label Type & Geometry
  mountStyle: MountStyle;
  reliefStyle: ReliefStyle;
  binPreset: BinSizePreset;
  width: number; // mm
  height: number; // mm
  baseThickness: number; // mm
  reliefDepth: number; // mm (positive value; sign determined by reliefStyle)
  cornerRadius: number; // mm
  showBorder: boolean;
  borderWidth: number; // mm
  nozzleDiameter: number; // mm (default 0.4)
  embedPrintSettings: boolean; // embed per-object Arachne/ironing settings in 3MF

  // Slide-tab specific options (mm)
  tabLipDepth: number; // retention lip height along top/bottom back edge
  tabLipThickness: number; // thickness of back flange
  tabClearance: number; // visual/fit note

  // Angled specific option
  wedgeAngle: number; // degrees (e.g., 12)

  // 2. Hardware / Icon
  iconId: string | 'none' | 'custom';
  customSvg: string | null;
  customSvgName: string | null;
  iconScale: number; // 0.5 - 1.3 multiplier
  showStandardCode: boolean;
  standardCode: string; // e.g. "ISO 4762"

  // 3. Actual Label Text
  primaryText: string;
  secondaryText: string;
  sections?: 1 | 2 | 3 | 4; // split 1 continuous label for multi-compartment bins
  sectionTexts?: string[]; // text per section when sections > 1
  showDividers?: boolean; // vertical divider lines between sections
  layoutMode: LayoutMode;
  fontChoice: FontChoice;
  fontSize: number; // mm (auto-fit capped)
  secondaryFontSize: number; // mm
  autoFitText: boolean;

  // Filament Colors (used for 3D preview + 3MF material colors)
  colors: LabelColors;
}

export interface SizePresetInfo {
  id: Exclude<BinSizePreset, 'custom'>;
  label: string;
  width: number;
  height: number;
  description: string;
}

export interface PrintabilityCheck {
  id: string;
  level: 'ok' | 'warn';
  message: string;
}

export interface BatchItem {
  id: string;
  config: LabelConfig;
}

export interface BatchLayoutOptions {
  plateWidth: number; // mm (e.g., 180, 256, 330)
  plateDepth: number; // mm (e.g., 180, 256, 320)
  gap: number; // mm between labels
  /** Max labels per row (0 = Auto balanced grid) */
  maxColumns?: number;
}
