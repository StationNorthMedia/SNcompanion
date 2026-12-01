#!/usr/bin/env node
const fs = require('fs');
const path = require('path');

const COMPANIONS_DIR = path.join(__dirname, '..', 'public', 'companions');
const REQUIRED_FILES = [
  'companion.json',
  'persona.md',
  'roles.json',
  'preview.png',
  'base/avatar.png',
  'base/avatar_portrait.png',
  'base/background.webp',
  'face/blink.png',
  'face/viseme_1.png',
  'face/viseme_2.png',
  'face/viseme_3.png',
  'face/viseme_4.png'
];
const REQUIRED_DIRS = ['base', 'face', 'motion', 'fx', 'sfx', 'wardrobe'];

let hasErrors = false;
const dirs = fs.readdirSync(COMPANIONS_DIR, { withFileTypes: true })
  .filter(d => d.isDirectory())
  .map(d => d.name)
  .sort();

console.log(`Prüfe ${dirs.length} Companion-Pakete in ${COMPANIONS_DIR}...\n`);

for (const id of dirs) {
  const cDir = path.join(COMPANIONS_DIR, id);
  const errors = [];

  for (const d of REQUIRED_DIRS) {
    if (!fs.existsSync(path.join(cDir, d))) errors.push(`Fehlender Ordner: ${d}/`);
  }
  for (const f of REQUIRED_FILES) {
    const fp = path.join(cDir, f);
    if (!fs.existsSync(fp) || fs.statSync(fp).size === 0) {
      errors.push(`Fehlende/leere Datei: ${f}`);
    }
  }

  try {
    const meta = JSON.parse(fs.readFileSync(path.join(cDir, 'companion.json'), 'utf8'));
    if (meta.id !== id) errors.push(`companion.json id (${meta.id}) != Ordnername (${id})`);
    if (!meta.voice || !meta.features) errors.push('companion.json: voice oder features fehlen');
  } catch (e) {
    errors.push(`companion.json ungültig: ${e.message}`);
  }

  try {
    const roles = JSON.parse(fs.readFileSync(path.join(cDir, 'roles.json'), 'utf8'));
    if (!roles.scenes || Object.keys(roles.scenes).length === 0) {
      errors.push('roles.json: keine scenes definiert');
    }
  } catch (e) {
    errors.push(`roles.json ungültig: ${e.message}`);
  }

  const wardrobeCount = fs.existsSync(path.join(cDir, 'wardrobe'))
    ? fs.readdirSync(path.join(cDir, 'wardrobe')).filter(f => f.endsWith('.png')).length
    : 0;

  if (errors.length > 0) {
    hasErrors = true;
    console.log(`❌ ${id}: FEHLER`);
    errors.forEach(e => console.log(`   - ${e}`));
  } else {
    console.log(`✅ ${id}: OK (${wardrobeCount} Wardrobe-Sprites)`);
  }
}

process.exit(hasErrors ? 1 : 0);
