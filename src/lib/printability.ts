import { LabelConfig, PrintabilityCheck } from '../types';

/**
 * Evaluates printability and emits plain-English outcome messages for the surface UI.
 * Exact mm/nozzle/layer details stay in collapsed Dimensions & Geometry and "?" HelpTips.
 */
export function evaluatePrintability(config: LabelConfig): PrintabilityCheck[] {
  const checks: PrintabilityCheck[] = [];
  const nozzle = Math.max(0.1, config.nozzleDiameter);

  // Border width vs nozzle
  if (config.showBorder) {
    const perimeters = config.borderWidth / nozzle;
    if (perimeters < 1.5) {
      checks.push({
        id: 'border-thin',
        level: 'warn',
        message: 'Border may be too thin to print cleanly — try making it wider.',
      });
    } else {
      checks.push({
        id: 'border-ok',
        level: 'ok',
        message: 'Border looks good.',
      });
    }
  }

  // Primary text legibility
  const minReadableText = nozzle === 0.4 ? 3.0 : nozzle * 7.5;
  if (config.primaryText.trim().length > 0) {
    if (config.fontSize < minReadableText) {
      checks.push({
        id: 'text-small',
        level: 'warn',
        message: 'Text may be too small to read clearly — try a shorter label or larger font.',
      });
    } else {
      checks.push({
        id: 'text-ok',
        level: 'ok',
        message: 'Text size looks readable.',
      });
    }
  }

  // Secondary text check
  if (config.secondaryText.trim().length > 0 && config.showStandardCode) {
    if (config.secondaryFontSize < 1.8 && nozzle >= 0.4) {
      checks.push({
        id: 'subtext-small',
        level: 'warn',
        message: 'Subtitle text is very small and may look fuzzy when printed.',
      });
    }
  }

  // Color depth / bleed-through check
  if (config.reliefDepth < 0.4) {
    checks.push({
      id: 'relief-shallow',
      level: 'warn',
      message: 'Color layer is thin — light colors may look faded over a dark base.',
    });
  } else {
    checks.push({
      id: 'relief-ok',
      level: 'ok',
      message: 'Good color depth.',
    });
  }

  // Base thickness sanity
  if (config.mountStyle === 'slide-tab' && config.baseThickness <= config.tabLipThickness + 0.2) {
    checks.push({
      id: 'tab-thin',
      level: 'warn',
      message: 'Label base is very thin for a slide-in tab — try increasing thickness.',
    });
  }

  return checks;
}
