import type { ReactElement } from "react";

export default function Field({
  label,
  children,
  required = false,
}: {
  label: string;
  children: ReactElement;
  required?: boolean;
}) {
  return (
    <label className="block min-w-0">
      <span className="mb-2 block text-sm font-semibold text-slate-700">
        {label}
        {required && <span className="ml-1 text-red-500">*</span>}
      </span>
      {children}
    </label>
  );
}



