import type { Chapter, Info, Lesson, Question, Quesito, Term } from './types';

/** Row as written by tools/build.py: [id, subId, it, ru, answer 1|0, figure key | 0, quesito] */
type Row = [number, string, string, string, 0 | 1, string | 0, number];

export interface Content {
  bank: { date: string; count: number };
  chapters: Chapter[];
  chapterById: Map<number, Chapter>;
  byChapter: Map<number, Question[]>;
  bySub: Map<string, Question[]>;
  all: Question[];
  byId: Map<string, Question>;
  quesiti: Record<string, Quesito>;
  lessons: Record<string, Lesson>;
  info: Record<string, Info>;
  glossary: Term[];
}

export function index(
  ch: { bank: Content['bank']; chapters: Chapter[] },
  bank: { rows: Record<string, Row[]>; quesiti: Record<string, Quesito> },
  les: { lessons: Record<string, Lesson>; info: Record<string, Info> },
  glossary: Term[],
): Content {
  const byChapter = new Map<number, Question[]>();
  for (const c of ch.chapters) {
    byChapter.set(c.id, (bank.rows[c.id] ?? []).map(([id, sub, it, ru, a, fig, quesito]) => ({
      id: String(id), ch: c.id, sub, it, ru, a: a === 1, fig: fig || null, quesito,
    })));
  }
  const all = ch.chapters.flatMap((c) => byChapter.get(c.id)!);
  const bySub = new Map<string, Question[]>();
  for (const q of all) bySub.set(q.sub, [...(bySub.get(q.sub) ?? []), q]);
  return {
    bank: ch.bank,
    chapters: ch.chapters,
    chapterById: new Map(ch.chapters.map((c) => [c.id, c])),
    byChapter,
    bySub,
    all,
    byId: new Map(all.map((q) => [q.id, q])),
    quesiti: bank.quesiti,
    lessons: les.lessons,
    info: les.info,
    glossary,
  };
}

// The bank is ~2 MB, so it is a separate chunk loaded once at start-up.
export async function loadContent(): Promise<Content> {
  const [ch, bank, les, gl] = await Promise.all([
    import('../data/chapters.json'),
    import('../data/bank.json'),
    import('../data/lessons.json'),
    import('../data/glossary.json'),
  ]);
  return index(ch.default as never, bank.default as never, les.default as never, gl.default as never);
}

export const figUrl = (fig: string) => `${import.meta.env.BASE_URL}img/q/${fig}.jpg`;
