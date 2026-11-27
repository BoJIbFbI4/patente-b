'use strict';
// Progress lives in localStorage. Every read is validated: a corrupt or foreign value falls back to defaults.
(function (g) {
  const PB = g.PB;
  const KEY = 'patenteb.v1';
  // Leitner boxes: days until a question comes back after a right answer in box 1..5.
  PB.INTERVALS = [0, 1, 3, 7, 14, 30];
  PB.MASTERED_BOX = 3;
  const EXAMS_CAP = 60;
  const DAYS_CAP = 400;

  const defaults = () => ({
    v: 1,
    lang: 'ru',
    trans: 'tap',
    tts: true,
    examItalianOnly: true,
    q: {},
    subs: {},
    exams: [],
    read: {},
    days: {},
  });

  const isInt = Number.isInteger;
  const validQ = (r) => Array.isArray(r) && r.length === 4 && r.every(isInt) && r[0] >= 0 && r[0] <= 5;
  const validSub = (s) => !!s && typeof s === 'object' && isInt(s.best) && isInt(s.last) && isInt(s.n) && isInt(s.at);
  const validExam = (e) =>
    !!e && typeof e === 'object' && isInt(e.at) && isInt(e.errors) && isInt(e.total) && isInt(e.secs) &&
    typeof e.passed === 'boolean' && Array.isArray(e.wrong) && e.wrong.every((x) => typeof x === 'string');

  const pickValid = (obj, ok) => {
    const out = {};
    if (obj && typeof obj === 'object' && !Array.isArray(obj)) for (const k of Object.keys(obj)) if (ok(obj[k])) out[k] = obj[k];
    return out;
  };

  PB.sanitize = (raw) => {
    const d = defaults();
    if (!raw || typeof raw !== 'object' || raw.v !== 1) return d;
    return {
      v: 1,
      lang: ['it', 'ru', 'both'].includes(raw.lang) ? raw.lang : 'ru',
      trans: ['tap', 'always', 'off'].includes(raw.trans) ? raw.trans : d.trans,
      tts: typeof raw.tts === 'boolean' ? raw.tts : d.tts,
      examItalianOnly: typeof raw.examItalianOnly === 'boolean' ? raw.examItalianOnly : d.examItalianOnly,
      q: pickValid(raw.q, validQ),
      subs: pickValid(raw.subs, validSub),
      exams: Array.isArray(raw.exams) ? raw.exams.filter(validExam).slice(-EXAMS_CAP) : [],
      read: pickValid(raw.read, isInt),
      days: pickValid(raw.days, isInt),
    };
  };

  PB.store = {
    load() {
      try {
        return PB.sanitize(JSON.parse(g.localStorage.getItem(KEY)));
      } catch (e) {
        return defaults();
      }
    },
    save(state) {
      try {
        g.localStorage.setItem(KEY, JSON.stringify(state));
        return true;
      } catch (e) {
        return false;
      }
    },
    defaults,

    // One answer: moves the question between Leitner boxes. A wrong answer sends it back to box 0, due today.
    grade(state, qid, correct, day) {
      const [box, , seen, wrong] = state.q[qid] || [0, 0, 0, 0];
      const nb = correct ? Math.min(5, box + 1) : 0;
      state.q[qid] = [nb, day + PB.INTERVALS[nb], seen + 1, wrong + (correct ? 0 : 1)];
      state.days[day] = (state.days[day] || 0) + 1;
      const keys = Object.keys(state.days);
      if (keys.length > DAYS_CAP) for (const k of keys.sort((a, b) => a - b).slice(0, keys.length - DAYS_CAP)) delete state.days[k];
    },

    recordQuiz(state, subId, right, total, now) {
      const pct = Math.round((100 * right) / total);
      const rec = state.subs[subId] || { best: 0, last: 0, n: 0, at: 0 };
      state.subs[subId] = { best: Math.max(rec.best, pct), last: pct, n: rec.n + 1, at: now };
      return pct;
    },

    recordExam(state, exam) {
      state.exams.push(exam);
      if (state.exams.length > EXAMS_CAP) state.exams.splice(0, state.exams.length - EXAMS_CAP);
    },

    // Stats for any list of questions: how many were seen, are known (last answer right) and mastered.
    stats(state, questions, day) {
      let seen = 0, known = 0, mastered = 0, due = 0, mistakes = 0;
      for (const q of questions) {
        const r = state.q[q.id];
        if (!r) continue;
        seen++;
        if (r[0] >= 1) known++;
        if (r[0] >= PB.MASTERED_BOX) mastered++;
        if (r[1] <= day && r[0] < 5) due++;
        if (r[0] === 0 && r[3] > 0) mistakes++;
      }
      return { total: questions.length, seen, known, mastered, due, mistakes };
    },

    // Questions answered wrong whose last answer is still wrong, worst first.
    mistakes(state, questions) {
      return questions
        .filter((q) => { const r = state.q[q.id]; return r && r[0] === 0 && r[3] > 0; })
        .sort((a, b) => state.q[b.id][3] - state.q[a.id][3]);
    },

    due(state, questions, day) {
      return questions
        .filter((q) => { const r = state.q[q.id]; return r && r[1] <= day && r[0] < 5; })
        .sort((a, b) => state.q[a.id][0] - state.q[b.id][0] || state.q[a.id][1] - state.q[b.id][1]);
    },

    streak(state, day) {
      let n = 0;
      let d = state.days[day] ? day : day - 1;
      while (state.days[d]) { n++; d--; }
      return n;
    },

    // Backup code: the state as base64 JSON, so it survives copy/paste through chat apps and notes.
    exportCode(state) {
      const bytes = new TextEncoder().encode(JSON.stringify(state));
      let bin = '';
      for (const b of bytes) bin += String.fromCharCode(b);
      return 'PB1:' + g.btoa(bin);
    },
    importCode(code) {
      const m = /^PB1:([A-Za-z0-9+/=\s]+)$/.exec(String(code).trim());
      if (!m) return null;
      try {
        const bin = g.atob(m[1].replace(/\s+/g, ''));
        const raw = JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0))));
        return raw && raw.v === 1 ? PB.sanitize(raw) : null;
      } catch (e) {
        return null;
      }
    },
  };
})(globalThis);
