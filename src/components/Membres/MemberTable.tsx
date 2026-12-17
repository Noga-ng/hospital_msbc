import { useState } from "react";
import { BiChevronRight } from "react-icons/bi";
import { Link } from "react-router";
import type { MembreListe } from "../../service/hospital/contracts";
import { memberAge, memberStatus, memberStatusLabel } from "../../service/hospital/memberDirectory";
import PhotoLink from "../../service/Setups/photoSetup";
import MyProfile from "../../service/Setups/showProfile";

interface PropsM {
  membres: MembreListe[];
  chooseForConsultation?: boolean;
}

function afficherAge(age: ReturnType<typeof memberAge>) {
  if (age == null || String(age).trim() === "") return "Âge non renseigné";
  const annees = Number(age);
  if (!Number.isFinite(annees) || annees < 0) return "Âge non renseigné";
  if (annees === 0) return "Moins d’un an";
  return annees === 1 ? "1 an" : `${annees} ans`;
}

export default function MembersTable({
  membres = [],
  chooseForConsultation = false,
}: PropsM) {
  const [visible, setVisibility] = useState(false);
  const [photo, setPhoto] = useState("");

  function ouvrirPhoto(fichier: string) {
    setPhoto(fichier);
    setVisibility(true);
  }

  const basePath = chooseForConsultation ? "/consultations/nouvelle/" : "/membres/";

  return (
    <>
      <MyProfile photo={photo} visible={visible} setting={setVisibility} type="titulaire" />
      <table className="members-table">
        <thead>
          <tr>
            <th scope="col">Membre</th>
            <th scope="col">Contact</th>
            <th scope="col">Catégorie</th>
            <th scope="col">Titre</th>
            <th scope="col">Statut</th>
            <th scope="col"><span className="sr-only">Action</span></th>
          </tr>
        </thead>
        <tbody>
          {membres.length === 0 && (
            <tr><td colSpan={6} className="text-center">Aucun membre à afficher.</td></tr>
          )}
          {membres.map((membre) => {
            const { idTitulaire,identifiant, photo: fichierPhoto, titre } = membre;
            const nom = [membre.noms, membre.prenoms].filter(Boolean).join(" ").trim();
            const libelle = nom || `Membre ${identifiant}`;
            const membreTitre = titre === "conjointes" ? "Conjoint(e)" : titre === "titulaire" ? "Titulaire" : "Enfant";
            const path = basePath + encodeURIComponent(idTitulaire);
            const action = chooseForConsultation ? "Créer une consultation pour" : "Voir le profil de";

            return (
              <tr key={identifiant}>
                <td>
                  <div className="member-identity">
                    {fichierPhoto ? (
                      <button type="button" className="table-avatar overflow-hidden p-0"
                        aria-label={`Agrandir la photo de ${libelle}`}
                        onClick={() => ouvrirPhoto(fichierPhoto)}>
                        <img src={PhotoLink("titulaire", fichierPhoto)} alt=""
                          className="h-full w-full object-cover" />
                      </button>
                    ) : (
                      <span className="table-avatar" aria-hidden="true">
                        {(nom || "M").charAt(0).toUpperCase()}
                      </span>
                    )}
                    <Link to={path}>
                      <span>
                        <strong>{libelle}</strong>
                        <small>{membre.cin || "CIN non renseigné"} · {afficherAge(memberAge(membre))}</small>
                      </span>
                    </Link>
                  </div>
                </td>
                <td>
                  <strong className="table-primary">{membre.telephone || "—"}</strong>
                  <small className="table-secondary">{membre.adresse || "—"}</small>
                </td>
                <td>
                  <strong className="table-primary">{membre.categorie || "—"}</strong>
                  <small className="table-secondary">{identifiant}/MSBC-TM</small>
                </td>
                <td>
                  <strong className="table-primary">
                    {membreTitre}
                  </strong>
                  {/* {dateValide && inscription && /[T\s]\d{2}:\d{2}/.test(inscription) && (
                    <small className="table-secondary">à {heure.format(date)}</small>
                  )} */}
                </td>
                <td>
                  <span className={`member-status member-status-${memberStatus(membre)}`}>
                    {memberStatusLabel(membre)}
                  </span>
                </td>
                <td>
                  <Link to={path} className="row-action" aria-label={`${action} ${libelle}`}>
                    <BiChevronRight size={18} aria-hidden="true" />
                  </Link>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </>
  );
}
