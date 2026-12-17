import client from "../Client";
import { positiveId } from "../../Auth/session";
import { ReqError } from "../../libs/Noga_Http";
import {
  type ManagedUser,
  type PermissionDefinition,
  type PermissionDraft,
  type PermissionFunction,
  type PhpResponse,
  type UserFields,
} from "./contracts";
import {
  normalizePermissionDefinition,
  permissionPayload,
  normalizePermissionFunction,
  permissionUpdatePayload,
  permissionDeletePath,
  normalizeMyPermissions,
} from "./permissionDefinitions";
import { PERMISSIONS, assignablePermission } from "../../Auth/policy";
import SetFormData from "../formData";
import { application_type } from "../Setups/NormalizeEnv";
import type { FonctionUsers } from "../../Response";

export interface fonctionList {
  id: number;
  type: string;
  description: string;
  admin: string;
  date: string;
}

export interface ListFonctionResponse {
  status: boolean;
  message?: string;
  data?: fonctionList[];
}

const routes = {
  me:
    import.meta.env.VITE_ADMIN_MY_PERMISSIONS_ENDPOINT ||
    "/permissions/hospital",
  users:
    import.meta.env.VITE_ADMIN_USERS_LIST_ENDPOINT ||
    "/recuperation-sous-users",
  create:
    import.meta.env.VITE_ADMIN_USERS_CREATE_ENDPOINT || "/ajouter-sous-users",
  update:
    import.meta.env.VITE_ADMIN_USERS_UPDATE_ENDPOINT ||
    "/update-info-sous-users",
  status:
    import.meta.env.VITE_ADMIN_USERS_STATUS_ENDPOINT ||
    "/update-status-sous-users",
  permissions:
    import.meta.env.VITE_ADMIN_PERMISSIONS_LIST_ENDPOINT || "/permissions",
  permissionFunctions:
    import.meta.env.VITE_ADMIN_PERMISSION_FUNCTIONS_ENDPOINT ||
    "/permissions/functions",
  assign:
    import.meta.env.VITE_ADMIN_PERMISSIONS_ASSIGN_ENDPOINT ||
    "/permissions/assign",
  createPermission:
    import.meta.env.VITE_ADMIN_PERMISSIONS_CREATE_ENDPOINT ||
    "/permissions/create",
  updatePermission:
    import.meta.env.VITE_ADMIN_PERMISSIONS_UPDATE_ENDPOINT ||
    "/permissions/update",
  deletePermission:
    import.meta.env.VITE_ADMIN_PERMISSIONS_DELETE_ENDPOINT ||
    "/permissions/delete",
  delete:
    import.meta.env.VITE_ADMIN_USERS_DELETE_ENDPOINT || "/delete-sous-users",
};

export function endpoint(value: string): string {
  const path = `/${value.trim().replace(/^\/+/, "")}`;
  if (!/^\/(?!\/)[a-zA-Z0-9/_-]+$/.test(path) || path.includes(".."))
    throw new Error("Route d'administration invalide.");
  return path;
}

export function message(body: unknown): string | null {
  if (!body || typeof body !== "object") return null;
  const msg = (body as Record<string, unknown>).message;
  return typeof msg === "string" && msg.trim()
    ? msg.trim().slice(0, 350)
    : null;
}

export function failure(code: number | null, data: unknown): Error {
  if (code === 401) return new Error("Session expirée. Reconnectez-vous.");
  if (code === 403) return new Error("Accès refusé : permission insuffisante.");
  if (code === 404 || code === 405)
    return new Error("Route d'administration indisponible (404/405).");
  if (code === 409)
    return new Error(message(data) || "Cette ressource existe déjà.");
  if (code === 400 || code === 422)
    return new Error(message(data) || "Données refusées par le serveur.");
  if (code === 429)
    return new Error("Trop de tentatives. Réessayez plus tard.");
  return new Error(message(data) || "Le serveur n'a pas confirmé l'opération.");
}

async function request<T>(
  path: string,
  signal?: AbortSignal,
  data?: Record<string, string | number>,
): Promise<T> {
  try {
    const result = await client.get<T & { status: boolean }>(endpoint(path), {
      credentials: "include",
      cache: false,
      signal,
      data,
    });

    if (!result.ok || result.data?.status !== true) {
      throw failure(result.status, result.data);
    }

    return result.data as T;
  } catch (error) {
    if (error instanceof ReqError) {
      throw failure(error.status, error.data);
    }

    throw error;
  }
}

async function mutate<T>(
  method: "POST" | "PUT" | "DELETE",
  path: string,
  body?: object | FormData,
): Promise<T | null> {
  try {
    const options = {
      credentials: "include" as const,
      retries: 0,
      timeout: 30000,
    };
    const url = endpoint(path);
    const response =
      method === "POST"
        ? await client.post<PhpResponse<T>>(url, body, options)
        : method === "PUT"
          ? await client.put<PhpResponse<T>>(url, body, options)
          : await client.delete<PhpResponse<T>>(url, undefined, options);
    if (!response.ok || response.data?.status !== true)
      throw failure(response.status, response.data);
    return response.data.data ?? null;
  } catch (error) {
    if (error instanceof ReqError) throw failure(error.status, error.data);
    throw error;
  }
}

function post<T>(path: string, body: object | FormData): Promise<T | null> {
  return mutate<T>("POST", path, body);
}

interface MyPermissionProps {
  signal?: AbortSignal;
  data: {
    type: FonctionUsers;
    userId: number;
    affiliateId: number;
  };
}

interface ResPermission {
  fonction: string[];
  permission: boolean;
  permissions: string[];
}

export async function myPermissions({
  data,
  signal,
}: MyPermissionProps): Promise<ResPermission> {
  const { type, userId, affiliateId } = data;
  const reply = await request<
    Partial<ResPermission> & { data?: ResPermission }
  >(`${routes.me}/${encodeURIComponent(type)}`, signal, {
    userId,
    affiliateId,
    affiliateType: application_type,
  });
  return normalizeMyPermissions(reply);
}

interface listRes {
  status: boolean;
  data: ManagedUser[];
}

export async function listUsers(
  affiliateId: number,
  signal?: AbortSignal,
): Promise<ManagedUser[]> {
  const res = await request<listRes>(
    `${routes.users}/${encodeURIComponent(affiliateId)}`,
    signal,
    { type: application_type },
  );

  if (!res.status) throw new Error("Erreur de recuperation des utilisateurs.");

  const data = res.data;

  // Pour ce contrat proposé, data doit être directement un tableau.
  if (!Array.isArray(data))
    throw new Error("La liste des utilisateurs doit être un tableau.");

  return data.map((user) => {
    const id = positiveId(user?.id);
    if (!id)
      throw new Error("La liste contient un identifiant utilisateur invalide.");
    const text = (value: unknown) =>
      typeof value === "string" || typeof value === "number"
        ? String(value)
        : "";
    return {
      id,
      identifiant: text(user.identifiant),
      noms: text(user.noms),
      prenoms: text(user.prenoms),
      cin: text(user.cin),
      telephone: text(user.telephone),
      photo: text(user.photo),
      fonction: text(user.fonction),
      description: text(user.description),
      status: user.status == null ? null : Number(user.status) || 0,
      fonctionId: positiveId(user.fonctionId) ?? 0,
      ...(Array.isArray(user.permissions) &&
      user.permissions.every((code) => typeof code === "string")
        ? { permissions: [...new Set(user.permissions)] }
        : {}),
    };
  });
}

export async function createUser(
  input: UserFields & {
    affiliateId: number;
    userId: number;
    password: string;
    confirmPassword: string;
  },
  photo: File | null,
  password?: string,
): Promise<void> {
  const form = SetFormData(input);

  if (password) form.set("password", password);

  if (photo) form.append("photo", photo);
  form.append("type", application_type);

  await post<unknown>(routes.create, form);
}

interface UpdateForm {
  fields: FormData;
  photo: File | null;
  hospitalId: number;
  userId: number;
  sousUsersId: string;
}

export async function updateUser({
  fields,
  photo,
  hospitalId,
  userId,
  sousUsersId,
}: UpdateForm): Promise<void> {
  if (!hospitalId || !userId)
    throw new Error("Impossible de faire la modification.");

  if (photo) fields.append("photo", photo);

  fields.append("affiliateId", String(hospitalId));
  fields.append("userId", String(userId));
  fields.append("type", application_type);
  fields.append("sousUserId", String(sousUsersId));

  await post<unknown>(routes.update, fields);
}

interface ReqStatus {
  id: number;
  identifiant: string;
  userId: number;
  status: number | null;
  type: string;
  affiliateId: number;
}

export async function updateUserStatus({
  id,
  identifiant,
  userId,
  status,
  type,
  affiliateId,
}: ReqStatus): Promise<void> {
  await post<unknown>(routes.status, {
    id,
    status,
    identifiant,
    userId,
    type,
    affiliateId,
  });
}

interface DeleteUserProps {
  id: number;
  userId: number;
  affiliateId: number;
}

export async function deleteUsers({
  id,
  userId,
  affiliateId,
}: DeleteUserProps) {
  await post<unknown>(routes.delete, {
    id: id,
    userId: userId,
    affiliateId: affiliateId,
    type: application_type,
  });
}

export async function listPermissionDefinitions(
  hospitalId: number,
  signal?: AbortSignal,
): Promise<PermissionDefinition[]> {
  if (!positiveId(hospitalId)) throw new Error("Établissement invalide.");
  const response = await request<PhpResponse<unknown>>(
    routes.permissions,
    signal,
    { hospitalId },
  );
  if (!Array.isArray(response.data))
    throw new Error("Le catalogue des permissions doit être un tableau.");
  const definitions = response.data.map((item) =>
    normalizePermissionDefinition(item, hospitalId),
  );
  if (
    new Set(definitions.map((item) => item.code)).size !== definitions.length ||
    new Set(definitions.map((item) => item.id)).size !== definitions.length
  )
    throw new Error("Le catalogue contient des permissions en double.");
  return definitions;
}

export async function listPermissionFunctions(
  hospitalId: number,
  signal?: AbortSignal,
): Promise<PermissionFunction[]> {
  if (!positiveId(hospitalId)) throw new Error("Établissement invalide.");
  const response = await request<PhpResponse<unknown>>(
    routes.permissionFunctions,
    signal,
    { hospitalId },
  );
  if (!Array.isArray(response.data))
    throw new Error("Liste des fonctions invalide.");
  const functions = response.data.map((item) =>
    normalizePermissionFunction(item, hospitalId),
  );
  if (new Set(functions.map((item) => item.id)).size !== functions.length)
    throw new Error("Fonctions en double.");
  return functions;
}

export async function assignPermissions(
  hospitalId: number,
  fonctionId: number,
  permissions: string[],
): Promise<void> {
  if (!positiveId(hospitalId) || !positiveId(fonctionId))
    throw new Error("Identifiant invalide.");
  if (
    !Array.isArray(permissions) ||
    !permissions.every((code) =>
      assignablePermission(
        code,
        PERMISSIONS.map((p) => p.code),
      ),
    )
  )
    throw new Error("Permission inconnue ou non délégable.");
  await post<unknown>(routes.assign, {
    hospitalId,
    fonctionId,
    permissions: [...new Set(permissions)],
  });
}

export async function createPermission(
  hospitalId: number,
  definition: PermissionDraft,
): Promise<void> {
  const payload = permissionPayload(hospitalId, definition);
  if (!PERMISSIONS.some((p) => p.code === payload.code))
    throw new Error("Code de permission inconnu.");
  await post<unknown>(routes.createPermission, payload);
}

export async function updatePermission(
  permissionId: number,
  draft: Pick<PermissionDraft, "label" | "description">,
): Promise<void> {
  await mutate<unknown>(
    "PUT",
    routes.updatePermission,
    permissionUpdatePayload(permissionId, draft),
  );
}

export async function deletePermission(permissionId: number): Promise<void> {
  await mutate<unknown>(
    "DELETE",
    permissionDeletePath(routes.deletePermission, permissionId),
  );
}

export const getFonction = async (): Promise<fonctionList[] | undefined> => {
  try {
    const res = await client.get<ListFonctionResponse>("/fonction-sous_users", {
      credentials: "include",
    });

    if (!res.ok) throw new Error("erreur de fatch", { cause: res });

    const data = res.data;
    if (data?.status === false) {
      throw new Error(data.message);
    }
    return data?.data?.flatMap((item) => {
      const id = positiveId(item.id);
      return id ? [{ ...item, id }] : [];
    });
  } catch (e) {
    throw new Error("erreur de recuperation ", { cause: e });
  }
};

export function getChangedFields(
  initial: Record<string, unknown>,
  current: Record<string, unknown>,
): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(current).filter(([key, value]) => {
      return initial[key] !== value;
    }),
  );
}
