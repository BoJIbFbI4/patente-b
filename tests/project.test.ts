import { test, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { t } from '../src/lib/i18n';

const ROOT = path.join(__dirname, '..');
const walk = (dir: string): string[] =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]));

test('our own code calls no outside servers (no CDN, fonts, analytics)', () => {
  const files = ['index.html', 'public/manifest.webmanifest', ...walk(path.join(ROOT, 'src')).filter((f) => /\.(tsx?|css)$/.test(f))];
  for (const f of files) {
    const text = fs.readFileSync(path.resolve(ROOT, f), 'utf8');
    expect(/https?:\/\//.test(text), `${f} contains an external URL`).toBe(false);
    expect(/\b(fetch|XMLHttpRequest|WebSocket|sendBeacon)\s*\(/.test(text), `${f} makes network calls`).toBe(false);
  }
});

test('the manifest points at icons that exist', () => {
  const m = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/manifest.webmanifest'), 'utf8'));
  expect(m.display).toBe('standalone');
  for (const icon of m.icons) expect(fs.existsSync(path.join(ROOT, 'public', icon.src)), icon.src).toBe(true);
});

test('interface strings resolve in both languages', () => {
  expect(t('ru', 'questionsN', { n: 2 })).toBe('2 вопроса');
  expect(t('it', 'questionsN', { n: 1 })).toBe('1 domanda');
  expect(t('it', 'mastered', { n: 3, t: 10 })).toBe('imparate 3 su 10');
});
