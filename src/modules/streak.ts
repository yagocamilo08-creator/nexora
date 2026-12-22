// Meta diária e sequência de dias, com um dia de folga a cada 7.
import { type Activity, type StudyDay } from "../domain";
import { addDays } from "../lib/days";

const REST_EVERY = 7;

/** A meta fica gravada em cada dia: mudá-la depois não desfaz os dias já cumpridos. */
export const isMet = (d: StudyDay | undefined): boolean => !!d && (d.review || d.lessons >= d.goal);

/** Dias seguidos até hoje. Hoje só entra quando for cumprido; a folga não quebra nem soma. */
export function streak(activity: Activity, today: string): { days: number; restedYesterday: boolean } {
  let days = 0;
  let rest: string | null = null;
  const first = Object.keys(activity).sort()[0];
  if (first) {
    for (let day = first; day < today; day = addDays(day, 1)) {
      if (isMet(activity[day])) days++;
      else if (days > 0 && (!rest || day >= addDays(rest, REST_EVERY))) rest = day;
      else {
        days = 0;
        rest = null;
      }
    }
  }
  if (isMet(activity[today])) days++;
  return { days, restedYesterday: days > 0 && rest === addDays(today, -1) };
}

/** Junta os dias de dois aparelhos sem nunca reduzir um dia já cumprido. */
export function mergeActivity(a: Activity, b: Activity): Activity {
  const out = { ...a };
  for (const [day, d] of Object.entries(b)) {
    const old = out[day];
    out[day] = old ? { lessons: Math.max(old.lessons, d.lessons), goal: Math.min(old.goal, d.goal), review: old.review || d.review } : d;
  }
  return out;
}
