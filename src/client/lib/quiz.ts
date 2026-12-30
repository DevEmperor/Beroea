import { MONTHS, type PlanDay } from '../../shared/plan.ts';

export type Question =
  | { type: 'choice'; q: string; options: string[]; answer: number; ref: string; why: string }
  | { type: 'order'; q: string; items: { text: string; ref: string }[]; why: string }
  | { type: 'truth'; q: string; answer: boolean; ref: string; why: string };

const FILES = import.meta.glob<{ day: number; reading: string; questions: Question[] }[]>('../../../data/quiz/*.json', { import: 'default' });

/** The questions of one reading. A month is loaded when it is needed. */
export async function questionsFor(day: PlanDay): Promise<Question[]> {
  const m = MONTHS[day.month];
  const file = await FILES[`../../../data/quiz/${m.year}-${String(m.m).padStart(2, '0')}.json`]();
  return file[day.d - 1].questions;
}
/** Fetches a month in advance, so the quiz is there without a connection as well. */
export const prepareQuiz = (day: PlanDay) => void questionsFor(day).catch(() => {});

export function shuffled(n: number): number[] {
  const a = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
