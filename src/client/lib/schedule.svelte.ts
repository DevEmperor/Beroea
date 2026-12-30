import { MONTH_NAMES, monthFrom, MONTHS, monthNumber, suggestedStart, type PlanDay } from '../../shared/plan.ts';
import { wall } from './time.ts';

/**
 * When the plan of this person begins. The store sets it from the account. Without an account it is the
 * month someone would begin with today.
 */
const now = new Date(wall());
export const guestStart = () => suggestedStart(now.getFullYear(), now.getMonth() + 1, now.getDate());
const plan = $state({ start: guestStart() });
export const planStart = () => plan.start;
export const setPlanStart = (start: number) => void (plan.start = start);

/** "Januar 2027" for a month counted as in shared/plan.ts */
export const monthLabel = (n: number): string => `${MONTH_NAMES[monthFrom(n).m - 1]} ${monthFrom(n).year}`;
/** A month as a choice in a list with three columns, under the heading of its year. */
export const monthOption = (n: number, value = n) => {
  const { year, m } = monthFrom(n);
  return { value, label: monthLabel(n), short: MONTH_NAMES[m - 1].slice(0, 3), group: String(year), at: (m - 1) % 3 };
};
/** Name of a month of the plan (0–23): "Januar" */
export const monthName = (month: number, start = plan.start): string => MONTH_NAMES[monthFrom(start + month).m - 1];
/** "5. Januar 2027" */
export const dayDate = (day: PlanDay): string => `${day.d}. ${monthLabel(plan.start + day.month)}`;

/** Both years of a plan: "2027", or "März 2027 bis Februar 2028" for one that does not begin in January. */
export const planYears = (start = plan.start) =>
  [0, 12].map((from) => ({
    from,
    label: monthFrom(start).m === 1 ? String(monthFrom(start + from).year) : `${monthLabel(start + from)} bis ${monthLabel(start + from + 11)}`,
    months: MONTHS.slice(from, from + 12),
  }));

/** Months to choose from as a beginning: two years back, one year ahead, and the chosen one in any case. */
export function startChoices(chosen: number): number[] {
  const here = monthNumber(now.getFullYear(), now.getMonth() + 1);
  const all = Array.from({ length: 37 }, (_, i) => here - 24 + i);
  return all.includes(chosen) ? all : [...all, chosen].sort((a, b) => a - b);
}
/** First day of the plan on the calendar. */
export const firstDay = (start = plan.start): Date => new Date(monthFrom(start).year, monthFrom(start).m - 1, 1);
