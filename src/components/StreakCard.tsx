// Meta de hoje e sequência de dias, no início.
import { Link } from "react-router";
import { CheckCircle2, Flame } from "lucide-react";
import { readActivity, readGoal } from "../lib/activity";
import { today } from "../lib/days";
import { isMet, streak } from "../modules/streak";

export const daysLabel = (n: number) => (n === 1 ? "1 dia de estudo" : `${n} dias seguidos`);

export function StreakCard() {
  const activity = readActivity();
  const day = activity[today()];
  const goal = readGoal();
  const met = isMet(day);
  const { days, restedYesterday } = streak(activity, today());

  return (
    <section className="card relative z-10 mb-6 flex max-w-3xl flex-wrap items-center gap-x-4 gap-y-2 p-4" style={{ background: "var(--surface-strong)" }} aria-label="Meta diária e sequência">
      <Flame size={26} className={days ? "shrink-0 text-orange-500" : "muted shrink-0"} />
      <div className="min-w-0 flex-1 basis-48">
        <p className="font-bold">{days ? daysLabel(days) : "Comece sua sequência hoje"}</p>
        <p className="muted text-sm">
          {restedYesterday ? "Ontem foi sua folga. A sequência continua!" : "Você tem 1 dia de folga a cada 7."}
        </p>
      </div>
      <Link to="/configuracoes" className="flex items-center gap-2 rounded text-sm hover:text-violet-400" title="Mudar a meta">
        {met && <CheckCircle2 size={18} className="text-green-600" />}
        {met ? "Meta de hoje cumprida" : `Meta de hoje: ${day?.lessons ?? 0} de ${goal} ${goal === 1 ? "aula" : "aulas"}`}
      </Link>
    </section>
  );
}
