#!/usr/bin/env node
// Crée les archives « code source » de Kervan dans release/ :
//   release/Kervan-<version>-source.tar.gz
//   release/Kervan-<version>-source.zip
// Contenu : tout le nécessaire pour compiler et lancer le jeu
// (sans node_modules, dist ni release).
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const root = path.join(__dirname, '..');
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const version = pkg.version;
const releaseDir = path.join(root, 'release');
fs.mkdirSync(releaseDir, { recursive: true });

const ITEMS = [
  'package.json',
  'package-lock.json',
  'README.md',
  'LICENSE',
  'index.html',
  'vite.config.ts',
  'tsconfig.json',
  'tailwind.config.js',
  'postcss.config.js',
  '.gitignore',
  'src',
  'electron',
  'scripts',
  'build',
];

const topName = `Kervan-${version}-source`;
const stage = fs.mkdtempSync(path.join(os.tmpdir(), 'kervan-source-'));
const dest = path.join(stage, topName);
fs.mkdirSync(dest, { recursive: true });
for (const item of ITEMS) {
  const src = path.join(root, item);
  if (!fs.existsSync(src)) continue;
  fs.cpSync(src, path.join(dest, item), { recursive: true });
}

const tarOut = path.join(releaseDir, `${topName}.tar.gz`);
const zipOut = path.join(releaseDir, `${topName}.zip`);
execFileSync('tar', ['-czf', tarOut, '-C', stage, topName]);
execFileSync('zip', ['-r', '-q', zipOut, topName], { cwd: stage });
fs.rmSync(stage, { recursive: true, force: true });
for (const f of [tarOut, zipOut]) {
  console.log(`Archive source créée : release/${path.basename(f)} (${(fs.statSync(f).size / 1024).toFixed(0)} Ko)`);
}
