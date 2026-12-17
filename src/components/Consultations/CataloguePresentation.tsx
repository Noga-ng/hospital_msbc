import type { ReactElement } from "react";
import type { ArticleType } from "../../service/hospital/contracts";

export default function CataloguePresentation({
  typeArticle,
}: {
  typeArticle: ArticleType;
}): ReactElement {
  return (
    <datalist id={`catalogue-presentations-${typeArticle}`}>
      {(typeArticle === "medicament"
        ? [
            "Comprimé",
            "Gélule",
            "Flacon",
            "Boîte",
            "Ampoule",
            "Sachet",
            "Tube",
            "Inhalateur",
            "Suppositoire",
          ]
        : ["Acte", "Séance", "Examen", "Jour", "Consultation"]
      ).map((item) => (
        <option key={item} value={item} />
      ))}
    </datalist>
  );
}
