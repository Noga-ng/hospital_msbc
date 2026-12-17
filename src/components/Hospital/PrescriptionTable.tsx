import { Link } from "react-router";
import { FiArrowUpRight, FiFileText } from "react-icons/fi";

import { money } from "../../service/hospital/format";
import formatDate from "../../service/formatDate";

import type {
  PrescriptionResume,
} from "../../service/hospital/contracts";

const titresPatient: Record<string, string> = {
  titulaire: "Titulaire",
  conjoint: "Conjoint(e)",
  conjointes: "Conjoint(e)",
  enfant: "Enfant",
};

const couleursTitre: Record<string, string> = {
  titulaire: "bg-emerald-50 text-emerald-700",
  conjoint: "bg-blue-50 text-blue-700",
  conjointes: "bg-blue-50 text-blue-700",
  enfant: "bg-violet-50 text-violet-700",
};

export default function PrescriptionTable({
  items,
}: {
  items: PrescriptionResume[];
}) {
  if (!items.length) {
    return (
      <div className="flex min-h-48 flex-col items-center justify-center gap-3 p-5 text-center">
        <div className="grid size-14 place-items-center rounded-2xl bg-slate-100 text-slate-400">
          <FiFileText size={26} />
        </div>

        <h3 className="font-semibold text-slate-700">
          Aucune consultation trouvée
        </h3>

        <p className="text-sm text-slate-500">
          Aucun dossier ne correspond aux critères sélectionnés.
        </p>
      </div>
    );
  }

  return (
    <div className="h-table-scroll w-full min-w-0">
      <table className="h-table">
        <thead>
          <tr>
            <th>Référence</th>
            <th>Bénéficiaire</th>
            <th>Type</th>
            <th>Date</th>
            <th>Montant</th>
            <th>Ordonnance</th>
            <th>Dossier</th>
          </tr>
        </thead>

        <tbody>
          {items.map((item) => {
            const patient =
              item.patient?.trim() ||
              [item.noms, item.prenoms]
                .filter(Boolean)
                .join(" ") ||
              "Patient non renseigné";

            const titre = item.titre ?? "";

            const avecOrdonnance =
              item.avecOrdonnance ??
              Boolean(item.ordonnance?.trim());

            const suffixe =
              titre === "titulaire"
                ? "/MSBC-TM"
                : titre === "conjoint" ||
                    titre === "conjointes"
                  ? "/MSBC-conj"
                  : titre === "enfant"
                    ? "/MSBC-enf"
                    : "";

            return (
              <tr key={item.id}>
                <td>
                  <strong className="whitespace-nowrap">
                    {item.reference}
                  </strong>

                  <small>/MSBC-ref</small>
                </td>

                <td>
                  <strong>{patient}</strong>

                  <small className="whitespace-nowrap">
                    {item.identifiant}
                    {suffixe}
                  </small>
                </td>

                <td>
                  <span
                    className={`inline-flex whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-semibold ${
                      couleursTitre[titre] ??
                      "bg-slate-100 text-slate-500"
                    }`}
                  >
                    {titresPatient[titre] ??
                      "Non renseigné"}
                  </span>
                </td>

                <td className="whitespace-nowrap">
                  {formatDate(item.date)}
                </td>

                <td className="whitespace-nowrap">
                  <strong className="text-emerald-700 tabular-nums">
                    {money(Number(item.montant))}
                  </strong>
                </td>

                <td>
                  <span
                    className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ${
                      avecOrdonnance
                        ? "bg-emerald-100 text-emerald-700"
                        : "bg-slate-100 text-slate-500"
                    }`}
                  >
                    {avecOrdonnance && (
                      <FiFileText size={13} />
                    )}

                    {avecOrdonnance
                      ? "Disponible"
                      : "Absente"}
                  </span>
                </td>

                <td>
                  <Link
                    to={`/ordonnances/${encodeURIComponent(item.id)}`}
                    className="inline-flex items-center gap-1 whitespace-nowrap font-semibold text-emerald-700 hover:text-emerald-900"
                    aria-label={`Consulter le dossier de ${patient}`}
                  >
                    Consulter
                    <FiArrowUpRight size={16} />
                  </Link>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}