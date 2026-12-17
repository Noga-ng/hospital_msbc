import client from "../Client";
import type { ApiResponse } from "./contracts";

export interface PersonneOrdonnance {
    id: number;
    identifiant: string;
    idTitulaire: string;
    noms: string;
    prenoms: string;
    cin: string;
    telephone: string;
    titre: "titulaire" | "conjointes" | "enfant";
    photo:string;
}

const base = (import.meta.env.VITE_HOSPITAL_ENDPOINT || "hospital").replace(
    /^\/+|\/+$/g,
    "",
);
const route =
    import.meta.env.VITE_ORDONNANCE_PERSONNE_ENDPOINT || `/${base}/personnes`;

export async function personneOrdonnance(
    id: string,
    signal: AbortSignal,
): Promise<PersonneOrdonnance> {
    const response = await client.get<
        PersonneOrdonnance | ApiResponse<PersonneOrdonnance>
    >(`${route.replace(/\/+$/, "")}/${encodeURIComponent(id)}`, {
        signal,
        cache: false,
        credentials: "include",
    });
    const body = response.data;
    if (!response.ok || !body || typeof body !== "object") {
        throw new Error("Impossible de charger la personne sélectionnée.");
    }
    if ("status" in body && body.status !== true) {
        throw new Error(body.message || "Personne introuvable.");
    }
    const personne = "data" in body ? body.data : body;
    if (
        !personne ||
        !("identifiant" in personne) ||
        personne.identifiant !== id ||
        !personne.idTitulaire?.trim()
    ) {
        throw new Error("La réponse ne correspond pas à la personne demandée.");
    }
    return personne;
}
