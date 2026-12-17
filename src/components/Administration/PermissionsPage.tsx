import {
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactElement,
} from "react";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

import {
  FiRefreshCw,
  FiShield,
  FiSave,
  FiSearch,
  FiX,
  FiCheckCircle,
  FiUsers,
  FiLock,
  FiPlus,
  FiAlertCircle,
  FiEdit2,
  FiTrash2,
} from "react-icons/fi";

import { LuKeyRound } from "react-icons/lu";

import Swal from "sweetalert2";

import { useAuth } from "../../Auth/UseAuth";
import { useAdminAccess } from "../../Auth/access";
import {
  PERMISSIONS,
  rolePresets,
  canAssign,
  assignablePermission,
} from "../../Auth/policy";

import {
  assignPermissions,
  createPermission,
  updatePermission,
  deletePermission,
  listPermissionDefinitions,
  listPermissionFunctions,
} from "../../service/admin/adminApi";

import {
  type PermissionFunction,
  type PermissionDefinition,
  type PermissionDraft,
} from "../../service/admin/contracts";

import "../../assets/css/admin.css";

// --------------------------------------------------
// TYPES
// --------------------------------------------------

type PermissionFilter = "all" | "granted" | "missing";

const EMPTY_DRAFT: PermissionDraft = {
  code: "",
  label: "",
  description: "",
  module: "",
};

// --------------------------------------------------
// HELPERS
// --------------------------------------------------

function getPermissionGroup(code: string): string {
  const knownGroup = PERMISSIONS.find((p) => p.code === code)?.group;
  if (knownGroup) return knownGroup;
  const parts = code.split(".");

  return parts.length > 1
    ? parts[0].charAt(0).toUpperCase() + parts[0].slice(1)
    : "Général";
}

// --------------------------------------------------
// COMPONENT
// --------------------------------------------------

export default function PermissionsPage(): ReactElement {
  const { user } = useAuth();
  return (
    <PermissionsContent
      key={`${user?.type_session}:${user?.hospitalId}:${user?.users_id}`}
    />
  );
}

function PermissionsContent(): ReactElement {
  const { user } = useAuth();

  const { can, codes: ownCodes } = useAdminAccess();

  const reduced = useReducedMotion();

  const canManage =
    !!user && can("permissions.manage") && user.type_session !== "sous_users";

  // --------------------------------------------------
  // STATES
  // --------------------------------------------------

  const [definitions, setDefinitions] = useState<PermissionDefinition[]>([]);
  const [functions, setFunctions] = useState<PermissionFunction[]>([]);

  const [selected, setSelected] = useState<number | null>(null);

  const [granted, setGranted] = useState<string[]>([]);
  const [initialGranted, setInitialGranted] = useState<string[]>([]);

  const [draft, setDraft] = useState<PermissionDraft>(EMPTY_DRAFT);

  const [revision, setRevision] = useState(0);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState(false);

  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);

  const [permissionFilter, setPermissionFilter] =
    useState<PermissionFilter>("all");

  const [showCreate, setShowCreate] = useState(false);
  const [editing, setEditing] = useState<number | null>(null);
  const [showCatalogue, setShowCatalogue] = useState(false);
  const mutationLock = useRef(false);
  const selectedRef = useRef<number | null>(null);
  const [loadedHospital, setLoadedHospital] = useState<number | null>(null);
  const lastHospital = useRef<number | null>(null);

  function beginMutation() {
    if (mutationLock.current) return false;
    mutationLock.current = true;
    setBusy(true);
    return true;
  }

  function endMutation() {
    mutationLock.current = false;
    setBusy(false);
  }

  function closeForm() {
    setShowCreate(false);
    setEditing(null);
    setDraft(EMPTY_DRAFT);
  }

  function reloadCatalogue() {
    setRefreshing(true);
    setRevision((previous) => previous + 1);
  }

  // --------------------------------------------------
  // SESSION
  // --------------------------------------------------

  const hospitalId = user?.hospitalId ?? 0;

  // --------------------------------------------------
  // FETCH DATA
  // --------------------------------------------------

  useEffect(() => {
    const controller = new AbortController();

    const load = async () => {
      setLoading(true);
      setError("");
      setShowCreate(false);
      setEditing(null);
      setDraft(EMPTY_DRAFT);
      if (lastHospital.current !== hospitalId) {
        selectedRef.current = null;
        setDefinitions([]);
        setFunctions([]);
      }

      try {
        const [catalogue, accounts] = await Promise.all([
          listPermissionDefinitions(hospitalId, controller.signal),
          listPermissionFunctions(hospitalId, controller.signal),
        ]);

        if (controller.signal.aborted) return;

        setDefinitions(catalogue ?? []);
        setFunctions(accounts ?? []);
        lastHospital.current = hospitalId;
        setLoadedHospital(hospitalId);
        const selectedFunction = accounts.find(
          (item) => item.id === selectedRef.current,
        );
        selectedRef.current = selectedFunction?.id ?? null;
        setSelected(selectedRef.current);
        setGranted([...(selectedFunction?.permissions ?? [])]);
        setInitialGranted([...(selectedFunction?.permissions ?? [])]);

        setError("");
      } catch (cause: unknown) {
        if (controller.signal.aborted) return;

        setError(
          cause instanceof Error
            ? cause.message
            : "Impossible de récupérer les permissions.",
        );

        setDefinitions([]);
        setFunctions([]);
        selectedRef.current = null;
        setSelected(null);
        setGranted([]);
        setInitialGranted([]);
        lastHospital.current = null;
        setLoadedHospital(null);
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    };

    void load();

    return () => controller.abort();
  }, [revision, hospitalId]);

  // --------------------------------------------------
  // CURRENT FUNCTION
  // --------------------------------------------------

  const current = useMemo(
    () => functions.find((item) => item.id === selected) ?? null,
    [functions, selected],
  );

  // --------------------------------------------------
  // SELECT FUNCTION
  // --------------------------------------------------

  const editable =
    canManage &&
    !showCreate &&
    !loading &&
    !refreshing &&
    loadedHospital === hospitalId &&
    Array.isArray(current?.permissions) &&
    current.permissions.every((code) => typeof code === "string");

  const choose = useCallback(
    (id: number) => {
      const record = functions.find((item) => item.id === id);
      const existing = record?.permissions;
      const valid =
        Array.isArray(existing) &&
        existing.every((code) => typeof code === "string");
      if (busy) return;
      selectedRef.current = record?.id ?? null;
      setSelected(selectedRef.current);
      setGranted(valid ? [...new Set(existing)] : []);
      setInitialGranted(valid ? [...new Set(existing)] : []);
      setError(
        record && !valid
          ? "Le serveur n’a pas transmis les permissions de cette fonction."
          : "",
      );
      setQuery("");
      setPermissionFilter("all");
    },
    [functions, busy],
  );

  // --------------------------------------------------
  // PERMISSION GROUPS
  // --------------------------------------------------

  const groupedPermissions = useMemo(() => {
    const groups = new Map<string, PermissionDefinition[]>();

    for (const permission of definitions) {
      const group = getPermissionGroup(permission.code);

      if (!groups.has(group)) {
        groups.set(group, []);
      }

      groups.get(group)!.push(permission);
    }

    return Array.from(groups.entries());
  }, [definitions]);

  // --------------------------------------------------
  // FILTER PERMISSIONS
  // --------------------------------------------------

  const filteredGroups = useMemo(() => {
    const term = deferredQuery.toLocaleLowerCase("fr").trim();

    return groupedPermissions
      .map(([group, permissions]) => {
        const filtered = permissions.filter((permission) => {
          const matchesSearch =
            !term ||
            [
              permission.code,
              permission.label,
              permission.description,
              group,
            ].some((value) =>
              String(value ?? "")
                .toLocaleLowerCase("fr")
                .includes(term),
            );

          const isGranted = granted.includes(permission.code);

          const matchesFilter =
            permissionFilter === "all" ||
            (permissionFilter === "granted" && isGranted) ||
            (permissionFilter === "missing" && !isGranted);

          return matchesSearch && matchesFilter;
        });

        return [group, filtered] as const;
      })
      .filter(([, permissions]) => permissions.length > 0);
  }, [groupedPermissions, deferredQuery, permissionFilter, granted]);

  // --------------------------------------------------
  // STATISTICS
  // --------------------------------------------------

  const statistics = useMemo(() => {
    const total = definitions.length;
    const assigned = granted.length;

    return {
      total,
      assigned,
      missing: Math.max(0, total - assigned),
      groups: groupedPermissions.length,
    };
  }, [definitions, granted, groupedPermissions]);

  // --------------------------------------------------
  // CHANGES
  // --------------------------------------------------

  const hasChanges = useMemo(() => {
    if (granted.length !== initialGranted.length) return true;

    return granted.some((code) => !initialGranted.includes(code));
  }, [granted, initialGranted]);

  // --------------------------------------------------
  // TOGGLE PERMISSION
  // --------------------------------------------------

  const toggle = (code: string) => {
    if (
      !editable ||
      busy ||
      (!granted.includes(code) && !assignablePermission(code, ownCodes))
    )
      return;
    setGranted((previous) =>
      previous.includes(code)
        ? previous.filter((item) => item !== code)
        : [...previous, code],
    );
  };

  // --------------------------------------------------
  // GROUP TOGGLE
  // --------------------------------------------------

  const toggleGroup = (permissions: PermissionDefinition[]) => {
    if (!editable || busy) return;
    const codes = permissions
      .map((permission) => permission.code)
      .filter(
        (code) =>
          assignablePermission(code, ownCodes) || granted.includes(code),
      );

    const allSelected = codes.every((code) => granted.includes(code));

    setGranted((previous) =>
      allSelected
        ? previous.filter((code) => !codes.includes(code))
        : Array.from(new Set([...previous, ...codes])),
    );
  };

  // --------------------------------------------------
  // SAVE
  // --------------------------------------------------

  const save = async () => {
    if (selected === null || busy || !editable || !current || !hasChanges) {
      return;
    }

    const validCodes = new Set(definitions.map((item) => item.code));

    if (!user || !canAssign(user, ownCodes, selected, granted)) {
      setError(
        "Attribution refusée : droit inconnu, non délégable ou non détenu.",
      );
      return;
    }
    if (granted.some((code) => !validCodes.has(code))) {
      setError("Une permission sélectionnée n'existe plus dans le catalogue.");
      return;
    }

    if (!beginMutation()) return;
    setError("");

    try {
      await assignPermissions(hospitalId, selected, granted);

      // Ne pas inventer de droits locaux : relire les associations confirmées par le serveur.
      reloadCatalogue();

      await Swal.fire({
        icon: "success",
        title: "Permissions enregistrées",
        text: "Les modifications ont été confirmées.",
        confirmButtonColor: "#147d68",
      });
    } catch (cause: unknown) {
      setError(
        cause instanceof Error ? cause.message : "Attribution non confirmée.",
      );
    } finally {
      endMutation();
    }
  };

  // --------------------------------------------------
  // CREATE PERMISSION
  // --------------------------------------------------

  const create = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (
      !canManage ||
      busy ||
      loading ||
      refreshing ||
      !hospitalId ||
      loadedHospital !== hospitalId
    )
      return;

    const code = draft.code.trim();
    const label = draft.label.trim();
    if (!label || label.length > 150 || draft.description.trim().length > 255) {
      setError("Le libellé ou la description est invalide.");
      return;
    }
    if (editing === null) {
      if (
        !PERMISSIONS.some((p) => p.code === code && ownCodes.includes(p.code))
      ) {
        setError("Sélectionnez un code reconnu par MSBC.");
        return;
      }
      if (definitions.some((p) => p.code === code)) {
        setError("Cette permission existe déjà.");
        return;
      }
    } else if (!definitions.some((p) => p.id === editing)) {
      setError("Cette permission n'existe plus dans le catalogue.");
      return;
    }

    if (!beginMutation()) return;
    setError("");
    try {
      if (editing === null) {
        await createPermission(hospitalId, {
          code,
          label,
          description: draft.description,
          module: code.split(".")[0],
        });
      } else {
        await updatePermission(editing, {
          label,
          description: draft.description,
        });
      }
      closeForm();
      reloadCatalogue();
      await Swal.fire({
        icon: "success",
        title: editing === null ? "Permission créée" : "Modification confirmée",
        confirmButtonColor: "#147d68",
      });
    } catch (cause: unknown) {
      setError(
        cause instanceof Error ? cause.message : "Opération non confirmée.",
      );
    } finally {
      endMutation();
    }
  };

  function editDefinition(permission: PermissionDefinition) {
    if (
      !canManage ||
      busy ||
      loading ||
      refreshing ||
      hasChanges ||
      loadedHospital !== hospitalId
    )
      return;
    setEditing(permission.id);
    setDraft({
      code: permission.code,
      label: permission.label,
      description: permission.description,
      module: permission.module,
    });
    setShowCreate(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function removeDefinition(permission: PermissionDefinition) {
    if (
      !canManage ||
      busy ||
      loading ||
      refreshing ||
      hasChanges ||
      loadedHospital !== hospitalId ||
      !beginMutation()
    )
      return;
    setError("");
    try {
      const result = await Swal.fire({
        icon: "warning",
        title: "Supprimer cette permission ?",
        text: `${permission.label} (${permission.code}) 
        sera retirée du catalogue et de toutes les fonctions de cet établissement. 
        Les autres établissements ne sont pas concernés.`,
        showCancelButton: true,
        confirmButtonText: "Supprimer",
        cancelButtonText: "Annuler",
        confirmButtonColor: "#b91c1c",
        focusCancel: true,
      });
      if (!result.isConfirmed) return;
      await deletePermission(permission.id);
      closeForm();
      reloadCatalogue();
      await Swal.fire({
        icon: "success",
        title: "Suppression confirmée",
        confirmButtonColor: "#147d68",
      });
    } catch (cause: unknown) {
      setError(
        cause instanceof Error ? cause.message : "Suppression non confirmée.",
      );
    } finally {
      endMutation();
    }
  }

  // --------------------------------------------------
  // REFRESH
  // --------------------------------------------------

  const refresh = () => {
    if (busy || loading || refreshing) return;

    reloadCatalogue();
  };

  // --------------------------------------------------
  // RESET FILTERS
  // --------------------------------------------------

  const resetFilters = () => {
    setQuery("");
    setPermissionFilter("all");
  };

  const hasFilters = Boolean(query.trim()) || permissionFilter !== "all";

  // --------------------------------------------------
  // RENDER
  // --------------------------------------------------

  return (
    <main className="admin-page space-y-6">
      {/* HEADER */}
      <motion.header
        initial={reduced ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center"
      >
        <div>
          <div className="mb-2 flex items-center gap-2">
            <span className="flex size-10 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
              <FiShield size={21} />
            </span>

            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Administration
            </span>
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Gestion des permissions
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Gérez les permissions des fonctions de votre établissement.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canManage && (
            <button
              type="button"
              onClick={() => {
                if (showCreate) closeForm();
                else {
                  setEditing(null);
                  setDraft(EMPTY_DRAFT);
                  setShowCreate(true);
                }
              }}
              disabled={
                loading ||
                busy ||
                refreshing ||
                hasChanges ||
                !hospitalId ||
                loadedHospital !== hospitalId
              }
              className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-3 
              text-sm font-semibold text-white transition hover:bg-slate-700"
            >
              {showCreate ? <FiX /> : <FiPlus />}
              {showCreate ? "Fermer" : "Nouvelle permission"}
            </button>
          )}

          <button
            type="button"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 
            bg-white px-4 py-3 text-sm font-semibold text-slate-600 shadow-sm transition hover:bg-slate-50 
            disabled:opacity-50"
            disabled={loading || refreshing || busy || hasChanges}
            onClick={refresh}
          >
            <FiRefreshCw className={refreshing ? "animate-spin" : ""} />
            Actualiser
          </button>
        </div>
      </motion.header>

      {/* ERROR */}
      {error && (
        <div
          className="flex items-start gap-3 rounded-xl border border-red-100 bg-red-50 p-4"
          role="alert"
        >
          <FiAlertCircle size={20} className="mt-0.5 shrink-0 text-red-500" />

          <p className="flex-1 text-sm text-red-700">{error}</p>

          <button
            type="button"
            onClick={() => setError("")}
            aria-label="Fermer le message"
            className="text-red-400 hover:text-red-700"
          >
            <FiX />
          </button>
        </div>
      )}

      {/* LOADING */}
      {loading ? (
        <div className="rounded-2xl border border-slate-100 bg-white p-10 text-center">
          <FiRefreshCw className="mx-auto animate-spin text-2xl text-slate-400" />

          <p className="mt-4 text-sm text-slate-500">
            Chargement du catalogue et des fonctions…
          </p>
        </div>
      ) : (
        <>
          {/* STATISTICS */}
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Permissions disponibles"
              value={statistics.total}
              icon={<FiShield />}
              color="violet"
            />

            <StatCard
              label="Permissions attribuées"
              value={statistics.assigned}
              icon={<FiCheckCircle />}
              color="green"
            />

            <StatCard
              label="Permissions restantes"
              value={statistics.missing}
              icon={<FiLock />}
              color="amber"
            />

            <StatCard
              label="Groupes de permissions"
              value={statistics.groups}
              icon={<FiUsers />}
              color="blue"
            />
          </section>

          {/* CREATE PERMISSION */}
          <AnimatePresence>
            {showCreate && canManage && (
              <motion.section
                initial={reduced ? false : { opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm"
              >
                <div className="border-b border-slate-100 p-5">
                  <h2 className="font-bold text-slate-800">
                    {editing === null
                      ? "Créer une permission"
                      : "Modifier une permission"}
                  </h2>

                  <p className="mt-1 text-xs text-slate-500">
                    {editing === null
                      ? "Ajoutez un droit reconnu par MSBC au catalogue de votre établissement."
                      : "Seuls le libellé et la description sont modifiables."}
                  </p>
                </div>

                <form onSubmit={create} className="space-y-4 p-5">
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <label className="space-y-2 text-sm font-medium text-slate-600">
                      Code *
                      {editing !== null ? (
                        <input
                          readOnly
                          value={draft.code}
                          className="w-full rounded-xl border border-slate-200 bg-slate-100 px-4 py-3 text-sm"
                        />
                      ) : (
                        <select
                          value={draft.code}
                          required
                          disabled={busy}
                          onChange={(event) => {
                            const code = event.target.value;
                            const item = PERMISSIONS.find(
                              (p) => p.code === code,
                            );
                            setDraft((previous) => ({
                              ...previous,
                              code,
                              label: item?.label ?? "",
                              module: code.split(".")[0],
                            }));
                          }}
                          className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm cursor-pointer"
                        >
                          <option value="">Sélectionner un code…</option>
                          {PERMISSIONS.filter(
                            (p) =>
                              ownCodes.includes(p.code) &&
                              !definitions.some((d) => d.code === p.code),
                          ).map((p) => (
                            <option
                              key={p.code}
                              value={p.code}
                              className="cursor-pointer "
                            >
                              {p.label}
                            </option>
                          ))}
                        </select>
                      )}
                    </label>

                    <label className="space-y-2 text-sm font-medium text-slate-600">
                      Libellé *
                      <input
                        value={draft.label}
                        required
                        maxLength={150}
                        placeholder="Exporter les utilisateurs"
                        onChange={(event) =>
                          setDraft((previous) => ({
                            ...previous,
                            label: event.target.value,
                          }))
                        }
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-slate-400 focus:bg-white"
                      />
                    </label>

                    <label className="space-y-2 text-sm font-medium text-slate-600">
                      Établissement
                      <input
                        readOnly
                        value={user?.groupes ?? ""}
                        className="w-full rounded-xl border border-slate-200 bg-slate-100 px-4 py-3"
                      />
                    </label>
                    <label className="space-y-2 text-sm font-medium text-slate-600">
                      Module
                      <input
                        readOnly
                        value={draft.module}
                        className="w-full rounded-xl border border-slate-200 bg-slate-100 px-4 py-3"
                      />
                    </label>
                    <label className="space-y-2 text-sm font-medium text-slate-600 md:col-span-2">
                      Description
                      <textarea
                        rows={3}
                        maxLength={255}
                        value={draft.description}
                        placeholder="Description de cette autorisation…"
                        onChange={(event) =>
                          setDraft((previous) => ({
                            ...previous,
                            description: event.target.value,
                          }))
                        }
                        className="w-full resize-y rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-slate-400 focus:bg-white"
                      />
                    </label>
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={closeForm}
                      disabled={busy}
                      className="mr-2 rounded-xl border border-slate-200 px-4 py-3 text-sm"
                    >
                      Annuler
                    </button>
                    <button
                      type="submit"
                      disabled={busy || refreshing || !draft.code}
                      className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-700 disabled:opacity-50"
                    >
                      {editing === null ? <FiPlus /> : <FiSave />}
                      {busy
                        ? "Enregistrement…"
                        : editing === null
                          ? "Créer la permission"
                          : "Enregistrer la modification"}
                    </button>
                  </div>
                </form>
              </motion.section>
            )}
          </AnimatePresence>

          {/* CATALOGUE — distinct de l'attribution à une fonction */}
          <section className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">
            <button
              type="button"
              aria-expanded={showCatalogue}
              onClick={() => setShowCatalogue((v) => !v)}
              className="flex w-full items-center justify-between gap-3 p-5 text-left"
            >
              <span>
                <span className="block font-bold text-slate-800">
                  Catalogue des permissions
                </span>
                <span className="mt-1 block text-xs text-slate-500">
                  {definitions.length} droits de cet établissement · indépendant
                  des attributions
                </span>
              </span>
              <span className="text-sm font-semibold text-slate-600">
                {showCatalogue ? "Masquer" : "Afficher"}
              </span>
            </button>
            {showCatalogue && (
              <div className="divide-y divide-slate-100 border-t border-slate-100">
                {hasChanges && (
                  <p className="bg-amber-50 px-5 py-3 text-xs text-amber-800">
                    Enregistrez ou annulez les attributions en cours avant de
                    modifier le catalogue.
                  </p>
                )}
                {definitions.length === 0 && (
                  <p className="p-5 text-sm text-slate-500">
                    Aucune permission disponible. Ajoutez un code du référentiel
                    MSBC.
                  </p>
                )}
                {definitions.map((permission) => (
                  <div
                    key={permission.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-5 py-3"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-slate-800">
                        {permission.label}
                      </p>
                      {/* <p className="break-all font-mono text-xs text-slate-500">
                        {permission.code}
                      </p> */}
                      {permission.description && (
                        <p className="mt-1 text-xs text-slate-500">
                          {permission.description}
                        </p>
                      )}
                    </div>
                    {canManage && (
                      <div className="flex gap-2">
                        <button
                          type="button"
                          aria-label={`Modifier ${permission.code}`}
                          title="Modifier la permission"
                          disabled={busy || refreshing || hasChanges}
                          onClick={() => editDefinition(permission)}
                          className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                        >
                          <FiEdit2 />
                        </button>
                        <button
                          type="button"
                          aria-label={`Supprimer ${permission.code}`}
                          title="Supprimer du catalogue"
                          disabled={busy || refreshing || hasChanges}
                          onClick={() => void removeDefinition(permission)}
                          className="rounded-lg border border-red-100 p-2 text-red-600 hover:bg-red-50 disabled:opacity-40"
                        >
                          <FiTrash2 />
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* MAIN PANEL */}
          <section className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">
            {/* PANEL HEADER */}
            <div className="border-b border-slate-100 p-5">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <h2 className="font-bold text-slate-800">
                    Attribution des permissions
                  </h2>

                  <p className="mt-1 text-xs text-slate-500">
                    Tous les utilisateurs de la fonction sélectionnée héritent
                    de ses droits.
                  </p>
                </div>

                <label className="w-full lg:max-w-sm">
                  <span className="mb-2 block text-xs font-semibold text-slate-500">
                    Fonction
                  </span>

                  <select
                    value={selected ?? ""}
                    disabled={busy || refreshing || hasChanges || showCreate}
                    onChange={(event) => {
                      const value = event.target.value;

                      choose(value ? Number(value) : 0);
                    }}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm 
                    text-slate-700 outline-none transition focus:border-slate-400 focus:bg-white"
                  >
                    <option value="" disabled>
                      Sélectionner une fonction…
                    </option>

                    {functions.map((item) => (
                      <option value={item.id} key={item.id}>
                        {item.type}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </div>

            {/* SELECTED USER */}
            {current ? (
              <>
                <div className="border-b border-slate-100 p-4">
                  <label className="block text-sm font-semibold">
                    Modèle de droits selon la fonction
                  </label>
                  <select
                    className="mt-2 w-full rounded-lg border border-slate-200 p-2"
                    value=""
                    disabled={!editable || busy}
                    onChange={(event) => {
                      const preset = rolePresets[event.target.value];
                      if (!preset || !editable || busy) return;
                      const available = new Set(definitions.map((p) => p.code));
                      const chosen = preset.codes.filter(
                        (code) =>
                          available.has(code) &&
                          assignablePermission(code, ownCodes),
                      );
                      setGranted(chosen);
                      setError(
                        chosen.length !== preset.codes.length
                          ? "Certains droits du modèle ne sont pas disponibles ou délégables. Vérifiez le catalogue."
                          : "",
                      );
                    }}
                  >
                    <option value="">Choisir un modèle à adapter…</option>
                    {Object.entries(rolePresets).map(([key, preset]) => (
                      <option key={key} value={key}>
                        {preset.label}
                      </option>
                    ))}
                  </select>
                  <p className="mt-2 text-xs text-slate-500">
                    Le modèle remplace la sélection, sans enregistrement
                    automatique. Seuls les codes disponibles dans le catalogue
                    et délégables sont retenus.
                  </p>
                </div>
                <div
                  className="flex flex-col justify-between gap-4 border-b border-slate-100 
                bg-slate-50/70 p-5 sm:flex-row sm:items-center"
                >
                  <div className="flex items-center gap-3">
                    <span
                      className="flex size-12 items-center justify-center rounded-xl bg-white 
                    text-slate-500 shadow-sm"
                    >
                      <FiUsers size={22} />
                    </span>

                    <div>
                      <p className="font-bold text-slate-800">{current.type}</p>

                      <p className="mt-1 text-xs text-slate-400">
                        Fonction {current.description}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-violet-50 px-3 py-1.5 text-xs font-semibold text-violet-700">
                      {granted.length} droit(s) sélectionné(s)
                    </span>

                    {hasChanges && (
                      <span className="rounded-full bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-700">
                        Modifications non enregistrées
                      </span>
                    )}
                  </div>
                </div>

                {/* PERMISSIONS TOOLBAR */}
                <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <label className="flex min-h-11 flex-1 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 sm:max-w-md">
                    <FiSearch className="text-slate-400" />

                    <input
                      type="search"
                      value={query}
                      onChange={(event) => setQuery(event.target.value)}
                      placeholder="Rechercher une permission…"
                      className="w-full bg-transparent text-sm outline-none"
                    />

                    {query && (
                      <button
                        type="button"
                        onClick={() => setQuery("")}
                        aria-label="Effacer la recherche"
                      >
                        <FiX className="text-slate-400" />
                      </button>
                    )}
                  </label>

                  <select
                    value={permissionFilter}
                    onChange={(event) =>
                      setPermissionFilter(
                        event.target.value as PermissionFilter,
                      )
                    }
                    className="min-h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-600 outline-none"
                  >
                    <option value="all">Toutes les permissions</option>
                    <option value="granted">Sélectionnées</option>
                    <option value="missing">Non sélectionnées</option>
                  </select>
                </div>

                {/* PERMISSION LIST */}
                <div className="space-y-5 p-4 sm:p-5">
                  {filteredGroups.length > 0 ? (
                    filteredGroups.map(([group, permissions]) => {
                      const selectedCount = permissions.filter((permission) =>
                        granted.includes(permission.code),
                      ).length;

                      const selectable = permissions.filter(
                        (p) =>
                          granted.includes(p.code) ||
                          assignablePermission(p.code, ownCodes),
                      );
                      const allSelected =
                        selectable.length > 0 &&
                        selectable.every((p) => granted.includes(p.code));

                      return (
                        <div
                          key={group}
                          className="overflow-hidden rounded-2xl border border-slate-100"
                        >
                          {/* GROUP HEADER */}
                          <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 px-4 py-3">
                            <div className="flex items-center gap-3">
                              <span className="flex size-9 items-center justify-center rounded-lg bg-white text-slate-500 shadow-sm">
                                <LuKeyRound size={18} />
                              </span>

                              <div>
                                <h3 className="text-sm font-bold text-slate-800">
                                  {group}
                                </h3>

                                <p className="text-xs text-slate-400">
                                  {selectedCount}/{permissions.length}{" "}
                                  sélectionnées
                                </p>
                              </div>
                            </div>

                            <button
                              type="button"
                              disabled={
                                !editable || busy || selectable.length === 0
                              }
                              onClick={() => toggleGroup(permissions)}
                              className="text-xs font-semibold text-slate-600 transition hover:text-slate-900 disabled:opacity-40"
                            >
                              {allSelected
                                ? "Tout désélectionner"
                                : "Tout sélectionner"}
                            </button>
                          </div>

                          {/* GROUP ITEMS */}
                          <div className="grid grid-cols-1 divide-y divide-slate-100 sm:grid-cols-2 sm:divide-x sm:divide-y">
                            {permissions.map((permission) => {
                              const checked = granted.includes(permission.code);

                              return (
                                <label
                                  key={permission.code}
                                  className={`flex cursor-pointer items-start gap-3 p-4 transition ${
                                    checked
                                      ? "bg-emerald-50/40"
                                      : "bg-white hover:bg-slate-50"
                                  } ${
                                    !editable || busy
                                      ? "cursor-not-allowed opacity-60"
                                      : ""
                                  }`}
                                >
                                  <input
                                    type="checkbox"
                                    checked={checked}
                                    disabled={
                                      !editable ||
                                      busy ||
                                      (!checked &&
                                        !assignablePermission(
                                          permission.code,
                                          ownCodes,
                                        ))
                                    }
                                    onChange={() => toggle(permission.code)}
                                    className="mt-1 size-4 shrink-0 accent-emerald-600"
                                  />

                                  <span className="min-w-0 flex-1">
                                    <span className="block text-sm font-semibold text-slate-800">
                                      {permission.label}
                                    </span>

                                    <span className="mt-1 block break-all font-mono text-[11px] text-slate-400">
                                      {permission.code}
                                    </span>

                                    {permission.description && (
                                      <span className="mt-2 block text-xs leading-5 text-slate-500">
                                        {permission.description}
                                      </span>
                                    )}
                                  </span>

                                  {checked && (
                                    <FiCheckCircle
                                      className="mt-0.5 shrink-0 text-emerald-600"
                                      size={17}
                                    />
                                  )}
                                </label>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    <div className="py-12 text-center">
                      <FiSearch size={30} className="mx-auto text-slate-300" />

                      <p className="mt-3 font-semibold text-slate-700">
                        Aucune permission trouvée
                      </p>

                      <p className="mt-1 text-xs text-slate-400">
                        Modifiez votre recherche ou vos filtres.
                      </p>

                      {hasFilters && (
                        <button
                          type="button"
                          onClick={resetFilters}
                          className="mt-4 text-sm font-semibold text-slate-600 underline"
                        >
                          Réinitialiser
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* SAVE FOOTER */}
                <div className="flex flex-col gap-3 border-t border-slate-100 bg-slate-50/70 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                  <p className="text-xs text-slate-500">
                    {hasChanges
                      ? "Des modifications restent à enregistrer."
                      : "Aucune modification en attente."}
                  </p>

                  <div className="flex flex-wrap justify-end gap-2">
                    <button
                      type="button"
                      disabled={!hasChanges || busy || refreshing}
                      onClick={() => {
                        setGranted([...initialGranted]);
                        setError("");
                      }}
                      className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-600 disabled:opacity-40"
                    >
                      Annuler les modifications
                    </button>
                    <button
                      type="button"
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-40"
                      disabled={!canManage || busy || !hasChanges || !editable}
                      onClick={() => void save()}
                    >
                      <FiSave />

                      {busy ? "Enregistrement…" : "Enregistrer les permissions"}
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <div className="flex flex-col items-center justify-center px-5 py-16 text-center">
                <span className="flex size-16 items-center justify-center rounded-2xl bg-slate-50 text-slate-400">
                  <FiShield size={30} />
                </span>

                <h3 className="mt-4 font-bold text-slate-800">
                  Sélectionnez une fonction
                </h3>

                <p className="mt-2 max-w-sm text-sm text-slate-500">
                  Choisissez une fonction dans la liste pour afficher et gérer
                  ses permissions.
                </p>
              </div>
            )}
          </section>

          {!canManage && (
            <div className="rounded-xl border border-amber-100 bg-amber-50 p-4 text-sm text-amber-800">
              Vous disposez uniquement d'un accès en consultation. La gestion
              des permissions nécessite le droit `permissions.manage`.
            </div>
          )}
        </>
      )}
    </main>
  );
}

// --------------------------------------------------
// STAT CARD
// --------------------------------------------------

interface StatCardProps {
  label: string;
  value: number;
  icon: ReactElement;
  color: "violet" | "green" | "amber" | "blue";
}

function StatCard({ label, value, icon, color }: StatCardProps): ReactElement {
  const colors = {
    violet: "bg-violet-50 text-violet-600",
    green: "bg-emerald-50 text-emerald-600",
    amber: "bg-amber-50 text-amber-600",
    blue: "bg-blue-50 text-blue-600",
  };

  return (
    <article className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-slate-500">{label}</span>

        <span
          className={`flex size-10 items-center justify-center rounded-xl ${colors[color]}`}
        >
          {icon}
        </span>
      </div>

      <strong className="mt-3 block text-2xl font-bold text-slate-900">
        {value}
      </strong>
    </article>
  );
}
