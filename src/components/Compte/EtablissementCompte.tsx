import {
    FiHash,
    FiPhone,
    FiShield,
    FiUserCheck,
    FiUsers,
} from "react-icons/fi";
import type { Etablissement } from "./profilCompte";


export default function detailsEtablissement(profile: Etablissement) {
    return [
        { icon: <FiUsers />, label: "Établissement", value: profile.groupes },
        {
            icon: <FiUserCheck />,
            label: "Responsable",
            value: profile.responsable,
        },
        { icon: <FiPhone />, label: "Téléphone", value: profile.telephone },
        {
            icon: <FiHash />,
            label: "CIN",
            value: profile.cin,
        },
        {
            icon: <FiShield />,
            label: "Identifiant de l’établissement",
            value: profile.identifiant,
        },
    ];
}
