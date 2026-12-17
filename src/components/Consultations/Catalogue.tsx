import { useAdminAccess } from "../../Auth/access";
import { getSessionUserId } from "../../Auth/session";
import { useEffect, useRef, useState } from "react";
import {
  FiCheck,
  FiEdit2,
  FiPlus,
  FiRefreshCw,
  FiSearch,
  FiTrash2,
  FiX,
} from "react-icons/fi";
import { Link, useLocation } from "react-router";
import { useAuth } from "../../Auth/UseAuth";
import { hospitalApi } from "../../service/hospital/api";
import {
  chercherArticle,
  entier,
  labelsType,
} from "../../service/hospital/catalogue";
import type {
  ArticleType,
  NouveauTarif,
} from "../../service/hospital/contracts";
import {
  normaliserArticle,
  presentationArticle,
  texteRechercheArticle,
  type TarifCatalogue,
} from "./catalogueArticle";
import { money } from "../../service/hospital/format";
import { Shell, ResourceState } from "../Hospital/Shared";
import { useResource } from "../Hospital/useResource";
import CataloguePresentation from "./CataloguePresentation";

export default function Catalogue() {
  const { user } = useAuth();
  const { can } = useAdminAccess();
  const { state } = useLocation();
  const retour = typeof state?.titulaire === "string" ? state.titulaire : "";
  const resource = useResource(hospitalApi.catalogue, Number(user?.hospitalId));
  const [modalOpen, setModalOpen] = useState(false);
  const [selected, setSelected] = useState<TarifCatalogue | null>(null);
  const [typeArticle, setTypeArticle] = useState<ArticleType>("soin");
  const [suppression, setSuppression] = useState(false);
  const [query, setQuery] = useState("");
  const [filtre, setFiltre] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const annulerSuppression = useRef<HTMLButtonElement>(null);
  const typeInput = useRef<HTMLSelectElement>(null);
  const pointerOnBackdrop = useRef(false);
  const articles = (resource.data || []).map(normaliserArticle);
  const items = articles.filter(
    (item) =>
      (!filtre || item.type === filtre) &&
      chercherArticle(texteRechercheArticle(item)).includes(
        chercherArticle(query),
      ),
  );

  const hospitalId = user?.hospitalId;
  const userId = getSessionUserId(user);

  useEffect(() => {
    if (!modalOpen) return;
    const dialog = dialogRef.current;
    if (!dialog) return;
    const previousFocus = document.activeElement;
    if (!dialog.open) dialog.showModal();
    (suppression ? annulerSuppression.current : typeInput.current)?.focus();
    return () => {
      if (dialog.open) dialog.close();
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) {
        previousFocus.focus();
      }
    };
  }, [modalOpen, suppression]);

  function openModal(article: TarifCatalogue | null = null, supprimer = false) {
    if (
      lock.current ||
      !can(
        supprimer
          ? "catalogue.delete"
          : article
            ? "catalogue.update"
            : "catalogue.create",
      )
    )
      return;
    setSelected(article);
    setSuppression(supprimer);
    setTypeArticle(article?.type ?? "medicament");
    setError("");
    setMessage("");
    setModalOpen(true);
  }

  function closeModal() {
    if (lock.current) return;
    setModalOpen(false);
    setSelected(null);
    setSuppression(false);
    setError("");
  }

  async function save(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (
      lock.current ||
      suppression ||
      !can(selected ? "catalogue.update" : "catalogue.create")
    )
      return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const price = entier(data.get("prixUnitaire"));

    const libelle = String(data.get("libelle") || "").trim();

    const type = typeArticle;
    const presentation =
      type === "medicament"
        ? String(data.get("presentation") ?? "").trim() || null
        : null;
    const unite = String(data.get("unite") ?? "").trim();
    const dci =
      type === "medicament"
        ? String(data.get("dci") || "").trim() || null
        : null;
    setError("");
    setMessage("");
    if (
      price === null ||
      price < 0 ||
      !libelle ||
      !unite ||
      (type === "medicament" && !presentation)
    ) {
      setError(
        `Renseignez le libellé, l’unité de facturation, la présentation pour un médicament et un 
        prix entier positif ou nul en ariary.`,
      );
      return;
    }
    if (
      !Number.isSafeInteger(Number(hospitalId)) ||
      Number(hospitalId) <= 0 ||
      !Number.isSafeInteger(Number(userId)) ||
      Number(userId) <= 0
    ) {
      setError("Session invalide. Veuillez vous reconnecter.");
      return;
    }
    const article: NouveauTarif = {
      type,
      libelle,
      dci,
      presentation,
      unite,
      prixUnitaire: price,
      hospitalId: Number(hospitalId),
      userId: Number(userId),
    };

    // Le catalogue est propre à l’établissement. Ne pas comparer l’article à lui-même.
    const cle = (valeur: string | null | undefined) =>
      chercherArticle((valeur ?? "").trim());
    const existe = articles.some(
      (item) =>
        String(item.id) !== String(selected?.id ?? "") &&
        item.type === article.type &&
        cle(item.libelle) === cle(article.libelle) &&
        cle(item.presentation) === cle(article.presentation) &&
        cle(item.unite) === cle(article.unite),
    );
    if (existe) {
      setError("Cet article existe déjà dans le catalogue.");
      return;
    }
    if (
      selected &&
      selected.type === article.type &&
      selected.libelle === article.libelle &&
      (selected.dci ?? null) === article.dci &&
      (selected.presentation ?? null) === article.presentation &&
      selected.unite === article.unite &&
      Number(selected.prixUnitaire) === article.prixUnitaire
    ) {
      setError("Aucune modification à enregistrer.");
      return;
    }

    lock.current = true;
    setBusy(true);
    try {
      if (selected) {
        await hospitalApi.modifierTarif(selected.id, article);
      } else {
        await hospitalApi.creerTarif(article);
      }
      setMessage(
        selected
          ? "Article mis à jour pour les prochaines consultations."
          : "Article enregistré dans le catalogue.",
      );
      setModalOpen(false);
      setSelected(null);
      resource.reload();
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Impossible d’enregistrer le tarif.",
      );
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  async function supprimerArticle() {
    if (!can("catalogue.delete") || !selected || !suppression || lock.current)
      return;
    const hId = Number(hospitalId);
    const uId = Number(userId);
    if (
      !Number.isSafeInteger(hId) ||
      hId <= 0 ||
      !Number.isSafeInteger(uId) ||
      uId <= 0
    ) {
      setError("Session invalide. Veuillez vous reconnecter.");
      return;
    }
    lock.current = true;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      // Le serveur désactive le tarif (actif = FALSE), sans effacer les factures.
      await hospitalApi.supprimerTarif({
        hospitalId: hId,
        userId: uId,
        id: Number(selected.id),
        presentation: selected.presentation ?? selected.libelle,
      });
      setMessage("Article retiré du catalogue.");
      setModalOpen(false);
      setSelected(null);
      setSuppression(false);
      resource.reload();
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Impossible de supprimer cet article.",
      );
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  return (
    <Shell
      title="Médicaments et soins"
      subtitle={user?.groupes || "Catalogue de l’établissement"}
      actions={
        retour && (
          <Link
            className="h-button secondary"
            to={`/consultations/nouvelle/${encodeURIComponent(retour)}`}
          >
            Retour à la consultation
          </Link>
        )
      }
    >
      <div className="min-w-0 w-full">
        <section className="h-card clinic-catalog-list">
          <div className="clinic-title">
            <h2>Tarifs de l’établissement</h2>
            <div className="flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                className="h-button secondary p-0!"
                title="Actualiser le catalogue"
                aria-label="Actualiser le catalogue"
                disabled={resource.loading || busy}
                onClick={resource.reload}
              >
                <FiRefreshCw aria-hidden="true" size={15} />
              </button>
              {can("catalogue.create") && (
                <button
                  type="button"
                  className="h-button"
                  disabled={busy}
                  onClick={() => openModal()}
                >
                  <FiPlus aria-hidden="true" /> Ajouter un article
                </button>
              )}
            </div>
          </div>
          {message && (
            <p role="status" className="h-success mb-4">
              <FiCheck aria-hidden="true" /> {message}
            </p>
          )}
          <div className="clinic-filters">
            <label className="clinic-search">
              <FiSearch />
              <input
                type="search"
                aria-label="Rechercher dans le catalogue"
                placeholder="Nom commercial, DCI, soin, présentation, unité…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </label>
            <select
              aria-label="Type d’article affiché"
              value={filtre}
              onChange={(e) => setFiltre(e.target.value)}
            >
              <option value="">Tous les types</option>
              <option value="medicament">Médicaments</option>
              <option value="soin">Soins</option>
            </select>
          </div>
          <ResourceState {...resource} retry={resource.reload}>
            {items.length ? (
              <div className="h-table-scroll">
                <table className="h-table">
                  <thead>
                    <tr>
                      <th>Nom commercial / Libellé</th>
                      <th>DCI</th>
                      <th>Présentation</th>
                      <th>Unité</th>
                      <th>Type</th>
                      <th>Prix unitaire</th>
                      <th>
                        <span className="sr-only">Action</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((item) => (
                      <tr key={item.id}>
                        <td>
                          <strong>{item.libelle}</strong>
                        </td>
                        <td>
                          {item.type === "medicament" ? item.dci || "—" : "—"}
                        </td>
                        <td>{presentationArticle(item) || "—"}</td>
                        <td>{item.unite}</td>
                        <td>
                          <span className={"clinic-kind " + item.type}>
                            {labelsType[item.type]}
                          </span>
                        </td>
                        <td>{money(item.prixUnitaire)}</td>
                        <td>
                          <div className="flex items-center gap-2">
                            {can("catalogue.update") && (
                              <button
                                type="button"
                                disabled={busy}
                                aria-label={"Modifier " + item.libelle}
                                title="Modifier l’article"
                                onClick={() => openModal(item)}
                              >
                                <FiEdit2 aria-hidden="true" />
                              </button>
                            )}

                            {can("catalogue.delete") && (
                              <button
                                type="button"
                                disabled={busy}
                                title="Supprimer l’article"
                                aria-label={"Supprimer " + item.libelle}
                                className="grid size-9 place-items-center rounded-lg text-rose-700 
                              hover:bg-rose-50 disabled:opacity-50 p-0!"
                                onClick={() => openModal(item, true)}
                              >
                                <FiTrash2
                                  aria-hidden="true"
                                  className="font-black"
                                />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="h-empty">
                {resource.data?.length
                  ? "Aucun article ne correspond à la recherche."
                  : "Ajoutez le premier tarif de votre établissement."}
              </p>
            )}
          </ResourceState>
        </section>
      </div>
      {modalOpen && (
        <dialog
          ref={dialogRef}
          aria-labelledby="catalogue-modal-title"
          aria-describedby="catalogue-modal-description"
          aria-busy={busy}
          className="m-auto w-[calc(100%-2rem)] max-w-lg max-h-[90dvh] overflow-y-auto rounded-2xl 
          border-0 bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-slate-950/55 backdrop:backdrop-blur-sm"
          onCancel={(event) => {
            event.preventDefault();
            closeModal();
          }}
          onPointerDown={(event) => {
            pointerOnBackdrop.current = event.target === event.currentTarget;
          }}
          onClick={(event) => {
            if (
              pointerOnBackdrop.current &&
              event.target === event.currentTarget
            )
              closeModal();
            pointerOnBackdrop.current = false;
          }}
        >
          <div className="min-w-0">
            <header className="flex items-start justify-between gap-4 border-b border-slate-200 px-5 py-4 sm:px-6">
              <div className="flex min-w-0 items-start gap-3">
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-700">
                  {suppression ? (
                    <FiTrash2 size={20} />
                  ) : selected ? (
                    <FiEdit2 size={20} />
                  ) : (
                    <FiPlus size={24} />
                  )}
                </span>
                <div className="min-w-0">
                  <h2 id="catalogue-modal-title" className="text-lg font-bold">
                    {suppression
                      ? "Supprimer un article"
                      : selected
                        ? "Modifier un article"
                        : "Ajouter un article"}
                  </h2>
                  <p
                    id="catalogue-modal-description"
                    className="mt-1 text-sm text-slate-500"
                  >
                    {suppression
                      ? "Confirmez le retrait de cet article du catalogue."
                      : selected
                        ? "Les modifications s’appliqueront aux prochaines consultations."
                        : "Enregistrez un médicament ou un soin dans votre catalogue."}
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Fermer la fenêtre"
                disabled={busy}
                onClick={closeModal}
                className="grid size-9 shrink-0 place-items-center rounded-lg bg-slate-100 
                text-slate-600 hover:bg-slate-200 disabled:opacity-50 p-0!"
              >
                <FiX size={20} className="font-black" />
              </button>
            </header>
            <section className="h-form px-5 py-5 sm:px-6">
              {suppression && selected ? (
                <div className="grid gap-4">
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <strong className="block">{selected.libelle}</strong>
                    <small>
                      {labelsType[selected.type]} ·{" "}
                      {money(selected.prixUnitaire)} / {selected.unite}
                    </small>
                  </div>
                  <p className="text-sm text-slate-600">
                    Cet article ne sera plus proposé dans les nouvelles
                    consultations. Les consultations et factures déjà
                    enregistrées seront conservées.
                  </p>
                  {error && (
                    <p role="alert" className="h-error">
                      {error}
                    </p>
                  )}
                  <div className="flex flex-wrap justify-end gap-2">
                    <button
                      ref={annulerSuppression}
                      type="button"
                      className="h-button secondary"
                      disabled={busy}
                      onClick={closeModal}
                    >
                      Annuler
                    </button>
                    <button
                      type="button"
                      className="inline-flex items-center gap-2 rounded-lg bg-rose-700 px-4 py-2 
                      font-semibold text-white hover:bg-rose-800 disabled:opacity-50"
                      disabled={busy}
                      onClick={() => void supprimerArticle()}
                    >
                      <FiTrash2 aria-hidden="true" />{" "}
                      {busy ? "Suppression…" : "Confirmer la suppression"}
                    </button>
                  </div>
                </div>
              ) : (
                <form
                  key={selected?.id || "nouveau"}
                  onSubmit={save}
                  className="grid gap-4"
                >
                  <fieldset disabled={busy} className="grid min-w-0 gap-4">
                    <label>
                      Type d’article
                      <select
                        ref={typeInput}
                        name="type"
                        aria-label="Type d’article"
                        value={typeArticle}
                        onChange={(e) =>
                          setTypeArticle(
                            e.target.value === "medicament"
                              ? "medicament"
                              : "soin",
                          )
                        }
                      >
                        <option value="soin">Soin</option>
                        <option value="medicament">Médicament</option>
                      </select>
                    </label>
                    <label>
                      {typeArticle === "medicament"
                        ? "Nom commercial"
                        : "Libellé du soin"}
                      <input
                        name="libelle"
                        defaultValue={selected?.libelle ?? ""}
                        required
                        maxLength={255}
                        placeholder={
                          typeArticle === "medicament"
                            ? "Ex. Doliprane 500 mg"
                            : "Ex. Pansement"
                        }
                      />
                    </label>
                    {typeArticle === "medicament" && (
                      <label>
                        DCI (facultatif)
                        <input
                          name="dci"
                          defaultValue={
                            selected?.type === "medicament"
                              ? (selected.dci ?? "")
                              : ""
                          }
                          maxLength={255}
                          placeholder="Ex. Paracétamol"
                        />
                      </label>
                    )}
                    {typeArticle === "medicament" && (
                      <label>
                        Présentation commerciale
                        <input
                          name="presentation"
                          defaultValue={
                            selected?.type === "medicament"
                              ? (selected.presentation ?? "")
                              : ""
                          }
                          required
                          maxLength={150}
                          placeholder="Ex. Boîte de 16 comprimés"
                        />
                        <small className="text-slate-500">
                          Conditionnement du médicament, indépendant de l’unité
                          facturée.
                        </small>
                      </label>
                    )}
                    <label>
                      Unité de facturation
                      <input
                        key={`unite-${typeArticle}`}
                        name="unite"
                        defaultValue={
                          selected?.type === typeArticle ? selected.unite : ""
                        }
                        list={`catalogue-presentations-${typeArticle}`}
                        required
                        maxLength={50}
                        placeholder={
                          typeArticle === "medicament"
                            ? "Ex. comprimé, boîte, flacon"
                            : "Ex. acte, séance, examen"
                        }
                      />
                      <CataloguePresentation typeArticle={typeArticle} />
                      <small className="text-slate-500">
                        Le prix unitaire correspond à cette unité.
                      </small>
                    </label>
                    <label>
                      Prix par unité de facturation (Ar)
                      <input
                        type="number"
                        name="prixUnitaire"
                        min="0"
                        step="1"
                        required
                        defaultValue={selected?.prixUnitaire}
                      />
                    </label>
                    {error && (
                      <p role="alert" className="h-error">
                        {error}
                      </p>
                    )}
                    <div className="h-actions">
                      <button
                        type="submit"
                        className="h-button"
                        disabled={busy}
                      >
                        {selected ? <FiCheck /> : <FiPlus />}
                        {busy
                          ? "Enregistrement…"
                          : selected
                            ? "Enregistrer les modifications"
                            : "Enregistrer l’article"}
                      </button>
                      <button
                        type="button"
                        className="h-button secondary"
                        disabled={busy}
                        onClick={closeModal}
                      >
                        Annuler
                      </button>
                    </div>
                  </fieldset>
                </form>
              )}
            </section>
          </div>
        </dialog>
      )}
    </Shell>
  );
}
