export { PERMISSIONS, type PermissionCode } from "../../Auth/policy";

export interface ManagedUser {
  id: number;
  identifiant: string;
  noms: string;
  prenoms: string;
  cin: string;
  telephone: string;
  photo: string;
  fonction: string;
  description: string;
  status: number | null;
  code?: string;
  fonctionId:number;
  permissions?: string[];
}

export interface UserFields {
  noms: string;
  prenoms: string;
  cin: string;
  telephone: string;
  fonction: number;
  description: string;
}

export interface PermissionDraft {
  code: string;
  label: string;
  description: string;
  module: string;
}

export interface PermissionDefinition extends PermissionDraft {
  id: number;
}

export interface PermissionFunction {
  id: number;
  type: string;
  description: string;
  permissions: string[];
}

export type PhpResponse<T> = { status: boolean; message?: string; data: T };


export function validUserFields(data: UserFields): string | null {
  if (!data.noms.trim() || !data.prenoms.trim())
    return "Le nom et les prénoms sont obligatoires.";
  if (data.noms.trim().length > 120 || data.prenoms.trim().length > 160)
    return "Le nom ou les prénoms sont trop longs.";
  if (!/^\d{12}$/.test(data.cin.trim()))
    return "Le CIN doit contenir exactement 12 chiffres.";
  if (
    !data.telephone.trim() ||
    !/^\+?[\d\s().-]+$/.test(data.telephone) ||
    data.telephone.replace(/\D/g, "").length < 7 ||
    data.telephone.replace(/\D/g, "").length > 15
  )
    return "Renseignez un téléphone valide (7 à 15 chiffres).";
  if (!Number.isSafeInteger(data.fonction) || data.fonction <= 0)
    return "Sélectionnez une fonction valide.";
  if (data.description.length > 500)
    return "La fonction ou la description est trop longue.";
  return null;
}

export function permissionCodes(value: unknown): string[] | null {
  const collection = Array.isArray(value)
    ? value
    : value && typeof value === "object" && !Array.isArray(value)
      ? (value as Record<string, unknown>).permissions
      : undefined;
  if (
    !Array.isArray(collection) ||
    !collection.every((p) => typeof p === "string")
  )
    return null;
  return [...new Set(collection)];
}
