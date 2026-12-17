import type { FonctionUsers } from "../../Response";
import client from "../Client";
import { application_type } from "../Setups/NormalizeEnv";

export const libelles = {
    insert: "Ajout",
    update: "Modification",
    delete: "Suppression",
} as const;

export type Operation = keyof typeof libelles;

export interface HistorieFields {
    id: number;
    operation: Operation;
    elements: string;
    rattacheId: number;
    person: string;
    adminId: number;
    details: string;
    date: string;
    ref: number;
    adminName: string;
}

export interface HistoricResponse<T> {
    status: boolean;
    message?: string;
    data: T;
}

export interface PropsHistorique {
    hospitalId: number;
    userId: number;
    type: FonctionUsers;
    endPoint: string;
}

export default async function listHistorique<T>({
    hospitalId,
    userId,
    type,
    endPoint,
}: PropsHistorique): Promise<T> {
    if (!hospitalId || !userId) throw new Error("Établissement ou utilisateur indisponible.");
    const response = await client.get<HistoricResponse<T>>(
        `/${endPoint}/${encodeURIComponent(hospitalId)}`,
        { data: { userId, type, affiliateType: application_type }, credentials: "include", cache: false },
    );
    if (!response.ok || response.data?.status !== true || !Array.isArray(response.data.data))
        throw new Error(response.data?.message || "Impossible de récupérer l’historique.");
    return response.data.data;
}
