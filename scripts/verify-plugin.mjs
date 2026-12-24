import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const root = process.cwd();
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const pluginPath = path.join(root, 'orca_plugin', 'gridfinity_label_maker', 'gridfinity_label_maker.py');

const failures = [];
const passes = [];

function check(label, ok, detail = '') {
  if (ok) {
    passes.push(label);
    console.log(`PASS  ${label}${detail ? ` (${detail})` : ''}`);
  } else {
    failures.push(`${label}${detail ? `: ${detail}` : ''}`);
    console.error(`FAIL  ${label}${detail ? `: ${detail}` : ''}`);
  }
}

// 1. Plugin file exists and compiles cleanly
check('Plugin file exists', fs.existsSync(pluginPath));
if (fs.existsSync(pluginPath)) {
  try {
    execFileSync('python3', ['-m', 'py_compile', pluginPath], { stdio: 'pipe' });
    check('Python syntax (py_compile)', true);
  } catch (err) {
    check('Python syntax (py_compile)', false, String(err.stderr || err.message));
  }

  const py = fs.readFileSync(pluginPath, 'utf8');

  // 2. PEP 723 metadata matches package.json version
  check('PEP 723 metadata block', py.includes('[tool.orcaslicer.plugin]'));
  check(
    'Plugin version matches package.json',
    py.includes(`version = "${pkg.version}"`),
    `expected ${pkg.version}`
  );

  // 3. No unwanted subprocess / webbrowser audit triggers
  check('No webbrowser import', !/\bimport\s+webbrowser\b/.test(py));
  check('No /bin/ps subprocess call', !py.includes('/bin/ps'));

  // 4. Icon is embedded
  const iconMatch = py.match(/_ICON_B64 = "([^"]+)"/);
  check('Custom tab icon embedded', Boolean(iconMatch && iconMatch[1].length > 100));

  // 5. Embedded HTML checks
  const htmlMatch = py.match(/_HTML_B64 = """\n([\s\S]*?)\n"""/);
  check('Embedded HTML base64 block present', Boolean(htmlMatch));
  if (htmlMatch) {
    const html = Buffer.from(htmlMatch[1].replace(/\s+/g, ''), 'base64').toString('utf8');
    check('No external <script src=...> tags', !/<script[^>]+src=/i.test(html));
    check('No un-unwrapped @layer utilities', !/@layer\s+utilities/.test(html));
    check('No remote buymeacoffee script', !html.includes('cdnjs.buymeacoffee.com'));
  }
}

console.log(`\nSummary: ${passes.length} passed, ${failures.length} failed.`);
if (failures.length > 0) process.exit(1);
