import type { ReactElement } from "react";

interface StatItemProps {
  label: string;
  value: string;
  icon: ReactElement;
  color?: string;
}

export default function StatItem({
  label,
  value,
  icon,
  color = "slate",
}: StatItemProps): ReactElement {
  const colors: Record<string, string> = {
    slate: "bg-slate-100 text-slate-600",
    green: "bg-emerald-50 text-emerald-600",
    amber: "bg-amber-50 text-amber-600",
    violet: "bg-violet-50 text-violet-600",
  };

  return (
    <article
      className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm 
    transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md sm:p-5 cursor-pointer"
    >
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm font-medium text-slate-500">{label}</span>

        <span
          className={`flex size-10 items-center justify-center rounded-xl ${
            colors[color] ?? colors.slate
          }`}
        >
          {icon}
        </span>
      </div>

      <p className="mt-3 truncate text-lg font-bold text-slate-800 sm:text-xl">
        {value}
      </p>
    </article>
  );
}
