import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');

const TARGETS = [
  {
    name: 'poki',
    zipName: 'flip-and-slash-poki.zip',
    headInject: `  <script>window.__PORTAL_MODE__ = 'poki';</script>\n  <script src="https://game-cdn.poki.com/scripts/v2/poki-sdk.js"></script>`,
  },
  {
    name: 'crazygames-basic',
    zipName: 'flip-and-slash-crazygames-basic.zip',
    headInject: `  <script>window.__PORTAL_MODE__ = 'crazygames-basic';</script>`,
  },
  {
    name: 'crazygames-full',
    zipName: 'flip-and-slash-crazygames-full.zip',
    headInject: `  <script>window.__PORTAL_MODE__ = 'crazygames-full';</script>\n  <script src="https://sdk.crazygames.com/crazygames-sdk-v3.js"></script>`,
  },
];

function copyDir(src, dst) {
  fs.mkdirSync(dst, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name);
    const d = path.join(dst, entry.name);
    if (entry.isDirectory()) copyDir(s, d);
    else fs.copyFileSync(s, d);
  }
}

function zipFolder(folderPath, zipPath) {
  if (fs.existsSync(zipPath)) fs.unlinkSync(zipPath);
  if (process.platform === 'win32') {
    execFileSync('powershell.exe', [
      '-NoProfile',
      '-Command',
      `$ProgressPreference = 'SilentlyContinue'; Compress-Archive -Path '${folderPath}\\*' -DestinationPath '${zipPath}' -Force`,
    ], { stdio: 'inherit' });
  } else {
    execFileSync('zip', ['-r', zipPath, '.'], { cwd: folderPath, stdio: 'inherit' });
  }
}

fs.rmSync(distDir, { recursive: true, force: true });
fs.mkdirSync(distDir, { recursive: true });

const baseHtml = fs.readFileSync(path.join(rootDir, 'index.html'), 'utf8');

for (const t of TARGETS) {
  const outDir = path.join(distDir, t.name);
  fs.mkdirSync(outDir, { recursive: true });

  // Inject portal script strictly into <head> before style.css
  const patchedHtml = baseHtml.replace(
    '  <link rel="stylesheet" href="./style.css" />',
    `${t.headInject}\n  <link rel="stylesheet" href="./style.css" />`,
  );
  if (patchedHtml === baseHtml) {
    throw new Error(`Could not inject SDK head tag for target ${t.name}`);
  }
  fs.writeFileSync(path.join(outDir, 'index.html'), patchedHtml, 'utf8');
  fs.copyFileSync(path.join(rootDir, 'style.css'), path.join(outDir, 'style.css'));
  copyDir(path.join(rootDir, 'src'), path.join(outDir, 'src'));

  const zipPath = path.join(distDir, t.zipName);
  zipFolder(outDir, zipPath);
  const sizeKb = (fs.statSync(zipPath).size / 1024).toFixed(1);
  console.log(`Built ${t.zipName} (${sizeKb} KB)`);
}

console.log('\nAll 3 portal builds are ready in dist/');
