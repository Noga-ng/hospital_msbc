import { useCallback, useState } from "react";
import { Link, useLocation, useParams } from "react-router";
import { FiArrowLeft, FiPrinter, FiFileText } from "react-icons/fi";

import { useAuth } from "../../Auth/UseAuth";

import formatDate from "../../service/formatDate";
import PhotoLink from "../../service/Setups/photoSetup";
import { attachmentSource } from "../../service/Setups/photoPath";
import { urlFile } from "../../service/Setups/NormalizeEnv";
import { hospitalApi } from "../../service/hospital/api";
import { labelsType } from "../../service/hospital/catalogue";
import { money } from "../../service/hospital/format";
import { ResourceState, Shell } from "./Shared";
import { useResource } from "./useResource";
import type { Prescription } from "../../service/hospital/contracts";
import type { DonneesFacture } from "../Consultations/FactureConsultation";
import FactureConsultation from "../Consultations/FactureConsultation";

const titresPatient: Record<string, string> = {
  titulaire: "Titulaire",
  conjoint: "Conjoint(e)",
  conjointes: "Conjoint(e)",
  enfant: "Enfant",
};

function safeUrl(value?: string | null): string | undefined {
  const source = value?.trim();

  if (!source) return;

  // Ne pas interpréter un simple nom de fichier comme une URL.
  if (!/^(https?:\/\/|\/(?!\/)|blob:)/i.test(source)) return;

  try {
    const url = new URL(source, document.baseURI);

    if (url.protocol === "blob:" && url.origin === window.location.origin) {
      return url.href;
    }

    return ["https:", "http:"].includes(url.protocol) ? url.href : undefined;
  } catch {
    return undefined;
  }
}

export default function PrescriptionDetail({
  ordonnance = false,
}: {
  ordonnance?: boolean;
}) {
  const { user } = useAuth();
  const [factureOuverte, setFactureOuverte] = useState<string | null>(null);
  const { id = "" } = useParams();
  const { state } = useLocation();

  const resource = useResource(
    useCallback(
      (idMember: number | string, signal: AbortSignal) =>
        ordonnance
          ? hospitalApi.prescription(idMember as string, signal)
          : hospitalApi.consultation<Prescription>(idMember as string, signal),
      [ordonnance],
    ),
    id,
  );

  const item = resource.data;

  const retour = state?.depuisHistorique
    ? "/historique/consultations"
    : ordonnance
      ? "/ordonnances"
      : item
        ? "/membres/" + encodeURIComponent(item.titulaire)
        : "/membres";

  const patient =
    item?.patient?.trim() ||
    [item?.noms, item?.prenoms].filter(Boolean).join(" ") ||
    "Patient non renseigné";

  const titre = item?.titre === "conjointes" ? "conjoint" : item?.titre;

  const photo =
    item?.photo &&
    (titre === "titulaire" || titre === "conjoint" || titre === "enfant")
      ? PhotoLink(titre, item.photo)
      : undefined;

  const avecOrdonnance =
    item?.avecOrdonnance ?? Boolean(item?.ordonnance?.trim());

  // Réutilise les articles enregistrés, sans consulter le catalogue actuel.
  const facture: DonneesFacture | null = item
    ? {
        reference: `${item.reference}/MSBC-ref`,
        etablissement: user?.groupes || "Établissement connecté",
        ...(user?.photo?.trim()
          ? { logoEtablissement: PhotoLink("hospital", user.photo.trim()) }
          : {}),
        patient,
        identifiant: `${item.identifiant}${
          titre === "titulaire"
            ? "/MSBC-TM"
            : titre === "conjoint"
              ? "/MSBC-conj"
              : titre === "enfant"
                ? "/MSBC-enf"
                : ""
        }`,
        date: item.date,
        lignes: (item.lignes ?? []).map((ligne, index) => ({
          // Index valable ici : le détail enregistré est en lecture seule.
          id: `${ligne.articleId ?? "manuel"}-${index}`,
          type: ligne.type,
          libelle: ligne.libelle,
          unite: ligne.unite,
          dci: ligne.dci ?? null,
          presentation: ligne.presentation ?? null,
          quantite: Number(ligne.quantite),
          prixUnitaire: Number(ligne.prixUnitaire),
          ...(ligne.montant != null ? { montant: Number(ligne.montant) } : {}),
        })),
      }
    : null;

  const justificatifs = [
    { label: "Reçu / facture", fichier: item?.facture, kind: "facture" as const },
    { label: "Ordonnance médicale", fichier: item?.ordonnance, kind: "ordonnance" as const },
  ].filter(({ fichier }) => Boolean(fichier?.trim())).map(doc => ({ ...doc, url: safeUrl(attachmentSource(doc.fichier ?? "", urlFile, doc.kind)) }));

  return (
    <Shell
      title={
        ordonnance ? "Détail de l’ordonnance" : "Détail de la consultation"
      }
      subtitle={
        item
          ? `Référence : ${item.reference}/MSBC-ref`
          : "Dossier enregistré"
      }
      actions={
        <>
          <Link className="h-button secondary" to={retour}>
            <FiArrowLeft />

            {state?.depuisHistorique
              ? "Retour à l’historique"
              : ordonnance
                ? "Retour à la liste"
                : "Retour au dossier"}
          </Link>

          {item && (
            <>
              <button
                type="button"
                className="h-button secondary"
                onClick={() => window.print()}
              >
                <FiPrinter />
                Imprimer le dossier
              </button>
              <button
                type="button"
                className="h-button"
                onClick={() => setFactureOuverte(id)}
              >
                <FiPrinter />
                Facture 75/80 mm
              </button>
            </>
          )}
        </>
      }
    >
      {facture && factureOuverte === id && (
        <FactureConsultation
          facture={facture}
          onClose={() => setFactureOuverte(null)}
        />
      )}
      <ResourceState {...resource} retry={resource.reload}>
        {item && (
          <article className="h-card h-print">
            {/* IDENTIFICATION DE LA CONSULTATION */}

            <div className="h-section-title">
              <div>
                <h2>
                  {ordonnance ? "Ordonnance" : "Consultation"}
                  {" N° "}
                  {item.reference}/MSBC-ref
                </h2>

                <span className="h-muted">{formatDate(item.date)}</span>
              </div>

              <span
                className={`rounded-full px-3 py-1 text-xs font-semibold ${
                  avecOrdonnance
                    ? "bg-emerald-100 text-emerald-700"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
                {avecOrdonnance ? "Avec ordonnance" : "Sans ordonnance"}
              </span>
            </div>

            {/* IDENTIFICATION DU PATIENT */}

            <section className="my-5 rounded-xl border border-emerald-100 bg-emerald-50 p-4">
              <div className="flex flex-wrap items-center gap-4">
                <div className="grid size-24 shrink-0 place-items-center overflow-hidden rounded-xl bg-emerald-100 text-2xl font-bold text-emerald-700">
                  {photo ? (
                    <img
                      src={photo}
                      alt={`${patient.charAt(0).toUpperCase()}`}
                      className="size-full object-cover flex items-center-safe justify-center-safe font-black text-3xl"
                    />
                  ) : (
                    patient.charAt(0).toUpperCase()
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <span className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
                    Patient
                  </span>

                  <h2 className="mt-1 wrap-break-word text-xl font-bold text-slate-900">
                    {patient}
                  </h2>

                  <p className="text-sm text-slate-600">
                    {`${item.identifiant}${titre === "conjoint" ? "/MSBC-conj" : titre === "titulaire" ? "/MSBC-TM" : "/MSBC-enf"}`}
                  </p>

                  <span className="mt-2 inline-block rounded-md bg-white px-2 py-1 text-xs font-medium text-emerald-700">
                    {titresPatient[item.titre ?? ""] ??
                      item.titre ??
                      "Non renseigné"}
                  </span>
                </div>
              </div>
            </section>

            {/* INFORMATIONS PERSONNELLES */}

            <dl className="h-details">
              {[
                ["Identifiant", item.identifiant],
                [
                  "Identifiant titulaire",
                  `${item.titulaire}/MSBC-TM`,
                ],
                [
                  "CIN",
                  item.cin !== null ? item.cin : null,
                ],
                [
                  "Date de naissance",
                  item.naissance ? formatDate(item.naissance) : null,
                ],
                ["Téléphone", item.telephone],
                ["Date de consultation", formatDate(item.date, "long")],
              ].map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value || "Non renseigné"}</dd>
                </div>
              ))}
            </dl>

            {/* MOTIF DE LA CONSULTATION */}

            <section className="my-5">
              <h3>Motif de la consultation</h3>

              <p className="h-prewrap mt-2 rounded-lg bg-slate-50 p-4">
                {item.cause || "Aucun motif renseigné."}
              </p>
            </section>

            {/* SOINS ET MÉDICAMENTS */}

            <section className="my-5">
              <h3>Soins et médicaments</h3>

              {item.lignes?.length ? (
                <div className="h-table-scroll mt-3">
                  <table className="h-table">
                    <thead>
                      <tr>
                        <th>Désignation</th>
                        <th>Type</th>
                        <th>Unité</th>
                        <th>Prix unitaire</th>
                        <th>Quantité</th>
                        <th>Montant</th>
                      </tr>
                    </thead>

                    <tbody>
                      {item.lignes.map((ligne, index) => (
                        <tr key={`${ligne.articleId ?? "manuel"}-${index}`}>
                          <td>
                            <strong>{ligne.libelle}</strong>

                            {ligne.dci && (
                              <small className="block text-slate-500">
                                DCI : {ligne.dci}
                              </small>
                            )}

                            {ligne.presentation && (
                              <small className="block text-slate-500">
                                {ligne.presentation}
                              </small>
                            )}
                          </td>

                          <td>
                            <span className={`clinic-kind ${ligne.type}`}>
                              {labelsType[ligne.type]}
                            </span>
                          </td>

                          <td>{ligne.unite}</td>

                          <td>{money(Number(ligne.prixUnitaire))}</td>

                          <td>{ligne.quantite}</td>

                          <td>
                            <strong>{money(Number(ligne.montant))}</strong>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="h-muted">Aucun détail des articles disponible.</p>
              )}
            </section>

            {/* MONTANT TOTAL */}

            <div className="clinic-receipt-total">
              <div>
                <span>Total de la consultation</span>

                <small className="block text-slate-500">
                  {item.lignes?.length ?? 0} ligne(s) enregistrée(s)
                </small>
              </div>

              <strong>{money(Number(item.montant))}</strong>
            </div>

            {/* PIÈCES JUSTIFICATIVES */}

            <section className="mt-6">
              <h3>Pièces justificatives</h3>

              {justificatifs.length ? (
                <div className="h-form-grid mt-3">
                  {justificatifs.map(({ label, url }) => (
                    <section
                      key={label}
                      className="rounded-xl border border-slate-200 p-4"
                    >
                      <div className="mb-3 flex items-center gap-2">
                        <FiFileText className="text-emerald-700" />

                        <strong>{label}</strong>
                      </div>

                      {url ? <a href={url} target="_blank" rel="noopener noreferrer">
                        {/\.pdf(?:[?#]|$)/i.test(url) ? <div className="grid h-32 place-items-center rounded-lg bg-slate-50"><FiFileText size={40} /></div> : <img className="h-attachment" src={url} alt={label} />}
                        <span className="mt-2 block text-sm font-medium text-emerald-700">Ouvrir le document</span>
                      </a> : <p role="alert">Document indisponible.</p>}
                    </section>
                  ))}
                </div>
              ) : (
                <p className="h-muted mt-2">
                  Aucune pièce justificative enregistrée.
                </p>
              )}
            </section>
          </article>
        )}
      </ResourceState>
    </Shell>
  );
}
