// Usage: node scripts/build-android.mjs debug|release
// debug   -> android/app/build/outputs/apk/debug/app-debug.apk
// release -> android/app/build/outputs/bundle/release/app-release.aab (signed with the Balance Wave keystore)
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const mode = process.argv[2];
if (!['debug', 'release'].includes(mode)) { console.error('Usage: node scripts/build-android.mjs debug|release'); process.exit(1); }
const win = process.platform === 'win32';
const run = (cmd, args, cwd) => { const r = spawnSync(cmd, args, { cwd, stdio: 'inherit', shell: win }); if (r.status !== 0) process.exit(r.status || 1); };
run(win ? 'npm.cmd' : 'npm', ['run', 'build:web'], root);
run(win ? 'npx.cmd' : 'npx', ['cap', 'sync', 'android'], root);
run(win ? 'gradlew.bat' : './gradlew', [mode === 'debug' ? 'assembleDebug' : 'bundleRelease'], path.join(root, 'android'));
console.log(mode === 'debug' ? '\nAPK: android/app/build/outputs/apk/debug/app-debug.apk' : '\nAAB: android/app/build/outputs/bundle/release/app-release.aab');
