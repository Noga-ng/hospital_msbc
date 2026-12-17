import type {
  PermissionDefinition,
  PermissionDraft,
  PermissionFunction,
} from "./contracts";

function id(value: unknown): number | undefined {
  if (typeof value !== "number" && typeof value !== "string") return;
  if (typeof value === "string" && !/^\d+$/.test(value.trim())) return;
  const n = Number(value);
  return Number.isSafeInteger(n) && n > 0 ? n : undefined;
}
function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw new Error("Donnée de permission invalide.");
  return value as Record<string, unknown>;
}
function scope(row: Record<string, unknown>, hospitalId: number): void {
  if (!id(hospitalId) || id(row.hospital_id ?? row.hospitalId) !== hospitalId)
    throw new Error("Permission hors établissement.");
}
function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}
export function permissionPayload(
  hospitalId: number,
  definition: PermissionDraft,
) {
  const code = text(definition.code);
  const libelle = text(definition.label);
  const description = text(definition.description);
  const module = code.split(".")[0];
  if (
    !id(hospitalId) ||
    code.length > 100 ||
    !/^[a-z][a-z0-9_-]*(\.[a-z][a-z0-9_-]*)+$/.test(code) ||
    !libelle ||
    libelle.length > 150 ||
    description.length > 255 ||
    module.length > 50 ||
    definition.module !== module
  )
    throw new Error("Définition de permission invalide.");
  return {
    hospitalId,
    code,
    libelle,
    module,
    description: description || null,
  };
}
export function normalizePermissionDefinition(
  value: unknown,
  hospitalId: number,
): PermissionDefinition {
  const row = record(value);
  scope(row, hospitalId);
  const permissionId = id(row.id);
  if (!permissionId) throw new Error("Identifiant de permission invalide.");
  const definition = {
    id: permissionId,
    code: text(row.code),
    label: text(row.libelle ?? row.label),
    description: text(row.description),
    module: text(row.module),
  };
  permissionPayload(hospitalId, definition);
  return definition;
}
export function normalizePermissionFunction(
  value: unknown,
  hospitalId: number,
): PermissionFunction {
  const row = record(value);
  scope(row, hospitalId);
  const fonctionId = id(row.id ?? row.fonction_id);
  if (
    !fonctionId ||
    !text(row.type) ||
    !Array.isArray(row.permissions) ||
    !row.permissions.every(
      (p) =>
        typeof p === "string" &&
        /^[a-z][a-z0-9_-]*(\.[a-z][a-z0-9_-]*)+$/.test(p),
    )
  )
    throw new Error("Fonction ou permissions invalides.");
  return {
    id: fonctionId,
    type: text(row.type),
    description: text(row.description),
    permissions: [...new Set<string>(row.permissions)],
  };
}

/** PUT : le code et le module restent immuables. */
export function permissionUpdatePayload(
  permissionId: number,
  draft: Pick<PermissionDraft, "label" | "description">,
) {
  const libelle = text(draft.label);
  const description = text(draft.description);
  if (
    !id(permissionId) ||
    !libelle ||
    libelle.length > 150 ||
    description.length > 255
  )
    throw new Error("Modification de permission invalide.");
  return { id: permissionId, libelle, description: description || null };
}

export function permissionDeletePath(
  base: string,
  permissionId: number,
): string {
  if (!id(permissionId)) throw new Error("Identifiant de permission invalide.");
  return `${base.replace(/\/+$/, "")}/${permissionId}`;
}

/** Une réponse booléenne seule ne suffit plus, même pour un compte principal. */
export function normalizeMyPermissions(value: unknown): {
  permission: boolean;
  fonction: string[];
  permissions: string[];
} {
  const root = record(value);
  const row = typeof root.permission === "boolean" ? root : record(root.data);
  if (typeof row.permission !== "boolean")
    throw new Error("Réponse de permissions invalide.");
  const roles = row.fonction ?? [];
  if (!Array.isArray(roles) || !roles.every((role) => typeof role === "string"))
    throw new Error("Liste des fonctions invalide.");
  if (row.permission === false)
    return { permission: false, fonction: roles, permissions: [] };
  if (
    !Array.isArray(row.permissions) ||
    !row.permissions.every((code) => typeof code === "string")
  )
    throw new Error("Liste explicite des permissions manquante ou invalide.");
  return {
    permission: true,
    fonction: roles,
    permissions: [...new Set<string>(row.permissions)],
  };
}
