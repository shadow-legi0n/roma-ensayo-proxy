// Copy src/ to dist/, stamping a version into URLs so browsers and the service worker never serve stale files.
import { cpSync, rmSync, readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { join } from 'node:path';
let v;
try { v = execSync('git rev-parse --short HEAD').toString().trim() + '-' + Date.now().toString(36); } catch { v = Date.now().toString(36); }
rmSync('dist', { recursive: true, force: true });
cpSync('src', 'dist', { recursive: true });
const walk = d => readdirSync(d).flatMap(f => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
for (const f of walk('dist')) {
  if (!/\.(html|js|css|webmanifest)$/.test(f)) continue;
  let s = readFileSync(f, 'utf8');
  if (s.includes('__V__')) s = s.replaceAll('__V__', v);
  // version-stamp relative module imports so every release fetches fresh modules
  if (f.endsWith('.js')) s = s.replace(/(from\s+'|import\(')(\.{1,2}\/[^']+\.js)'/g, `$1$2?v=${v}'`);
  writeFileSync(f, s);
}
writeFileSync('dist/version.json', JSON.stringify({ v }));
console.log('built', v);
