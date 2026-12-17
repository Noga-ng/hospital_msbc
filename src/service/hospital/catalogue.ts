import type { ArticleType, LigneConsultation, Tarif } from "./contracts";

export const labelsType: Record<ArticleType, string> = {
  medicament: "Médicament",
  soin: "Soin",
};
export type ChoixArticle = { articleId: string; quantite: string };
export function entier(value: unknown): number | null {
  if (typeof value !== "number" && typeof value !== "string") return null;
  if (typeof value === "string" && !/^\d+(?:\.0+)?$/.test(value.trim())) return null;

  const n = Number(value);
  return Number.isSafeInteger(n) && n >= 0 ? n : null;
}

export function normaliserCatalogue(value: unknown): Tarif[] {
  if (!Array.isArray(value)) throw new Error("Le catalogue reçu est invalide.");
  const ids = new Set<string>();
  return value.map((row) => {
    const id = String(row?.id ?? "").trim();
    const prix = entier(row?.prixUnitaire);
    if (
      !id ||
      ids.has(id) ||
      !["soin", "medicament"].includes(row?.type) ||
      typeof row.libelle !== "string" ||
      !row.libelle.trim() ||
      prix === null
    ) {
      throw new Error("Un tarif du catalogue est invalide.");
    }
    ids.add(id);
    return {
      id,
      type: row.type,
      libelle: row.libelle.trim(),
      unite: String(row.unite || "unité"),
      prixUnitaire: prix,
      presentation: typeof row.presentation === "string" ? row.presentation.trim() || null : null,
      ...(typeof row.dci === "string" ? { dci: row.dci.trim() || null } : {}),
    };
  });
}

export function chercherArticle(raw: string) {
  return raw
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLocaleLowerCase("fr")
    .trim();
}
export function totalLignes(lignes: readonly LigneConsultation[]) {
  let soins = 0;
  let medicaments = 0;
  for (const ligne of lignes) {
    const prix = entier(ligne.prixUnitaire);
    const quantite = entier(ligne.quantite);
    if (prix === null || !quantite || !["soin", "medicament"].includes(ligne.type))
      throw new Error("Chaque quantité doit être un entier supérieur à zéro.");
    const sousTotal = prix * quantite;
    if (!Number.isSafeInteger(sousTotal)) throw new Error("Le montant dépasse la limite autorisée.");
    if (ligne.type === "soin") soins += sousTotal;
    else medicaments += sousTotal;
    if (!Number.isSafeInteger(soins + medicaments))
      throw new Error("Le montant dépasse la limite autorisée.");
  }
  return { soins, medicaments, montant: soins + medicaments };
}

export function chiffrer(
  catalogue: readonly Tarif[],
  choix: readonly ChoixArticle[],
) {
  const articles = new Map(catalogue.map((item) => [item.id, item]));
  const utilises = new Set<string>();
  const lignes: LigneConsultation[] = choix.map(({ articleId, quantite }) => {
    const item = articles.get(articleId);
    if (!item || utilises.has(articleId))
      throw new Error("Vérifiez les articles sélectionnés dans le catalogue.");
    utilises.add(articleId);
    const nombre = entier(quantite);
    if (!nombre)
      throw new Error("Vérifiez la quantité de « " + item.libelle + " ».");
    return {
      articleId,
      quantite: nombre,
      libelle: item.libelle,
      unite: item.unite,
      type: item.type,
      prixUnitaire: item.prixUnitaire,
      presentation: item.presentation,
      dci: item.dci,
    } as LigneConsultation;
  });

  return { lignes, ...totalLignes(lignes) };
}
