import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactElement,
} from "react";

import { motion, useReducedMotion } from "framer-motion";

import {
  FiRefreshCw,
  FiSearch,
  FiX,
  FiAlertCircle,
  FiCamera,
} from "react-icons/fi";

import { LuUsersRound } from "react-icons/lu";
import { useLocation, useNavigate, useSearchParams } from "react-router";
import { DirectoryAccessError, hospitalApi } from "../../service/hospital/api";
import type { MembreListe } from "../../service/hospital/contracts";

import { filterApiMembers } from "./memberSearch";

import LoadingState from "../Loaders/LoadingState";
import MembersTable from "./MemberTable";
import "../../assets/css/membres-search.css";
import { notify } from "../../service/Setups/setups";

const QrScanner = lazy(() => import("../Hospital/QrScanner"));

const paginationButtonClass = `inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium 
  text-slate-600 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40`;

export default function MembersPage({
  chooseForConsultation = false,
}: {
  chooseForConsultation?: boolean;
}): ReactElement {
  const [params, setParams] = useSearchParams();
  const scanning = params.get("scan") === "1";
  function setScanning(open: boolean) {
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        if (open) next.set("scan", "1");
        else next.delete("scan");
        return next;
      },
      { replace: true },
    );
  }
  const location = useLocation();
  const navigate = useNavigate();
  const [scannedMember, setScannedMember] = useState<MembreListe | null>(null);
  const [requestedPage, setPage] = useState(1);
  const [directory, setDirectory] = useState<MembreListe[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [error, setError] = useState("");

  const [query, setQuery] = useState(() => {
    const query = location.state?.memberSearch;
    return typeof query === "string" ? query : "";
  });

  const [revision, setRevision] = useState(0);

  const filtered = useMemo(() => {
    const members = directory ?? [];
    if (scannedMember)
      return members.filter(
        (member) => member.identifiant === String(scannedMember.identifiant),
      );
    return filterApiMembers(members, query);
  }, [directory, scannedMember, query]);
  const pageSize = 20;
  const total = filtered.length;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(requestedPage, pageCount);
  const offset = (page - 1) * pageSize;
  const visibleMembers = filtered.slice(offset, offset + pageSize);

  const searchRef = useRef<HTMLInputElement>(null);

  const reduced = useReducedMotion();

  useEffect(() => {
    const controller = new AbortController();
    async function fetchMembers() {
      setError("");
      setRefreshing(true);
      try {
        const result = await hospitalApi.memberDirectory(controller.signal);
        if (!controller.signal.aborted) setDirectory(result);
      } catch (error) {
        if (!controller.signal.aborted) {
          if (error instanceof DirectoryAccessError) setDirectory(null);
          setError(
            error instanceof Error
              ? error.message
              : "Impossible de récupérer les membres.",
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    }
    const timer = window.setTimeout(fetchMembers, 0);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [revision]);

  const handleRefresh = () => {
    if (!refreshing) setRevision((value) => value + 1);
  };

  // KEYBOARD SHORTCUT
  // --------------------------------------------------

  useEffect(() => {
    const handleKeyboard = (event: KeyboardEvent) => {
      if (scanning) return;
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        searchRef.current?.focus();
      }

      if (
        event.key === "Escape" &&
        document.activeElement === searchRef.current
      ) {
        setQuery("");
        setScannedMember(null);
        setPage(1);
        searchRef.current?.blur();
      }
    };

    window.addEventListener("keydown", handleKeyboard);

    return () => {
      window.removeEventListener("keydown", handleKeyboard);
    };
  }, [scanning]);

  // --------------------------------------------------
  // SEARCH
  // --------------------------------------------------

  const hasSearch = Boolean(query.trim());

  const resetSearch = useCallback(() => {
    setQuery("");
    setScannedMember(null);
    setPage(1);
    searchRef.current?.focus();
  }, []);

  const QrResult = async (value: string, signal: AbortSignal) => {
    const carte = value.trim();

    if (!/^[0-9]+$/.test(carte)) {
      await notify("error", "QrCode Invalide.", `contenu : ${carte}`);
      setScanning(false);
      return;
    }

    if (signal.aborted) return;

    const membre = directory?.find((m) => String(m.identifiant) === carte);

    if (!membre) {
      await notify(
        "error",
        "Membre non disponible",
        `Le membre porte le numéro d'identifiant ${value}/MSBC-TM n'est pas disponible.`,
      );
      setScanning(false);
      return;
    }

    const id = membre?.idTitulaire && encodeURIComponent(membre?.idTitulaire);
    setScanning(false);

    if (chooseForConsultation) {
      navigate(`/consultations/nouvelle/${encodeURIComponent(carte)}`, {
        replace: true,
        state: { beneficiaire: carte },
      });
      return;
    }

    navigate(`/membres/${id}`, { replace: true });
  };

  // --------------------------------------------------
  // RENDER
  // --------------------------------------------------

  return (
    <section className="members-table-wrap ms-member-list">
      {/* -------------------------------------------- */}
      {/* TOOLBAR */}
      {/* -------------------------------------------- */}

      {chooseForConsultation && (
        <header className="clinical-member-heading">
          <h1>Nouvelle consultation</h1>
          <p>
            Choisissez le titulaire du dossier. Vous pourrez ensuite
            sélectionner le bénéficiaire.
          </p>
        </header>
      )}
      {scanning && (
        <Suspense fallback={<p role="status">Ouverture du scanner…</p>}>
          <QrScanner onClose={() => setScanning(false)} onResult={QrResult} />
        </Suspense>
      )}
      <div className="ms-members-toolbar">
        {/* REFRESH */}
        <button
          type="button"
          className="ms-members-refresh"
          onClick={handleRefresh}
          disabled={refreshing}
          aria-label="Actualiser la liste des membres"
          title="Actualiser"
        >
          <FiRefreshCw className={refreshing ? "ms-refresh-spin" : ""} />
        </button>

        {/* SEARCH */}
        <label className="ms-members-search" htmlFor="msbc-members-search">
          <FiSearch aria-hidden="true" size={20} />

          <input
            id="msbc-members-search"
            ref={searchRef}
            type="search"
            autoComplete="off"
            spellCheck={false}
            value={query}
            onChange={(event) => {
              setScannedMember(null);
              setPage(1);
              setQuery(event.target.value);
            }}
            placeholder="Nom, prénom, CIN, identifiant, téléphone…"
            aria-label="Rechercher parmi les membres"
          />

          {query ? (
            <button
              type="button"
              className="ms-members-clear"
              onClick={() => {
                setQuery("");
                setScannedMember(null);
                setPage(1);
                searchRef.current?.focus();
              }}
              aria-label="Effacer la recherche"
            >
              <FiX size={18} />
            </button>
          ) : (
            <kbd>Ctrl K</kbd>
          )}
        </label>

        <button
          type="button"
          className="ms-members-refresh"
          aria-haspopup="dialog"
          onClick={() => setScanning(true)}
        >
          <FiCamera aria-hidden="true" /> Scanner un QR code
        </button>
      </div>

      {/* -------------------------------------------- */}
      {/* COUNTER */}
      {/* -------------------------------------------- */}

      {error && directory !== null && (
        <p role="status" className="rounded-xl bg-amber-50 p-3 text-amber-900">
          Actualisation impossible. La dernière liste chargée reste disponible.
        </p>
      )}

      {/* -------------------------------------------- */}
      {/* LOADING */}
      {/* -------------------------------------------- */}

      {loading ? (
        <LoadingState label="Récupération des membres…" />
      ) : error && directory === null ? (
        /* ------------------------------------------ */
        /* ERROR */
        /* ------------------------------------------ */

        <motion.div
          className="members-empty"
          role="alert"
          initial={reduced ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <FiAlertCircle size={42} />

          <h3>Impossible de charger les membres</h3>

          <p>{error}</p>

          <button
            type="button"
            className="ms-members-refresh"
            onClick={handleRefresh}
            disabled={refreshing}
          >
            <FiRefreshCw className={refreshing ? "ms-refresh-spin" : ""} />
            Réessayer
          </button>
        </motion.div>
      ) : visibleMembers.length > 0 ? (
        /* ------------------------------------------ */
        /* MEMBERS TABLE */
        /* ------------------------------------------ */

        <motion.div
          key="members-table"
          className="ms-members-table-scroll"
          initial={reduced ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: reduced ? 0 : 0.25,
            ease: "easeOut",
          }}
          aria-busy={refreshing}
        >
          <MembersTable
            membres={visibleMembers}
            chooseForConsultation={chooseForConsultation}
          />
        </motion.div>
      ) : (
        /* ------------------------------------------ */
        /* EMPTY STATE */
        /* ------------------------------------------ */

        <motion.div
          className="members-empty"
          initial={reduced ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: reduced ? 0 : 0.25,
          }}
        >
          <LuUsersRound size={53} aria-hidden="true" />

          <h3>{hasSearch ? "Aucun résultat" : "Aucun membre enregistré"}</h3>

          <p>
            {hasSearch
              ? "Aucun membre ne correspond à votre recherche."
              : "Les titulaires accessibles à votre établissement apparaîtront ici."}
          </p>

          {hasSearch && (
            <button
              type="button"
              className="ms-members-refresh"
              onClick={resetSearch}
            >
              <FiX />
              Effacer la recherche
            </button>
          )}
        </motion.div>
      )}
      {!loading && total > 0 && (
        <footer className="flex flex-col gap-3 border-t border-slate-100 bg-slate-50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <p aria-live="polite" className="text-sm text-slate-600">
            Membres {offset + 1}–{offset + visibleMembers.length} sur {total}
          </p>
          <nav
            aria-label="Pagination des membres"
            className="flex flex-wrap items-center justify-between gap-2 sm:justify-end"
          >
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage(page - 1)}
              className={paginationButtonClass}
            >
              ← Précédent
            </button>
            <span className="text-center text-sm font-medium text-slate-600">
              Page {page} sur {pageCount}
            </span>
            <button
              type="button"
              disabled={page >= pageCount}
              onClick={() => setPage(page + 1)}
              className={paginationButtonClass}
            >
              Suivant →
            </button>
          </nav>
        </footer>
      )}
    </section>
  );
}
