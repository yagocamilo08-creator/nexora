// Dias de estudo e meta diária, salvos neste aparelho. Sempre relê antes de gravar: pode haver outra aba aberta.
import { activitySchema, type Activity, type StudyDay } from "../domain";
import { today } from "./days";

const KEY = "nexora.activity";
const GOAL_KEY = "nexora.goal";
export const GOALS = [1, 2, 3];

export function readActivity(): Activity {
  try {
    return activitySchema.parse(JSON.parse(localStorage.getItem(KEY) ?? "{}"));
  } catch {
    return {};
  }
}
export const writeActivity = (a: Activity) => localStorage.setItem(KEY, JSON.stringify(a));

export function readGoal(): number {
  const goal = Number(localStorage.getItem(GOAL_KEY));
  return GOALS.includes(goal) ? goal : 1;
}

function editToday(fn: (d: StudyDay) => void) {
  const activity = readActivity();
  const day = (activity[today()] ??= { lessons: 0, review: false, goal: readGoal() });
  fn(day);
  writeActivity(activity);
}

export const recordLesson = () => editToday((d) => void d.lessons++);
export const recordReview = () => editToday((d) => void (d.review = true));

/** A nova meta vale a partir de hoje. */
export function saveGoal(goal: number) {
  localStorage.setItem(GOAL_KEY, String(goal));
  if (readActivity()[today()]) editToday((d) => void (d.goal = goal));
}
