import type { PersonnalKind } from "../Type";
import { urlFile } from "./NormalizeEnv";

export default function PhotoLink(kind: PersonnalKind, raw: string): string {
  if (!raw) return "";
  if (
    /^https?:\/\//i.test(raw) ||
    raw.startsWith("data:image/") ||
    raw.startsWith("blob:")
  )
    return raw;

  const directory =
    kind === "users"
      ? "users"
      : kind === "sous_users"
        ? "sous_users"
        : kind === "hospital"
          ? "hospital"
          : kind === "ordonnance"
            ? "ordonnance"
            : kind === "facture"
              ? "facture"
              : kind === "titulaire"
                ? "titulaires"
                : kind === "conjoint"
                  ? "conjoint"
                  : "enfants";

  return `${urlFile}/${directory}/${encodeURIComponent(raw)}`;
}
