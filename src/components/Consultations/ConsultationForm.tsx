import { getSessionUserId } from "../../Auth/session";
import { useCallback, useRef, useState, type ReactElement } from "react";
import {
  FiCheck,
  FiPlus,
  FiUser,
  FiArrowLeft,
  FiFileText,
  FiRefreshCw,
  FiTrash2,
  FiPrinter,
} from "react-icons/fi";
import { Link, useNavigate, useParams } from "react-router";
import { useAuth } from "../../Auth/UseAuth";
import { hospitalApi } from "../../service/hospital/api";
import {
  chiffrer,
  chercherArticle,
  entier,
  labelsType,
  type ChoixArticle,
} from "../../service/hospital/catalogue";
import type { ArticleType } from "../../service/hospital/contracts";
import {
  normaliserArticle,
  presentationArticle,
  texteRechercheArticle,
  type TarifCatalogue,
} from "./catalogueArticle";
import { money, today } from "../../service/hospital/format";
import AttachmentInput from "../Hospital/AttachmentInput";
import { ResourceState, Shell } from "../Hospital/Shared";
import { useResource } from "../Hospital/useResource";
import {
  personneOrdonnance,
  type PersonneOrdonnance,
} from "../../service/hospital/personneOrdonnance";
import MyProfile from "../../service/Setups/showProfile";
import PhotoLink from "../../service/Setups/photoSetup";
import msbc from "../../assets/images/msbc.jpg";
import FactureConsultation, {
  DetailArticlesFacture,
  StylesFacture,
  type DonneesFacture,
  type LigneFacture,
} from "./FactureConsultation";
import CataloguePresentation from "./CataloguePresentation";
import ResizeImg from "../../service/ResizeImg";

type ArticleSelectionne = ChoixArticle & {
  tarif: TarifCatalogue;
  idCatalogue: string | null;
};

// Les données historiques sont transmises pour chaque article, même issu du catalogue.
// Le backend vérifie les articles du catalogue et calcule les montants définitifs.
type LigneConsultationEnvoi = {
  articleId: string | null;
  type: ArticleType;
  libelle: string;
  dci: string | null;
  presentation: string | null;
  unite: string;
  quantite: number;
  prixUnitaire: number;
};

type LignePreparee = {
  id: string;
  donnees: LigneConsultationEnvoi;
};

function preparerLigne({
  articleId,
  idCatalogue,
  quantite,
  tarif,
}: ArticleSelectionne): LignePreparee | null {
  const qt = entier(quantite);
  const prixUnitaire = tarif.prixUnitaire;
  const libelle = tarif.libelle.trim();
  const unite = tarif.unite.trim();
  const dci = tarif.type === "medicament" ? tarif.dci?.trim() || null : null;
  const presentation = presentationArticle(tarif);

  if (
    (tarif.type !== "soin" && tarif.type !== "medicament") ||
    !libelle || libelle.length > 255 ||
    !unite || unite.length > 50 ||
    (dci?.length ?? 0) > 255 ||
    (presentation?.length ?? 0) > 150 ||
    (tarif.type === "medicament" && !presentation) ||
    qt === null || !Number.isSafeInteger(qt) || qt <= 0 ||
    qt > 4_294_967_295 ||
    !Number.isSafeInteger(prixUnitaire) || prixUnitaire < 0 ||
    !Number.isSafeInteger(qt * prixUnitaire) ||
    qt * prixUnitaire > 9_999_999_999_999
  ) return null;

  return {
    id: articleId,
    donnees: {
      articleId: idCatalogue,
      type: tarif.type,
      libelle,
      dci,
      presentation,
      unite,
      quantite: qt,
      prixUnitaire,
    },
  };
}

const brouillonVide = {
  type: "soin" as ArticleType,
  libelle: "",
  dci: "",
  presentation: "",
  unite: "",
  prix: "",
  quantite: "1",
};

function devis(choix: ArticleSelectionne[]) {
  const catalogue = choix.map((ligne) => ligne.tarif);
  try {
    return { total: chiffrer(catalogue, choix), erreur: "" };
  } catch (cause) {
    return {
      total: null,
      erreur:
        cause instanceof Error ? cause.message : "Vérifiez les quantités.",
    };
  }
}

function ConsultationEditor({ personne }: { personne: PersonneOrdonnance }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const tarifs = useResource(hospitalApi.catalogue, user?.hospitalId);
  const [choix, setChoix] = useState<ArticleSelectionne[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [visible, setVisible] = useState<boolean>(false);
  const [photo, setPhoto] = useState<string>("");
  const lock = useRef(false);
  const [dateConsultation, setDateConsultation] = useState(today);
  const [facture, setFacture] = useState<DonneesFacture | null>(null);
  const [referenceEnregistree, setReferenceEnregistree] = useState<
    string | null
  >(null);
  const catalogue = (tarifs.data || []).map(normaliserArticle);
  const { total, erreur } = devis(choix);
  const [recherche, setRecherche] = useState<string>("");
  const filtre = chercherArticle(recherche);
  const titre = personne.titre === "conjointes" ? "conjoint" : personne.titre;
  const resultats = catalogue.filter((article) =>
    chercherArticle(
      texteRechercheArticle(article) + " " + labelsType[article.type],
    ).includes(filtre),
  );

  const [saisie, setSaisie] = useState<typeof brouillonVide | null>(null);
  const [erreurSaisie, setErreurSaisie] = useState("");
  const prochainId = useRef(0);

  const lignesPreparees = choix.flatMap((ligne) => {
    const preparee = preparerLigne(ligne);
    return preparee ? [preparee] : [];
  });
  const lignesValides = lignesPreparees.length === choix.length;

  const lignesFacture: LigneFacture[] = lignesPreparees.map(({ id, donnees }) => ({
    id,
    type: donnees.type,
    libelle: donnees.libelle,
    dci: donnees.dci,
    presentation: donnees.presentation,
    unite: donnees.unite,
    quantite: donnees.quantite,
    prixUnitaire: donnees.prixUnitaire,
    montant: donnees.quantite * donnees.prixUnitaire,
  }));
  const montantFacture = lignesFacture.reduce(
    (somme, ligne) => somme + (ligne.montant ?? ligne.quantite * ligne.prixUnitaire),
    0,
  );
  const montantValide = Number.isSafeInteger(montantFacture) &&
    montantFacture <= 9_999_999_999_999 &&
    total?.montant === montantFacture;

  function construireFacture(date: string): DonneesFacture {
    // La photo du compte de base représente le logo de l’établissement,
    // et non la photo personnelle de l’agent (users_photo).
    const photoEtablissement = user?.photo?.trim();
    // FactureConsultation résout déjà le nom de fichier avec PhotoLink.
    const logoEtablissement = photoEtablissement || undefined;

    return {
      etablissement: user?.groupes || "Établissement connecté",
      logoMsbc: msbc,
      ...(logoEtablissement ? { logoEtablissement } : {}),
      patient: `${personne.noms} ${personne.prenoms}`,
      identifiant: `${personne.identifiant}/${
      titre === "titulaire" ? "MSBC-TM" : 
      titre === "conjoint" ? "MSBC-conj" : "MSBC-enf"
      }`,
      date,
      lignes: lignesFacture,
      montant: montantFacture,
    };
  }

  function fermerFacture() {
    setFacture(null);
    if (referenceEnregistree) {
      navigate("/consultations/" + encodeURIComponent(referenceEnregistree), {
        replace: true,
      });
    }
  }

  function ajouterHorsCatalogue() {
    if (!saisie) return;
    const libelle = saisie.libelle.trim();
    const unite = saisie.unite.trim();
    const prixUnitaire = entier(saisie.prix);
    const quantite = entier(saisie.quantite);
    if (
      !libelle ||
      !unite ||
      (saisie.type === "medicament" && !saisie.presentation.trim()) ||
      prixUnitaire === null ||
      prixUnitaire < 0 ||
      quantite === null ||
      quantite <= 0 ||
      !Number.isSafeInteger(prixUnitaire * quantite)
    ) {
      setErreurSaisie(
        `Indiquez le libellé, l’unité, la présentation pour un médicament, 
        un prix entier positif ou nul et une quantité entière supérieure à zéro. Vérifiez aussi le montant.`,
      );
      return;
    }
    const hospitalId = Number(user?.hospitalId);
    const userId = Number(getSessionUserId(user));
    if (
      !Number.isSafeInteger(hospitalId) ||
      hospitalId <= 0 ||
      !Number.isSafeInteger(userId) ||
      userId <= 0
    ) {
      setErreurSaisie("Session invalide. Veuillez vous reconnecter.");
      return;
    }
    const id = `manuel:${++prochainId.current}`;
    const tarif: TarifCatalogue = {
      id,
      type: saisie.type,
      libelle,
      dci: saisie.type === "medicament" ? saisie.dci.trim() || null : null,
      presentation:
        saisie.type === "medicament"
          ? saisie.presentation.trim() || null
          : null,
      unite,
      prixUnitaire,
    };
    setChoix((lignes) => [
      ...lignes,
      { articleId: id, idCatalogue: null, quantite: String(quantite), tarif },
    ]);
    setSaisie(null);
    setErreurSaisie("");
    setError("");
  }

  async function submit(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (lock.current || saisie || referenceEnregistree) return;
    lock.current = true;
    setBusy(true);
    setError("");
    try {
    const data = new FormData(event.currentTarget);

    const motif = String(data.get("cause") || "").trim();

    const date = String(data.get("date") || "");

    if (!motif || !date || date > today()) {
      setError("Vérifiez la date et le motif de la consultation.");
      return;
    }
    if (!total?.lignes.length) {
      setError(erreur || "Ajoutez au moins un soin ou un médicament.");
      return;
    }
    if (!lignesValides || !montantValide) {
      setError("Vérifiez les désignations, unités, présentations, quantités et montants de tous les articles.");
      return;
    }

    const hospitalId = Number(user?.hospitalId);
    const adminId = Number(getSessionUserId(user));
    if (
      !Number.isSafeInteger(hospitalId) || hospitalId <= 0 ||
      !Number.isSafeInteger(adminId) || adminId <= 0
    ) {
      setError("Session invalide. Veuillez vous reconnecter.");
      return;
    }
    for (const key of ["facture", "ordonnance"]) {
      const file = data.get(key);

      if (file instanceof File && file.size) {
        const img = await ResizeImg(file, 3);
        if (!img) throw new Error(`Impossible de traiter ${key}.`);
        data.set(key, img);

      } else data.delete(key);

    }

    data.set("identifiant", String(personne.identifiant));
    data.set("titulaire", personne.idTitulaire);
    data.set("cause", motif);
    data.set("montant", String(total.montant));
    data.set("adminId", String(adminId));
    data.set("hospitalId", String(hospitalId));
    data.set(
      "lignes",
      JSON.stringify(lignesPreparees.map(({ donnees }) => donnees)),
    );

    const factureSoumise = construireFacture(date);
      const saved = await hospitalApi.creerConsultation(data);

      if (!saved?.id)
        throw new Error(
          `L’identifiant de la consultation est absent de la réponse. 
          Consultez l’historique avant un nouvel envoi.`,
        );

      const id = String(saved.id);

      const reference =
        "reference" in saved &&
        typeof saved.reference === "string" &&
        saved.reference.trim()
          ? saved.reference
          : id;
      setReferenceEnregistree(id);
      setFacture({ ...factureSoumise, reference });
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "La consultation n’a pas pu être enregistrée.",
      );
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  const show = () => {
    setVisible(true);
    setPhoto(personne.photo);
  };

  return (
    <>
      <StylesFacture />
      {facture && (
        <FactureConsultation facture={facture} onClose={fermerFacture} />
      )}
      <MyProfile
        photo={photo}
        setting={setVisible}
        type={titre}
        visible={visible}
      />
      <form className="h-form clinic-visit" onSubmit={submit}>
        <fieldset
          disabled={busy || referenceEnregistree !== null}
          className="clinic-body"
        >
          <section className="h-card">
            <div className="clinic-title">
              <h2>Patient</h2>
            </div>
            <div className="my-4 flex items-center gap-4 rounded-xl bg-emerald-50 p-4">
              <span
                className="grid size-20 shrink-0 place-items-center overflow-hidden rounded-xl 
            bg-emerald-100 text-emerald-800"
              >
                {personne.photo ? (
                  <img
                    className="size-full object-cover flex items-center-safe justify-center-safe font-black 
                    text-white text-3xl bg-green-400"
                    src={PhotoLink(titre, personne.photo)}
                    onClick={show}
                    alt={personne.noms.charAt(0).toUpperCase()}
                  />
                ) : (
                  <FiUser size={24} aria-hidden="true" />
                )}
              </span>
              <div className="min-w-0 wrap-break-word">
                <strong className="block text-lg">
                  {personne.noms} {personne.prenoms}
                </strong>
                <span className="block">
                  {personne.identifiant}
                  {titre === "titulaire"
                    ? "/MSBC-TM"
                    : titre === "conjoint"
                      ? "/MSBC-conj"
                      : "/MSBC-enf"}
                </span>
                {personne.telephone && (
                  <small className="block">
                    Téléphone · {personne.telephone}
                  </small>
                )}
                {personne.cin && (
                  <small className="block">
                    CIN · {personne.cin}
                  </small>
                )}
              </div>
            </div>
            <div className="h-form-grid">
              <label>
                Date de consultation
                <input
                  name="date"
                  type="date"
                  required
                  value={dateConsultation}
                  onChange={(event) => setDateConsultation(event.target.value)}
                  max={today()}
                />
              </label>
            </div>
            <label>
              Motif de la consultation
              <textarea
                name="cause"
                required
                rows={3}
                maxLength={4000}
                placeholder="Indiquez le motif de la visite…"
              />
            </label>
          </section>
          <section className="h-card">
            <div className="clinic-title">
              <h2>Soins et médicaments</h2>
              <button
                type="button"
                title="Actualiser les tarifs"
                aria-label="Actualiser les tarifs"
                disabled={tarifs.loading}
                onClick={tarifs.reload}
              >
                <FiRefreshCw />
              </button>
            </div>
            {saisie ? (
              <fieldset
                className="my-4 grid gap-3 rounded-xl border border-emerald-200 p-4"
                onKeyDown={(event) => {
                  if (
                    event.key === "Enter" &&
                    event.target instanceof HTMLInputElement &&
                    !event.nativeEvent.isComposing
                  ) {
                    event.preventDefault();
                    ajouterHorsCatalogue();
                  }
                }}
              >
                <legend className="px-2 font-semibold">
                  Article hors catalogue
                </legend>
                <label>
                  Type d’article
                  <select
                    value={saisie.type}
                    onChange={(e) =>
                      setSaisie({
                        ...saisie,
                        dci: "",
                        presentation: "",
                        unite: "",
                        type:
                          e.target.value === "medicament"
                            ? "medicament"
                            : "soin",
                      })
                    }
                  >
                    <option value="soin">Soin</option>
                    <option value="medicament">Médicament</option>
                  </select>
                </label>
                <label>
                  {saisie.type === "medicament"
                    ? "Nom commercial"
                    : "Libellé du soin"}
                  <input
                    maxLength={255}
                    placeholder={
                      saisie.type === "medicament"
                        ? "Ex. Doliprane 500 mg"
                        : "Ex. Pansement"
                    }
                    value={saisie.libelle}
                    onChange={(e) =>
                      setSaisie({ ...saisie, libelle: e.target.value })
                    }
                  />
                </label>
                {saisie.type === "medicament" && (
                  <label>
                    DCI (facultatif)
                    <input
                      maxLength={255}
                      placeholder="Ex. Paracétamol"
                      value={saisie.dci}
                      onChange={(e) =>
                        setSaisie({ ...saisie, dci: e.target.value })
                      }
                    />
                  </label>
                )}
                {saisie.type === "medicament" && (
                  <label>
                    Présentation commerciale
                    <input
                      maxLength={150}
                      placeholder="Ex. Boîte de 16 comprimés"
                      value={saisie.presentation}
                      onChange={(e) =>
                        setSaisie({ ...saisie, presentation: e.target.value })
                      }
                    />
                  </label>
                )}
                <div className="h-form-grid">
                  <label>
                    Unité de facturation
                    <input
                      maxLength={50}
                      list={`catalogue-presentations-${saisie.type}`}
                      placeholder={
                        saisie.type === "medicament"
                          ? "Comprimé, boîte, flacon…"
                          : "Acte, séance, examen…"
                      }
                      value={saisie.unite}
                      onChange={(e) =>
                        setSaisie({ ...saisie, unite: e.target.value })
                      }
                    />
                    <CataloguePresentation typeArticle={saisie.type} />
                  </label>
                  <label>
                    Prix unitaire (Ar)
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={saisie.prix}
                      onChange={(e) =>
                        setSaisie({ ...saisie, prix: e.target.value })
                      }
                    />
                  </label>
                  <label>
                    Quantité à ajouter
                    <input
                      type="number"
                      min="1"
                      step="1"
                      value={saisie.quantite}
                      onChange={(e) =>
                        setSaisie({ ...saisie, quantite: e.target.value })
                      }
                    />
                  </label>
                </div>
                {erreurSaisie && (
                  <p role="alert" className="h-error">
                    {erreurSaisie}
                  </p>
                )}
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    className="h-button"
                    onClick={ajouterHorsCatalogue}
                  >
                    Ajouter à la consultation
                  </button>
                  <button
                    type="button"
                    className="h-button secondary"
                    onClick={() => setSaisie(null)}
                  >
                    Annuler
                  </button>
                </div>
              </fieldset>
            ) : (
              <button
                type="button"
                className="h-button secondary my-3"
                onClick={() => {
                  setSaisie({ ...brouillonVide, libelle: recherche.trim() });
                  setErreurSaisie("");
                }}
              >
                <FiPlus aria-hidden="true" /> Ajouter hors catalogue
              </button>
            )}
            <ResourceState {...tarifs} retry={tarifs.reload}>
              <label>
                Rechercher dans le catalogue
                <input
                  type="search"
                  value={recherche}
                  placeholder="Nom commercial, DCI, soin, présentation…"
                  onChange={(event) => setRecherche(event.target.value)}
                />
              </label>
              <ul
                aria-label="Articles du catalogue"
                className="my-3 max-h-48 divide-y divide-slate-100 overflow-y-auto rounded-xl border border-slate-200"
              >
                {resultats.map((article) => {
                  const ajoute = choix.some(
                    (ligne) => ligne.idCatalogue === article.id,
                  );
                  return (
                    <li key={article.id}>
                      <button
                        type="button"
                        disabled={ajoute}
                        aria-label={`${ajoute ? "Déjà ajouté" : "Ajouter"} · ${article.libelle}`}
                        className="flex w-full items-center justify-between gap-3 p-3 text-left 
                      hover:bg-emerald-50 focus-visible:outline-inset disabled:opacity-60"
                        onClick={() =>
                          setChoix((lignes) =>
                            lignes.some(
                              (ligne) => ligne.idCatalogue === article.id,
                            )
                              ? lignes
                              : [
                                  ...lignes,
                                  {
                                    articleId: `catalogue:${article.id}`,
                                    idCatalogue: article.id,
                                    quantite: "1",
                                    tarif: {
                                      ...article,
                                      id: `catalogue:${article.id}`,
                                    },
                                  },
                                ],
                          )
                        }
                      >
                        <span className="w-full flex flex-col gap-1 items-start ">
                          <strong className="block">{article.libelle}</strong>
                          <span className="flex gap-1">
                            {article.type === "medicament" && article.dci && (
                              <small className="block">
                                DCI : {article.dci}
                              </small>
                            )}
                            {article.presentation && (
                              <small className="block">
                                {article.presentation}
                              </small>
                            )}
                            <small>
                              {labelsType[article.type]} ·{" "}
                              {money(article.prixUnitaire)} / {article.unite}
                            </small>
                          </span>
                        </span>
                        {ajoute ? (
                          <FiCheck aria-hidden="true" />
                        ) : (
                          <FiPlus aria-hidden="true" />
                        )}
                      </button>
                    </li>
                  );
                })}
                {!resultats.length && (
                  <li className="p-3" role="status">
                    {catalogue.length
                      ? "Aucun article pour cette recherche."
                      : "Le catalogue est vide."}
                  </li>
                )}
              </ul>
            </ResourceState>
            {choix.length > 0 && (
              <h3 className="mt-5 font-semibold">
                Articles sélectionnés ({choix.length})
              </h3>
            )}
            {choix.length ? (
              <ul className="clinic-lines">
                {choix.map((row) => {
                  const article = row.tarif;
                  const quantite = entier(row.quantite);
                  const sousTotal =
                    article && quantite
                      ? quantite * article.prixUnitaire
                      : null;
                  return (
                    <li key={row.articleId}>
                      <div>
                        <strong>{article.libelle}</strong>
                        {article.type === "medicament" && article.dci && (
                          <small className="block">DCI : {article.dci}</small>
                        )}
                        {article.presentation && (
                          <small className="block">
                            {article.presentation}
                          </small>
                        )}
                        {article && (
                          <small>
                            {row.idCatalogue === null && "Hors catalogue · "}
                            {labelsType[article.type]} ·{" "}
                            {money(article.prixUnitaire)} / {article.unite}
                          </small>
                        )}
                      </div>
                      <label className="clinic-qty">
                        Quantité
                        <input
                          type="number"
                          min="1"
                          step="1"
                          required
                          value={row.quantite}
                          aria-label={
                            "Quantité de " + (article?.libelle || "l’article")
                          }
                          onChange={(e) => {
                            const qt = e.target.value;
                            setChoix((rows) =>
                              rows.map((r) =>
                                r.articleId === row.articleId
                                  ? { ...r, quantite: qt }
                                  : r,
                              ),
                            );
                          }}
                        />
                      </label>
                      <strong className="clinic-amount">
                        {sousTotal !== null && Number.isSafeInteger(sousTotal)
                          ? money(sousTotal)
                          : "—"}
                      </strong>
                      <button
                        type="button"
                        aria-label={
                          "Retirer " + (article?.libelle || "l’article")
                        }
                        onClick={() =>
                          setChoix((rows) =>
                            rows.filter((r) => r.articleId !== row.articleId),
                          )
                        }
                      >
                        <FiTrash2 />
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="clinic-hint">
                Un seul soin suffit pour enregistrer une consultation.
              </p>
            )}
          </section>
          <details className="h-card clinic-pieces">
            <summary>
              <FiFileText /> Pièces justificatives <small>facultatif</small>
            </summary>
            <div className="h-form-grid">
              <AttachmentInput
                name="ordonnance"
                label="Photo de l’ordonnance"
              />
              <AttachmentInput
                name="facture"
                label="Photo du reçu ou de la facture"
              />
            </div>
          </details>
        </fieldset>
        <aside className="h-card clinic-summary">
          <h2>Récapitulatif</h2>
          <p className="clinic-facility">
            {user?.groupes || "Établissement connecté"}
          </p>
          {lignesFacture.length > 0 && (
            <DetailArticlesFacture lignes={lignesFacture} />
          )}
          {!choix.length && (
            <p className="clinic-hint">Aucun article sélectionné.</p>
          )}
          <dl aria-live="polite">
            <div>
              <dt>Soins</dt>
              <dd>{total ? money(total.soins) : "—"}</dd>
            </div>
            <div>
              <dt>Médicaments</dt>
              <dd>{total ? money(total.medicaments) : "—"}</dd>
            </div>
            <div className="clinic-total">
              <dt>Total</dt>
              <dd>{total ? money(total.montant) : "—"}</dd>
            </div>
          </dl>
          {(error || erreur || (choix.length > 0 && (!lignesValides || !montantValide))) && (
            <p className="h-error" role="alert">
              {error || erreur || "Vérifiez les informations et les montants de tous les articles sélectionnés."}
            </p>
          )}
          <button
            type="button"
            className="h-button secondary"
            disabled={
              busy ||
              saisie !== null ||
              !total?.lignes.length ||
              !lignesValides ||
              !montantValide ||
              referenceEnregistree !== null ||
              !dateConsultation ||
              dateConsultation > today()
            }
            onClick={() => setFacture(construireFacture(dateConsultation))}
          >
            <FiPrinter aria-hidden="true" /> Aperçu de la facture
          </button>
          <button
            type="submit"
            className="h-button"
            disabled={
              busy ||
              saisie !== null ||
              !total?.lignes.length ||
              !lignesValides ||
              !montantValide ||
              referenceEnregistree !== null
            }
          >
            <FiCheck />
            {busy
              ? "Enregistrement…"
              : referenceEnregistree
                ? "Consultation enregistrée"
                : "Enregistrer la consultation"}
          </button>
        </aside>
      </form>
    </>
  );
}

export default function ConsultationForm(): ReactElement {
  const { id = "" } = useParams();
  const resource = useResource<PersonneOrdonnance>(
    useCallback(
      (idMember: number|string, signal: AbortSignal) =>
        personneOrdonnance(idMember as string, signal),
      [],
    ),
    id,
  );

  const personne = resource.data;
  const titulaire = personne?.idTitulaire;
  return (
    <Shell
      title="Nouvelle consultation"
      subtitle={
        personne
          ? `Dossier du titulaire · ${titulaire}/MSBC-TM`
          : "Dossier du membre"
      }
      actions={
        <Link
          className="h-button secondary"
          to={
            titulaire ? "/membres/" + encodeURIComponent(titulaire) : "/membres"
          }
        >
          <FiArrowLeft aria-hidden="true" />
          {titulaire ? "Retour au dossier" : "Retour aux membres"}
        </Link>
      }
    >
      <ResourceState {...resource} retry={resource.reload}>
        {personne && (
          <ConsultationEditor key={personne.identifiant} personne={personne} />
        )}
      </ResourceState>
    </Shell>
  );
}
