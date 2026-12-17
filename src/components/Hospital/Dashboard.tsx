import { useAdminAccess } from "../../Auth/access";
import { routePermissions } from "../../Auth/policy";
import { useCallback, useMemo, type ReactElement } from "react";

import { Link } from "react-router";

import {
  FiCamera,
  FiActivity,
  FiFileText,
  FiCreditCard,
  FiRefreshCw,
  FiSearch,
  FiPlusSquare,
  FiPackage,
  FiTrendingUp,
  FiArrowUpRight,
  FiCalendar,
  FiClock,
  FiHome,
} from "react-icons/fi";

import { useAuth } from "../../Auth/UseAuth";
import { hospitalApi } from "../../service/hospital/api";
import { money } from "../../service/hospital/format";
import formatDate from "../../service/formatDate";

import { useResource } from "./useResource";
import { ResourceState } from "./Shared";

import PrescriptionTable from "./PrescriptionTable";
import ConsultationChart from "./Dashboard/consultationChart";

import "../../assets/css/dashboard.css";

const nombre = (value: number): string =>
  Number(value ?? 0).toLocaleString("fr-FR", {
    maximumFractionDigits: 1,
  });

const pourcentage = (valeur: number, total: number): number =>
  total > 0 ? (valeur / total) * 100 : 0;

export default function Dashboard(): ReactElement {
  const { user } = useAuth();
  const { can } = useAdminAccess();
  const canConsult = can(...routePermissions.consultation);

  const type = user?.type_session;

  const id = !["administrateur", "hospital"].includes(type ?? "sous_users")
    ? (user?.users_id ?? null)
    : null;

  // STATISTIQUES DU TABLEAU DE BORD
  const resource = useResource(
    useCallback(
      (hospitalId: number | string, signal: AbortSignal) =>
        hospitalApi.dashboard(hospitalId as number, id, signal),
      [id],
    ),
    user?.hospitalId,
  );

  // LISTE DES CONSULTATIONS

  const prescriptions = useResource(
    useCallback(
      (hospitalId: number | string, signal: AbortSignal) =>
        hospitalApi.prescriptionsListe({
          hospitalId: hospitalId as number,
          userId: user?.users_id,
          signal: signal,
        }),
      [user?.users_id],
    ),
    user?.hospitalId,
  );

  const data = resource.data;

  // ACTUALISATION DES DEUX RESSOURCES

  const loading = resource.loading || prescriptions.loading;

  function actualiser() {
    resource.reload();
    prescriptions.reload();
  }

  // CINQ DERNIÈRES CONSULTATIONS

  const lastConsultation = useMemo(
    () =>
      [...(prescriptions.data ?? [])]
        .sort(
          (a, b) =>
            Date.parse(b.date) - Date.parse(a.date) ||
            String(b.id).localeCompare(String(a.id), "fr", { numeric: true }),
        )
        .slice(0, 5),
    [prescriptions.data],
  );

  // STATISTIQUES CALCULÉES LOCALEMENT

  const statistiques = useMemo(() => {
    if (!data) return null;

    const jours = data.consultationsParJour ?? [];

    const moisActuel = data.dateFin.slice(0, 7);

    const aujourdHui = jours.reduce(
      (total, jour) =>
        jour.date === data.dateFin ? total + Number(jour.total) : total,
      0,
    );

    const ceMois = jours.reduce(
      (total, jour) =>
        jour.date.startsWith(moisActuel) ? total + Number(jour.total) : total,
      0,
    );

    const joursActifs = jours.filter((jour) => Number(jour.total) > 0).length;

    const picJournalier = jours.reduce(
      (maximum, jour) => Math.max(maximum, Number(jour.total)),
      0,
    );

    const moyenneJournaliere =
      joursActifs > 0 ? data.consultations / joursActifs : 0;

    const coutMoyen =
      data.consultations > 0 ? data.montant / data.consultations : 0;

    const tauxOrdonnance = pourcentage(data.ordonnances, data.consultations);

    return {
      aujourdHui,
      ceMois,
      joursActifs,
      picJournalier,
      moyenneJournaliere,
      coutMoyen,
      tauxOrdonnance,
    };
  }, [data]);

  return (
    <main className="content-wrap m-0! p-2 ms-dashboard flex w-screen! flex-col gap-6">
      {/* EN-TÊTE */}

      <header className="ms-dash-header">
        <div>
          <span
            className="text-xs font-semibold rounded-xl p-2 shadow bg-green-200 
          uppercase tracking-widest text-emerald-700 cursor-pointer"
          >
            Espace hospitalier
          </span>
        </div>

        <div className="ms-dash-actions flex flex-wrap gap-2">
          <button
            type="button"
            className="ms-dash-refresh"
            disabled={loading}
            onClick={actualiser}
          >
            <FiRefreshCw
              aria-hidden="true"
              className={loading ? "animate-spin" : ""}
            />
            Actualiser
          </button>

          {can("members.view") && (<Link className="ms-dash-refresh" to="/membres?scan=1">
            <FiCamera aria-hidden="true" />
            Scanner un QR code
          </Link>)}

          {canConsult && (<Link className="ms-dash-add" to="/membres">
            <FiSearch aria-hidden="true" />
            Rechercher un membre
          </Link>)}
        </div>
      </header>

      <ResourceState {...resource} retry={resource.reload}>
        {data && statistiques && (
          <div className="flex w-full min-w-0 flex-col gap-6">
            {/* VUE D'ENSEMBLE */}

            <section className="relative isolate overflow-hidden rounded-2xl bg-linear-to-br from-emerald-950 via-emerald-800 to-emerald-700 p-5 text-white sm:p-7">
              {/* DÉCORATION */}

              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-14 -top-24 -z-10 size-72 rounded-full border-40 border-white/5"
              />

              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-32 right-20 -z-10 size-64 rounded-full bg-white/5"
              />

              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex min-w-0 items-center gap-4">
                  <div className="grid size-14 shrink-0 place-items-center rounded-2xl border border-white/15 bg-white/10">
                    <FiHome size={26} />
                  </div>

                  <div className="min-w-0">
                    <p className="text-xs font-medium uppercase tracking-widest text-emerald-200">
                      Activité de l’établissement
                    </p>

                    <h2 className="mt-1 wrap-break-word text-xl font-bold sm:text-2xl">
                      {user?.groupes || "Établissement connecté"}
                    </h2>

                    <p className="mt-1 text-sm text-emerald-100">
                      Mutuelle de Santé à Base Communautaire
                    </p>
                  </div>
                </div>

                <div className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/10 px-3 py-2 text-xs">
                  <FiCalendar />

                  {formatDate(data.dateFin, "long")}
                </div>
              </div>

              {/* INDICATEURS DE PÉRIODE */}

              <div className="mt-6 grid grid-cols-1 gap-3 border-t border-white/15 pt-5 sm:grid-cols-3">
                <div className="rounded-xl bg-white/10 p-4">
                  <div className="flex items-center gap-2 text-sm text-emerald-200">
                    <FiClock />
                    Aujourd’hui
                  </div>

                  <strong className="mt-2 block text-3xl font-bold tabular-nums">
                    {nombre(statistiques.aujourdHui)}
                  </strong>

                  <small className="text-emerald-100">
                    Consultations enregistrées
                  </small>
                </div>

                <div className="rounded-xl bg-white/10 p-4">
                  <div className="flex items-center gap-2 text-sm text-emerald-200">
                    <FiCalendar />
                    Ce mois-ci
                  </div>

                  <strong className="mt-2 block text-3xl font-bold tabular-nums">
                    {nombre(statistiques.ceMois)}
                  </strong>

                  <small className="text-emerald-100">
                    Consultations enregistrées
                  </small>
                </div>

                <div className="rounded-xl bg-white/10 p-4">
                  <div className="flex items-center gap-2 text-sm text-emerald-200">
                    <FiActivity />
                    Année {data.annee}
                  </div>

                  <strong className="mt-2 block text-3xl font-bold tabular-nums">
                    {nombre(data.consultations)}
                  </strong>

                  <small className="text-emerald-100">
                    Total des consultations
                  </small>
                </div>
              </div>
            </section>

            {/* STATISTIQUES ANNUELLES */}

            <section className="flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-slate-800">
                    Indicateurs annuels
                  </h2>

                  <p className="mt-1 text-sm text-slate-500">
                    Bilan médical et financier de l’établissement.
                  </p>
                </div>

                <span className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-700">
                  Année {data.annee}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <StatCard
                  icon={<FiActivity size={21} />}
                  couleur="bg-emerald-50 text-emerald-700"
                  label="Consultations"
                  value={nombre(data.consultations)}
                  description="Dossiers enregistrés"
                />

                <StatCard
                  icon={<FiFileText size={21} />}
                  couleur="bg-blue-50 text-blue-700"
                  label="Ordonnances"
                  value={nombre(data.ordonnances)}
                  description={`${nombre(
                    statistiques.tauxOrdonnance,
                  )} % des consultations`}
                />

                <StatCard
                  icon={<FiPlusSquare size={21} />}
                  couleur="bg-teal-50 text-teal-700"
                  label="Soins enregistrés"
                  value={nombre(data.soins)}
                  description="Lignes de soins médicaux"
                />

                <StatCard
                  icon={<FiPackage size={21} />}
                  couleur="bg-violet-50 text-violet-700"
                  label="Médicaments"
                  value={nombre(data.medicaments)}
                  description="Lignes de médicaments"
                />
              </div>
            </section>

            {/* STATISTIQUES FINANCIÈRES */}

            <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <article className="flex min-w-0 items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5">
                <div className="grid size-14 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-700">
                  <FiCreditCard size={25} />
                </div>

                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-500">
                    Dépenses enregistrées
                  </p>

                  <strong className="mt-1 block wrap-break-word text-xl font-bold text-emerald-700 sm:text-2xl">
                    {money(data.montant)}
                  </strong>

                  <small className="text-slate-400">
                    Montant cumulé en {data.annee}
                  </small>
                </div>
              </article>

              <article className="flex min-w-0 items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5">
                <div className="grid size-14 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-700">
                  <FiTrendingUp size={25} />
                </div>

                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-500">
                    Coût moyen par consultation
                  </p>

                  <strong className="mt-1 block wrap-break-word text-xl font-bold text-slate-800 sm:text-2xl">
                    {money(statistiques.coutMoyen)}
                  </strong>

                  <small className="text-slate-400">
                    Dépenses totales / consultations
                  </small>
                </div>
              </article>
            </section>

            {/* GRAPHIQUE ET DERNIÈRES CONSULTATIONS */}

            <div className="flex w-full min-w-0 flex-col items-stretch gap-5 sm:flex-row">
              {/* GRAPHIQUE */}

              <section className="flex w-full min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white sm:flex-1">
                <header className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 p-5">
                  <div>
                    <h2 className="flex items-center gap-2 font-bold text-slate-800">
                      <FiTrendingUp className="text-emerald-600" />
                      Évolution des consultations
                    </h2>

                    <p className="mt-1 text-xs text-slate-500">
                      Suivi journalier depuis janvier {data.annee}.
                    </p>
                  </div>

                  <span className="rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700">
                    {data.annee}
                  </span>
                </header>

                {/* INDICATEURS DU GRAPHIQUE */}

                <div className="grid grid-cols-3 divide-x divide-slate-200 border-b border-slate-100 py-4">
                  <div className="px-3 text-center">
                    <strong className="block text-xl font-bold text-slate-800">
                      {nombre(statistiques.joursActifs)}
                    </strong>

                    <small className="text-slate-500">Jours actifs</small>
                  </div>

                  <div className="px-3 text-center">
                    <strong className="block text-xl font-bold text-emerald-700">
                      {nombre(statistiques.picJournalier)}
                    </strong>

                    <small className="text-slate-500">Pic journalier</small>
                  </div>

                  <div className="px-3 text-center">
                    <strong className="block text-xl font-bold text-slate-800">
                      {nombre(statistiques.moyenneJournaliere)}
                    </strong>

                    <small className="text-slate-500">Moy. / jour actif</small>
                  </div>
                </div>

                <div className="w-full min-w-0 flex-1 p-2">
                  <ConsultationChart
                    annee={data.annee}
                    dateFin={data.dateFin}
                    consultations={data.consultationsParJour}
                  />
                </div>

                <footer className="mt-auto border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
                  Utilisez le zoom pour consulter une période précise.
                </footer>
              </section>

              {/* DERNIÈRES CONSULTATIONS */}

              <section className="flex w-full min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white sm:flex-1">
                <header className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 p-5">
                  <div>
                    <h2 className="flex items-center gap-2 font-bold text-slate-800">
                      <FiClock className="text-emerald-600" />
                      Dernières consultations
                    </h2>

                    <p className="mt-1 text-xs text-slate-500">
                      Les cinq derniers dossiers enregistrés.
                    </p>
                  </div>

                  <Link
                    to="/ordonnances"
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-3 py-2 text-xs font-semibold 
                    text-emerald-700 transition-colors hover:bg-emerald-100"
                  >
                    Ordonnances
                    <FiArrowUpRight size={15} />
                  </Link>
                </header>

                {/* CHARGEMENT INDÉPENDANT DU TABLEAU */}

                <div className="min-w-0 flex-1">
                  <ResourceState
                    {...prescriptions}
                    retry={prescriptions.reload}
                  >
                    {prescriptions.data && (
                      <div className="h-full w-full overflow-auto">
                        <PrescriptionTable items={lastConsultation} />
                      </div>
                    )}
                  </ResourceState>
                </div>

                <footer className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-5 py-3">
                  <span className="text-xs text-slate-500">
                    {nombre(lastConsultation.length)} dossier(s) affiché(s)
                  </span>

                  <Link
                    to="/ordonnances"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline"
                  >
                    Toutes les consultations
                    <FiArrowUpRight />
                  </Link>
                </footer>
              </section>
            </div>

            {/* INFORMATIONS DE PÉRIODE */}

            <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-slate-400">
              <span>MSBC — Gestion de l’activité hospitalière</span>

              <span>Données arrêtées au {formatDate(data.dateFin)}</span>
            </div>
          </div>
        )}
      </ResourceState>
    </main>
  );
}

/* =========================================================
 * COMPOSANT RÉUTILISABLE : CARTE STATISTIQUE
 * ========================================================= */

interface StatCardProps {
  icon: ReactElement;
  couleur: string;
  label: string;
  value: string;
  description: string;
}

function StatCard({
  icon,
  couleur,
  label,
  value,
  description,
}: StatCardProps): ReactElement {
  return (
    <article className="group flex min-w-0 flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg sm:p-5">
      <div className={`grid size-11 place-items-center rounded-xl ${couleur}`}>
        {icon}
      </div>

      <div className="flex flex-col gap-1">
        <span className="text-sm font-medium text-slate-500">{label}</span>

        <strong className="wrap-break-word text-2xl font-bold tracking-tight text-slate-800 tabular-nums sm:text-3xl">
          {value}
        </strong>
      </div>

      <small className="mt-auto border-t border-slate-100 pt-3 text-xs text-slate-500">
        {description}
      </small>
    </article>
  );
}
