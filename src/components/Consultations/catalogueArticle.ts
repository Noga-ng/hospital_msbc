import type { Tarif } from "../../service/hospital/contracts";

// Le contrat Tarif doit accepter presentation: string | null.
export type TarifCatalogue = Tarif;

export function presentationArticle(article: TarifCatalogue): string | null {
  return article.type === "medicament"
    ? article.presentation?.trim() || null
    : null;
}

export function normaliserArticle(article: TarifCatalogue): TarifCatalogue {
  return {
    ...article,
    presentation: presentationArticle(article),
    // Ne jamais déduire l’unité de facturation du conditionnement.
    unite: article.unite.trim(),
    dci: article.type === "medicament" ? article.dci?.trim() || null : null,
  };
}

export function texteRechercheArticle(article: TarifCatalogue): string {
  return [article.libelle, article.dci, presentationArticle(article), article.unite]
    .filter(Boolean)
    .join(" ");
}
