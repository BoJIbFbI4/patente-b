'use strict';
// UI: hash router, views as HTML strings, one delegated click handler. All text content goes through esc().
(function (g) {
  const PB = g.PB;
  const doc = g.document;
  const esc = PB.esc;
  const icon = PB.icon;
  const RUN_KEY = 'patenteb.run';

  let S = PB.store.load();
  let run = loadRun();
  let timer = null;
  const save = () => PB.store.save(S);

  // ---------- language ----------
  const ui = () => (S.lang === 'it' ? 'it' : 'ru');
  const t = (key, p) => PB.t(ui(), key, p);
  const inline = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
  // Content in the chosen language: IT, RU, or Italian with the Russian underneath.
  const bi = (it, ru, tag = 'div', cls = '') => {
    if (S.lang === 'it' || !ru) return `<${tag} class="${cls} it-text" lang="it">${inline(it)}</${tag}>`;
    if (S.lang === 'ru') return `<${tag} class="${cls} ru-text">${inline(ru)}</${tag}>`;
    return `<${tag} class="${cls} pair"><span class="it-text" lang="it">${inline(it)}</span><span class="ru-text" style="display:block">${inline(ru)}</span></${tag}>`;
  };
  const title = (o) => (S.lang === 'it' ? o.it : S.lang === 'ru' ? o.ru || o.it : o.it);
  const subtitle = (o) => (S.lang === 'both' ? o.ru : '');

  // ---------- speech ----------
  let itVoice = null;
  const pickVoice = () => {
    if (!g.speechSynthesis) return;
    const vs = g.speechSynthesis.getVoices().filter((v) => /^it[-_]/i.test(v.lang));
    itVoice = vs.find((v) => /premium|enhanced|alice|federica|luca/i.test(v.name)) || vs[0] || null;
  };
  if (g.speechSynthesis) { pickVoice(); g.speechSynthesis.onvoiceschanged = pickVoice; }
  const speak = (text) => {
    if (!g.speechSynthesis || !S.tts) return;
    g.speechSynthesis.cancel();
    const u = new g.SpeechSynthesisUtterance(text);
    u.lang = 'it-IT';
    u.rate = 0.92;
    if (itVoice) u.voice = itVoice;
    g.speechSynthesis.speak(u);
  };
  const speakBtn = (text) =>
    S.tts && g.speechSynthesis ? `<button class="speak" data-act="speak" data-text="${esc(text)}" aria-label="${esc(t('speak'))}">${icon('speak', '')}</button>` : '';

  // ---------- progress helpers ----------
  const day = () => PB.today();
  const statsFor = (qs) => PB.store.stats(S, qs, day());
  const meter = (st) => {
    const k = st.total ? (100 * st.known) / st.total : 0;
    const m = st.total ? (100 * st.mastered) / st.total : 0;
    return `<div class="meter" role="img" aria-label="${esc(t('mastered', { n: st.mastered, t: st.total }))}"><i class="known" style="width:${k}%"></i><i class="mastered" style="width:${m}%"></i></div>`;
  };
  const chapterSubs = (c) => c.subs || [];
  const nextStep = () => {
    for (const c of PB.chapters) for (const s of chapterSubs(c)) {
      if (!S.read[s.id]) return { hash: `#/l/${s.id}`, label: `${c.id}. ${title(s)}` };
      if (!S.subs[s.id]) return { hash: `#/t/sub/${s.id}`, label: `${c.id}. ${title(s)} · ${t('test')}` };
    }
    return null;
  };

  // ---------- shell ----------
  const NAV = [
    ['#/', 'home', 'home'],
    ['#/review', 'review', 'repeat'],
    ['#/mistakes', 'mistakes', 'alert'],
    ['#/exam', 'exam', 'clock'],
    ['#/glossary', 'glossary', 'words'],
    ['#/settings', 'settings', 'gear'],
  ];
  const navLinks = (cur) => {
    const all = PB.allQuestions();
    const counts = { review: PB.store.due(S, all, day()).length, mistakes: PB.store.mistakes(S, all).length };
    return NAV.map(([h, key, ic]) => {
      const n = counts[key];
      return `<a href="${h}" ${cur === h ? 'aria-current="page"' : ''}>${icon(ic)}<span>${esc(t(key))}</span>${n ? `<span class="badge">${n}</span>` : ''}</a>`;
    }).join('');
  };
  const sideChapters = (curCh) =>
    PB.chapters.map((c) => {
      const st = statsFor(PB.questions[c.id] || []);
      return `<a href="#/c/${c.id}" ${curCh === c.id ? 'aria-current="page"' : ''}><span class="num">${c.id}</span><span>${esc(title(c))}</span>${meter(st)}</a>`;
    }).join('');

  const shell = (navKey, curCh, body) => `
    <header class="top">
      <a class="brand" href="#/">${PB.mark}<span>${esc(t('appName'))}</span></a>
      <span class="spacer"></span>
      <div class="langs" role="group" aria-label="${esc(t('langLabel'))}">
        ${['it', 'ru', 'both'].map((l) => `<button data-act="lang" data-lang="${l}" aria-pressed="${S.lang === l}">${esc(t(l === 'it' ? 'langIt' : l === 'ru' ? 'langRu' : 'langBoth'))}</button>`).join('')}
      </div>
    </header>
    <nav class="topnav" aria-label="${esc(t('home'))}">${navLinks(navKey)}</nav>
    <aside class="side">
      <nav class="nav">${navLinks(navKey)}</nav>
      <div class="side-chapters">${sideChapters(curCh)}</div>
    </aside>
    <main class="main" id="main">${body}</main>`;

  // Study blocks: chapters that belong together, in a sensible learning order.
  const SECTIONS = [
    { it: 'Le basi', ru: 'Основы', chs: [1] },
    { it: 'Segnali, segnaletica e semafori', ru: 'Знаки, разметка и светофоры', chs: [2, 3, 4, 5, 6, 7, 8, 9, 10] },
    { it: 'Norme di circolazione', ru: 'Правила движения', chs: [11, 12, 13, 14, 15, 16, 17] },
    { it: 'Sicurezza e conducente', ru: 'Безопасность и водитель', chs: [18, 19, 21, 22] },
    { it: 'Patente, documenti e responsabilità', ru: 'Права, документы и ответственность', chs: [20, 23] },
    { it: 'Veicolo e ambiente', ru: 'Автомобиль и экология', chs: [24, 25] },
  ];

  // ---------- views ----------
  const views = {};

  views.home = () => {
    const all = PB.allQuestions();
    const st = statsFor(all);
    const passed = S.exams.filter((e) => e.passed).length;
    const step = nextStep();
    const due = PB.store.due(S, all, day()).length;
    const mis = PB.store.mistakes(S, all).length;
    const sign = (c) => {
      const qs = PB.questions[c.id] || [];
      const cs = statsFor(qs);
      return `<a class="sign ${c.kind === 'signs' ? 'k-signs' : ''}" href="#/c/${c.id}">
        <span class="sign-num">${c.id}</span>
        <span class="sign-title">${esc(title(c))}</span>
        ${icon('arrow', 'sign-arrow')}
        <span class="sign-sub">${esc(subtitle(c) || t('questionsN', { n: qs.length }))}</span>
        ${meter(cs)}
      </a>`;
    };
    const sections = SECTIONS.map((sec) => {
      const chs = sec.chs.map((id) => PB.chapterById[id]).filter(Boolean);
      return chs.length ? `<section class="sec"><h3>${esc(title(sec))}${S.lang === 'both' ? ` <span class="muted">· ${esc(sec.ru)}</span>` : ''}</h3><div class="signs">${chs.map(sign).join('')}</div></section>` : '';
    }).join('');
    return `<div class="wrap wide">
      <section class="hello">
        <div><h1>${esc(t('hello'))}</h1><p class="muted">${esc(t('helloSub'))}</p></div>
        <div class="summary">
          <div class="stat"><b>${st.mastered}</b><span class="muted small">${esc(t('statMastered'))} / ${st.total}</span></div>
          <div class="stat"><b>${st.seen}</b><span class="muted small">${esc(t('statSeen'))}</span></div>
          <div class="stat"><b>${PB.store.streak(S, day())}</b><span class="muted small">${esc(t('statStreak'))}</span></div>
          <div class="stat"><b>${passed}</b><span class="muted small">${esc(t('statExams'))}</span></div>
        </div>
        <div class="actions">
          <a class="action" href="${step ? step.hash : '#/c/1'}">${icon('book')}<b>${esc(t('continue'))}</b><span>${esc(step ? step.label : t('startFirst'))}</span></a>
          <a class="action" href="#/review">${icon('repeat')}<b>${esc(t('review'))}${due ? ` <span class="badge">${due}</span>` : ''}</b><span>${esc(t('reviewSub'))}</span></a>
          <a class="action" href="#/mistakes">${icon('alert')}<b>${esc(t('mistakes'))}${mis ? ` <span class="badge">${mis}</span>` : ''}</b><span>${esc(t('mistakesSub'))}</span></a>
          <a class="action" href="#/exam">${icon('clock')}<b>${esc(t('exam'))}</b><span>${esc(t('examSub'))}</span></a>
          ${Object.keys(PB.info).map((k) => `<a class="action" href="#/i/${k}">${icon(k === 'novita' ? 'flag' : 'book')}<b>${esc(title(PB.info[k]))}</b><span>${esc(t(k === 'novita' ? 'novitaSub' : 'infoSub'))}</span></a>`).join('')}
        </div>
      </section>
      <h2>${esc(t('chapters'))}</h2>
      ${sections}
    </div>`;
  };

  views.chapter = (id) => {
    const c = PB.chapterById[id];
    if (!c) return views.home();
    const qs = PB.questions[c.id] || [];
    const st = statsFor(qs);
    const subs = chapterSubs(c).map((s) => {
      const sq = qs.filter((q) => q.sub === s.id);
      const ss = statsFor(sq);
      const rec = S.subs[s.id];
      return `<div class="sub">
        <div><div class="sub-title">${esc(title(s))}</div>${S.lang === 'both' && s.ru ? `<div class="sub-ru">${esc(s.ru)}</div>` : ''}</div>
        <div class="sub-btns">
          <a class="btn quiet" href="#/l/${s.id}">${icon('book')}${esc(t('lesson'))}</a>
          <a class="btn" href="#/t/sub/${s.id}">${icon('check')}${esc(t('test'))}</a>
        </div>
        ${meter(ss)}
        <div class="sub-meta">
          <span>${esc(t('questionsN', { n: sq.length }))}</span>
          ${S.read[s.id] ? `<span class="done-dot">✓ ${esc(t('lessonRead'))}</span>` : ''}
          <span>${rec ? esc(t('best', { p: rec.best })) : esc(t('notTried'))}</span>
          ${ss.mistakes ? `<span class="fail">${esc(t('mistakes'))}: ${ss.mistakes}</span>` : ''}
        </div>
      </div>`;
    }).join('');
    return `<div class="wrap wide">
      <div class="crumbs"><a href="#/">${esc(t('chapters'))}</a><span>›</span><span>${esc(t('chapter', { n: c.id }))}</span></div>
      <div class="ch-head">
        <h1>${esc(title(c))}</h1>${subtitle(c) ? `<div class="ru">${esc(c.ru)}</div>` : ''}
        ${meter(st)}
        <p class="muted small" style="margin-top:6px">${esc(t('mastered', { n: st.mastered, t: st.total }))}${st.due ? ` · ${esc(t('dueIn', { n: st.due }))}` : ''}</p>
        <div class="btn-row">
          ${chapterSubs(c).length ? `<a class="btn quiet" href="#/l/${chapterSubs(c)[0].id}">${icon('book')}${esc(t('lesson'))}</a>` : ''}
          <a class="btn" href="#/t/chapter/${c.id}">${icon('check')}${esc(t('chapterTest'))}</a>
          ${st.mistakes ? `<a class="btn ghost" href="#/t/mistakes/${c.id}">${icon('alert')}${esc(t('mistakesStart', { n: Math.min(st.mistakes, PB.REVIEW_LEN) }))}</a>` : ''}
        </div>
      </div>
      ${subs ? `<div class="subs grid">${subs}</div>` : `<div class="empty">${esc(t('soon'))}</div>`}
    </div>`;
  };

  const renderBlocks = (blocks) =>
    blocks.map((b) => {
      if (b.t === 'h') return `<h2>${esc(title(b))}</h2>${S.lang === 'both' && b.ru ? `<p class="muted">${esc(b.ru)}</p>` : ''}`;
      if (b.t === 'p') return bi(b.it, b.ru, 'div', 'blk');
      if (b.t === 'tip' || b.t === 'warn') return `<div class="tip ${b.t === 'warn' ? 'warn' : ''}">${bi(b.it, b.ru)}</div>`;
      if (b.t === 'list') return `<ul>${b.items.map((i) => bi(i.it, i.ru, 'li')).join('')}</ul>`;
      if (b.t === 'img') return `<div class="figs">${b.items.map((i) => `<figure class="fig"><img src="${esc(i.src)}" alt="${esc(i.it || '')}" loading="lazy">${i.it ? `<figcaption>${bi(i.it, i.ru)}</figcaption>` : ''}</figure>`).join('')}</div>`;
      if (b.t === 'terms') return `<ul class="terms">${b.items.map(([it, ru]) => `<li class="term"><span lang="it"><b>${esc(it)}</b></span>${S.lang !== 'it' ? `<span class="ru-text">${esc(ru)}</span>` : ''}${speakBtn(it)}</li>`).join('')}</ul>`;
      return '';
    }).join('');

  views.lesson = (subId) => {
    const ch = parseInt(subId, 10);
    const c = PB.chapterById[ch];
    if (!c) return views.home();
    const subs = chapterSubs(c);
    const idx = subs.findIndex((s) => s.id === subId);
    const s = subs[idx];
    if (!s) return views.chapter(ch);
    const lesson = (PB.lessons[ch] || {})[subId];
    if (lesson && !S.read[subId]) { S.read[subId] = Date.now(); save(); }
    const next = subs[idx + 1];
    return `<div class="wrap">
      <div class="crumbs"><a href="#/">${esc(t('chapters'))}</a><span>›</span><a href="#/c/${ch}">${esc(t('chapter', { n: ch }))}</a><span>›</span><span>${esc(t('lesson'))}</span></div>
      <h1>${esc(title(s))}</h1>${S.lang === 'both' && s.ru ? `<p class="muted">${esc(s.ru)}</p>` : ''}
      <article class="lesson">${lesson ? renderBlocks(lesson.blocks) : `<p class="muted">${esc(t('soon'))}</p>`}</article>
      <div class="btn-row">
        <a class="btn" href="#/t/sub/${s.id}">${icon('check')}${esc(t('test'))}: ${esc(title(s))}</a>
        ${next ? `<a class="btn quiet" href="#/l/${next.id}">${esc(title(next))} ${icon('arrow')}</a>` : `<a class="btn quiet" href="#/t/chapter/${ch}">${esc(t('chapterTest'))} ${icon('arrow')}</a>`}
      </div>
    </div>`;
  };

  views.info = (key) => {
    const l = PB.info[key];
    if (!l) return views.home();
    return `<div class="wrap">
      <div class="crumbs"><a href="#/">${esc(t('home'))}</a><span>›</span><span>${esc(title(l))}</span></div>
      <h1>${esc(title(l))}</h1>${S.lang === 'both' && l.ru ? `<p class="muted">${esc(l.ru)}</p>` : ''}
      <article class="lesson">${renderBlocks(l.blocks)}</article>
    </div>`;
  };

  // ---------- quiz runs ----------
  function loadRun() {
    try {
      const r = JSON.parse(g.sessionStorage.getItem(RUN_KEY));
      return r && Array.isArray(r.items) && r.items.every((id) => typeof id === 'string') ? r : null;
    } catch (e) {
      return null;
    }
  }
  const saveRun = () => { try { g.sessionStorage.setItem(RUN_KEY, JSON.stringify(run)); } catch (e) { /* private mode: run just won't survive a reload */ } };
  const clearRun = () => { run = null; stopTimer(); try { g.sessionStorage.removeItem(RUN_KEY); } catch (e) { /* ignore */ } };
  const qOf = (id) => PB.questionById[id];

  const startRun = (kind, arg) => {
    const rng = PB.rng(Date.now());
    let items = [];
    let back = '#/';
    let label = '';
    if (kind === 'sub') {
      items = PB.pickForTest(S, PB.subQuestions(arg), PB.QUIZ_LEN, rng);
      back = `#/c/${parseInt(arg, 10)}`;
      const s = chapterSubs(PB.chapterById[parseInt(arg, 10)] || {}).find((x) => x.id === arg);
      label = s ? title(s) : arg;
    } else if (kind === 'chapter') {
      items = PB.pickForTest(S, PB.questions[arg] || [], PB.CHAPTER_TEST_LEN, rng);
      back = `#/c/${arg}`;
      label = `${t('chapterTest')} ${arg}`;
    } else if (kind === 'mistakes') {
      const pool = arg ? PB.questions[arg] || [] : PB.allQuestions();
      items = PB.store.mistakes(S, pool).slice(0, PB.REVIEW_LEN);
      back = arg ? `#/c/${arg}` : '#/mistakes';
      label = t('mistakes');
    } else if (kind === 'review') {
      items = PB.store.due(S, PB.allQuestions(), day()).slice(0, PB.REVIEW_LEN);
      back = '#/review';
      label = t('review');
    } else if (kind === 'exam') {
      items = PB.pickForExam(rng);
      back = '#/exam';
      label = t('exam');
    } else if (kind === 'ids') {
      items = arg.split(',').map(qOf).filter(Boolean);
      back = '#/';
      label = t('retryWrong');
    }
    if (!items.length) return false;
    run = {
      kind, arg: arg || '', label, back, exam: kind === 'exam',
      items: items.map((q) => q.id), i: 0, answers: {}, started: Date.now(), done: false,
      italianOnly: kind === 'exam' && S.examItalianOnly !== false,
    };
    saveRun();
    return true;
  };

  const timeLeft = () => Math.max(0, run.started + PB.EXAM.minutes * 60000 - Date.now());
  const fmt = (ms) => { const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  const stopTimer = () => { if (timer) { g.clearInterval(timer); timer = null; } };
  const startTimer = () => {
    stopTimer();
    timer = g.setInterval(() => {
      if (!run || !run.exam || run.done) return stopTimer();
      const el = doc.getElementById('timer');
      const left = timeLeft();
      if (el) { el.textContent = fmt(left); el.classList.toggle('low', left < 120000); }
      if (!left) finishRun();
    }, 500);
  };

  const finishRun = () => {
    if (!run || run.done) return;
    const d = day();
    const qs = run.items.map(qOf).filter(Boolean);
    if (run.exam) {
      for (const q of qs) PB.store.grade(S, q.id, run.answers[q.id] === q.a, d);
      const sc = PB.scoreExam(qs, run.answers);
      PB.store.recordExam(S, {
        at: Date.now(), errors: sc.errors, total: qs.length, passed: sc.passed,
        secs: Math.round(Math.min(Date.now() - run.started, PB.EXAM.minutes * 60000) / 1000), wrong: sc.wrong.map((q) => q.id),
      });
    } else {
      const right = qs.filter((q) => run.answers[q.id] === q.a).length;
      if (run.kind === 'sub') PB.store.recordQuiz(S, run.arg, right, qs.length, Date.now());
      if (run.kind === 'chapter') PB.store.recordQuiz(S, `ch${run.arg}`, right, qs.length, Date.now());
    }
    save();
    run.done = true;
    stopTimer();
    saveRun();
    go('#/result');
  };

  const answerPractice = (val) => {
    const q = qOf(run.items[run.i]);
    if (!q || run.answers[q.id] !== undefined) return;
    run.answers[q.id] = val;
    PB.store.grade(S, q.id, val === q.a, day());
    save();
    saveRun();
    render();
  };
  const answerExam = (val) => {
    const q = qOf(run.items[run.i]);
    run.answers[q.id] = val;
    saveRun();
    if (run.i < run.items.length - 1) run.i++;
    render();
  };
  const move = (delta) => {
    if (!run) return;
    const q = qOf(run.items[run.i]);
    if (!run.exam && delta > 0 && run.answers[q.id] === undefined) return;
    const ni = run.i + delta;
    if (ni < 0) return;
    if (ni >= run.items.length) { if (!run.exam) finishRun(); return; }
    run.i = ni;
    saveRun();
    render();
  };

  // The rule behind a statement, written once per quesito (one sign or rule) and shown after answering.
  const explain = (q) => {
    const ex = PB.quesiti[q.quesito];
    if (!ex) return '';
    const [itT, ruT, it, ru] = ex;
    return `<div class="hint"><b>${esc(S.lang === 'ru' ? ruT : itT)}</b>${S.lang === 'both' ? ` <span class="muted">· ${esc(ruT)}</span>` : ''}${bi(it, ru)}</div>`;
  };
  const ansLabel = (v) => (v === undefined ? t('noAnswer') : v ? 'VERO' : 'FALSO');
  const questionBlock = (q, { showTrans, traps, interactive }) => {
    const itHtml = traps ? PB.markTraps(esc(q.it)) : esc(q.it);
    const ru = !!q.ru && !run.italianOnly && !(S.trans === 'off' && S.lang === 'it');
    const ruFirst = S.lang === 'ru' && ru;
    const trans = ru ? `<div class="qtrans" id="qtrans" ${showTrans ? '' : 'hidden'}>${esc(q.ru)}</div>` : '';
    const main = ruFirst
      ? `<div class="qtext">${esc(q.ru)}</div><div class="qtrans" lang="it">${itHtml} ${speakBtn(q.it)}</div>`
      : `<div class="qtext ${interactive && ru ? 'peekable' : ''}" lang="it" data-peek="1">${itHtml} ${speakBtn(q.it)}</div>${trans}
         ${ru && !showTrans && interactive ? `<button class="reveal" data-act="trans">${esc(t('showTrans'))}</button><div class="peek-hint">${esc(t('holdToPeek'))}</div>` : ''}`;
    return `<div class="qcard ${q.img ? 'has-img' : ''}">
      ${q.img ? `<div class="qimg"><img src="${esc(q.img)}" alt="" data-act="zoom"></div>` : ''}
      <div>${main}</div>
    </div>`;
  };

  views.play = () => {
    if (!run) return views.home();
    if (run.done) return views.result();
    const q = qOf(run.items[run.i]);
    const n = run.items.length;
    const a = run.answers[q.id];
    const answered = a !== undefined;
    const showTrans = !run.italianOnly && (S.lang === 'both' || S.trans === 'always' || run.showTrans === q.id);
    const dots = run.items.map((id, k) => {
      const x = qOf(id);
      const v = run.answers[id];
      const cls = run.exam ? (v !== undefined ? 'done' : '') : v === undefined ? '' : v === x.a ? 'ok' : 'bad';
      return run.exam
        ? `<button class="${cls}" data-act="goto" data-i="${k}" ${k === run.i ? 'aria-current="true"' : ''}>${k + 1}</button>`
        : `<i class="${cls} ${k === run.i ? 'cur' : ''}"></i>`;
    }).join('');
    const btn = (val) => {
      const cls = val ? 'v' : 'f';
      const pressed = a === val;
      const right = !run.exam && answered && q.a === val;
      return `<button class="answer ${cls} ${right ? 'is-right' : ''}" data-act="answer" data-val="${val ? 1 : 0}" aria-pressed="${pressed}" ${!run.exam && answered ? 'disabled' : ''}>${val ? 'VERO' : 'FALSO'} <kbd>${val ? 'V' : 'F'}</kbd></button>`;
    };
    const feedback = !run.exam && answered ? `<div class="feedback ${a === q.a ? 'ok' : 'bad'}" role="status">
        <h3>${esc(a === q.a ? t('right') : t('wrong'))}</h3>
        <div>${esc(t('correctIs', { a: q.a ? 'VERO' : 'FALSO' }))}${S.lang !== 'it' ? ` <span class="muted">(${esc(q.a ? t('veroRu') : t('falsoRu'))})</span>` : ''}</div>
        ${explain(q)}
        ${a !== q.a ? `<p class="hint"><a href="#/l/${esc(q.sub)}">${esc(t('toLesson'))}</a></p>` : ''}
      </div>` : '';
    const last = run.i === n - 1;
    return `<div class="wrap ${run.exam ? 'wide' : ''}">
      <div class="quiz-top">
        <a class="btn quiet" href="${run.back}" data-act="quit">${icon('back')}${esc(t('quit'))}</a>
        <div class="grow"><b>${esc(run.label)}</b><div class="muted small">${esc(t('question', { i: run.i + 1, n }))}</div></div>
        ${run.exam ? `<div><div class="muted small">${esc(t('timeLeft'))}</div><div class="timer" id="timer">${fmt(timeLeft())}</div></div>` : ''}
      </div>
      <div class="${run.exam ? 'exam-layout' : ''}">
        <div class="swipe" id="swipe">
          ${questionBlock(q, { showTrans, traps: !run.exam, interactive: true })}
          <div class="answers">${btn(true)}${btn(false)}</div>
          ${feedback}
          <div class="quiz-nav">
            <button class="btn quiet" data-act="move" data-d="-1" ${run.i === 0 ? 'disabled' : ''}>${icon('back')}${esc(t('prev'))}</button>
            ${run.exam
              ? `<button class="btn ${last ? 'green' : 'quiet'}" data-act="${last ? 'submit' : 'move'}" data-d="1">${esc(last ? t('submit') : t('next'))} ${icon('arrow')}</button>`
              : `<button class="btn" data-act="move" data-d="1" ${answered ? '' : 'disabled'}>${esc(last ? t('finish') : t('next'))} ${icon('arrow')}</button>`}
          </div>
        </div>
        ${run.exam ? `<div><div class="grid30">${dots}</div><div class="btn-row"><button class="btn green" data-act="submit" style="width:100%">${esc(t('submit'))}</button></div></div>` : `<div class="progress-dots" style="margin-top:16px">${dots}</div>`}
      </div>
    </div>`;
  };

  const ring = (pct, ok) => {
    const r = 40, c = 2 * Math.PI * r;
    return `<svg class="ring" viewBox="0 0 96 96" aria-hidden="true"><circle cx="48" cy="48" r="${r}" fill="none" stroke="var(--line)" stroke-width="9"/>
      <circle cx="48" cy="48" r="${r}" fill="none" stroke="${ok ? 'var(--green)' : 'var(--red)'}" stroke-width="9" stroke-linecap="round" stroke-dasharray="${(c * pct) / 100} ${c}" transform="rotate(-90 48 48)"/>
      <text x="48" y="55" text-anchor="middle" font-size="22">${pct}%</text></svg>`;
  };

  const reviewItem = (q, given) => {
    const ok = given === q.a;
    return `<div class="review-item ${ok ? 'ok' : ''} ${q.img ? 'has-img' : ''}">
      ${q.img ? `<img src="${esc(q.img)}" alt="" data-act="zoom">` : ''}
      <div>
        ${bi(q.it, q.ru)}
        <div class="small" style="margin-top:6px"><span class="ans ${q.a ? 'v' : 'f'}">${q.a ? 'VERO' : 'FALSO'}</span>
          <span class="muted"> · ${esc(t('yourAnswer', { a: ansLabel(given) }))}</span>
          ${speakBtn(q.it)}
          <a href="#/l/${esc(q.sub)}" class="small">${esc(t('toLesson'))}</a></div>
        ${!ok ? explain(q) : ''}
      </div>
    </div>`;
  };

  views.result = () => {
    if (!run || !run.done) return views.home();
    const qs = run.items.map(qOf).filter(Boolean);
    const wrong = qs.filter((q) => run.answers[q.id] !== q.a);
    const right = qs.length - wrong.length;
    const pct = Math.round((100 * right) / qs.length);
    const ok = run.exam ? wrong.length <= PB.EXAM.maxErrors : pct >= 90;
    return `<div class="wrap">
      <h1>${esc(t('resultTitle'))}: ${esc(run.label)}</h1>
      <div class="result-head">${ring(pct, ok)}<div>
        ${run.exam ? `<h2 class="${ok ? 'pass' : 'fail'}">${esc(ok ? t('passed') : t('failed'))}</h2><div>${esc(t('errorsN', { e: wrong.length, m: PB.EXAM.maxErrors }))}</div>` : ''}
        <div><b>${esc(t('resultScore', { r: right, n: qs.length }))}</b></div>
      </div></div>
      <div class="btn-row">
        ${wrong.length ? `<button class="btn" data-act="retry-wrong">${icon('repeat')}${esc(t('retryWrong'))} (${wrong.length})</button>` : ''}
        <button class="btn quiet" data-act="retry">${icon('repeat')}${esc(t('retry'))}</button>
        <a class="btn ghost" href="${run.back}" data-act="close-run">${esc(t('backToChapter'))}</a>
      </div>
      ${wrong.length ? `<h2>${esc(t('reviewWrong'))}</h2><div class="review-list">${wrong.map((q) => reviewItem(q, run.answers[q.id])).join('')}</div>` : ''}
    </div>`;
  };

  views.review = () => {
    const all = PB.allQuestions();
    const due = PB.store.due(S, all, day());
    return `<div class="wrap">
      <h1>${esc(t('review'))}</h1><p class="muted">${esc(t('reviewSub'))}</p>
      ${due.length ? `<div class="btn-row"><a class="btn" href="#/t/review/">${icon('repeat')}${esc(t('reviewStart', { n: Math.min(due.length, PB.REVIEW_LEN) }))}</a></div>
        <div class="subs">${PB.chapters.map((c) => { const n = PB.store.due(S, PB.questions[c.id] || [], day()).length; return n ? `<a class="sub" href="#/c/${c.id}" style="text-decoration:none;color:inherit"><div class="sub-title">${c.id}. ${esc(title(c))}</div><span class="badge">${n}</span></a>` : ''; }).join('')}</div>`
        : `<div class="empty">${esc(t('reviewEmpty'))}</div>`}
    </div>`;
  };

  views.mistakes = () => {
    const all = PB.allQuestions();
    const mis = PB.store.mistakes(S, all);
    return `<div class="wrap">
      <h1>${esc(t('mistakes'))}</h1><p class="muted">${esc(t('mistakesSub'))}</p>
      ${mis.length ? `<div class="btn-row"><a class="btn" href="#/t/mistakes/">${icon('alert')}${esc(t('mistakesStart', { n: Math.min(mis.length, PB.REVIEW_LEN) }))}</a></div>
        <div class="review-list">${mis.slice(0, 60).map((q) => reviewItem(q, !q.a)).join('')}</div>`
        : `<div class="empty">${esc(t('mistakesEmpty'))}</div>`}
    </div>`;
  };

  views.exam = () => {
    const hist = S.exams.slice().reverse();
    return `<div class="wrap">
      <h1>${esc(t('exam'))}</h1>
      <div class="panel"><p>${esc(t('examIntro'))}</p>
        <div class="choice" style="margin-bottom:12px"><button data-act="exam-it" aria-pressed="${S.examItalianOnly !== false}">${esc(t('examItalianOnly'))}</button></div>
        <a class="btn green" href="#/t/exam/">${icon('clock')}${esc(t('examStart'))}</a></div>
      ${hist.length ? `<h2>${esc(t('examHistory'))}</h2><div class="panel"><table class="history"><thead><tr><th>${esc(t('examDate'))}</th><th>${esc(t('examErrors'))}</th><th>${esc(t('examTime'))}</th><th></th></tr></thead><tbody>
        ${hist.map((e) => `<tr><td>${esc(new Date(e.at).toLocaleString(ui() === 'it' ? 'it-IT' : 'ru-RU', { dateStyle: 'short', timeStyle: 'short' }))}</td><td>${e.errors}/${e.total}</td><td>${fmt(e.secs * 1000)}</td><td class="${e.passed ? 'pass' : 'fail'}">${esc(e.passed ? t('passed') : t('failed'))}</td></tr>`).join('')}
        </tbody></table></div>` : ''}
    </div>`;
  };

  views.glossary = () => `<div class="wrap wide">
      <h1>${esc(t('glossary'))}</h1>
      <input class="search" id="gsearch" type="search" placeholder="${esc(t('searchGlossary'))}" autocomplete="off" autocapitalize="off" spellcheck="false">
      <div class="gloss" id="glist">${glossRows('')}</div>
    </div>`;
  const glossRows = (qr) => {
    const needle = qr.trim().toLowerCase();
    const items = PB.glossary.filter((x) => !needle || x.it.toLowerCase().includes(needle) || (x.ru || '').toLowerCase().includes(needle));
    return items.length
      ? items.slice(0, 400).map((x) => `<div class="gloss-row"><b lang="it">${esc(x.it)}</b>${speakBtn(x.it)}<span class="ru-text">${esc(x.ru)}</span>${x.note && S.lang !== 'it' ? `<span class="muted small">${esc(x.note)}</span>` : ''}</div>`).join('')
      : `<div class="empty">${esc(t('soon'))}</div>`;
  };

  views.settings = () => {
    const ch = (act, cur, opts) => `<div class="choice">${opts.map(([v, label]) => `<button data-act="${act}" data-v="${v}" aria-pressed="${cur === v}">${esc(label)}</button>`).join('')}</div>`;
    return `<div class="wrap">
      <h1>${esc(t('settings'))}</h1>
      <div class="panel"><h3>${esc(t('settingsLang'))}</h3>${ch('set-lang', S.lang, [['it', 'Italiano'], ['ru', 'Русский'], ['both', 'Italiano + Русский']])}</div>
      <div class="panel"><h3>${esc(t('settingsTrans'))}</h3>${ch('set-trans', S.trans, [['tap', t('transTap')], ['always', t('transAlways')], ['off', t('transOff')]])}</div>
      <div class="panel"><h3>${esc(t('settingsTts'))}</h3>${ch('set-tts', String(S.tts), [['true', t('on')], ['false', t('off')]])}</div>
      <div class="panel"><h3>${esc(t('backup'))}</h3><p class="muted small">${esc(t('backupHelp'))}</p>
        <textarea class="code" id="code" spellcheck="false"></textarea>
        <div class="btn-row"><button class="btn quiet" data-act="copy">${esc(t('copy'))}</button><button class="btn quiet" data-act="restore">${esc(t('restore'))}</button></div>
      </div>
      <div class="panel"><button class="btn red" data-act="reset">${esc(t('reset'))}</button></div>
      <div class="panel"><h3>${esc(t('sources'))}</h3>
        <p class="small">${esc(t('bankInfo', { date: (PB.BANK || {}).date || '', n: (PB.BANK || {}).count || 0 }))}</p>
        <p class="small muted">${esc(t('credits'))}</p></div>
    </div>`;
  };

  // ---------- router ----------
  const go = (hash) => { if (g.location.hash === hash) render(); else g.location.hash = hash; };
  const route = () => {
    const h = g.location.hash || '#/';
    let m;
    if ((m = /^#\/c\/(\d+)$/.exec(h))) return ['', +m[1], views.chapter(+m[1])];
    if ((m = /^#\/l\/(\d+\.\d+)$/.exec(h))) return ['', parseInt(m[1], 10), views.lesson(m[1])];
    if ((m = /^#\/t\/(sub|chapter|mistakes|review|exam|ids)\/(.*)$/.exec(h))) {
      const arg = m[1] === 'chapter' || (m[1] === 'mistakes' && m[2]) ? +m[2] : m[2];
      const ok = startRun(m[1], arg);
      g.history.replaceState(null, '', ok ? '#/play' : m[1] === 'sub' || m[1] === 'chapter' ? `#/c/${parseInt(m[2], 10)}` : `#/${m[1] === 'ids' ? '' : m[1]}`);
      return route();
    }
    if ((m = /^#\/i\/(\w+)$/.exec(h))) return ['', 0, views.info(m[1])];
    if (h === '#/play') return [run && run.exam ? '#/exam' : '', run ? parseInt(run.arg, 10) || 0 : 0, views.play()];
    if (h === '#/result') return ['', 0, views.result()];
    const simple = { '#/review': 'review', '#/mistakes': 'mistakes', '#/exam': 'exam', '#/glossary': 'glossary', '#/settings': 'settings' }[h];
    if (simple) return [h, 0, views[simple]()];
    return ['#/', 0, views.home()];
  };

  let lastHash = null;
  function render() {
    const [navKey, curCh, body] = route();
    doc.documentElement.lang = ui();
    doc.title = t('appName');
    const app = doc.getElementById('app');
    const keepScroll = lastHash === g.location.hash;
    const y = g.scrollY;
    app.innerHTML = shell(navKey, curCh, body);
    g.scrollTo(0, keepScroll ? y : 0);
    lastHash = g.location.hash;
    if (g.location.hash === '#/play' && run && run.exam && !run.done) startTimer(); else stopTimer();
    const gs = doc.getElementById('gsearch');
    if (gs) gs.addEventListener('input', () => { doc.getElementById('glist').innerHTML = glossRows(gs.value); });
    const code = doc.getElementById('code');
    if (code) code.value = PB.store.exportCode(S);
  }

  const toast = (msg) => {
    const el = doc.createElement('div');
    el.className = 'toast';
    el.setAttribute('role', 'status');
    el.textContent = msg;
    doc.body.appendChild(el);
    g.setTimeout(() => el.remove(), 2200);
  };

  // ---------- events ----------
  doc.addEventListener('click', (e) => {
    const el = e.target.closest('[data-act]');
    if (!el) return;
    const act = el.dataset.act;
    if (act === 'lang' || act === 'set-lang') { S.lang = el.dataset.lang || el.dataset.v; save(); render(); }
    else if (act === 'set-trans') { S.trans = el.dataset.v; save(); render(); }
    else if (act === 'set-tts') { S.tts = el.dataset.v === 'true'; save(); render(); }
    else if (act === 'exam-it') { S.examItalianOnly = S.examItalianOnly === false; save(); render(); }
    else if (act === 'speak') { e.preventDefault(); speak(el.dataset.text); }
    else if (act === 'trans') { run.showTrans = run.items[run.i]; saveRun(); render(); }
    else if (act === 'answer') { const v = el.dataset.val === '1'; run.exam ? answerExam(v) : answerPractice(v); }
    else if (act === 'move') move(+el.dataset.d);
    else if (act === 'goto') { run.i = +el.dataset.i; saveRun(); render(); }
    else if (act === 'submit') finishRun();
    else if (act === 'quit' || act === 'close-run') clearRun();
    else if (act === 'retry') { const { kind, arg } = run; clearRun(); go(`#/t/${kind}/${arg}`); }
    else if (act === 'retry-wrong') { const ids = run.items.filter((id) => run.answers[id] !== qOf(id).a); clearRun(); go(`#/t/ids/${ids.join(',')}`); }
    else if (act === 'zoom') openLightbox(el.getAttribute('src'));
    else if (act === 'copy') {
      const v = PB.store.exportCode(S);
      (g.navigator.clipboard ? g.navigator.clipboard.writeText(v) : Promise.reject()).then(() => toast(t('copied')), () => { const c = doc.getElementById('code'); c.select(); });
    } else if (act === 'restore') {
      const st = PB.store.importCode(doc.getElementById('code').value);
      if (!st) return toast(t('badCode'));
      S = st; save(); render(); toast(t('restored'));
    } else if (act === 'reset') {
      if (!g.confirm(t('resetConfirm'))) return;
      const keep = { lang: S.lang, trans: S.trans, tts: S.tts };
      S = Object.assign(PB.store.defaults(), keep); save(); clearRun(); render(); toast(t('resetDone'));
    } else if (act === 'close-lightbox') el.remove();
  });

  function openLightbox(src) {
    const box = doc.createElement('div');
    box.className = 'lightbox';
    box.dataset.act = 'close-lightbox';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-label', t('close'));
    box.innerHTML = `<img src="${esc(src)}" alt="">`;
    doc.body.appendChild(box);
  }

  // Touch: swipe between questions; press and hold the Italian text to peek at the translation.
  let touch = null;
  let peekTimer = null;
  doc.addEventListener('pointerdown', (e) => {
    if (!run || g.location.hash !== '#/play') return;
    if (e.target.closest('#swipe')) touch = { x: e.clientX, y: e.clientY, at: Date.now() };
    if (e.target.closest('[data-peek]') && e.pointerType !== 'mouse') {
      peekTimer = g.setTimeout(() => { const tr = doc.getElementById('qtrans'); if (tr) tr.hidden = false; }, 280);
    }
  });
  const endPeek = () => {
    g.clearTimeout(peekTimer);
    const tr = doc.getElementById('qtrans');
    if (tr && run && !(S.lang === 'both' || S.trans === 'always' || run.showTrans === run.items[run.i])) tr.hidden = true;
  };
  doc.addEventListener('pointerup', (e) => {
    endPeek();
    if (!touch) return;
    const dx = e.clientX - touch.x;
    const dy = e.clientY - touch.y;
    const fast = Date.now() - touch.at < 600;
    touch = null;
    if (fast && Math.abs(dx) > 70 && Math.abs(dy) < 50 && e.pointerType !== 'mouse') move(dx < 0 ? 1 : -1);
  });
  doc.addEventListener('pointercancel', () => { endPeek(); touch = null; });

  // Keyboard on the Mac: V/F answer, arrows move, T translation, L language, S speak, Esc closes a picture.
  doc.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    const lb = doc.querySelector('.lightbox');
    if (lb && e.key === 'Escape') return lb.remove();
    const k = e.key.toLowerCase();
    if (k === 'l') { S.lang = { it: 'ru', ru: 'both', both: 'it' }[S.lang]; save(); return render(); }
    if (!run || run.done || g.location.hash !== '#/play') return;
    const q = qOf(run.items[run.i]);
    if (k === 'v' || k === '1') (run.exam ? answerExam : answerPractice)(true);
    else if (k === 'f' || k === '2') (run.exam ? answerExam : answerPractice)(false);
    else if (k === 'arrowright' || k === 'enter') move(1);
    else if (k === 'arrowleft') move(-1);
    else if (k === 't') { run.showTrans = run.showTrans === q.id ? null : q.id; render(); }
    else if (k === 's') speak(q.it);
    else return;
    e.preventDefault();
  });

  g.addEventListener('hashchange', render);
  render();
})(globalThis);
