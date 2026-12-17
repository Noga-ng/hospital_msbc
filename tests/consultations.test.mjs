import test from "node:test";
import assert from "node:assert/strict";
import {
  chiffrer,
  entier,
  normaliserCatalogue,
} from "../src/service/hospital/catalogue.ts";

const soins = {
  id: "1",
  type: "soin",
  libelle: "Pansement",
  unite: "acte",
  prixUnitaire: 6000,
  presentation: null,
};
const medicament = {
  id: "2",
  type: "medicament",
  libelle: "Article test",
  unite: "boîte",
  prixUnitaire: 3000,
};
const choix = (articleId, quantite = "1") => ({
  articleId,
  quantite
});

test("un soin seul conserve son tarif après une modification du catalogue", () => {
  const tarif = {
    ...soins
  };
  const visite = chiffrer([tarif], [choix("1", "2")]);
  tarif.prixUnitaire = 7000;
  assert.equal(visite.montant, 12000);
  assert.equal(visite.lignes[0].prixUnitaire, 6000);
  assert.equal(visite.medicaments, 0);
  assert.equal(chiffrer([tarif], [choix("1", "2")]).montant, 14000);
});
test("médicaments seuls, soins et médicaments et soins gratuits", () => {
  const catalogue = [soins, medicament];
  assert.equal(chiffrer(catalogue, [choix("2", "3")]).montant, 9000);
  const resultat = chiffrer(catalogue, [choix("1", "2"), choix("2", "3")]);
  assert.deepEqual(
    [resultat.soins, resultat.medicaments, resultat.montant],
    [12000, 9000, 21000],
  );
  assert.equal(
    chiffrer([{
      ...soins,
      prixUnitaire: 0
    }], [choix("1")]).montant,
    0,
  );
});
test("quantités invalides, dépassement, article étranger et doublons", () => {
  for (const quantite of ["0", "-1", "", "1.5", "1e10", "9007199254740992"]) {
    assert.throws(() => chiffrer([soins], [choix("1", quantite)]));
  }
  assert.throws(() => chiffrer([soins], [choix("autre")]));
  assert.throws(() => chiffrer([soins], [choix("1"), choix("1")]));
  assert.throws(() =>
    chiffrer(
      [{
        ...soins,
        prixUnitaire: Number.MAX_SAFE_INTEGER
      }],
      [choix("1", "2")],
    ),
  );
});
test("données PHP, prix entiers en ariary et identifiants d’articles uniques", () => {
  assert.deepEqual(
    normaliserCatalogue([{
      ...soins,
      id: 1,
      prixUnitaire: "6000"
    }]),
    [soins],
  );
  assert.deepEqual(normaliserCatalogue([]), []);
  for (const v of [null, [], false, "", "  ", "-1", "5.2"])
    assert.equal(entier(v), null);
  assert.throws(() => normaliserCatalogue([{
    ...soins,
    prixUnitaire: "-5"
  }]));
  assert.throws(() => normaliserCatalogue([soins, soins]));
});