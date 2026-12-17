export type monthType =
  "2-digit" | "numeric" | "long" | "short" | "narrow" | undefined;

export default function formatDate(date: string, month?: monthType): string {
  if (!date || Number.isNaN(new Date(date).getTime())) return "Date inconnue";

  return new Intl.DateTimeFormat("fr-FR", {
    day: "2-digit",
    month: month ?? "short",
    year: "numeric",
  }).format(new Date(date));
}


export function formatDateTime(value?: string | null,month?:monthType): string {
  if (!value) return "Non renseignée";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Non renseignée";
  }

  return new Intl.DateTimeFormat("fr-FR", {
    day: "2-digit",
    month: month ?? "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function monthStr(month: number, type?: monthType) {
  if (!month || Number.isNaN(new Date(month).getMonth()))
    return "Date inconnue";
  const years = new Date().getFullYear();
  return new Intl.DateTimeFormat("fr-FR", {
    month: type ?? "short",
  }).format(new Date(years, month - 1, 1));
}
