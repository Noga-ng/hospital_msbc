import type { CategorieValues, DataSession, FonctionUsers } from "../Response";

export function positiveId(value: unknown): number | undefined {
  if (typeof value !== "number" && typeof value !== "string") {
    return undefined;
  }

  if (typeof value === "string" && !/^\d+$/.test(value.trim())) {
    return undefined;
  }

  const id = Number(value);

  return Number.isSafeInteger(id) && id > 0
    ? id
    : undefined;
}

export function accountType(value: unknown): value is FonctionUsers {
  return (
    value === "sous_users" ||
    value === "administrateur" ||
    value === "hospital"
  );
}

function text(value: unknown): string {
  if (typeof value === "string") {
    return value.trim();
  }

  if (typeof value === "number" && Number.isFinite(value)) {
    return String(value);
  }

  return "";
}

function firstText(...values: unknown[]): string {
  for (const value of values) {
    const result = text(value);

    if (result !== "") {
      return result;
    }
  }

  return "";
}

export function normalizeSession(value: unknown): DataSession | null {
  if (
    !value ||
    typeof value !== "object" ||
    Array.isArray(value)
  ) {
    return null;
  }

  const row = value as Record<string, unknown>;

  const type = row.type_session;

  if (!accountType(type)) {
    return null;
  }

  const isHospital = type === "hospital";
  const isStaff = !isHospital;

  const hospitalId =
    positiveId(row.hospitalId) ??
    positiveId(row.hospital_id) ??
    positiveId(row.rattachement_id) ??
    (isHospital ? positiveId(row.id) : undefined);

  const userId = positiveId(row.users_id);

  // Tous les comptes doivent être associés à un établissement.

  if (!hospitalId) {
    return null;
  }

  // Les administrateurs et utilisateurs doivent avoir un ID utilisateur.

  if (isStaff && !userId) {
    return null;
  }

  return {
    // ÉTABLISSEMENT

    hospitalId,

    identifiant: text(row.identifiant),

    groupes: firstText(
      row.groupes,
      row.hospitalName,
      isHospital ? row.noms : undefined,
    ),

    responsable: text(row.responsable),

    telephone: text(row.telephone),

    photo: firstText(row.photo, row.logo),

    categorie: text(row.categorie),

    // SESSION

    type_session: type,

    // UTILISATEUR CONNECTÉ

    users_id: userId ?? 0,

    users_noms: firstText(
      row.users_noms,
      isStaff ? row.noms : undefined,
    ),

    users_prenoms: firstText(
      row.users_prenoms,
      isStaff ? row.prenoms : undefined,
    ),

    users_cin: text(row.users_cin),

    users_telephone: text(row.users_telephone),

    users_fonction: firstText(
      row.users_fonction,
      isStaff ? row.fonction : undefined,
    ),

    users_type: text(row.users_type),

    users_photo: text(row.users_photo),

    // CATÉGORIES

    listCategorie: normalizeCategories(row.listCategorie),
    ...(typeof row.csrfToken === "string" && row.csrfToken.trim() ? { csrfToken: row.csrfToken } : {}),
  };
}
export function getSessionUserId(user?: DataSession | null): number | undefined {
  return user ? positiveId(user.type_session === "hospital" ? user.hospitalId : user.users_id) : undefined;
}

export function normalizeCategories(value: unknown): CategorieValues[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const row = item as Record<string, unknown>;
    const id = positiveId(row.id);
    const type = text(row.type);
    const number = (v: unknown) => typeof v === "number" || (typeof v === "string" && /^\d+(?:\.\d+)?$/.test(v.trim())) ? Number(v) : NaN;
    const montant = number(row.montant), nombres = number(row.nombres);
    return id && type && Number.isFinite(montant) && montant >= 0 && Number.isSafeInteger(nombres) && nombres >= 0 ? [{ id, type, montant, nombres }] : [];
  });
}
