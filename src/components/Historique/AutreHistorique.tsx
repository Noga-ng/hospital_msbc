import { getSessionUserId } from "../../Auth/session";

import {
  useEffect,
  useMemo,
  useState,
  type ReactElement,
} from "react";

import {
  AnimatePresence,
  motion,
} from "framer-motion";

import listHistorique, {
  libelles,
  type HistorieFields,
  type Operation,
} from "../../service/apis/HistoriqueApi";

import { useAuth } from "../../Auth/UseAuth";
import formatDate from "../../service/formatDate";
import { historiqueAuther } from "../../service/Setups/NormalizeEnv";

type FiltreOperation = Operation | "toutes";

const ITEMS_PER_PAGE = 10;

// Couleurs selon le type d'opération
const operationStyles: Partial<Record<Operation, string>> = {
  insert:
    "bg-emerald-50 text-emerald-700 ring-emerald-600/20",

  update:
    "bg-amber-50 text-amber-700 ring-amber-600/20",

  delete:
    "bg-red-50 text-red-700 ring-red-600/20",
};

// Animation des lignes
const rowVariants = {
  hidden: {
    opacity: 0,
    y: 12,
  },
  visible: {
    opacity: 1,
    y: 0,
  },
  exit: {
    opacity: 0,
    y: -8,
  },
};

// Animation générale du tableau
const tableVariants = {
  hidden: {
    opacity: 0,
  },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.045,
    },
  },
};

export default function AutreHistorique(): ReactElement {
  const { user } = useAuth();

  const [evenements, setEvenements] = useState<HistorieFields[]>([]);
  const [filter, setFiltre] = useState<FiltreOperation>("toutes");
  const [search, setSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const hospitalId = user?.hospitalId;
  const userId = getSessionUserId(user);
  const type = user?.type_session;

  // Chargement des historiques
  const fetchHistorique = async () => {
    setLoading(true);
    setError(null);

    try {
      const res = await listHistorique<HistorieFields[]>({
        hospitalId: hospitalId ?? 0,
        userId: userId ?? 0,
        type: type ?? "hospital",
        endPoint: historiqueAuther,
      });

      setEvenements(res ?? []);
      setCurrentPage(1);
    } catch {

      setError("Impossible de charger les historiques.");
    } finally {
      setLoading(false);
    }
  };

  // Chargement initial et changement de compte
  useEffect(() => {
    let active = true;

    const load = async () => {
      setLoading(true);
      setError(null);

      try {
        const res = await listHistorique<HistorieFields[]>({
          hospitalId: hospitalId ?? 0,
          userId: userId ?? 0,
          type: type ?? "hospital",
          endPoint: historiqueAuther,
        });

        if (active) {
          setEvenements(res ?? []);
          setCurrentPage(1);
        }
      } catch {

        if (active) {
          setError("Impossible de charger les historiques.");
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    load();

    return () => {
      active = false;
    };
  }, [hospitalId, userId, type]);

  // Recherche et filtrage
  const evenementsMemo = useMemo(() => {
    const term = search.trim().toLocaleLowerCase();

    return evenements.filter((ev) => {
      const matchOperation =
        filter === "toutes" || ev.operation === filter;

      const matchSearch =
        !term ||
        [
          ev.elements,
          ev.person,
          ev.adminName,
          ev.details,
          libelles[ev.operation],
        ]
          .filter(Boolean)
          .some((value) =>
            String(value).toLocaleLowerCase().includes(term)
          );

      return matchOperation && matchSearch;
    });
  }, [evenements, filter, search]);

  // Revenir à la première page lors d'un changement de filtre
  useEffect(() => {
    (() =>setCurrentPage(1))();
  }, [filter, search]);

  // Pagination
  const totalPages = Math.ceil(
    evenementsMemo.length / ITEMS_PER_PAGE
  );

  const paginatedEvenements = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;

    return evenementsMemo.slice(
      start,
      start + ITEMS_PER_PAGE
    );
  }, [evenementsMemo, currentPage]);

  const startItem =
    evenementsMemo.length === 0
      ? 0
      : (currentPage - 1) * ITEMS_PER_PAGE + 1;

  const endItem = Math.min(
    currentPage * ITEMS_PER_PAGE,
    evenementsMemo.length
  );

  // Réinitialisation des filtres
  const resetFilters = () => {
    setFiltre("toutes");
    setSearch("");
    setCurrentPage(1);
  };

  return (
    <section
      aria-label="Autres historiques"
      className="mx-auto max-w-7xl space-y-5 p-4 text-slate-800 sm:p-6"
    >
      {/* En-tête */}
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Autres historiques
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Consultez les opérations effectuées sur votre espace.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchHistorique}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <span className={loading ? "animate-spin" : ""}>
            ↻
          </span>
          Actualiser
        </button>
      </header>

      {/* Filtres */}
      <div className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm md:grid-cols-[1fr_240px]">
        <label className="grid gap-1.5 text-sm font-medium text-slate-700">
          Recherche

          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.currentTarget.value)}
            placeholder="Rechercher une opération, un membre..."
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 font-normal outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          />
        </label>

        <label className="grid gap-1.5 text-sm font-medium text-slate-700">
          Type d'opération

          <select
            value={filter}
            onChange={(e) =>
              setFiltre(e.currentTarget.value as FiltreOperation)
            }
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          >
            <option value="toutes">
              Toutes les opérations
            </option>

            {Object.entries(libelles).map(([valeur, label]) => (
              <option key={valeur} value={valeur}>
                {label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {/* Informations */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-slate-500">
          {loading
            ? "Chargement des historiques..."
            : `${evenementsMemo.length} opération(s) trouvée(s)`}
        </p>

        {(filter !== "toutes" || search !== "") && (
          <button
            type="button"
            onClick={resetFilters}
            className="text-sm font-medium text-blue-600 transition hover:text-blue-800"
          >
            Réinitialiser les filtres
          </button>
        )}
      </div>

      {/* Tableau */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full min-w-225 text-left text-sm">
            <caption className="sr-only">
              Journal des opérations
            </caption>

            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
              <tr>
                {[
                  "Date",
                  "Opération",
                  "Élément concerné",
                  "Noms et prénoms",
                  "Effectuée par",
                  "Détails",
                ].map((label) => (
                  <th
                    key={label}
                    scope="col"
                    className="whitespace-nowrap px-4 py-4 font-semibold"
                  >
                    {label}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="p-10 text-center">
                    <div className="flex flex-col items-center gap-3 text-slate-500">
                      <span className="h-7 w-7 animate-spin rounded-full border-2 border-slate-200 border-t-blue-600" />
                      <span>Chargement des données...</span>
                    </div>
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan={6} className="p-10 text-center">
                    <p className="font-medium text-red-600">
                      {error}
                    </p>

                    <button
                      type="button"
                      onClick={fetchHistorique}
                      className="mt-3 rounded-lg bg-red-50 px-4 py-2 text-sm font-medium text-red-700 transition hover:bg-red-100"
                    >
                      Réessayer
                    </button>
                  </td>
                </tr>
              ) : paginatedEvenements.length > 0 ? (
                <AnimatePresence mode="wait">
                  <motion.tr
                    key={`page-${currentPage}-${filter}-${search}`}
                    variants={tableVariants}
                    initial="hidden"
                    animate="visible"
                    exit="hidden"
                  >
                    {paginatedEvenements.map((e) => (
                      <motion.td
                        key={e.id}
                        variants={rowVariants}
                        transition={{
                          duration: 0.25,
                          ease: "easeOut",
                        }}
                        className="hidden"
                      />
                    ))}
                  </motion.tr>

                  {paginatedEvenements.map((e, index) => (
                    <motion.tr
                      key={e.id}
                      custom={index}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{
                        duration: 0.25,
                        delay: index * 0.045,
                        ease: "easeOut",
                      }}
                      className="transition-colors hover:bg-slate-50"
                    >
                      <td className="whitespace-nowrap px-4 py-3.5 text-slate-500">
                        {formatDate(e.date)}
                      </td>

                      <td className="px-4 py-3.5">
                        <span
                          className={`inline-flex items-center rounded-md px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${
                            operationStyles[e.operation] ??
                            "bg-slate-50 text-slate-600 ring-slate-500/20"
                          }`}
                        >
                          {libelles[e.operation] ?? e.operation}
                        </span>
                      </td>

                      <td className="px-4 py-3.5 font-medium text-slate-700">
                        {e.elements || "—"}
                      </td>

                      <td className="px-4 py-3.5 text-slate-600">
                        {e.person || "—"}
                      </td>

                      <td className="px-4 py-3.5 text-slate-600">
                        {e.adminName || "—"}
                      </td>

                      <td className="max-w-xs px-4 py-3.5 text-slate-500">
                        <p className="line-clamp-2">
                          {e.details || "—"}
                        </p>
                      </td>
                    </motion.tr>
                  ))}
                </AnimatePresence>
              ) : (
                <tr>
                  <td colSpan={6} className="p-12 text-center">
                    <div className="flex flex-col items-center gap-2">
                      <span className="text-3xl text-slate-300">
                        ⌕
                      </span>

                      <p className="font-medium text-slate-700">
                        Aucun historique trouvé
                      </p>

                      <p className="text-sm text-slate-400">
                        {search || filter !== "toutes"
                          ? "Essayez de modifier vos critères de recherche."
                          : "Aucune opération n'a encore été enregistrée."}
                      </p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {!loading && !error && (
          <footer className="flex flex-col gap-3 border-t border-slate-100 bg-slate-50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-slate-500">
              Affichage de{" "}
              <span className="font-semibold text-slate-700">
                {startItem}–{endItem}
              </span>{" "}
              sur{" "}
              <span className="font-semibold text-slate-700">
                {evenementsMemo.length}
              </span>{" "}
              opération(s)
            </p>

            <div className="flex items-center justify-between gap-2 sm:justify-end">
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() =>
                  setCurrentPage((page) => Math.max(1, page - 1))
                }
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <span aria-hidden="true">←</span>
                Précédent
              </button>

              <span className="min-w-20 text-center text-sm font-medium text-slate-600">
                {currentPage} / {Math.max(totalPages, 1)}
              </span>

              <button
                type="button"
                disabled={currentPage >= totalPages}
                onClick={() =>
                  setCurrentPage((page) =>
                    Math.min(totalPages, page + 1)
                  )
                }
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Suivant
                <span aria-hidden="true">→</span>
              </button>
            </div>
          </footer>
        )}
      </div>
    </section>
  );
}
