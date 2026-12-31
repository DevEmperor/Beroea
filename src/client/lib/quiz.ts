import { daysOf, type PlanDay } from '../../shared/plan.ts';

export type Question =
  | { type: 'choice'; q: string; options: string[]; answer: number; ref: string; why: string }
  | { type: 'order'; q: string; items: { text: string; ref: string }[]; why: string }
  | { type: 'truth'; q: string; answer: boolean; ref: string; why: string };

const FILES = import.meta.glob<{ reading: string; questions: Question[] }[]>('../../../data/quiz/*.json', { import: 'default' });
const PER_FILE = 15;

/** The questions of one reading. A file of them is loaded when it is needed. */
export async function questionsFor(day: PlanDay): Promise<Question[]> {
  const place = __QUIZ_PLACES__[day.id];
  const file = await FILES[`../../../data/quiz/part-${String(Math.floor(place / PER_FILE) + 1).padStart(2, '0')}.json`]();
  return file[place % PER_FILE].questions;
}
/** Fetches the questions of the whole month in advance, so the quiz is there without a connection as well. */
export const prepareQuiz = (day: PlanDay) => void Promise.all(daysOf(day.month).map(questionsFor)).catch(() => {});

export function shuffled(n: number): number[] {
  const a = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
