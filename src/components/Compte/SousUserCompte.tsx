import { FiActivity, FiHash, FiPhone, FiShield, FiUser } from "react-icons/fi";

export interface UserData {
    identifiant: number | string;
    noms: string;
    prenoms: string;
    cin: string;
    telephone: string;
    fonction: string;
    type_fonction:string;
}

export default function detailsUsers(profile: UserData): {
    icon: React.JSX.Element;
    label: string;
    value: string;
}[] {
    return [
        {
            icon: <FiUser />,
            label: "Nom",
            value: profile.noms || "Non renseigné",
        },
        {
            icon: <FiUser />,
            label: "Prénoms",
            value: profile.prenoms || "Non renseigné",
        },
        {
            icon: <FiPhone />,
            label: "Téléphone",
            value: profile.telephone || "Non renseigné",
        },
        {
            icon: <FiActivity />,
            label: "Fonction",
            value: profile.type_fonction.replaceAll("_", " ") || "Non renseignée",
        },
        {
            icon: <FiHash />,
            label: "CIN",
            value: profile.cin || "Non renseigné",
        },
        {
            icon: <FiShield />,
            label: "Identifiant utilisateur",
            value: String(profile.identifiant),
        },
    ];
}
