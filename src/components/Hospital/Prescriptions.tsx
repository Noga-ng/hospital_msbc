import { useAdminAccess } from "../../Auth/access";
import { routePermissions } from "../../Auth/policy";
import { useCallback, useMemo, useState } from "react";
import { Link } from "react-router";

import {
  FiSearch,
  FiRefreshCw,
  FiFilter,
  FiDownload,
  FiPrinter,
  FiRotateCcw,
  FiChevronLeft,
  FiChevronRight,
  FiPlus,
  FiActivity,
  FiCreditCard,
  FiFileText,
} from "react-icons/fi";

import { useAuth } from "../../Auth/UseAuth";
import { hospitalApi } from "../../service/hospital/api";
import { money } from "../../service/hospital/format";
import { chercherArticle } from "../../service/hospital/catalogue";
import formatDate from "../../service/formatDate";

import { useResource } from "./useResource";
import { Shell, ResourceState } from "./Shared";
import PrescriptionTable from "./PrescriptionTable";
import {
  exporterConsultations,
  imprimerConsultations,
  labelsTitre,
  type InformationsRapport,
} from "../Consultations/ExportConsultation";

const PAGE_SIZE = 20;

const filtresInitiaux = {
  recherche: "",
  dateDebut: "",
  dateFin: "",
  titre: "",
  ordonnance: "",
};

type Filtres = typeof filtresInitiaux;

const nombre = (value: number): string => value.toLocaleString("fr-FR");

export default function Prescriptions() {
  const { user } = useAuth();
  const { can } = useAdminAccess();
  const canConsult = can(...routePermissions.consultation);

  const [filtres, setFiltres] = useState<Filtres>(filtresInitiaux);

  const [page, setPage] = useState(1);
  const [exportation, setExportation] = useState(false);
  const [erreur, setErreur] = useState("");

  /* =====================================================
   * RÉCUPÉRATION DES CONSULTATIONS
   * ===================================================== */

  const userId = ["administrateur", "hospital"].includes(
    user?.type_session ?? "sous_users",
  )
    ? undefined
    : user?.users_id;

  const resource = useResource(
    useCallback(
      (hospitalId: number | string, signal: AbortSignal) =>
        hospitalApi.prescriptionsListe({
          hospitalId: hospitalId as number,
          userId: userId,
          signal: signal,
        }),
      [userId],
    ),
    user?.hospitalId,
  );

  /* =====================================================
   * GESTION DES FILTRES
   * ===================================================== */

  function modifierFiltre<K extends keyof Filtres>(key: K, value: Filtres[K]) {
    setFiltres((previous) => ({
      ...previous,
      [key]: value,
    }));

    setPage(1);
    setErreur("");
  }

  function reinitialiser() {
    setFiltres({ ...filtresInitiaux });
    setPage(1);
    setErreur("");
  }

  const datesInvalides = Boolean(
    filtres.dateDebut && filtres.dateFin && filtres.dateDebut > filtres.dateFin,
  );

  const nombreFiltres = Object.values(filtres).filter(
    (value) => value.trim() !== "",
  ).length;

  /* =====================================================
   * RECHERCHE ET FILTRAGE
   * ===================================================== */

  const consultationsFiltrees = useMemo(() => {
    if (datesInvalides) return [];

    const recherche = chercherArticle(filtres.recherche.trim());

    return (resource.data ?? [])
      .filter((item) => {
        const date = item.date.slice(0, 10);

        const texte = chercherArticle(
          [
            item.reference,
            item.identifiant,
            item.titulaire,
            item.patient,
            item.noms,
            item.prenoms,
          ]
            .filter(Boolean)
            .join(" "),
        );

        // Recherche textuelle.

        const correspondRecherche = texte.includes(recherche);

        // Filtre par période : BETWEEN inclusif.

        const correspondDate =
          (!filtres.dateDebut || date >= filtres.dateDebut) &&
          (!filtres.dateFin || date <= filtres.dateFin);

        // Filtre par titre du bénéficiaire.

        const titre = item.titre === "conjointes" ? "conjoint" : item.titre;

        const correspondTitre = !filtres.titre || titre === filtres.titre;

        // Filtre par présence d'une ordonnance.

        const avecOrdonnance =
          item.avecOrdonnance ?? Boolean(item.ordonnance?.trim());

        const correspondOrdonnance =
          !filtres.ordonnance ||
          (filtres.ordonnance === "avec" && avecOrdonnance) ||
          (filtres.ordonnance === "sans" && !avecOrdonnance);

        return (
          correspondRecherche &&
          correspondDate &&
          correspondTitre &&
          correspondOrdonnance
        );
      })
      .sort(
        (a, b) =>
          Date.parse(b.date) - Date.parse(a.date) ||
          String(b.id).localeCompare(String(a.id), "fr", { numeric: true }),
      );
  }, [resource.data, filtres, datesInvalides]);

  /* =====================================================
   * STATISTIQUES FILTRÉES
   * ===================================================== */

  const statistiques = useMemo(
    () =>
      consultationsFiltrees.reduce(
        (resultat, item) => {
          const avecOrdonnance =
            item.avecOrdonnance ?? Boolean(item.ordonnance?.trim());

          resultat.total += 1;
          resultat.montant += Number(item.montant);

          if (avecOrdonnance) {
            resultat.ordonnances += 1;
          }

          return resultat;
        },
        {
          total: 0,
          montant: 0,
          ordonnances: 0,
        },
      ),
    [consultationsFiltrees],
  );

  /* =====================================================
   * PAGINATION
   * ===================================================== */

  const total = consultationsFiltrees.length;

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const currentPage = Math.min(page, totalPages);

  const debut = (currentPage - 1) * PAGE_SIZE;

  const consultationsPagines = consultationsFiltrees.slice(
    debut,
    debut + PAGE_SIZE,
  );

  /* =====================================================
   * INFORMATIONS DU RAPPORT
   * ===================================================== */

  const informationsRapport: InformationsRapport = {
    etablissement: user?.groupes || "Établissement de santé",

    periode:
      filtres.dateDebut && filtres.dateFin
        ? `Du ${formatDate(filtres.dateDebut)} au ${formatDate(filtres.dateFin)}`
        : filtres.dateDebut
          ? `Depuis le ${formatDate(filtres.dateDebut)}`
          : filtres.dateFin
            ? `Jusqu’au ${formatDate(filtres.dateFin)}`
            : "Toutes les dates",

    beneficiaire: labelsTitre[filtres.titre] ?? "Tous les bénéficiaires",

    ordonnance:
      filtres.ordonnance === "avec"
        ? "Avec ordonnance"
        : filtres.ordonnance === "sans"
          ? "Sans ordonnance"
          : "Toutes les consultations",

    recherche: filtres.recherche.trim() || "Aucune",
  };

  const exportImpossible =
    total === 0 || datesInvalides || resource.loading || exportation;

  /* =====================================================
   * TÉLÉCHARGEMENT EXCEL
   * ===================================================== */

  async function telecharger() {
    if (exportImpossible) return;

    setExportation(true);
    setErreur("");

    try {
      await exporterConsultations(consultationsFiltrees, informationsRapport);
    } catch {
      setErreur("Impossible de télécharger la liste des consultations.");
    } finally {
      setExportation(false);
    }
  }

  /* =====================================================
   * IMPRESSION
   * ===================================================== */

  function imprimer() {
    if (exportImpossible) return;

    setErreur("");

    try {
      imprimerConsultations(consultationsFiltrees, informationsRapport);
    } catch {
      setErreur("Impossible d’ouvrir la fenêtre d’impression.");
    }
  }

  /* =====================================================
   * INTERFACE
   * ===================================================== */

  return (
    <Shell
      title="Consultations et ordonnances"
      subtitle="Consultez et exportez l’historique médical de votre établissement."
      actions={
        <>
          <button
            type="button"
            className="h-button secondary"
            disabled={resource.loading}
            onClick={resource.reload}
          >
            <FiRefreshCw className={resource.loading ? "animate-spin" : ""} />
            Actualiser
          </button>

          {canConsult && (<Link className="h-button" to="/membres">
            <FiPlus />
            Nouvelle consultation
          </Link>)}
        </>
      }
    >
      <div className="flex w-full min-w-0 flex-col gap-5">
        {/* FILTRES DE RECHERCHE */}

        <section className="h-card flex flex-col gap-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="flex items-center gap-2 font-bold">
                <FiFilter className="text-emerald-600" />
                Filtres de recherche
                {nombreFiltres > 0 && (
                  <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs text-emerald-700">
                    {nombreFiltres}
                  </span>
                )}
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Définissez les critères de consultation et d’exportation.
              </p>
            </div>

            <button
              type="button"
              className="h-button secondary"
              disabled={!nombreFiltres}
              onClick={reinitialiser}
            >
              <FiRotateCcw />
              Réinitialiser
            </button>
          </div>

          {/* RECHERCHE TEXTUELLE */}

          <div className="relative w-full">
            <FiSearch className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />

            <input
              type="search"
              aria-label="Rechercher une consultation"
              className="w-full rounded-xl border border-slate-200 py-3 pr-3 pl-10 outline-none focus:border-emerald-500"
              placeholder="Référence, nom, prénom ou identifiant…"
              value={filtres.recherche}
              onChange={(e) => modifierFiltre("recherche", e.target.value)}
            />
          </div>

          {/* CHAMPS DE FILTRAGE */}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <label className="flex flex-col gap-2">
              <span className="text-sm font-semibold">Date de début</span>

              <input
                type="date"
                value={filtres.dateDebut}
                max={filtres.dateFin || undefined}
                onChange={(e) => modifierFiltre("dateDebut", e.target.value)}
              />
            </label>

            <label className="flex flex-col gap-2">
              <span className="text-sm font-semibold">Date de fin</span>

              <input
                type="date"
                value={filtres.dateFin}
                min={filtres.dateDebut || undefined}
                onChange={(e) => modifierFiltre("dateFin", e.target.value)}
              />
            </label>

            <label className="flex flex-col gap-2">
              <span className="text-sm font-semibold">
                Type de bénéficiaire
              </span>

              <select
                value={filtres.titre}
                onChange={(e) => modifierFiltre("titre", e.target.value)}
              >
                <option value="">Tous les bénéficiaires</option>

                <option value="titulaire">Titulaire</option>

                <option value="conjoint">Conjoint(e)</option>

                <option value="enfant">Enfant</option>
              </select>
            </label>

            <label className="flex flex-col gap-2">
              <span className="text-sm font-semibold">Ordonnance</span>

              <select
                value={filtres.ordonnance}
                onChange={(e) => modifierFiltre("ordonnance", e.target.value)}
              >
                <option value="">Toutes les consultations</option>

                <option value="avec">Avec ordonnance</option>

                <option value="sans">Sans ordonnance</option>
              </select>
            </label>
          </div>

          {datesInvalides && (
            <p role="alert" className="h-error">
              La date de début doit être antérieure ou égale à la date de fin.
            </p>
          )}
        </section>

        <ResourceState {...resource} retry={resource.reload}>
          {resource.data && (
            <div className="flex min-w-0 flex-col gap-5">
              {/* CARTES STATISTIQUES */}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <article className="flex items-center gap-4 rounded-xl border border-slate-200 bg-white p-4">
                  <div className="grid size-12 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-700">
                    <FiActivity size={23} />
                  </div>

                  <div>
                    <p className="text-sm text-slate-500">
                      Consultations filtrées
                    </p>

                    <strong className="text-2xl font-bold tabular-nums">
                      {nombre(statistiques.total)}
                    </strong>
                  </div>
                </article>

                <article className="flex items-center gap-4 rounded-xl border border-slate-200 bg-white p-4">
                  <div className="grid size-12 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-700">
                    <FiFileText size={23} />
                  </div>

                  <div>
                    <p className="text-sm text-slate-500">Avec ordonnance</p>

                    <strong className="text-2xl font-bold tabular-nums">
                      {nombre(statistiques.ordonnances)}
                    </strong>
                  </div>
                </article>

                <article className="flex min-w-0 items-center gap-4 rounded-xl border border-slate-200 bg-white p-4">
                  <div className="grid size-12 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-700">
                    <FiCreditCard size={23} />
                  </div>

                  <div className="min-w-0">
                    <p className="text-sm text-slate-500">
                      Montant total filtré
                    </p>

                    <strong className="wrap-break-word text-xl font-bold text-emerald-700">
                      {money(statistiques.montant)}
                    </strong>
                  </div>
                </article>
              </div>

              {/* TABLEAU DES CONSULTATIONS */}

              <section className="h-card flex min-w-0 flex-col gap-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-bold">Liste des consultations</h2>

                    <p className="mt-1 text-xs text-slate-500">
                      {nombre(total)} résultat(s) sur{" "}
                      {nombre(resource.data.length)} consultation(s).
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      className="h-button secondary"
                      disabled={exportImpossible}
                      onClick={telecharger}
                    >
                      {exportation ? (
                        <FiRefreshCw className="animate-spin" />
                      ) : (
                        <FiDownload />
                      )}

                      {exportation ? "Exportation…" : "Télécharger Excel"}
                    </button>

                    <button
                      type="button"
                      className="h-button"
                      disabled={exportImpossible}
                      onClick={imprimer}
                    >
                      <FiPrinter />
                      Imprimer la liste
                    </button>
                  </div>
                </div>

                {/* INFORMATIONS D'EXPORTATION */}

                <div className="flex items-start gap-3 rounded-xl border border-emerald-100 bg-emerald-50 p-3 text-sm text-emerald-800">
                  <FiFileText className="mt-0.5 shrink-0" />

                  <p>
                    Le téléchargement et l’impression concernent les{" "}
                    <strong>{nombre(total)} consultations</strong> correspondant
                    aux filtres sélectionnés.
                  </p>
                </div>

                {erreur && (
                  <p className="h-error" role="alert">
                    {erreur}
                  </p>
                )}

                <div className="w-full min-w-0 overflow-x-auto">
                  <PrescriptionTable items={consultationsPagines} />
                </div>

                {/* PAGINATION */}

                {total > 0 && (
                  <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                    <p className="text-sm text-slate-500">
                      Affichage de <strong>{debut + 1}</strong>
                      {" à "}
                      <strong>{Math.min(debut + PAGE_SIZE, total)}</strong>
                      {" sur "}
                      <strong>{nombre(total)}</strong>
                      {" résultats"}
                    </p>

                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        className="h-button secondary"
                        disabled={currentPage <= 1}
                        onClick={() => setPage(currentPage - 1)}
                      >
                        <FiChevronLeft />
                        Précédent
                      </button>

                      <span className="whitespace-nowrap text-sm font-semibold">
                        {currentPage} / {totalPages}
                      </span>

                      <button
                        type="button"
                        className="h-button secondary"
                        disabled={currentPage >= totalPages}
                        onClick={() => setPage(currentPage + 1)}
                      >
                        Suivant
                        <FiChevronRight />
                      </button>
                    </div>
                  </footer>
                )}
              </section>
            </div>
          )}
        </ResourceState>
      </div>
    </Shell>
  );
}
