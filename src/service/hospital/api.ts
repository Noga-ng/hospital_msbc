import type { ResW } from "../../libs/Noga_Http";
import client from "../Client";
import { normaliserCatalogue } from "./catalogue";
import type {
  ActivityReport,
  ApiResponse,
  ConsultationCreated,
  DashboardData,
  Family,
  Member,
  MembreListe,
  NouveauTarif,
  Page,
  Prescription,
  PrescriptionResume,
  Tarif,
} from "./contracts";

const endpoint = import.meta.env.VITE_HOSPITAL_ENDPOINT || "hospital";
const base = "/" + endpoint.replace(/^\/+|\/+$/g, "");
const PAGE_SIZE = 20;

export function unwrap<T>(response: ResW<ApiResponse<T>>): T {
  const body = response.data;
  if (response.ok && body?.status === true && body.data != null) {
    return body.data;
  }

  throw new Error(
    body?.message || `Réponse hospitalière invalide (${response.status}).`,
  );
}

interface getInterface {
  path: string;
  data?: object;
  signal?: AbortSignal;
}

async function get<T>({ path, data, signal }: getInterface): Promise<T> {
  const response = await client.get<ApiResponse<T>>(base + path, {
    signal,
    cache: false,
    credentials: "include",
    data: data,
  });
  return unwrap(response);
}

async function post<T>(path: string, data: object, csrf?: string): Promise<T> {
  const response = await client.post<ApiResponse<T>>(base + path, data, {
    credentials: "include",
    retries: 0,
    headers: csrf ? { "X-CSRF-Token": csrf } : {},
  });
  return unwrap(response);
}

function getPage<T>(
  path: string,
  page: number,
  filters: Record<string, string>,
  signal?: AbortSignal,
): Promise<Page<T>> {
  const params = new URLSearchParams({
    ...filters,
    page: String(page),
    pageSize: String(PAGE_SIZE),
  });
  return get<Page<T>>({ path: `${path}?${params}`, signal: signal });
}

export class DirectoryAccessError extends Error {}

export const hospitalApi = {
  dashboard(hospitalId: number, id: number | null, signal?: AbortSignal) {
    const data = id !== null ? { userId: id } : undefined;

    return get<DashboardData>({
      path: `/dashboard/${encodeURIComponent(hospitalId)}`,
      data,
      signal: signal,
    });
  },

  // Membres et familles
  members(query: string, status: string, page: number, signal?: AbortSignal) {
    return getPage<Member>(
      "/membres",
      page,
      { q: query, statut: status },
      signal,
    );
  },

  async memberDirectory(signal?: AbortSignal): Promise<MembreListe[]> {
    const response = await client.get<ApiResponse<MembreListe[]>>(
      base + "/membres",
      {
        signal,
        cache: false,
        credentials: "include",
      },
    );
    if (response.status === 401 || response.status === 403) {
      throw new DirectoryAccessError("Accès à la liste des membres refusé.");
    }
    const rows = unwrap(response);
    if (!Array.isArray(rows))
      throw new Error("L’API doit retourner la liste complète dans data.");
    return rows.map((member) => {
      if (
        member?.identifiant == null ||
        !String(member.identifiant).trim() ||
        typeof member.noms !== "string"
      ) {
        throw new Error("La liste reçue contient un membre invalide.");
      }
      return { ...member, identifiant: String(member.identifiant) };
    });
  },

  family(id: string, signal?: AbortSignal) {
    return get<Family>({
      path: `/membres/${encodeURIComponent(id)}`,
      signal: signal,
    });
  },

  // Ordonnances
  prescriptionsListe({
    hospitalId,
    userId,
    signal,
  }: {
    hospitalId: number;
    userId?: number;
    signal?: AbortSignal;
  }) {
    const data = userId ? { userId: userId } : undefined;
    return get<PrescriptionResume[]>({
      path: `/ordonnances/${encodeURIComponent(hospitalId)}`,
      signal: signal,
      data: data,
    });
  },

  prescription(id: string, signal?: AbortSignal) {
    return get<Prescription>({
      path: `/consultations/${encodeURIComponent(id)}`,
      signal: signal,
    });
  },

  // Catalogue et tarifs
  async catalogue(id: number | string, signal?: AbortSignal) {
    const articles = await get<unknown>({
      path: `/catalogue/${encodeURIComponent(id)}`,
      signal: signal,
    });
    return normaliserCatalogue(articles);
  },

  creerTarif(data: NouveauTarif, csrf?: string) {
    return post<Tarif>("/catalogue", data, csrf);
  },

  modifierTarif(id: string, article: NouveauTarif, csrf?: string) {
    const data = { ...article, ...{ id: Number(id) } };
    const path = `/catalogue/update`;

    return post<Tarif>(path, data, csrf);
  },

  supprimerTarif(data: {
    hospitalId: number;
    userId: number;
    id: number;
    presentation: string | null;
  }) {
    const path = `/catalogue/delete`;

    return post<{ status: boolean; message: string }>(path, data);
  },
  // Consultations
  consultations<T>(
    query: string,
    ordonnance: string,
    page: number,
    hospitalId: number,
    signal?: AbortSignal,
  ) {
    return getPage<T>(
      "/consultations",
      page,
      { q: query, ordonnance, hospitalId: String(hospitalId) },
      signal,
    );
  },

  consultation<T>(id: string, signal?: AbortSignal) {
    return get<T>({
      path: `/consultations/${encodeURIComponent(id)}`,
      signal: signal,
    });
  },

  creerConsultation(data: FormData) {
    return post<ConsultationCreated>("/consultations", data);
  },

  // Rapports
  reports(page: number, signal?: AbortSignal) {
    return getPage<ActivityReport>("/rapports", page, {}, signal);
  },

  createReport(data: Omit<ActivityReport, "id">, csrf?: string) {
    return post<ActivityReport>("/rapports", data, csrf);
  },
};
