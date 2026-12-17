import {
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type ReactElement,
} from "react";

import { Link } from "react-router";

import {
  FiEdit3,
  FiRefreshCw,
  FiUserPlus,
  FiUsers,
  FiSearch,
  FiX,
  FiDownload,
  FiPhone,
  FiBriefcase,
  FiCheckCircle,
  FiUserCheck,
  FiUserX,
  FiAlertCircle,
} from "react-icons/fi";

import { LuEye, LuChevronLeft, LuChevronRight, LuImage } from "react-icons/lu";

import Swal from "sweetalert2";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

import { useAuth } from "../../Auth/UseAuth";

import {
  deleteUsers,
  getFonction,
  listUsers,
  updateUser,
  updateUserStatus,
  type fonctionList,
} from "../../service/admin/adminApi";

import {
  type ManagedUser,
  validUserFields,
} from "../../service/admin/contracts";

import "../../assets/css/admin.css";

import PhotoLink from "../../service/Setups/photoSetup";
import MyProfile from "../../service/Setups/showProfile";
import ResizeImg, { PhotoUrl } from "../../service/ResizeImg";

import FormulaireUsers from "./FormulaireUsers";

import type { usersField } from "../createUsers/createUsers";
import type { InitialPasswordErrors } from "../../service/passwordRules";

import { exportExcel, notify } from "../../service/Setups/setups";

import { modalVariants, overlayVariants } from "../../assets/css/Variants";
import { application_type } from "../../service/Setups/NormalizeEnv";
import SetFormData from "../../service/formData";
import { useAdminAccess } from "../../Auth/access";
import { BiTrash } from "react-icons/bi";

// --------------------------------------------------
// TYPES
// --------------------------------------------------

type UserStatusFilter = "all" | "active" | "inactive";

const PAGE_SIZE = 10;

// --------------------------------------------------
// COMPONENT
// --------------------------------------------------

export default function UsersPage(): ReactElement {
  const { user } = useAuth();
  const { can } = useAdminAccess();
  const reduced = useReducedMotion();

  // --------------------------------------------------
  // PERMISSIONS
  // --------------------------------------------------

  const canManage = can("users.view");
  const canUpdate = can("users.update");
  const canStatus = can("users.status");
  const canCreate = can("users.create");
  const canDelete = can("users.delete");

  // --------------------------------------------------
  // LIST STATES
  // --------------------------------------------------

  const [records, setRecords] = useState<ManagedUser[]>([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [error, setError] = useState("");

  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);

  const [statusFilter, setStatusFilter] = useState<UserStatusFilter>("all");

  const [revision, setRevision] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);

  // --------------------------------------------------
  // EDIT STATES
  // --------------------------------------------------

  const [editing, setEditing] = useState<ManagedUser | null>(null);

  const [initialData, setInitialData] = useState<usersField>();
  const [draft, setDraft] = useState<usersField>();

  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);

  const [photo, setPhoto] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);

  const [visibility, setVisibility] = useState(false);

  const [fonctionUsers, setFonction] = useState<fonctionList[]>([]);

  const [errorsPasswords, setPasswordErrors] = useState<InitialPasswordErrors>(
    {},
  );

  const [sousUserId, setSousUsersId] = useState("");

  const searchRef = useRef<HTMLInputElement>(null);

  // --------------------------------------------------
  // SESSION
  // --------------------------------------------------

  const type = user?.type_session ?? "";

  const hospitalId = user?.hospitalId ?? 0;

  const userId = ["administrateur", "sous_users"].includes(type)
    ? user?.users_id
    : user?.hospitalId;

  // --------------------------------------------------
  // FORM CHANGE
  // --------------------------------------------------

  const set = useCallback((key: keyof usersField, value: string | number) => {
    setDraft((previous) => {
      if (!previous) return previous;

      return {
        ...previous,
        [key]: value,
      };
    });

    setPasswordErrors((previous) => ({
      ...previous,
      ...(key === "password" || key === "confirmPassword"
        ? { [key]: undefined }
        : {}),
    }));

    setError("");
  }, []);

  // --------------------------------------------------
  // CHANGED FIELDS
  // --------------------------------------------------

  const changedFields = useMemo(() => {
    if (!initialData || !draft) return {};

    return Object.fromEntries(
      Object.entries(draft).filter(([key, value]) => {
        const initialValue = initialData[key as keyof usersField];

        const currentValue =
          typeof value === "string" &&
          !["password", "confirmPassword"].includes(key)
            ? value.trim()
            : value;

        const originalValue =
          typeof initialValue === "string" &&
          !["password", "confirmPassword"].includes(key)
            ? initialValue.trim()
            : initialValue;

        return currentValue !== originalValue;
      }),
    );
  }, [initialData, draft]);

  const hasChanges = Object.keys(changedFields).length > 0;

  // --------------------------------------------------
  // FETCH USERS
  // --------------------------------------------------

  useEffect(() => {
    const controller = new AbortController();

    const loadUsers = async () => {
      setLoading(true);
      setError("");

      try {
        const data = await listUsers(hospitalId, controller.signal);

        if (controller.signal.aborted) return;

        setRecords(Array.isArray(data) ? data : []);
      } catch (cause: unknown) {
        if (controller.signal.aborted) return;

        setRecords([]);

        setError(
          cause instanceof Error
            ? cause.message
            : "Impossible de récupérer les utilisateurs.",
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    };

    void loadUsers();

    return () => controller.abort();
  }, [revision, hospitalId]);

  // --------------------------------------------------
  // FETCH FUNCTIONS
  // --------------------------------------------------

  useEffect(() => {
    let cancelled = false;

    const loadFunctions = async () => {
      try {
        const result = await getFonction();

        if (!cancelled) {
          setFonction(result ?? []);
        }
      } catch {
        if (!cancelled) setError("Impossible de charger les fonctions.");
      }
    };

    void loadFunctions();

    return () => {
      cancelled = true;
    };
  }, []);

  // --------------------------------------------------
  // SEARCH
  // --------------------------------------------------

  const filtered = useMemo(() => {
    const term = deferredQuery.toLocaleLowerCase("fr").trim();

    return records.filter((item) => {
      const matchesSearch =
        !term ||
        [
          item.noms,
          item.prenoms,
          item.cin,
          item.telephone,
          item.fonction,
          item.identifiant,
          item.description,
        ].some((value) =>
          String(value ?? "")
            .toLocaleLowerCase("fr")
            .includes(term),
        );

      const isActive = item.status === null;

      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "active" && isActive) ||
        (statusFilter === "inactive" && !isActive);

      return matchesSearch && matchesStatus;
    });
  }, [records, deferredQuery, statusFilter]);

  // --------------------------------------------------
  // STATISTICS
  // --------------------------------------------------

  const statistics = useMemo(() => {
    const active = records.filter((item) => item.status === null).length;

    const inactive = records.length - active;

    return {
      total: records.length,
      active,
      inactive,
    };
  }, [records]);

  // --------------------------------------------------
  // PAGINATION
  // --------------------------------------------------

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));

  const paginatedUsers = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;

    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, currentPage]);

  const startIndex = filtered.length ? (currentPage - 1) * PAGE_SIZE + 1 : 0;

  const endIndex = Math.min(currentPage * PAGE_SIZE, filtered.length);

  useEffect(() => {
    (() => setCurrentPage(1))();
  }, [deferredQuery, statusFilter]);

  useEffect(() => {
    if (currentPage > totalPages) {
      (() => setCurrentPage(totalPages))();
    }
  }, [currentPage, totalPages]);

  // --------------------------------------------------
  // REFRESH
  // --------------------------------------------------

  const handleRefresh = useCallback(() => {
    if (loading || refreshing) return;

    setRefreshing(true);
    setRevision((previous) => previous + 1);
  }, [loading, refreshing]);

  // --------------------------------------------------
  // EXPORT
  // --------------------------------------------------

  const handleExport = async () => {
    if (!records.length) {
      await notify("info", "Exportation", "Aucun utilisateur à exporter.");

      return;
    }

    try {
      await exportExcel<ManagedUser>(
        filtered,
        "Liste_Utilisateurs",
        "utilisateurs",
      );
    } catch {
      await notify(
        "error",
        "Exportation impossible",
        "Une erreur est survenue pendant la génération du fichier.",
      );
    }
  };

  // --------------------------------------------------
  // SHOW PHOTO
  // --------------------------------------------------

  const show = useCallback((photoUrl: string) => {
    if (!photoUrl) return;

    setPreview(photoUrl);
    setVisibility(true);
  }, []);

  // --------------------------------------------------
  // PHOTO UPLOAD
  // --------------------------------------------------

  const uploadPhoto = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];

    event.target.value = "";

    if (!file) return;

    try {
      const resized = await ResizeImg(file);

      if (!resized) {
        throw new Error("Impossible de traiter cette image.");
      }

      const photoPreview = await PhotoUrl(resized);

      setPhoto(resized);
      setPreview(photoPreview);
    } catch (cause) {
      await notify(
        "error",
        "Photo",
        cause instanceof Error
          ? cause.message
          : "Impossible de charger cette photo.",
      );
    }
  };

  // --------------------------------------------------
  // EDIT USER
  // --------------------------------------------------

  const modifier = (item: ManagedUser) => {
    if (
      !canUpdate ||
      (user?.type_session === "sous_users" && item.id === user.users_id)
    )
      return;
    const values: usersField = {
      password: "",
      confirmPassword: "",
      noms: item.noms.trim(),
      prenoms: item.prenoms.trim(),
      cin: item.cin.trim(),
      telephone: item.telephone.trim(),
      fonction: item.fonctionId,
      description: item.description.trim(),
    };

    setEditing(item);
    setDraft(values);
    setInitialData(values);

    setSousUsersId(item.identifiant);

    setPreview(item.photo ? PhotoLink("sous_users", item.photo) : null);
    setPhoto(null);

    setError("");
    setPasswordErrors({});
  };

  const deleteSousUser = async (item: ManagedUser) => {
    if (
      !canDelete ||
      busy ||
      (user?.type_session === "sous_users" && item.id === user.users_id)
    )
      return;
    const confirm = await Swal.fire({
      icon: "question",
      title: "Suppression",
      text: "Vous-voulez supprimer cette utilisateur ?",
      showCancelButton: true,
      cancelButtonText: "annuler",
      confirmButtonText: "supprimer",
      confirmButtonColor: "red",
      allowOutsideClick: false,
    });

    if (!confirm.isConfirmed) return;

    try {
      if (!item.id || !item.identifiant) {
        await notify(
          "error",
          "Suppression",
          "Impossible de faire la suppression",
        );
        return;
      }
      await deleteUsers({
        id: item.id,
        userId: userId ?? 0,
        affiliateId: hospitalId,
      });

      setRefreshing(true);
      setRevision((previous) => previous + 1);
    } catch (error) {
      if (error instanceof Error) {
        await notify("error", "Suppression", error.message);

        return;
      }
    }
  };

  // --------------------------------------------------
  // CANCEL EDIT
  // --------------------------------------------------

  const cancel = () => {
    if (busy) return;

    setPreview(null);
    setPhoto(null);

    setEditing(null);
    setDraft(undefined);
    setInitialData(undefined);

    setSousUsersId("");

    setError("");
    setPasswordErrors({});
  };

  // --------------------------------------------------
  // SAVE USER
  // --------------------------------------------------

  const save = async (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (
      !canUpdate ||
      !editing ||
      !draft ||
      busy ||
      (user?.type_session === "sous_users" && editing.id === user.users_id)
    )
      return;

    setError("");

    const invalid = validUserFields(draft);

    if (invalid) {
      setError(invalid);

      await notify("error", "Vérification du formulaire", invalid);

      return;
    }

    if (
      draft.password &&
      (Array.from(draft.password).length < 5 ||
        Array.from(draft.password).length > 128 ||
        !draft.password.trim() ||
        /\p{Cc}/u.test(draft.password))
    ) {
      setError("Mot de passe invalide (5 à 128 caractères).");
      return;
    }
    if (draft.password !== draft.confirmPassword) {
      const message = "Les mots de passe ne correspondent pas.";

      setError(message);

      await notify("error", "Mot de passe", message);

      return;
    }

    if (
      user?.type_session === "sous_users" &&
      ("fonction" in changedFields || "password" in changedFields)
    ) {
      setError(
        "Seul un compte principal peut modifier la fonction ou réinitialiser un mot de passe.",
      );
      return;
    }
    if (!hasChanges && !photo) {
      await notify(
        "info",
        "Aucune modification",
        "Aucune donnée n'a été modifiée.",
      );

      return;
    }

    setBusy(true);
    setSaving(true);

    try {
      const form = SetFormData(changedFields);

      await updateUser({
        userId: userId ?? 0,
        hospitalId,
        fields: form,
        photo,
        sousUsersId: sousUserId,
      });

      setEditing(null);
      setDraft(undefined);
      setInitialData(undefined);

      setPhoto(null);
      setPreview(null);

      setError("");

      setRefreshing(true);
      setRevision((previous) => previous + 1);

      await notify(
        "success",
        "Compte modifié",
        "Les informations de l'utilisateur ont été mises à jour.",
      );
    } catch (cause: unknown) {
      await notify(
        "error",
        "Modification impossible",
        cause instanceof Error
          ? cause.message
          : "La modification n'a pas pu être enregistrée.",
      );
    } finally {
      setBusy(false);
      setSaving(false);
    }
  };

  // --------------------------------------------------
  // TOGGLE USER STATUS
  // --------------------------------------------------

  const toggle = async (item: ManagedUser) => {
    if (
      !canStatus ||
      busy ||
      (user?.type_session === "sous_users" && item.id === user.users_id)
    ) {
      return;
    }

    const isActive = item.status === null;

    const confirmation = await Swal.fire({
      icon: "question",
      title: isActive ? "Désactiver ce compte ?" : "Activer ce compte ?",
      text: `${item.noms} ${item.prenoms}`,
      showCancelButton: true,
      confirmButtonText: isActive ? "Désactiver" : "Activer",
      cancelButtonText: "Annuler",
      confirmButtonColor: isActive ? "#dc2626" : "#059669",
      reverseButtons: true,
    });

    if (!confirmation.isConfirmed) return;

    setBusy(true);

    try {
      await updateUserStatus({
        id: item.id,
        status: item.status,
        userId: userId ?? 0,
        identifiant: item.identifiant,
        type: application_type,
        affiliateId: hospitalId,
      });

      setRefreshing(true);
      setRevision((previous) => previous + 1);

      await notify(
        "success",
        "Statut modifié",
        `Le compte a été ${isActive ? "désactivé" : "activé"} avec succès.`,
      );
    } catch (cause: unknown) {
      await notify(
        "error",
        "Modification refusée",
        cause instanceof Error
          ? cause.message
          : "Impossible de modifier le statut.",
      );
    } finally {
      setBusy(false);
    }
  };

  // --------------------------------------------------
  // SHORTCUT
  // --------------------------------------------------

  useEffect(() => {
    const handleKeyboard = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        searchRef.current?.focus();
      }
    };

    window.addEventListener("keydown", handleKeyboard);

    return () => {
      window.removeEventListener("keydown", handleKeyboard);
    };
  }, []);

  // --------------------------------------------------
  // RESET FILTERS
  // --------------------------------------------------

  const resetFilters = () => {
    setQuery("");
    setStatusFilter("all");
    setCurrentPage(1);
    searchRef.current?.focus();
  };

  const hasFilters = query.trim() !== "" || statusFilter !== "all";

  // --------------------------------------------------
  // ANIMATIONS
  // --------------------------------------------------

  const fadeUp = reduced
    ? {}
    : {
        initial: { opacity: 0, y: 10 },
        animate: { opacity: 1, y: 0 },
        transition: { duration: 0.25 },
      };

  // --------------------------------------------------
  // RENDER
  // --------------------------------------------------

  if (!canManage) {
    return (
      <main className="admin-page">
        <div className="admin-notice" role="alert">
          Vous n'avez pas la permission d'accéder à cet espace.
        </div>
      </main>
    );
  }

  return (
    <main className="admin-page space-y-6">
      {/* -------------------------------------------- */}
      {/* PROFILE PHOTO MODAL */}
      {/* -------------------------------------------- */}

      <MyProfile
        type="sous_users"
        photo={preview ?? ""}
        setting={setVisibility}
        visible={visibility}
      />

      {/* -------------------------------------------- */}
      {/* HEADER */}
      {/* -------------------------------------------- */}

      <motion.header
        {...fadeUp}
        className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center"
      >
        <div>
          <div className="mb-2 flex items-center gap-2">
            <span className="flex size-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <FiUsers size={21} />
            </span>

            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Administration
            </span>
          </div>

          <p className="mt-1 text-sm text-slate-500">
            Gérez les comptes, les fonctions et les accès de votre espace.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExport}
            disabled={!records.length}
            className="inline-flex cursor-pointer items-center gap-2 rounded-xl border 
            border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-600 shadow-sm 
            transition hover:bg-slate-50 disabled:opacity-40"
          >
            <FiDownload size={17} />
            Exporter
          </button>

          {canCreate && (
            <Link
              className="inline-flex items-center rounded-xl bg-green-500 px-4 py-3 text-sm font-semibold 
              text-white shadow-sm transition hover:bg-slate-700"
              to="/ajouter-utilisateurs"
            >
              <span className="text-white flex gap-2 items-center-safe">
                <FiUserPlus size={18} />
                Nouvel utilisateur
              </span>
            </Link>
          )}
        </div>
      </motion.header>

      {/* -------------------------------------------- */}
      {/* STATISTICS */}
      {/* -------------------------------------------- */}

      <motion.section
        {...fadeUp}
        className="grid grid-cols-1 gap-4 sm:grid-cols-3"
      >
        {/* TOTAL */}
        <article className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">
              Total utilisateurs
            </span>

            <span className="flex size-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <FiUsers size={20} />
            </span>
          </div>

          <strong className="mt-3 block text-2xl font-bold text-slate-900">
            {loading ? "—" : statistics.total}
          </strong>

          <p className="mt-1 text-xs text-slate-400">Comptes enregistrés</p>
        </article>

        {/* ACTIVE */}
        <article className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">
              Comptes actifs
            </span>

            <span className="flex size-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <FiUserCheck size={20} />
            </span>
          </div>

          <strong className="mt-3 block text-2xl font-bold text-emerald-600">
            {loading ? "—" : statistics.active}
          </strong>

          <p className="mt-1 text-xs text-slate-400">Utilisateurs autorisés</p>
        </article>

        {/* INACTIVE */}
        <article className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-500">
              Comptes désactivés
            </span>

            <span className="flex size-10 items-center justify-center rounded-xl bg-red-50 text-red-600">
              <FiUserX size={20} />
            </span>
          </div>

          <strong className="mt-3 block text-2xl font-bold text-red-600">
            {loading ? "—" : statistics.inactive}
          </strong>

          <p className="mt-1 text-xs text-slate-400">Accès suspendus</p>
        </article>
      </motion.section>

      {/* -------------------------------------------- */}
      {/* MAIN PANEL */}
      {/* -------------------------------------------- */}

      <motion.section
        {...fadeUp}
        className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm"
      >
        {/* ------------------------------------------ */}
        {/* TOOLBAR */}
        {/* ------------------------------------------ */}

        <div className="flex flex-col gap-4 border-b border-slate-100 p-4 sm:p-5">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            {/* SEARCH */}
            <label
              className="flex min-h-12 flex-1 items-center gap-3 rounded-xl border border-slate-200 
            bg-slate-50 px-4 transition focus-within:border-slate-400 focus-within:bg-white lg:max-w-xl"
            >
              <FiSearch size={19} className="shrink-0 text-slate-400" />

              <input
                ref={searchRef}
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Nom, prénom, CIN, téléphone, identifiant…"
                aria-label="Rechercher un utilisateur"
                autoComplete="off"
                className="w-full min-w-0 bg-transparent text-sm text-slate-700 outline-none placeholder:text-slate-400"
              />

              {query ? (
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    searchRef.current?.focus();
                  }}
                  className="text-slate-400 transition hover:text-slate-800"
                  aria-label="Effacer la recherche"
                >
                  <FiX size={18} />
                </button>
              ) : (
                <kbd
                  className="hidden whitespace-nowrap rounded-md border border-slate-200 
                bg-white px-2 py-1 text-[10px] text-slate-400 sm:block"
                >
                  Ctrl K
                </kbd>
              )}
            </label>

            {/* ACTIONS */}
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={statusFilter}
                onChange={(event) =>
                  setStatusFilter(event.target.value as UserStatusFilter)
                }
                aria-label="Filtrer les utilisateurs par statut"
                className="min-h-11 flex-1 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-600 outline-none transition focus:border-slate-400 sm:flex-none"
              >
                <option value="all">Tous les statuts</option>
                <option value="active">Actifs</option>
                <option value="inactive">Désactivés</option>
              </select>

              <button
                type="button"
                onClick={handleRefresh}
                disabled={loading || refreshing}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border 
                border-slate-200 bg-white px-4 text-sm font-semibold text-slate-600 transition 
                hover:bg-slate-50 disabled:opacity-50"
                title="Actualiser la liste"
              >
                <FiRefreshCw
                  className={refreshing ? "animate-spin" : ""}
                  size={17}
                />

                <span className="hidden sm:inline">Actualiser</span>
              </button>
            </div>
          </div>

          {/* COUNTER */}
          {!loading && !error && (
            <div
              className="flex flex-wrap items-center justify-between gap-2"
              aria-live="polite"
            >
              <p className="text-xs text-slate-500">
                <strong className="text-slate-800">{filtered.length}</strong>{" "}
                résultat{filtered.length > 1 ? "s" : ""} sur{" "}
                <strong className="text-slate-800">{records.length}</strong>{" "}
                utilisateur{records.length > 1 ? "s" : ""}
              </p>

              {hasFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="text-xs font-semibold text-slate-500 transition hover:text-slate-900"
                >
                  Effacer les filtres
                </button>
              )}
            </div>
          )}
        </div>

        {/* ------------------------------------------ */}
        {/* ERROR */}
        {/* ------------------------------------------ */}

        {error && !loading && (
          <div
            className="m-4 flex flex-col items-start gap-3 rounded-xl border border-red-100 bg-red-50 
            p-5 sm:flex-row sm:items-center"
            role="alert"
          >
            <FiAlertCircle size={23} className="shrink-0 text-red-500" />

            <div className="flex-1">
              <p className="text-sm font-semibold text-red-700">
                Impossible de charger les utilisateurs
              </p>

              <p className="mt-1 text-xs text-red-600">{error}</p>
            </div>

            <button
              type="button"
              onClick={handleRefresh}
              className="rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-red-700"
            >
              Réessayer
            </button>
          </div>
        )}

        {/* ------------------------------------------ */}
        {/* LOADING */}
        {/* ------------------------------------------ */}

        {loading ? (
          <div className="p-8">
            <p className="mb-4 text-center text-sm text-slate-500">
              Récupération des utilisateurs…
            </p>

            <div className="mx-auto h-1.5 max-w-xs overflow-hidden rounded-full bg-slate-100">
              <motion.div
                className="h-full rounded-full bg-emerald-500"
                initial={{ width: "0%" }}
                animate={{ width: "85%" }}
                transition={{
                  duration: 1.2,
                  repeat: Infinity,
                  repeatType: "reverse",
                }}
              />
            </div>
          </div>
        ) : !error && filtered.length > 0 ? (
          /* ---------------------------------------- */
          /* TABLE */
          /* ---------------------------------------- */

          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-237.5 border-collapse text-left">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/80">
                    <th className="px-5 py-4 text-xs font-semibold uppercase tracking-wide text-slate-400">
                      Utilisateur
                    </th>

                    <th className="px-4 py-4 text-xs font-semibold uppercase tracking-wide text-slate-400">
                      CIN
                    </th>

                    <th className="px-4 py-4 text-xs font-semibold uppercase tracking-wide text-slate-400">
                      Fonction
                    </th>

                    <th className="px-4 py-4 text-xs font-semibold uppercase tracking-wide text-slate-400">
                      Téléphone
                    </th>

                    <th className="px-4 py-4 text-xs font-semibold uppercase tracking-wide text-slate-400">
                      Statut
                    </th>

                    <th className="px-5 py-4 text-right text-xs font-semibold uppercase tracking-wide text-slate-400">
                      Actions
                    </th>
                  </tr>
                </thead>

                <AnimatePresence mode="wait">
                  <motion.tbody
                    key={currentPage}
                    initial={reduced ? false : { opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reduced ? undefined : { opacity: 0, y: -5 }}
                    transition={{ duration: 0.2 }}
                    className="divide-y divide-slate-100"
                  >
                    {paginatedUsers.map((item, index) => {
                      const active = item.status === null;

                      const isCurrentUser =
                        user?.type_session === "sous_users" &&
                        item.id === user.users_id;

                      return (
                        <motion.tr
                          key={item.id}
                          initial={reduced ? false : { opacity: 0, x: 5 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{
                            duration: 0.2,
                            delay: reduced ? 0 : index * 0.025,
                          }}
                          className="group transition-colors hover:bg-slate-50/80"
                        >
                          {/* USER */}
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-3">
                              <button
                                type="button"
                                onClick={() =>
                                  show(PhotoLink("sous_users", item.photo))
                                }
                                className="group/avatar relative size-11 shrink-0 overflow-hidden rounded-xl bg-slate-100 cursor-pointer"
                                title="Voir la photo"
                              >
                                {item.photo ? (
                                  <img
                                    src={PhotoLink("sous_users", item.photo)}
                                    alt={`Photo de ${item.noms}`}
                                    className="size-full object-cover transition cursor-pointer duration-300 group-hover/avatar:scale-110"
                                  />
                                ) : (
                                  <span
                                    className="flex size-full items-center cursor-pointer justify-center text-sm font-bold uppercase 
                                  text-slate-500"
                                  >
                                    {item.noms?.charAt(0) ?? "?"}
                                  </span>
                                )}

                                <span
                                  className="absolute inset-0 flex items-center justify-center 
                                bg-black/40 text-white opacity-0 transition group-hover/avatar:opacity-100"
                                >
                                  <LuEye size={17} />
                                </span>
                              </button>

                              <div className="min-w-0">
                                <p className="truncate text-sm font-semibold text-slate-800">
                                  {item.noms} {item.prenoms}
                                </p>

                                <p className="mt-1 truncate text-xs text-slate-400">
                                  {item.identifiant}/MSBC-USER
                                </p>
                              </div>
                            </div>
                          </td>

                          {/* CIN */}
                          <td className="px-4 py-4">
                            <span className="text-sm text-slate-600">
                              {item.cin || "—"}
                            </span>
                          </td>

                          {/* FUNCTION */}
                          <td className="px-4 py-4">
                            <span className="inline-flex items-center gap-2 text-sm text-slate-600">
                              <FiBriefcase
                                size={15}
                                className="text-slate-400"
                              />
                              {item.fonction || "Non définie"}
                            </span>
                          </td>

                          {/* PHONE */}
                          <td className="px-4 py-4">
                            <span className="inline-flex items-center gap-2 text-sm text-slate-600">
                              <FiPhone size={14} className="text-slate-400" />
                              {item.telephone || "—"}
                            </span>
                          </td>

                          {/* STATUS */}
                          <td className="px-4 py-4">
                            <span
                              className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold ${
                                active
                                  ? "bg-emerald-50 text-emerald-700"
                                  : "bg-red-50 text-red-700"
                              }`}
                            >
                              <span
                                className={`size-1.5 rounded-full ${
                                  active ? "bg-emerald-500" : "bg-red-500"
                                }`}
                              />

                              {active ? "Actif" : "Désactivé"}
                            </span>
                          </td>

                          {/* ACTIONS */}
                          <td className="px-5 py-4">
                            <div className="flex items-center justify-end gap-2">
                              {canUpdate && (
                                <button
                                  type="button"
                                  onClick={() => modifier(item)}
                                  disabled={busy}
                                  title="Modifier l'utilisateur"
                                  className="inline-flex items-center gap-2 cursor-pointer 
                                  rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs 
                                  font-semibold text-slate-600 transition-colors hover:border-slate-300 
                                  hover:bg-slate-50 disabled:opacity-40"
                                >
                                  <FiEdit3
                                    size={15}
                                    className="transition-colors group-hover:text-emerald-700"
                                  />
                                </button>
                              )}

                              {canStatus && (
                                <button
                                  type="button"
                                  onClick={() => void toggle(item)}
                                  disabled={busy || isCurrentUser}
                                  title={
                                    isCurrentUser
                                      ? "Impossible de modifier le statut de votre propre compte."
                                      : active
                                        ? "Désactiver ce compte"
                                        : "Activer ce compte"
                                  }
                                  className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 
                                    text-xs font-semibold transition disabled:cursor-not-allowed 
                                    disabled:opacity-40 cursor-pointer ${
                                      active
                                        ? "bg-red-50 text-amber-600 transition-colors hover:bg-amber-100"
                                        : "bg-emerald-50 text-emerald-700 transition-colors hover:bg-emerald-100"
                                    }`}
                                >
                                  {active ? (
                                    <FiUserX
                                      size={15}
                                      className="transition-colors group-hover:text-amber-600"
                                    />
                                  ) : (
                                    <FiCheckCircle
                                      size={15}
                                      className="transition-colors group-hover:text-emerald-700"
                                    />
                                  )}
                                </button>
                              )}

                              {canDelete && (
                                <button
                                  type="button"
                                  onClick={() => deleteSousUser(item)}
                                  disabled={busy}
                                  title="supprimé l'utilisateur"
                                  className="inline-flex items-center gap-2 rounded-lg border 
                                  border-slate-200 bg-white px-3 py-2 text-xs font-semibold 
                                  text-red-600 transition-colors hover:border-red-300 hover:bg-red-50 disabled:opacity-40 
                                  cursor-pointer"
                                >
                                  <BiTrash
                                    size={15}
                                    className="transition-colors group-hover:text-red-600"
                                  />
                                </button>
                              )}
                            </div>
                          </td>
                        </motion.tr>
                      );
                    })}
                  </motion.tbody>
                </AnimatePresence>
              </table>
            </div>

            {/* -------------------------------------- */}
            {/* PAGINATION */}
            {/* -------------------------------------- */}

            <div className="flex flex-col gap-3 border-t border-slate-100 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
              <p className="text-xs text-slate-500">
                Affichage de{" "}
                <strong className="text-slate-800">
                  {startIndex}–{endIndex}
                </strong>{" "}
                sur{" "}
                <strong className="text-slate-800">{filtered.length}</strong>{" "}
                utilisateurs
              </p>

              <div className="flex items-center justify-between gap-2 sm:justify-end">
                <button
                  type="button"
                  disabled={currentPage <= 1}
                  onClick={() =>
                    setCurrentPage((previous) => Math.max(1, previous - 1))
                  }
                  className="flex size-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-30"
                  aria-label="Page précédente"
                >
                  <LuChevronLeft size={18} />
                </button>

                <span className="min-w-24 text-center text-xs font-semibold text-slate-600">
                  Page {currentPage} / {totalPages}
                </span>

                <button
                  type="button"
                  disabled={currentPage >= totalPages}
                  onClick={() =>
                    setCurrentPage((previous) =>
                      Math.min(totalPages, previous + 1),
                    )
                  }
                  className="flex size-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-30"
                  aria-label="Page suivante"
                >
                  <LuChevronRight size={18} />
                </button>
              </div>
            </div>
          </>
        ) : !error ? (
          /* ---------------------------------------- */
          /* EMPTY STATE */
          /* ---------------------------------------- */

          <motion.div
            {...fadeUp}
            className="flex flex-col items-center justify-center px-5 py-16 text-center"
          >
            <span className="flex size-20 items-center justify-center rounded-3xl bg-slate-50 text-slate-400">
              <FiUsers size={35} />
            </span>

            <h3 className="mt-5 text-lg font-bold text-slate-800">
              {records.length
                ? "Aucun résultat"
                : "Aucun utilisateur enregistré"}
            </h3>

            <p className="mt-2 max-w-md text-sm leading-6 text-slate-500">
              {records.length
                ? "Aucun utilisateur ne correspond à votre recherche ou aux filtres sélectionnés."
                : "Les nouveaux utilisateurs apparaîtront ici après leur création."}
            </p>

            {records.length ? (
              <button
                type="button"
                onClick={resetFilters}
                className="mt-5 inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
              >
                <FiX size={16} />
                Effacer les filtres
              </button>
            ) : canCreate ? (
              <Link
                to="/ajouter-utilisateurs"
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-700"
              >
                <FiUserPlus size={17} />
                Ajouter un utilisateur
              </Link>
            ) : null}
          </motion.div>
        ) : null}
      </motion.section>

      {/* -------------------------------------------- */}
      {/* EDIT MODAL */}
      {/* -------------------------------------------- */}

      <AnimatePresence>
        {editing && draft && (
          <motion.section
            key="edit-user-modal"
            variants={overlayVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3 backdrop-blur-sm sm:p-5"
            aria-label="Modifier l'utilisateur"
            aria-modal="true"
            role="dialog"
          >
            <motion.div
              variants={modalVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="flex max-h-[95vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
            >
              {/* MODAL HEADER */}
              <div className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-7">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
                    <FiEdit3 size={19} />
                  </span>

                  <div className="min-w-0">
                    <h2 className="truncate text-base font-bold text-slate-800">
                      Modifier le compte
                    </h2>

                    <p className="truncate text-xs text-slate-400">
                      {editing.identifiant}/MSBC-USER
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={cancel}
                  disabled={busy}
                  className="flex size-9 shrink-0 items-center justify-center rounded-xl text-slate-400 transition hover:bg-slate-100 hover:text-slate-800 disabled:opacity-40"
                  aria-label="Fermer"
                >
                  <FiX size={20} />
                </button>
              </div>

              {/* MODAL CONTENT */}
              <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-7">
                {/* PHOTO */}
                <div className="mb-6 flex flex-col gap-4 rounded-2xl border border-slate-100 bg-slate-50 p-4 sm:flex-row sm:items-center">
                  <button
                    type="button"
                    onClick={() => {
                      if (preview) {
                        show(
                          preview.startsWith("data:") ||
                            preview.startsWith("blob:")
                            ? preview
                            : PhotoLink("sous_users", preview),
                        );
                      }
                    }}
                    className="group relative size-20 shrink-0 overflow-hidden rounded-2xl bg-slate-200"
                    title="Voir la photo"
                  >
                    {preview ? (
                      <img
                        src={
                          preview.startsWith("data:") ||
                          preview.startsWith("blob:")
                            ? preview
                            : PhotoLink("sous_users", preview)
                        }
                        alt="Photo de profil"
                        className="size-full object-cover"
                      />
                    ) : (
                      <span className="flex size-full items-center justify-center text-slate-400">
                        <LuImage size={28} />
                      </span>
                    )}

                    <span className="absolute inset-0 flex items-center justify-center bg-black/40 text-white opacity-0 transition group-hover:opacity-100">
                      <LuEye size={20} />
                    </span>
                  </button>

                  <div>
                    <p className="text-sm font-semibold text-slate-700">
                      Photo de profil
                    </p>

                    <p className="mt-1 text-xs text-slate-400">
                      Sélectionnez une nouvelle photo pour cet utilisateur.
                    </p>

                    <label className="mt-3 inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-100">
                      <LuImage size={16} />
                      Changer la photo
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={uploadPhoto}
                      />
                    </label>
                  </div>
                </div>

                <FormulaireUsers
                  passwordRequired={false}
                  fields={draft}
                  submit={save}
                  set={set}
                  fontionUser={fonctionUsers}
                  errorsPasswords={errorsPasswords}
                  error={error}
                  cancel={cancel}
                  saving={saving}
                  uploadPhoto={uploadPhoto}
                  preview={
                    preview
                      ? preview.startsWith("data:") ||
                        preview.startsWith("blob:")
                        ? preview
                        : PhotoLink("sous_users", preview)
                      : ""
                  }
                  buttonText={
                    saving
                      ? "Modification en cours..."
                      : "Enregistrer les modifications"
                  }
                />
              </div>
            </motion.div>
          </motion.section>
        )}
      </AnimatePresence>
    </main>
  );
}
