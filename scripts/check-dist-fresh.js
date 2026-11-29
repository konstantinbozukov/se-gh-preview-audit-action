#!/usr/bin/env node
const { execSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const dist = path.join(__dirname, '..', 'dist', 'index.js');
if (!fs.existsSync(dist)) {
  console.error('dist/index.js is missing; run npm run build');
  process.exit(1);
}

const before = fs.readFileSync(dist);
execSync('npm run build', { stdio: 'inherit', cwd: path.join(__dirname, '..') });
const after = fs.readFileSync(dist);

if (!before.equals(after)) {
  console.error('dist/index.js is stale — rebuild changed the bundle. Commit the updated dist.');
  process.exit(1);
}

console.log('dist/index.js is up to date');