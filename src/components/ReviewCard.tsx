// Aviso no início quando há questões para revisar hoje.
import { Link } from "react-router";
import { ArrowRight, RotateCcw } from "lucide-react";
import type { Course } from "../domain";
import { today } from "../lib/days";
import { dueReviews } from "../modules/review";

export function ReviewCard({ courses }: { courses: Course[] }) {
  const due = dueReviews(courses, today()).length;
  if (!due) return null;
  return (
    <Link to="/revisao" className="card relative z-10 mb-6 flex max-w-3xl items-center gap-3 p-4 hover:border-line-active" style={{ background: "var(--surface-strong)" }}>
      <RotateCcw size={20} className="shrink-0 text-violet-400" />
      <span className="flex-1">
        <strong>Revisão do dia</strong>
        <span className="muted block text-sm">{due === 1 ? "1 questão para rever" : `${due} questões para rever`}</span>
      </span>
      <ArrowRight size={18} className="text-violet-400" />
    </Link>
  );
}
