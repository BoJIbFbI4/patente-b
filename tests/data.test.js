'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { PB, ROOT } = require('./_load');

const all = PB.allQuestions();

test('the bank is the 21/09/2026 ministerial list: 7,020 statements in 25 chapters', () => {
  assert.equal(PB.chapters.length, 25);
  assert.equal(all.length, 7020);
  assert.equal(PB.BANK.count, 7020);
  assert.equal(new Set(all.map((q) => q.id)).size, all.length);
  assert.ok(all.every((q) => typeof q.id === 'string' && typeof q.a === 'boolean' && q.it.length > 10));
});

test('every statement belongs to a subsection of its chapter, and every figure file exists', () => {
  for (const c of PB.chapters) {
    const subs = new Set(c.subs.map((s) => s.id));
    for (const q of PB.questions[c.id]) assert.ok(subs.has(q.sub), `${q.id} -> ${q.sub}`);
    for (const s of c.subs) assert.match(s.id, new RegExp(`^${c.id}\\.\\d+$`));
  }
  for (const img of new Set(all.map((q) => q.img).filter(Boolean))) assert.ok(fs.existsSync(path.join(ROOT, img)), img);
});

test('every statement has a Russian translation that keeps its numbers', () => {
  const missing = all.filter((q) => !/[а-яё]/i.test(q.ru || ''));
  assert.equal(missing.length, 0, `${missing.length} without Russian, e.g. ${missing.slice(0, 3).map((q) => q.id)}`);
  // cm3 is written cm³ in Russian, so the unit's 3 is not a number to keep.
  // Digits glued to letters are typos in the official text ("riprodott0"), not numbers.
  const nums = (s) => (s.replace(/cm3\b/g, 'cm').match(/(?<![\p{L}])\d+(?:[.,]\d+)?/gu) || []).map((n) => n.replace(',', '.'));
  const lost = all.filter((q) => nums(q.it).some((n) => !nums(q.ru).includes(n)));
  assert.deepEqual(lost.map((q) => `${q.id}: ${q.it} | ${q.ru}`), []);
});

test('every quesito has a bilingual explanation and no money amounts', () => {
  const qids = new Set(all.map((q) => q.quesito));
  for (const id of qids) {
    const ex = PB.quesiti[id];
    assert.ok(ex, `quesito ${id} has no explanation`);
    assert.ok(ex.every((x) => typeof x === 'string' && x.length > 1), `quesito ${id}`);
    assert.match(ex[1] + ex[3], /[а-яё]/i);
  }
  const text = JSON.stringify([PB.quesiti, PB.lessons, PB.info]);
  assert.ok(!/€|\beuro\b|\bевро\b/i.test(text), 'lessons must not quote fines in money: they are revalued on 1/1/2027');
});

test('every subsection has a lesson whose figures exist', () => {
  for (const c of PB.chapters) for (const s of c.subs) {
    const l = (PB.lessons[c.id] || {})[s.id];
    assert.ok(l && l.blocks.length >= 3, `lesson ${s.id}`);
    for (const b of l.blocks) if (b.t === 'img') for (const i of b.items) assert.ok(fs.existsSync(path.join(ROOT, 'img/q', `${i.fig}.jpg`)), `${s.id}: ${i.fig}`);
  }
  assert.ok(PB.info.novita && PB.info.esame);
});
