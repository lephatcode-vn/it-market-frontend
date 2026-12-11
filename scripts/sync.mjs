import { cpSync, existsSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const r = (...p) => join(ROOT, ...p);

function copyDir(from, to) {
  rmSync(to, { recursive: true, force: true });
  mkdirSync(dirname(to), { recursive: true });
  cpSync(from, to, { recursive: true });
}

const leaflet = r('node_modules', 'leaflet', 'dist');
mkdirSync(r('shared', 'map', 'leaflet'), { recursive: true });
cpSync(join(leaflet, 'leaflet.js'), r('shared', 'map', 'leaflet', 'leaflet.js'));
cpSync(join(leaflet, 'leaflet.css'), r('shared', 'map', 'leaflet', 'leaflet.css'));

const fontFiles = [];
for (const w of [400, 500, 600, 700, 900]) {
  for (const s of ['vietnamese', 'latin']) fontFiles.push(['@fontsource/be-vietnam-pro', `be-vietnam-pro-${s}-${w}-normal.woff2`]);
}
for (const s of ['vietnamese', 'latin']) {
  fontFiles.push(['@fontsource-variable/lexend', `lexend-${s}-wght-normal.woff2`]);
  fontFiles.push(['@fontsource-variable/jetbrains-mono', `jetbrains-mono-${s}-wght-normal.woff2`]);
}

const targets = [
  {
    name: 'vanilla',
    data: r('vanilla', 'data'),
    lib: r('vanilla', 'lib'),
    map: r('vanilla', 'map'),
    api: r('vanilla', 'api'),
    css: r('vanilla', 'assets', 'css', 'shared'),
    fonts: r('vanilla', 'assets', 'fonts')
  },
  {
    name: 'vue',
    data: r('vue', 'public', 'data'),
    lib: r('vue', 'src', 'shared', 'lib'),
    map: r('vue', 'public', 'map'),
    api: r('vue', 'api'),
    css: r('vue', 'src', 'shared', 'styles'),
    fonts: r('vue', 'public', 'assets', 'fonts')
  }
];

for (const t of targets) {
  if (!existsSync(dirname(t.data))) continue;
  copyDir(r('data'), t.data);
  copyDir(r('shared', 'lib'), t.lib);
  copyDir(r('shared', 'map'), t.map);
  copyDir(r('shared', 'api'), t.api);
  copyDir(r('shared', 'styles'), t.css);
  rmSync(t.fonts, { recursive: true, force: true });
  mkdirSync(t.fonts, { recursive: true });
  for (const [pkg, file] of fontFiles) cpSync(r('node_modules', pkg, 'files', file), join(t.fonts, file));
  if (t.name === 'vue') copyDir(r('shared', 'lib'), r('vue', 'public', 'lib'));
  const staticTarget = t.name === 'vanilla' ? r('vanilla') : r('vue', 'public');
  cpSync(r('shared', 'static'), staticTarget, { recursive: true });
  for (const dir of [t.lib, t.map, t.api]) {
    for (const f of readdirSync(dir)) if (f === '.gitkeep') rmSync(join(dir, f));
  }
  console.log(`sync: ${t.name}`);
}
