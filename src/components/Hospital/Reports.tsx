import { today } from "../../service/hospital/format";
import { useCallback, useRef, useState, type SubmitEvent } from "react";
import { useAdminAccess } from "../../Auth/access";
import { useAuth } from "../../Auth/UseAuth";
import { hospitalApi } from "../../service/hospital/api";
import type { ActivityReport } from "../../service/hospital/contracts";
import { useResource } from "./useResource";
import { Shell, ResourceState, Pager } from "./Shared";
export default function Reports() {
  const { user } = useAuth();
  const { can } = useAdminAccess();
  const [type, setType] = useState<ActivityReport["type"]>("fin_service");
  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const lock = useRef(false);
  const resource = useResource(
    useCallback(
      (_id: number | string, signal: AbortSignal) => hospitalApi.reports(page, signal),
      [page],
    ),
  );
  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (lock.current || !can("reports.create")) return;
    const form = event.currentTarget;
    const fields = new FormData(form);
    const data: Omit<ActivityReport, "id"> = {
      type,
      date: String(fields.get("date")),
    };
    if (type === "exceptionnel") {
      data.cause = String(fields.get("cause")).trim();
      data.contenu = String(fields.get("contenu")).trim();
      if (!data.cause || !data.contenu) {
        setError("Renseignez la cause et le contenu du rapport.");
        return;
      }
    } else {
      data.entree = String(fields.get("entree"));
      data.sortie = String(fields.get("sortie"));
      data.ordonnes = Number(fields.get("ordonnes"));
      data.nonOrdonnes = Number(fields.get("nonOrdonnes"));
      if (
        ![data.ordonnes, data.nonOrdonnes].every(
          (value) => Number.isSafeInteger(value) && value >= 0,
        )
      ) {
        setError("Les nombres doivent être des entiers positifs ou nuls.");
        return;
      }
    }
    setError("");
    setSuccess("");
    lock.current = true;
    setBusy(true);
    try {
      const saved = await hospitalApi.createReport(data, user?.csrfToken);
      if (!saved?.id) throw new Error("Le serveur n’a pas confirmé le rapport. Vérifiez l’historique avant de réessayer.");
      form.reset();
      setSuccess("Votre rapport a été enregistré.");
      if (page === 1) resource.reload();
      else setPage(1);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Envoi impossible.");
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return (
    <Shell
      title="Rapports"
      subtitle="Transmettez un événement exceptionnel ou votre bilan de fin de service."
    >
      <form className="h-card h-form" onSubmit={submit}>
        <h2>Nouveau rapport</h2>
        <p className="h-muted">
          Auteur : {[user?.users_noms, user?.users_prenoms].filter(Boolean).join(" ") || user?.groupes}
        </p>
        <fieldset disabled={busy || !can("reports.create")}>
          <div className="h-form-grid">
            <label>
              Type de rapport
              <select
                value={type}
                onChange={(event) => {
                  setType(event.target.value as ActivityReport["type"]);
                  setError("");
                  setSuccess("");
                }}
              >
                <option value="fin_service">Fin de service</option>
                <option value="exceptionnel">Exceptionnel</option>
              </select>
            </label>
            <label>
              Date
              <input
                name="date"
                type="date"
                required
                defaultValue={today()}
                max={today()}
              />
            </label>
          </div>
          {type === "exceptionnel" ? (
            <>
              <label>
                Cause
                <input name="cause" required maxLength={200} />
              </label>
              <label>
                Rapport
                <textarea name="contenu" required maxLength={10000} rows={5} />
              </label>
            </>
          ) : (
            <>
              <div className="h-form-grid">
                <label>
                  Heure d’entrée
                  <input name="entree" type="time" required />
                </label>
                <label>
                  Heure de sortie
                  <input name="sortie" type="time" required />
                </label>
                <label>
                  Avec ordonnance
                  <input
                    name="ordonnes"
                    type="number"
                    min="0"
                    step="1"
                    required
                  />
                </label>
                <label>
                  Sans ordonnance
                  <input
                    name="nonOrdonnes"
                    type="number"
                    min="0"
                    step="1"
                    required
                  />
                </label>
              </div>
              <p className="h-muted">
                Une sortie antérieure à l’entrée correspond à un service se
                terminant le lendemain.
              </p>
            </>
          )}
          {error && (
            <p className="h-error" role="alert">
              {error}
            </p>
          )}
          {success && (
            <p className="h-success" role="status">
              {success}
            </p>
          )}
          <button className="h-button" disabled={busy}>
            {busy ? "Envoi…" : "Envoyer le rapport"}
          </button>
        </fieldset>
      </form>
      <section className="h-card">
        <div className="h-section-title">
          <h2>Historique des rapports</h2>
          <button onClick={resource.reload}>Actualiser</button>
        </div>
        <ResourceState {...resource} retry={resource.reload}>
          {resource.data && (
            <>
              {resource.data.items.length ? (
                resource.data.items.map((item) => (
                  <details className="h-report" key={item.id}>
                    <summary>
                      {item.type === "exceptionnel"
                        ? "Rapport exceptionnel"
                        : "Fin de service"}{" "}
                      · {item.date}
                    </summary>
                    {item.type === "exceptionnel" ? (
                      <>
                        <h3>{item.cause}</h3>
                        <p className="h-prewrap">{item.contenu}</p>
                      </>
                    ) : (
                      <p>
                        {item.entree} → {item.sortie} · Avec ordonnance :{" "}
                        {item.ordonnes} · Sans ordonnance : {item.nonOrdonnes}
                      </p>
                    )}
                  </details>
                ))
              ) : (
                <p className="h-empty">Aucun rapport enregistré.</p>
              )}
              <Pager {...resource.data} onPage={setPage} />
            </>
          )}
        </ResourceState>
      </section>
    </Shell>
  );
}
