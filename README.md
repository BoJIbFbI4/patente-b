# Patente B · теория

A study app for the Italian driving licence theory exam (Patente B), in Italian and Russian. It is built for an adult Russian speaker who is also learning Italian. Every question is shown in Italian, the exam's language, with the Russian translation one tap away. The app runs on iPad and Mac.

Built with React, [Base UI](https://base-ui.com) and Tailwind CSS (exact versions pinned in `package.json`). The app loads nothing from outside servers: no CDN, web fonts or analytics.

## Open it

**iPad:** needs iPadOS 16.4 or newer. Open **https://bojibfbi4.github.io/patente-b/** in Safari, then tap Share → **Add to Home Screen**. From then on, open it only from that icon. It runs full screen, and Safari keeps a Home Screen app's progress instead of clearing it after 7 days unused.

**Mac:** open the same address in a browser, or run a local copy (needs Node 24):

```bash
npm ci
npm run dev
```

Then open http://localhost:8090. To use it on the iPad without internet, run `npm run build` and then `npm run preview -- --host`, and open the address it prints.

GitHub Actions builds the site and publishes it to GitHub Pages on every merge to `main`. The change goes live within a few minutes.

Progress is saved separately on each device. To move it, use **Settings → Backup**: copy the code on one device and restore it on the other.

## How it teaches

- **25 chapters, grouped into subsections**, following the official ministerial list. Each subsection has a short lesson in Italian and Russian with the official figures, then a 20-question test.
- **Language switch:** IT, RU, or IT+RU in the header, or press **L** on the Mac. It changes immediately and is remembered.
- **Answer feedback:** every answer shows the rule behind the question (one explanation per sign or rule), with a link to the lesson.
- **Trap words** such as *sempre*, *solo*, *mai*, *anche* and *non* are highlighted in practice mode.
- **Tap a word:** a dotted underline marks a glossary term inside a question. Tap it to see the Russian and hear the word.
- **Spaced repetition:** a wrong answer brings the question back today. Right answers push it back 1, 3, 7, 14, then 30 days. **Повторение** collects the questions that are due, and **Ошибки** collects the ones whose last answer was wrong.
- **Exam simulation:** like the real exam: 30 statements, 20 minutes, at most 3 errors, Italian only by default. You can move between questions and change answers until you hand in. The draw takes one statement from each chapter and five more at random; the ministry has not published its per-chapter quota.
- **Touch:** swipe between questions, press and hold a question to peek at the translation, and tap a picture to enlarge it.
- **Mac keyboard:** V or F to answer, ← and → to move, T for the translation, S to read the question aloud.

## Content and sources

- **Questions and figures:** the official ministerial list for categories A and B dated **21/09/2026**, with 7,020 statements. Source: Ministero delle Infrastrutture e dei Trasporti, Portale dell'Automobilista, licensed CC BY 3.0 IT. The app uses the JSON conversion by [patente-pronta](https://github.com/jmorgadov/patente-pronta) (`source/bank-2026-09-21.json`; see `source/BANK-LICENSE.txt`).
- **Not official:** the Russian translations, rule explanations, lessons and glossary were written for this app and checked against the official answers. Lessons quote no fines in euro, because fine amounts are revalued on 1 January 2027.
- **Not affiliated:** the app is not affiliated with the Ministry or the Motorizzazione Civile.

## Updating the content

The files in `source/` are what you edit. `src/data/*.json` is generated from them:

```bash
npm run data
```

When the ministry publishes a new list:

1. Convert it to the same JSON shape.
2. Diff it against the current bank by statement ID.
3. Translate only the new texts, adding them to `source/ru.json`.
4. Check the lessons of the chapters that changed.

## Tests

```bash
npm test
```

The tests cover:

- the bank: 7,020 statements;
- every statement has its subsection, figure and Russian translation, and the translation keeps all numbers;
- every rule has an explanation, and no lesson quotes money amounts;
- spaced repetition, saving and backup codes;
- the exam draw and pass mark;
- that the app's own code makes no outside network calls.
