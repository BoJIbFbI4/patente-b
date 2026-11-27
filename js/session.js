'use strict';
// Picks the questions for a quiz or an exam. Pure functions of (state, questions, rng) so tests can replay them.
(function (g) {
  const PB = g.PB;
  PB.EXAM = { questions: 30, minutes: 20, maxErrors: 3 };
  PB.QUIZ_LEN = 20;
  PB.CHAPTER_TEST_LEN = 30;
  PB.REVIEW_LEN = 30;

  PB.allQuestions = () => PB.chapters.flatMap((c) => PB.questions[c.id] || []);
  PB.subQuestions = (subId) => {
    const ch = parseInt(subId, 10);
    return (PB.questions[ch] || []).filter((q) => q.sub === subId);
  };

  // Tests favour what she has not mastered yet: last-answer-wrong first, then never seen, then the rest.
  PB.pickForTest = (state, pool, n, rng) => {
    const rank = (q) => {
      const r = state.q[q.id];
      if (!r) return 1;
      if (r[0] === 0) return 0;
      return 2 + r[0];
    };
    const groups = {};
    for (const q of rng.shuffle(pool)) (groups[rank(q)] = groups[rank(q)] || []).push(q);
    const ordered = Object.keys(groups).sort((a, b) => a - b).flatMap((k) => groups[k]);
    return rng.shuffle(ordered.slice(0, n));
  };

  // Exam draw: one statement from every chapter, the rest at random from the whole bank.
  // shortcut: the ministry's per-chapter quota is unpublished for this bank; swap in the official table if it appears.
  PB.pickForExam = (rng, n = PB.EXAM.questions) => {
    const chs = PB.chapters.filter((c) => (PB.questions[c.id] || []).length);
    const out = chs.slice(0, n).map((c) => rng.sample(PB.questions[c.id], 1)[0]);
    const taken = new Set(out.map((q) => q.id));
    const rest = PB.allQuestions().filter((q) => !taken.has(q.id));
    return rng.shuffle(out.concat(rng.sample(rest, n - out.length)));
  };

  PB.scoreExam = (items, answers) => {
    const wrong = items.filter((q) => answers[q.id] !== q.a);
    return { errors: wrong.length, wrong, passed: wrong.length <= PB.EXAM.maxErrors };
  };

  // Words that flip the meaning of a statement; highlighting them trains careful reading.
  PB.TRAPS = ['sempre', 'mai', 'solo', 'soltanto', 'solamente', 'esclusivamente', 'unicamente', 'in ogni caso', 'comunque',
    'qualsiasi', 'qualunque', 'tutti', 'tutte', 'nessun', 'nessuno', 'nessuna', 'non', 'anche', 'almeno', 'obbligatoriamente', 'sicuramente'];
  const TRAP_RE = new RegExp(`(^|[^\\p{L}])(${PB.TRAPS.map((w) => w.replace(/ /g, '\\s+')).join('|')})(?=$|[^\\p{L}])`, 'giu');
  PB.markTraps = (escapedText) => escapedText.replace(TRAP_RE, (m, pre, w) => `${pre}<mark>${w}</mark>`);
})(globalThis);
