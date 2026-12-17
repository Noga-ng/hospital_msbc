import type { SessionResponse } from "../../Response";
import { positiveId } from "../../Auth/session";
import client from "../Client";
import {
  application_type,
  creationKey,
  creationSessionEndpoint,
  createHospitalEndpoint,
  endPointLogout,
} from "../Setups/NormalizeEnv";
import type { PasswordKey } from "./contracts";

export const establishmentTypes = {
  hopital_public: "Hôpital public",
  hopital_prive: "Hôpital privé",
  centre_medical: "Centre médical",
  pharmacie: "Pharmacie",
} as const;

export interface CreationSession {
  id: number;
  noms?: string;
  prenoms?: string;
  telephone:string;
  cin:string;
  type_session: "administrateur";
  affiliateName?: string;
  csrfToken?: string;
  photo: string;
}

export const INPUTS: {
  key: PasswordKey;
  label: string;
  autoComplete: string;
}[] = [
  {
    key: "password",
    label: "mot de passe",
    autoComplete: "new-password",
  },
  {
    key: "confirmPassword",
    label: "Confirmer le nouveau mot de passe",
    autoComplete: "new-password",
  },
];

export async function getCreationSession(
  signal: AbortSignal,
): Promise<CreationSession | null> {
  const path =
    creationSessionEndpoint +
    (creationKey ? "/" + encodeURIComponent(creationKey) : "");
  const response = await client.get<SessionResponse<CreationSession>>(path, {
    credentials: "include",
    signal,
    cache: false,
    notifyUnauthorized: false,
  });
  if (response.status === 401 || response.status === 403) return null;
  if (!response.ok)
    throw new Error("Impossible de vérifier l’autorisation de création.");
  const session = response.data?.data;
  if (
    response.data?.status !== true ||
    session?.type_session !== "administrateur" ||
    !positiveId(session.id) ||
    (session.affiliateName && session.affiliateName !== application_type)
  )
    return null;
  return { id: Number(session.id), noms: session.noms, prenoms: session.prenoms, telephone: session.telephone, cin: session.cin, type_session: "administrateur", affiliateName: session.affiliateName, csrfToken: session.csrfToken, photo: session.photo };
}

interface CreateEtabResponse {
  hospitalId:number;
  hospitalName:string;
}

export async function createEstablishment(
  form: FormData,
  session: CreationSession,
): Promise<CreateEtabResponse> {
  try {
    form.set("affiliateName", application_type);

    const response = await client.post<SessionResponse<CreateEtabResponse>>(
      createHospitalEndpoint,
      form,
      {
        credentials: "include",
        retries: 0,
        notifyUnauthorized: false,
        headers: session.csrfToken ? { "X-CSRF-Token": session.csrfToken } : {},
      },
    );
    if (!response.ok || response.data?.status !== true)
      throw new Error(
        response.data?.message ||
          "La création de l’établissement n’a pas été confirmée.",
      );

    return response.data.data;
  } catch (error) {
    throw new Error(error instanceof Error ? error.message : "Server Error", {
      cause: error,
    });
  }
}

export async function cancelCreation(session: CreationSession): Promise<void> {
  const response = await client.post<SessionResponse<unknown>>(
    "/" + endPointLogout,
    {
      logout: true,
      id: session.id,
      key: creationKey,
    },
    {
      credentials: "include",
      retries: 0,
      notifyUnauthorized: false,
      headers: session.csrfToken ? { "X-CSRF-Token": session.csrfToken } : {},
    },
  );
  if (
    response.status !== 401 &&
    (!response.ok || response.data?.status !== true)
  )
    throw new Error(
      response.data?.message || "Impossible de fermer la session de création.",
    );
}
