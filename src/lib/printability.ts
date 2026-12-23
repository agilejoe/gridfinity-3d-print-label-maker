import { LabelConfig, PrintabilityCheck } from '../types';

export function evaluatePrintability(config: LabelConfig): PrintabilityCheck[] {
  const checks: PrintabilityCheck[] = [];
  const nozzle = Math.max(0.1, config.nozzleDiameter);
  const layerHeight = 0.2;

  // Border width vs nozzle
  if (config.showBorder) {
    const perimeters = config.borderWidth / nozzle;
    if (perimeters < 1.5) {
      checks.push({
        id: 'border-thin',
        level: 'warn',
        message: `Border (${config.borderWidth.toFixed(1)} mm) is under 1.5× your ${nozzle} mm nozzle — try ≥ ${(nozzle * 2).toFixed(1)} mm.`,
      });
    } else {
      checks.push({
        id: 'border-ok',
        level: 'ok',
        message: `Border is ${perimeters.toFixed(1)} nozzle widths wide.`,
      });
    }
  }

  // Primary text height check for 0.4 mm nozzle legibility
  const minReadableText = nozzle === 0.4 ? 3.0 : nozzle * 7.5;
  if (config.primaryText.trim().length > 0) {
    if (config.fontSize < minReadableText) {
      checks.push({
        id: 'text-small',
        level: 'warn',
        message: `Primary text (${config.fontSize.toFixed(1)} mm) may lose detail with a ${nozzle} mm nozzle — ≥ ${minReadableText.toFixed(1)} mm recommended.`,
      });
    } else {
      checks.push({
        id: 'text-ok',
        level: 'ok',
        message: `Primary text height (${config.fontSize.toFixed(1)} mm) is crisp for ${nozzle} mm.`,
      });
    }
  }

  // Secondary text check
  if (config.secondaryText.trim().length > 0 && config.showStandardCode) {
    if (config.secondaryFontSize < 1.8 && nozzle >= 0.4) {
      checks.push({
        id: 'subtext-small',
        level: 'warn',
        message: `Subtitle (${config.secondaryFontSize.toFixed(1)} mm) is very fine for a ${nozzle} mm nozzle.`,
      });
    }
  }

  // Relief / Inlay layer count check
  const layers = config.reliefDepth / layerHeight;
  if (config.reliefDepth < 0.4) {
    checks.push({
      id: 'relief-shallow',
      level: 'warn',
      message: `Relief depth (${config.reliefDepth.toFixed(2)} mm) is under 2 layers at 0.2 mm — light colors may show bleed-through.`,
    });
  } else {
    checks.push({
      id: 'relief-ok',
      level: 'ok',
      message: `Relief depth is ~${Math.round(layers)} layers at 0.2 mm layer height.`,
    });
  }

  // Base thickness sanity
  if (config.mountStyle === 'slide-tab' && config.baseThickness <= config.tabLipThickness + 0.2) {
    checks.push({
      id: 'tab-thin',
      level: 'warn',
      message: `Base thickness should exceed flange thickness (${config.tabLipThickness.toFixed(1)} mm) by at least 0.4 mm.`,
    });
  }

  // Multi-color tip
  if (config.reliefStyle === 'inlay') {
    checks.push({
      id: 'inlay-tip',
      level: 'ok',
      message: 'Tip: Export 3MF and flip face-down on a textured PEI sheet for flush AMS prints.',
    });
  }

  return checks;
}
