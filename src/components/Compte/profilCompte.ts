import type { FonctionUsers } from "../../Response";

export const champsCompte = [
    { key: "noms", label: "Nom", type: "text", required: true },
    { key: "prenoms", label: "Prénoms", type: "text", required: true },
    { key: "telephone", label: "Téléphone", type: "tel", required: false },
    { key: "cin", label: "CIN", type: "text", required: false },
] as const;

export const champsEtablissement = [
    { key: "groupes", label: "Établissement", type: "text", required: true },
    { key: "responsable", label: "Responsable", type: "text", required: true },
    { key: "telephone", label: "Téléphone", type: "tel", required: false },
    { key: "cin", label: "CIN", type: "text", required: false },
] as const;

type Commun = {
    photo: string;
    description: string;
    fonction: string;
    identifiant: string;
};
export type Personnel = Commun &
    Record<(typeof champsCompte)[number]["key"], string> & {
        type: "sous_users";
        type_fonction:string;
    };
export type Etablissement = Commun &
    Record<(typeof champsEtablissement)[number]["key"], string> & {
        type: "hospital";
    };
export type Profile = Personnel | Etablissement;
export type TypeProfil = Profile["type"];
export type Champ = (
    typeof champsCompte | typeof champsEtablissement
)[number]["key"];

export function cibleCompte(
    type: FonctionUsers,
    usersId?: number | null,
    hospitalId?: number | null,
) {
    
    const typeProfil: TypeProfil = type === "sous_users" ? "sous_users" : "hospital";
    const profilId = typeProfil === "sous_users" ? usersId : hospitalId;
    return { typeProfil, profilId, compteId: profilId };

}

export function normalize(data: object, type: TypeProfil): Profile {
    function lire(key: string): string {
        const value: unknown = Object.prototype.hasOwnProperty.call(data, key)
            ? Reflect.get(data, key)
            : undefined;
        return typeof value === "string" || typeof value === "number"
            ? String(value)
            : "";
    }
    const commun = {
        telephone: lire("telephone"),
        cin: lire("cin"),
        identifiant: lire("identifiant"),
        photo: lire("photo") || lire("logo"),
        fonction: lire("fonction"),
        description: lire("description")
    };

    return type === "sous_users"
        ? { ...commun, 
            type, 
            type_fonction:lire("type") || lire("fonction"),
            noms: lire("noms"), 
            prenoms: lire("prenoms") 
        }
        : {
              ...commun,
              type,
              groupes: lire("hospitalName") || lire("groupes") || lire("nom") || lire("noms"),
              responsable: lire("responsable"),
          };
}

export function champsProfil(profile: Profile) {
    if (profile.type === "sous_users") {
        return champsCompte.map((champ) => ({
            ...champ,
            value: profile[champ.key],
        }));
    }
    
    return champsEtablissement.map((champ) => ({
        ...champ,
        value: profile[champ.key],
    }));
}
