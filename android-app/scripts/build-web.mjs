// Builds www/ from src/template.html + src/app.jsx: offline (no CDN), EN/HE texts, Privacy policy link in "About the game".
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const www = path.join(root, 'www');
fs.rmSync(www, { recursive: true, force: true });
fs.mkdirSync(path.join(www, 'vendor'), { recursive: true });
fs.mkdirSync(path.join(www, 'fonts'), { recursive: true });
import { build } from 'esbuild';
let html = fs.readFileSync(path.join(root, 'src/template.html'), 'utf8');

const must = (cond, msg) => { if (!cond) throw new Error('build-web: ' + msg); };
const swap = (from, to) => { must(html.includes(from), 'anchor not found: ' + from.slice(0, 70)); html = html.replace(from, () => to); };

/* 1. Compile the app (src/app.jsx: React JSX, EN/HE texts, Privacy policy link) into the page */
const out = await build({ entryPoints: [path.join(root, 'src/app.jsx')], bundle: false, write: false, jsx: 'transform', target: 'es2019', logLevel: 'warning' });
const appJs = out.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
must(html.split('__APP__').length === 2, 'template needs exactly one __APP__ marker');
html = html.replace('__APP__', () => appJs);
const PRIVACY_URL = 'https://fuzzle-studio.github.io/GetTheBalanceWave/privacy-balance-wave.html';
must(appJs.includes(PRIVACY_URL), 'privacy URL missing from the app');

/* 2. Fonts: local files instead of Google Fonts (Latin + Hebrew) */
const LATIN = 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD';
const HEBREW = 'U+0590-05FF,U+200C-2010,U+20AA,U+25CC,U+FB1D-FB4F';
const fontDirs = { Assistant: ['assistant', [400, 600, 700, 800], true], 'JetBrains Mono': ['jetbrains-mono', [400, 600, 700], false] };
let fontCss = '';
for (const [fam, [pkg, weights, hebrew]] of Object.entries(fontDirs)) {
  for (const w of weights) {
    for (const [sub, range] of [['latin', LATIN], ...(hebrew ? [['hebrew', HEBREW]] : [])]) {
      const f = `${pkg}-${sub}-${w}-normal.woff2`;
      fs.copyFileSync(path.join(root, 'node_modules/@fontsource', pkg, 'files', f), path.join(www, 'fonts', f));
      fontCss += `@font-face{font-family:'${fam}';font-style:normal;font-weight:${w};font-display:swap;src:url(fonts/${f}) format('woff2');unicode-range:${range};}\n`;
    }
  }
}
fs.writeFileSync(path.join(www, 'fonts.css'), fontCss);
html = html.replace(/<link rel="preconnect"[^>]*>\s*/g, '').replace(/<link href="https:\/\/fonts\.googleapis\.com[^>]*>\s*/, '<link rel="stylesheet" href="fonts.css">\n');

/* 3. Tailwind: compile once instead of the runtime CDN script */
fs.writeFileSync(path.join(root, 'tw.config.cjs'), `module.exports={content:['./src/app.jsx','./src/template.html'],theme:{extend:{fontFamily:{sans:['Assistant','system-ui','sans-serif'],mono:['JetBrains Mono','Assistant','ui-monospace','monospace']}}}};\n`);
fs.writeFileSync(path.join(root, 'tw.in.css'), '@tailwind base;\n@tailwind components;\n@tailwind utilities;\n');
execFileSync(path.join(root, 'node_modules/.bin/tailwindcss'), ['-c', 'tw.config.cjs', '-i', 'tw.in.css', '-o', 'www/tailwind.css', '--minify'], { cwd: root, stdio: 'inherit' });
html = html.replace(/<script src="https:\/\/cdn\.tailwindcss\.com[^>]*><\/script>\s*<script>\s*tailwind\.config[\s\S]*?<\/script>/, '<link rel="stylesheet" href="tailwind.css">');

/* 4. React: local UMD files */
fs.copyFileSync(path.join(root, 'node_modules/react/umd/react.production.min.js'), path.join(www, 'vendor/react.production.min.js'));
fs.copyFileSync(path.join(root, 'node_modules/react-dom/umd/react-dom.production.min.js'), path.join(www, 'vendor/react-dom.production.min.js'));
swap('https://cdnjs.cloudflare.com/ajax/libs/react/18.3.1/umd/react.production.min.js', 'vendor/react.production.min.js');
swap('https://cdnjs.cloudflare.com/ajax/libs/react-dom/18.3.1/umd/react-dom.production.min.js', 'vendor/react-dom.production.min.js');

/* 5. Sanity: no remote resources left except the WhatsApp share link and the privacy page */
const remote = [...html.matchAll(/(?:src|href)="(https?:\/\/[^"]+)"/g)].map((m) => m[1]).filter((u) => !u.startsWith('https://api.whatsapp.com/') && u !== PRIVACY_URL);
must(remote.length === 0, 'remote resources left: ' + remote.join(', '));
fs.writeFileSync(path.join(www, 'index.html'), html);
console.log('www/ built:', (fs.statSync(path.join(www, 'index.html')).size / 1e6).toFixed(1) + ' MB index.html');
