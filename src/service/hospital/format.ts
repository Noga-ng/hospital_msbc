export const money = (value: number) =>
  new Intl.NumberFormat("fr-MG", { maximumFractionDigits: 0 }).format(value) +
  " Ar";
export const today = () =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "Indian/Antananarivo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
