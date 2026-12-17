import { useAdminAccess } from "../../Auth/access";
import { routePermissions } from "../../Auth/policy";
import { useCallback, useState } from "react";
import { FiArrowUpRight, FiRefreshCw, FiSearch } from "react-icons/fi";
import { Link } from "react-router";
import { useAuth } from "../../Auth/UseAuth";
import formatDate from "../../service/formatDate";
import { hospitalApi } from "../../service/hospital/api";
import { money } from "../../service/hospital/format";
import { Pager, ResourceState, Shell } from "../Hospital/Shared";
import { useResource } from "../Hospital/useResource";
import type { Consultation } from "../../service/hospital/contracts";

export default function HistoriqueConsultations() {
  const { user } = useAuth();
  const { can } = useAdminAccess();
  const canConsult = can(...routePermissions.consultation);
  const [saisie, setSaisie] = useState("");
  const [recherche, setRecherche] = useState("");
  const [ordonnance, setOrdonnance] = useState("");
  const [page, setPage] = useState(1);
  const resource = useResource(
    useCallback(
      (id: number | string, signal: AbortSignal) =>
        hospitalApi.consultations<Consultation>(recherche, ordonnance, page, Number(id), signal),
      [recherche, ordonnance, page],
    ),
    user?.hospitalId,
  );
  return (
    <Shell
      title="Historique des consultations"
      subtitle={user?.groupes || "Consultations de l’établissement"}
      actions={canConsult ? <Link className="h-button" to="/membres">Nouvelle consultation</Link> : undefined}
    >
      <section className="h-card">
        <form
          className="h-toolbar clinic-filters"
          onSubmit={(e) => {
            e.preventDefault();
            setRecherche(saisie.trim());
            setPage(1);
          }}
        >
          <label className="clinic-search">
            <FiSearch />
            <input
              type="search"
              aria-label="Rechercher une consultation"
              placeholder="Référence, bénéficiaire, identifiant ou motif"
              value={saisie}
              onChange={(e) => setSaisie(e.target.value)}
            />
          </label>
          <select
            aria-label="Filtrer par ordonnance"
            value={ordonnance}
            onChange={(e) => {
              setOrdonnance(e.target.value);
              setPage(1);
            }}
          >
            <option value="">Toutes les consultations</option>
            <option value="avec">Avec ordonnance</option>
            <option value="sans">Sans ordonnance</option>
          </select>
          <button className="h-button">Rechercher</button>
          <button
            type="button"
            aria-label="Actualiser l’historique"
            onClick={resource.reload}
          >
            <FiRefreshCw />
          </button>
        </form>
        <ResourceState {...resource} retry={resource.reload}>
          {resource.data && (
            <>
              {resource.data.items.length ? (
                <div className="h-table-scroll">
                  <table className="h-table">
                    <thead>
                      <tr>
                        <th>Consultation</th>
                        <th>Bénéficiaire</th>
                        <th>Motif</th>
                        <th>Ordonnance</th>
                        <th>Total</th>
                        <th>
                          <span className="sr-only">Détail</span>
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {resource.data.items.map((item) => (
                        <tr key={item.id}>
                          <td>
                            <strong>{item.reference}</strong>
                            <small>{formatDate(item.date)}</small>
                          </td>
                          <td>
                            {item.nom}
                            <small>{item.identifiant}</small>
                          </td>
                          <td className="clinic-motif">{item.cause}</td>
                          <td>
                            {item.avecOrdonnance === true
                              ? "Avec ordonnance"
                              : item.avecOrdonnance === false
                                ? "Sans ordonnance"
                                : "Non renseigné"}
                          </td>
                          <td>{money(item.montant)}</td>
                          <td>
                            <Link
                              to={
                                "/consultations/" + encodeURIComponent(item.id)
                              }
                              state={{ depuisHistorique: true }}
                              aria-label={
                                "Voir la consultation " + item.reference
                              }
                            >
                              Voir <FiArrowUpRight />
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="h-empty">
                  {recherche || ordonnance
                    ? "Aucune consultation ne correspond aux filtres."
                    : "Aucune consultation enregistrée dans cet établissement."}
                </p>
              )}
              <Pager {...resource.data} onPage={setPage} />
            </>
          )}
        </ResourceState>
      </section>
    </Shell>
  );
}
