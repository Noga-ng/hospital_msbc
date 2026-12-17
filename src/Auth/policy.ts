import type { DataSession, FonctionUsers } from "../Response";

export const permissionGroups = {
  "Tableau de bord": { "dashboard.view": "Consulter le tableau de bord" },
  Membres: { "members.view": "Consulter les dossiers des membres" },
  Consultations: {
    "consultations.view": "Consulter les consultations et factures",
    "consultations.create": "Enregistrer une consultation",
  },
  Catalogue: {
    "catalogue.view": "Consulter les tarifs",
    "catalogue.create": "Ajouter un tarif",
    "catalogue.update": "Modifier un tarif",
    "catalogue.delete": "Supprimer un tarif",
  },
  "Rapports et historique": {
    "reports.view": "Consulter les rapports",
    "reports.create": "Enregistrer un rapport",
    "history.view": "Consulter l’historique",
  },
  Utilisateurs: {
    "users.view": "Consulter les utilisateurs",
    "users.create": "Créer des utilisateurs",
    "users.update": "Modifier des utilisateurs",
    "users.status": "Activer ou désactiver les comptes",
    "users.delete": "Supprimer des utilisateurs",
  },
  Permissions: {
    "permissions.view": "Consulter les permissions",
    "permissions.manage": "Attribuer les permissions",
  },
  Établissement: {
    "facility.update": "Modifier les informations de l’établissement",
  },
} as const;
type Groups = typeof permissionGroups;
export type PermissionCode = {
  [K in keyof Groups]: keyof Groups[K];
}[keyof Groups];
export const PERMISSIONS = Object.entries(permissionGroups).flatMap(
  ([group, entries]) =>
    Object.entries(entries).map(([code, label]) => ({
      code: code as PermissionCode,
      label,
      group,
    })),
);
const known = new Set<string>(PERMISSIONS.map((p) => p.code));
const sensitive = new Set<PermissionCode>([
  "permissions.manage",
  "users.delete",
  "facility.update",
  "users.create",
]);
export function normalizePermissionCodes(
  value: unknown,
): PermissionCode[] | null {
  if (!Array.isArray(value) || !value.every((v) => typeof v === "string"))
    return null;
  return [...new Set(value.filter((v) => known.has(v)))] as PermissionCode[];
}
/** Le serveur doit fournir une liste explicite pour tous les comptes. */
export function effectivePermissions(
  type: FonctionUsers,
  allowed: boolean,
  raw: unknown,
): PermissionCode[] {
  if (!allowed) return [];
  const codes = normalizePermissionCodes(raw) ?? [];
  return type === "sous_users" ? codes.filter((c) => !sensitive.has(c)) : codes;
}
export function hasPermissions(
  codes: readonly PermissionCode[],
  ...required: PermissionCode[]
): boolean {
  return required.every((code) => codes.includes(code));
}
export const routePermissions: Record<string, PermissionCode[]> = {
  dashboard: ["dashboard.view", "consultations.view"],
  membres: ["members.view"],
  consultation: ["members.view", "catalogue.view", "consultations.create"],
  ordonnances: ["consultations.view"],
  catalogue: ["catalogue.view"],
  rapports: ["reports.view"],
  historique: ["history.view"],
  historiqueConsultations: ["history.view", "consultations.view"],
  utilisateurs: ["users.view"],
  "ajouter-utilisateurs": ["users.create"],
  permissions: ["permissions.view"],
};
export const navigationPermissions: Record<string, PermissionCode[]> = {
  "/dashboard": routePermissions.dashboard,
  "/membres": routePermissions.membres,
  "/catalogue": routePermissions.catalogue,
  "/ordonnances": routePermissions.ordonnances,
  "/rapports": routePermissions.rapports,
  "/historique/autres-historique": routePermissions.historique,
  "/historique/consultations": routePermissions.historiqueConsultations,
  "/utilisateurs": routePermissions.utilisateurs,
  "/ajouter-utilisateurs": routePermissions["ajouter-utilisateurs"],
  "/permissions": routePermissions.permissions,
};
/** Les modèles sont des propositions à confirmer, jamais des droits déduits du libellé. */
export const rolePresets: Record<
  string,
  { label: string; codes: PermissionCode[] }
> = {
  accueil: { label: "Accueil / réception", codes: ["members.view"] },
  soignant: {
    label: "Personnel soignant",
    codes: [
      "members.view",
      "catalogue.view",
      "consultations.view",
      "consultations.create",
    ],
  },
  pharmacie: {
    label: "Pharmacie / gestion du catalogue",
    codes: ["catalogue.view", "catalogue.create", "catalogue.update"],
  },
  gestion: {
    label: "Gestion / secrétariat",
    codes: [
      "members.view",
      "consultations.view",
      "dashboard.view",
      "reports.view",
      "reports.create",
      "history.view",
    ],
  },
  responsable: {
    label: "Responsable du personnel",
    codes: ["users.view", "users.update", "users.status", "permissions.view"],
  },
};
export function assignablePermission(
  code: string,
  own: readonly PermissionCode[],
): boolean {
  return (
    known.has(code) &&
    own.includes(code as PermissionCode) &&
    !sensitive.has(code as PermissionCode)
  );
}
export function canAssign(
  user: Pick<DataSession, "type_session" | "users_id">,
  own: readonly PermissionCode[],
  targetId: number,
  requested: readonly string[],
): boolean {
  return (
    user.type_session !== "sous_users" &&
    targetId > 0 &&
    hasPermissions(own, "permissions.manage") &&
    requested.every(
      (code) =>
        known.has(code) &&
        own.includes(code as PermissionCode) &&
        !sensitive.has(code as PermissionCode),
    )
  );
}
