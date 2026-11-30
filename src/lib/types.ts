export type Lang = 'it' | 'ru' | 'both';
export type Trans = 'tap' | 'always' | 'off';

/** [Leitner box 0..5, due day, times seen, times wrong] */
export type QRec = [number, number, number, number];
export interface SubRec { best: number; last: number; n: number; at: number }
export interface ExamRec { at: number; errors: number; total: number; secs: number; passed: boolean; wrong: string[] }

export interface State {
  v: 1;
  lang: Lang;
  trans: Trans;
  tts: boolean;
  examItalianOnly: boolean;
  q: Record<string, QRec>;
  subs: Record<string, SubRec>;
  exams: ExamRec[];
  read: Record<string, number>;
  days: Record<string, number>;
}

export interface Question { id: string; ch: number; sub: string; it: string; ru: string; a: boolean; fig: string | null; quesito: number }
export interface Sub { id: string; it: string; ru: string }
export interface Chapter { id: number; kind: string; it: string; ru: string; full: string; subs: Sub[] }

export interface Block {
  t: 'p' | 'h' | 'list' | 'tip' | 'warn' | 'img' | 'terms';
  it?: string;
  ru?: string;
  items?: { it: string; ru: string; fig?: string }[];
}
export interface Lesson { blocks: Block[] }
export interface Info { it: string; ru: string; blocks: Block[] }
/** [Italian title, Russian title, Italian explanation, Russian explanation] */
export type Quesito = [string, string, string, string];
export interface Term { it: string; ru: string; note: string; ch: number }
