import { HardwareIcon, IconCategory } from '../types';

export const ICON_CATEGORIES: { id: IconCategory; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'screws', label: 'Screws & Bolts' },
  { id: 'nuts', label: 'Nuts' },
  { id: 'washers', label: 'Washers' },
  { id: 'fasteners-other', label: 'Inserts & More' },
  { id: 'electronics', label: 'Electronics' },
  { id: 'tools', label: 'Tools' },
  { id: 'general', label: 'General' },
];

/**
 * All SVG icons are authored as bold, solid filled silhouettes inside a 24x24 viewBox
 * with clean minimum wall/gap proportions so Three.js SVGLoader extrudes watertight
 * geometry that prints crisply on a 0.4 mm nozzle.
 */
export const HARDWARE_ICONS: HardwareIcon[] = [
  // === SCREWS & BOLTS ===
  {
    id: 'socket-head',
    name: 'Socket Head Cap Screw',
    shortName: 'SHCS',
    category: 'screws',
    standard: 'DIN 912',
    defaultLabel: 'M3x12',
    defaultSubtitle: 'DIN 912',
    viewBox: '0 0 24 24',
    svgContent: `
      <rect x="2" y="6" width="6" height="12" rx="1" fill="currentColor"/>
      <path d="M8.5 9H11V8H12.6V9H14.2V8H15.8V9H17.4V8H19V9H21.5V15H19V16H17.4V15H15.8V16H14.2V15H12.6V16H11V15H8.5Z" fill="currentColor"/>
    `,
  },
  {
    id: 'button-head',
    name: 'Button Head Screw',
    shortName: 'BHCS',
    category: 'screws',
    standard: 'ISO 7380',
    defaultLabel: 'M3x10',
    defaultSubtitle: 'ISO 7380',
    viewBox: '0 0 24 24',
    svgContent: `
      <path d="M8 5.5C4.2 5.5 2 8.4 2 12s2.2 6.5 6 6.5h0.5v-13H8z" fill="currentColor"/>
      <path d="M9 9H11.5V8H13.1V9H14.7V8H16.3V9H17.9V8H19.5V9H21.5V15H19.5V16H17.9V15H16.3V16H14.7V15H13.1V16H11.5V15H9Z" fill="currentColor"/>
    `,
  },
  {
    id: 'countersunk',
    name: 'Countersunk / Flat Head',
    shortName: 'FHCS',
    category: 'screws',
    standard: 'DIN 7991',
    defaultLabel: 'M3x12',
    defaultSubtitle: 'DIN 7991',
    viewBox: '0 0 24 24',
    svgContent: `
      <path d="M2.5 4.5L9 9H11.5V8H13.1V9H14.7V8H16.3V9H17.9V8H19.5V9H21.5V15H19.5V16H17.9V15H16.3V16H14.7V15H13.1V16H11.5V15H9L2.5 19.5Z" fill="currentColor"/>
    `,
  },
  {
    id: 'hex-bolt',
    name: 'Hex Head Bolt',
    shortName: 'Hex Bolt',
    category: 'screws',
    standard: 'DIN 933',
    defaultLabel: 'M6x20',
    defaultSubtitle: 'DIN 933',
    viewBox: '0 0 24 24',
    svgContent: `
      <rect x="2" y="5" width="5.5" height="14" rx="1" fill="currentColor"/>
      <path d="M8 8.8H11V7.8H12.8V8.8H14.5V7.8H16.3V8.8H18V7.8H19.8V8.8H22V15.2H19.8V16.2H18V15.2H16.3V16.2H14.5V15.2H12.8V16.2H11V15.2H8Z" fill="currentColor"/>
    `,
  },
  {
    id: 'grub-screw',
    name: 'Grub / Set Screw',
    shortName: 'Set Screw',
    category: 'screws',
    standard: 'DIN 916',
    defaultLabel: 'M3x6',
    defaultSubtitle: 'DIN 916',
    viewBox: '0 0 24 24',
    svgContent: `
      <path d="M3 7.5H6V6.2H7.8V7.5H10.2V6.2H12V7.5H14.4V6.2H16.2V7.5H20L22.5 12L20 16.5H16.2V17.8H14.4V16.5H12V17.8H10.2V16.5H7.8V17.8H6V16.5H3Z" fill="currentColor"/>
    `,
  },
  {
    id: 'wood-screw',
    name: 'Wood / Self-Tapping Screw',
    shortName: 'Wood',
    category: 'screws',
    standard: 'DIN 7982',
    defaultLabel: '#8x1"',
    defaultSubtitle: 'SELF-TAP',
    viewBox: '0 0 24 24',
    svgContent: `
      <path d="M2 5L7.5 8.8H10V7.8H11.6V9.2L13.5 9.4V8.2H15.1V9.6L17 9.8V9H18.5V10L22.5 12L18.5 14V15H17V14.2L15.1 14.4V15.8H13.5V14.6L11.6 14.8V16.2H10V15.2H7.5L2 19Z" fill="currentColor"/>
    `,
  },

  // === NUTS ===
  {
    id: 'hex-nut',
    name: 'Hex Nut',
    shortName: 'Hex Nut',
    category: 'nuts',
    standard: 'DIN 934',
    defaultLabel: 'M3 NUT',
    defaultSubtitle: 'DIN 934',
    viewBox: '0 0 24 24',
    svgContent: `
      <path fill-rule="evenodd" d="M12 2.5L20.5 7.25V16.75L12 21.5L3.5 16.75V7.25L12 2.5ZM12 8A4 4 0 1 0 12 16A4 4 0 1 0 12 8Z" fill="currentColor"/>
    `,
  },
  {
    id: 'lock-nut',
    name: 'Nyloc / Lock Nut',
    shortName: 'Nyloc',
    category: 'nuts',
    standard: 'DIN 985',
    defaultLabel: 'M3 LOCK',
    defaultSubtitle: 'DIN 985',
    viewBox: '0 0 24 24',
    svgContent: `
      <path fill-rule="evenodd" d="M6.5 4H17.5C19 4 20 5 20 6.5V8H4V6.5C4 5 5 4 6.5 4ZM2 9.5H22V19.5H2V9.5ZM9.5 12A2.5 2.5 0 1 0 14.5 12A2.5 2.5 0 1 0 9.5 12Z" fill="currentColor"/>
    `,
  },
  {
    id: 'square-nut',
    name: 'Square Nut',
    shortName: 'Square',
    category: 'nuts',
    standard: 'DIN 557',
    defaultLabel: 'M3 SQ',
    defaultSubtitle: 'DIN 557',
    viewBox: '0 0 24 24',
    svgContent: `
      <path fill-rule="evenodd" d="M4 4H20V20H4V4ZM12 8A4 4 0 1 0 12 16A4 4 0 1 0 12 8Z" fill="currentColor"/>
    `,
  },
  {
    id: 't-nut',
    name: 'Hammer T-Nut',
    shortName: 'T-Nut',
    category: 'nuts',
    standard: '2020',
    defaultLabel: 'M4 T-NUT',
    defaultSubtitle: '2020',
    viewBox: '0 0 24 24',
    svgContent: `
      <path fill-rule="evenodd" d="M2 7H22V17H16.5V19.5H7.5V17H2V7ZM12 9.2A2.8 2.8 0 1 0 12 14.8A2.8 2.8 0 1 0 12 9.2Z" fill="currentColor"/>
    `,
  },

  // === WASHERS ===
  {
    id: 'flat-washer',
    name: 'Flat Washer',
    shortName: 'Washer',
    category: 'washers',
    standard: 'DIN 125',
    defaultLabel: 'M3 WASH',
    defaultSubtitle: 'DIN 125',
    viewBox: '0 0 24 24',
    svgContent: `
      <path fill-rule="evenodd" d="M12 2.5A9.5 9.5 0 1 0 12 21.5A9.5 9.5 0 1 0 12 2.5ZM12 7.5A4.5 4.5 0 1 1 12 16.5A4.5 4.5 0 1 1 12 7.5Z" fill="currentColor"/>
    `,
  },
  {
    id: 'spring-washer',
    name: 'Spring / Split Washer',
    shortName: 'Spring',
    category: 'washers',
    standard: 'DIN 127',
    defaultLabel: 'M3 SPR',
    defaultSubtitle: 'DIN 127',
    viewBox: '0 0 24 24',
    svgContent: `
      <path d="M14.2 2.8A9.5 9.5 0 1 1 9.8 2.8L10.6 7.4A4.8 4.8 0 1 0 13.4 7.4L14.2 2.8Z" fill="currentColor"/>
    `,
  },

  // === INSERTS & OTHER FASTENERS ===
  {
    id: 'heat-insert',
    name: 'Heat-Set Brass Insert',
    shortName: 'Insert',
    category: 'fasteners-other',
    standard: 'OD 4.6',
    defaultLabel: 'M3x4',
    defaultSubtitle: 'INSERT',
    viewBox: '0 0 24 24',
    svgContent: `
      <path fill-rule="evenodd" d="M4.5 4H19.5V8.5H18V11H19.5V15.5H18V19.5H6V15.5H4.5V11H6V8.5H4.5V4ZM12 7.5A3 3 0 1 0 12 13.5A3 3 0 1 0 12 7.5Z" fill="currentColor"/>
    `,
  },
  {
    id: 'magnet',
    name: 'Neodymium Magnet',
    shortName: 'Magnet',
    category: 'fasteners-other',
    standard: 'N52',
    defaultLabel: '6x3mm',
    defaultSubtitle: 'N52 MAG',
    viewBox: '0 0 24 24',
    svgContent: `
      <path d="M4 3H9.5V12C9.5 13.4 10.6 14.5 12 14.5C13.4 14.5 14.5 13.4 14.5 12V3H20V12C20 16.4 16.4 20 12 20C7.6 20 4 16.4 4 12V3Z" fill="currentColor"/>
    `,
  },
  {
    id: 'bearing',
    name: 'Ball Bearing',
    shortName: 'Bearing',
    category: 'fasteners-other',
    standard: '608ZZ',
    defaultLabel: '608ZZ',
    defaultSubtitle: '8x22x7',
    viewBox: '0 0 24 24',
    svgContent: `
      <path fill-rule="evenodd" d="M12 2A10 10 0 1 0 12 22A10 10 0 1 0 12 2ZM12 7.5A4.5 4.5 0 1 1 12 16.5A4.5 4.5 0 1 1 12 7.5Z" fill="currentColor"/>
      <circle cx="12" cy="4.75" r="1.4" fill="currentColor"/>
      <circle cx="12" cy="19.25" r="1.4" fill="currentColor"/>
      <circle cx="4.75" cy="12" r="1.4" fill="currentColor"/>
      <circle cx="19.25" cy="12" r="1.4" fill="currentColor"/>
    `,
  },
  {
    id: 'standoff',
    name: 'Hex Standoff',
    shortName: 'Standoff',
    category: 'fasteners-other',
    standard: 'M3',
    defaultLabel: 'M3x10',
    defaultSubtitle: 'STANDOFF',
    viewBox: '0 0 24 24',
    svgContent: `
      <rect x="7" y="4" width="10" height="16" rx="1" fill="currentColor"/>
      <rect x="9.5" y="1" width="5" height="3.5" rx="0.6" fill="currentColor"/>
      <rect x="9.5" y="19.5" width="5" height="3.5" rx="0.6" fill="currentColor"/>
    `,
  },
  {
    id: 'dowel-pin',
    name: 'Dowel / Roll Pin',
    shortName: 'Pin',
    category: 'fasteners-other',
    standard: 'DIN 7',
    defaultLabel: '3x16',
    defaultSubtitle: 'DOWEL',
    viewBox: '0 0 24 24',
    svgContent: `
      <rect x="2" y="8" width="20" height="8" rx="2.5" fill="currentColor"/>
    `,
  },
  {
    id: 'o-ring',
    name: 'O-Ring',
    shortName: 'O-Ring',
    category: 'fasteners-other',
    standard: 'NBR',
    defaultLabel: '10x2mm',
    defaultSubtitle: 'O-RING',
    viewBox: '0 0 24 24',
    svgContent: `
      <path fill-rule="evenodd" d="M12 3A9 9 0 1 0 12 21A9 9 0 1 0 12 3ZM12 6.8A5.2 5.2 0 1 1 12 17.2A5.2 5.2 0 1 1 12 6.8Z" fill="currentColor"/>
    `,
  },

  // === ELECTRONICS ===
  {
    id: 'resistor',
    name: 'Resistor',
    shortName: 'Resistor',
    category: 'electronics',
    standard: '1/4W',
    defaultLabel: '10k OHM',
    defaultSubtitle: '1/4W 1%',
    viewBox: '0 0 24 24',
    svgContent: `
      <rect x="1.5" y="10.8" width="5" height="2.4" fill="currentColor"/>
      <rect x="17.5" y="10.8" width="5" height="2.4" fill="currentColor"/>
      <rect x="5.5" y="7" width="13" height="10" rx="2" fill="currentColor"/>
    `,
  },
  {
    id: 'capacitor',
    name: 'Capacitor',
    shortName: 'Cap',
    category: 'electronics',
    standard: '16V',
    defaultLabel: '100uF',
    defaultSubtitle: '16V ELEC',
    viewBox: '0 0 24 24',
    svgContent: `
      <rect x="1.5" y="10.8" width="8.5" height="2.4" fill="currentColor"/>
      <rect x="14" y="10.8" width="8.5" height="2.4" fill="currentColor"/>
      <rect x="8.5" y="4" width="2.6" height="16" rx="0.5" fill="currentColor"/>
      <rect x="12.9" y="4" width="2.6" height="16" rx="0.5" fill="currentColor"/>
    `,
  },
  {
    id: 'led',
    name: 'LED',
    shortName: 'LED',
    category: 'electronics',
    standard: '5mm',
    defaultLabel: '5mm LED',
    defaultSubtitle: 'WHITE',
    viewBox: '0 0 24 24',
    svgContent: `
      <path d="M12 3C8.5 3 6 5.8 6 9.5V14.5H4.5V17H19.5V14.5H18V9.5C18 5.8 15.5 3 12 3Z" fill="currentColor"/>
      <rect x="8.2" y="17" width="2.2" height="5" rx="0.4" fill="currentColor"/>
      <rect x="13.6" y="17" width="2.2" height="3.8" rx="0.4" fill="currentColor"/>
    `,
  },
  {
    id: 'switch',
    name: 'Tactile Switch',
    shortName: 'Switch',
    category: 'electronics',
    standard: '6x6',
    defaultLabel: 'SWITCH',
    defaultSubtitle: '6x6mm',
    viewBox: '0 0 24 24',
    svgContent: `
      <rect x="4" y="7" width="16" height="12" rx="1.5" fill="currentColor"/>
      <rect x="8.5" y="3" width="7" height="4.5" rx="1" fill="currentColor"/>
      <rect x="2" y="10" width="2.5" height="2.4" fill="currentColor"/>
      <rect x="19.5" y="10" width="2.5" height="2.4" fill="currentColor"/>
    `,
  },
  {
    id: 'connector',
    name: 'IC / Pin Header',
    shortName: 'Header',
    category: 'electronics',
    standard: '2.54mm',
    defaultLabel: 'JST-XH',
    defaultSubtitle: '2.54mm',
    viewBox: '0 0 24 24',
    svgContent: `
      <rect x="3" y="6.5" width="18" height="11" rx="1.5" fill="currentColor"/>
      <rect x="6" y="2.5" width="2.2" height="4.5" rx="0.3" fill="currentColor"/>
      <rect x="10.9" y="2.5" width="2.2" height="4.5" rx="0.3" fill="currentColor"/>
      <rect x="15.8" y="2.5" width="2.2" height="4.5" rx="0.3" fill="currentColor"/>
      <rect x="6" y="17" width="2.2" height="4.5" rx="0.3" fill="currentColor"/>
      <rect x="10.9" y="17" width="2.2" height="4.5" rx="0.3" fill="currentColor"/>
      <rect x="15.8" y="17" width="2.2" height="4.5" rx="0.3" fill="currentColor"/>
    `,
  },
  {
    id: 'battery',
    name: 'Battery / Cell',
    shortName: 'Battery',
    category: 'electronics',
    standard: 'AA/AAA',
    defaultLabel: 'CR2032',
    defaultSubtitle: '3V CELL',
    viewBox: '0 0 24 24',
    svgContent: `
      <rect x="2" y="6.5" width="17" height="11" rx="1.5" fill="currentColor"/>
      <rect x="19" y="9.2" width="3" height="5.6" rx="0.8" fill="currentColor"/>
    `,
  },

  // === TOOLS ===
  {
    id: 'hex-key',
    name: 'Hex Key / Allen Wrench',
    shortName: 'Hex Key',
    category: 'tools',
    standard: 'METRIC',
    defaultLabel: '2.5mm',
    defaultSubtitle: 'HEX KEY',
    viewBox: '0 0 24 24',
    svgContent: `
      <path d="M5 3H19V7.5H9.5V21H5V3Z" fill="currentColor"/>
    `,
  },
  {
    id: 'wrench',
    name: 'Open Wrench',
    shortName: 'Wrench',
    category: 'tools',
    standard: '',
    defaultLabel: 'WRENCH',
    defaultSubtitle: 'TOOLS',
    viewBox: '0 0 24 24',
    svgContent: `
      <path d="M16.8 2.5C14.1 2.5 11.8 4.4 11.3 7L3.2 15.1C2 16.3 2 18.2 3.2 19.4L4.6 20.8C5.8 22 7.7 22 8.9 20.8L17 12.7C19.6 12.2 21.5 9.9 21.5 7.2C21.5 6.4 21.3 5.6 21 4.9L17.8 8.1L15.9 6.2L19.1 3C18.4 2.7 17.6 2.5 16.8 2.5Z" fill="currentColor"/>
    `,
  },
  {
    id: 'driver-bit',
    name: 'Driver Bit',
    shortName: 'Bit',
    category: 'tools',
    standard: '1/4"',
    defaultLabel: 'TORX',
    defaultSubtitle: 'T15 BIT',
    viewBox: '0 0 24 24',
    svgContent: `
      <rect x="2" y="7" width="12.5" height="10" rx="1" fill="currentColor"/>
      <polygon points="14.5,8.5 22,10.2 22,13.8 14.5,15.5" fill="currentColor"/>
    `,
  },
  {
    id: 'nozzle',
    name: '3D Printer Nozzle',
    shortName: 'Nozzle',
    category: 'tools',
    standard: '0.4mm',
    defaultLabel: '0.4mm',
    defaultSubtitle: 'NOZZLE',
    viewBox: '0 0 24 24',
    svgContent: `
      <rect x="8" y="2" width="8" height="7" rx="0.8" fill="currentColor"/>
      <rect x="5" y="9" width="14" height="5.5" rx="0.8" fill="currentColor"/>
      <polygon points="7,14.5 17,14.5 13.4,21.5 10.6,21.5" fill="currentColor"/>
    `,
  },

  // === GENERAL ===
  {
    id: 'lightning',
    name: 'Power / High Voltage',
    shortName: 'Power',
    category: 'general',
    standard: '',
    defaultLabel: 'POWER',
    defaultSubtitle: '5V / USB',
    viewBox: '0 0 24 24',
    svgContent: `
      <polygon points="13.5,2 4.5,13.5 11.2,13.5 9.8,22 19.5,10.2 12.8,10.2" fill="currentColor"/>
    `,
  },
  {
    id: 'star',
    name: 'Favorite / Misc',
    shortName: 'Star',
    category: 'general',
    standard: '',
    defaultLabel: 'MISC',
    defaultSubtitle: 'PARTS',
    viewBox: '0 0 24 24',
    svgContent: `
      <polygon points="12,2.5 14.9,8.4 21.4,9.3 16.7,13.9 17.8,20.4 12,17.3 6.2,20.4 7.3,13.9 2.6,9.3 9.1,8.4" fill="currentColor"/>
    `,
  },
  {
    id: 'gear',
    name: 'Gear / Motion',
    shortName: 'Gear',
    category: 'general',
    standard: '',
    defaultLabel: 'GEARS',
    defaultSubtitle: 'MOTION',
    viewBox: '0 0 24 24',
    svgContent: `
      <path fill-rule="evenodd" d="M9.8 2.5H14.2L15 5.4L17.6 6.8L20.3 5.5L22.5 9.3L20.2 11.2V12.8L22.5 14.7L20.3 18.5L17.6 17.2L15 18.6L14.2 21.5H9.8L9 18.6L6.4 17.2L3.7 18.5L1.5 14.7L3.8 12.8V11.2L1.5 9.3L3.7 5.5L6.4 6.8L9 5.4L9.8 2.5ZM12 8.2A3.8 3.8 0 1 0 12 15.8A3.8 3.8 0 1 0 12 8.2Z" fill="currentColor"/>
    `,
  },
  {
    id: 'box',
    name: 'Box / Spare Parts',
    shortName: 'Spares',
    category: 'general',
    standard: '',
    defaultLabel: 'SPARES',
    defaultSubtitle: 'BIN',
    viewBox: '0 0 24 24',
    svgContent: `
      <polygon points="12,2.5 21,7.2 12,11.9 3,7.2" fill="currentColor"/>
      <polygon points="2.5,8.7 11.2,13.2 11.2,21.5 2.5,17" fill="currentColor"/>
      <polygon points="21.5,8.7 12.8,13.2 12.8,21.5 21.5,17" fill="currentColor"/>
    `,
  },
];

export function getIconById(id: string): HardwareIcon | undefined {
  return HARDWARE_ICONS.find((icon) => icon.id === id);
}
