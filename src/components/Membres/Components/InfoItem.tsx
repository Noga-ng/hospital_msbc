// --------------------------------------------------
// REUSABLE COMPONENTS
// --------------------------------------------------

import type { ReactElement } from "react";

interface InfoItemProps {
  label: string;
  value?: string | number | null;
  icon: ReactElement;
}

export default function InfoItem({
  label,
  value,
  icon,
}: InfoItemProps): ReactElement {
  return (
    <div
      className="group flex min-w-0 items-start gap-3 rounded-xl border border-slate-100
     bg-white p-4 transition-all duration-200 hover:border-slate-200 hover:shadow-sm cursor-pointer"
    >
      <span
        className="flex size-10 shrink-0 items-center justify-center rounded-xl 
      bg-slate-50 text-slate-500 transition-colors group-hover:bg-slate-100 cursor-pointer"
      >
        {icon}
      </span>

      <div className="min-w-0 flex-1">
        <p className="mb-1 text-xs font-medium uppercase tracking-wide text-slate-400">
          {label}
        </p>

        <p className="wrap-break-word text-sm font-semibold text-slate-800">
          {value || "Non renseigné"}
        </p>
      </div>
    </div>
  );
}
