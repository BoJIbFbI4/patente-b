'use strict';
// Classic scripts (no modules) so the app also runs from a double-clicked file:// page.
(function (g) {
  const PB = (g.PB = g.PB || {});

  PB.chapters = [];
  PB.chapterById = {};
  PB.addChapters = (list) => {
    for (const c of list) {
      PB.chapters.push(c);
      PB.chapterById[c.id] = c;
    }
  };

  // Rows are compact arrays to keep the data files small: [id, subId, it, ru, answer(1|0), figure|0, quesito]
  // Ids are strings because saved progress and runs key on them.
  PB.questions = {};
  PB.questionById = {};
  PB.addQuestions = (chapterId, rows) => {
    const list = rows.map(([id, sub, it, ru, a, fig, quesito]) => ({
      id: String(id), ch: chapterId, sub, it, ru, a: a === 1, img: fig ? `img/q/${fig}.jpg` : null, quesito: quesito || null,
    }));
    PB.questions[chapterId] = list;
    for (const q of list) PB.questionById[q.id] = q;
  };

  // Per quesito (one sign or rule, ~10 statements): titles and the rule explained, shown after an answer.
  PB.quesiti = {};
  PB.addQuesiti = (table) => Object.assign(PB.quesiti, table);

  PB.lessons = {};
  PB.addLesson = (chapterId, lesson) => {
    PB.lessons[chapterId] = lesson;
  };

  PB.info = {};

  PB.glossary = [];
  PB.addGlossary = (items) => PB.glossary.push(...items);

  PB.strings = {};
  PB.addStrings = (code, table) => {
    PB.strings[code] = Object.assign(PB.strings[code] || {}, table);
  };

  // mulberry32: tiny seeded PRNG so tests can replay any draw.
  PB.rng = (seed) => {
    let s = seed >>> 0;
    const r = () => {
      s = (s + 0x6d2b79f5) >>> 0;
      let x = s;
      x = Math.imul(x ^ (x >>> 15), x | 1);
      x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
      return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
    };
    r.int = (lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
    r.shuffle = (arr) => {
      const a = arr.slice();
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(r() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    };
    r.sample = (arr, n) => r.shuffle(arr).slice(0, n);
    return r;
  };

  PB.esc = (s) =>
    String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

  // Whole days since the epoch in local time: the unit the spaced-repetition schedule works in.
  PB.today = (now = Date.now()) => {
    const d = new Date(now);
    return Math.floor((now - d.getTimezoneOffset() * 60000) / 86400000);
  };

  PB.t = (code, key, p = {}) => {
    let v = (PB.strings[code] || {})[key];
    if (v === undefined) v = (PB.strings.it || {})[key];
    if (v === undefined) return key;
    if (typeof v === 'function') return v(p);
    return String(v).replace(/\{(\w+)\}/g, (_, k) => (p[k] === undefined ? '' : p[k]));
  };

  PB.plural = (code, n, forms) => forms[new Intl.PluralRules(code).select(n)] || forms.other || forms.many;
})(globalThis);
