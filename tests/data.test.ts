import { test, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { index } from '../src/lib/content';

const ROOT = path.join(__dirname, '..');
const read = (f: string) => JSON.parse(fs.readFileSync(path.join(ROOT, 'src/data', f), 'utf8'));
const C = index(read('chapters.json'), read('bank.json'), read('lessons.json'), read('glossary.json'));

test('the bank is the 21/09/2026 ministerial list: 7,020 statements in 25 chapters', () => {
  expect(C.chapters).toHaveLength(25);
  expect(C.all).toHaveLength(7020);
  expect(C.bank.count).toBe(7020);
  expect(C.byId.size).toBe(C.all.length);
  expect(C.all.every((q) => typeof q.a === 'boolean' && q.it.length > 10)).toBe(true);
});

test('every statement belongs to a subsection of its chapter, and every figure file exists', () => {
  for (const c of C.chapters) {
    const subs = new Set(c.subs.map((s) => s.id));
    for (const q of C.byChapter.get(c.id)!) expect(subs.has(q.sub), `${q.id} -> ${q.sub}`).toBe(true);
    for (const s of c.subs) expect(s.id).toMatch(new RegExp(`^${c.id}\\.\\d+$`));
  }
  for (const fig of new Set(C.all.map((q) => q.fig).filter(Boolean))) expect(fs.existsSync(path.join(ROOT, 'public/img/q', `${fig}.jpg`)), fig!).toBe(true);
});

test('every statement has a Russian translation that keeps its numbers', () => {
  expect(C.all.filter((q) => !/[а-яё]/i.test(q.ru)).map((q) => q.id)).toEqual([]);
  // cm3 is written cm³ in Russian; digits glued to letters are typos in the official text ("riprodott0").
  const nums = (s: string) => (s.replace(/cm3\b/g, 'cm').match(/(?<![\p{L}])\d+(?:[.,]\d+)?/gu) ?? []).map((n) => n.replace(',', '.'));
  expect(C.all.filter((q) => nums(q.it).some((n) => !nums(q.ru).includes(n))).map((q) => `${q.id}: ${q.it} | ${q.ru}`)).toEqual([]);
});

test('every quesito has a bilingual explanation, and nothing quotes money', () => {
  for (const id of new Set(C.all.map((q) => q.quesito))) {
    const ex = C.quesiti[id];
    expect(ex, `quesito ${id}`).toBeTruthy();
    expect(ex.every((x) => typeof x === 'string' && x.length > 1)).toBe(true);
    expect(ex[1] + ex[3]).toMatch(/[а-яё]/i);
  }
  // Fines are revalued on 1/1/2027, so lessons must not quote them.
  expect(JSON.stringify([C.quesiti, C.lessons, C.info])).not.toMatch(/€|(?<![\p{L}])(euro|евро)(?![\p{L}])/iu);
});

test('every subsection has a lesson whose figures exist, plus the two info lessons', () => {
  for (const c of C.chapters) for (const s of c.subs) {
    const l = C.lessons[s.id];
    expect(l && l.blocks.length >= 3, `lesson ${s.id}`).toBe(true);
    for (const b of l.blocks) if (b.t === 'img') for (const i of b.items!) expect(fs.existsSync(path.join(ROOT, 'public/img/q', `${i.fig}.jpg`)), `${s.id}: ${i.fig}`).toBe(true);
  }
  expect(C.info.novita && C.info.esame).toBeTruthy();
});

test('every lesson block carries the fields its type renders', () => {
  const blocks = [...Object.values(C.lessons), ...Object.values(C.info)].flatMap((l) => l.blocks);
  for (const b of blocks) {
    if (['p', 'h', 'tip', 'warn'].includes(b.t)) expect(b.it && b.ru, JSON.stringify(b)).toBeTruthy();
    else expect(b.items?.length && b.items.every((i) => i.it && i.ru && (b.t !== 'img' || i.fig)), JSON.stringify(b)).toBeTruthy();
  }
});
