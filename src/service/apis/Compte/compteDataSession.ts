import type { FonctionUsers } from "../../../Response";
import client from "../../Client";

export interface ProfileSession {
    noms: string;
    prenoms: string;
    telephone: string;
    fonction: string;
    cin: string;
    photo: string;
    description: string;
    type:string;
}

interface ResProfile {
    status: boolean;
    message: string;
    data: ProfileSession;
}

export type Errors = Partial<Record<keyof ProfileSession, string>>;
export type Section = "overview" | "edit" | "security";

export function validate(profile: ProfileSession): Errors {
    const errors: Errors = {};
    if (!profile.noms.trim()) errors.noms = "Veuillez renseigner votre nom.";
    if (!profile.prenoms.trim())
        errors.prenoms = "Veuillez renseigner vos prénoms.";
    if (profile.telephone && !/^[+\d\s().-]{7,20}$/.test(profile.telephone)) {
        errors.telephone = "Saisissez un numéro de téléphone valide.";
    }
    if (profile.description.length > 500)
        errors.description = "Maximum 500 caractères.";
    return errors;
}

export default async function getDataSession(
    type: FonctionUsers,
    userId: number,
    signal: AbortSignal,
): Promise<ProfileSession> {
    const res = await client.get<ResProfile>(`/hospital/compteData/${encodeURIComponent(userId)}`, {
        data: { type }, credentials: "include", signal, cache: false,
    });
    if (!res.ok || res.data?.status !== true || !res.data.data)
        throw new Error(res.data?.message || "Impossible de charger le profil.");
    return res.data.data;
}
