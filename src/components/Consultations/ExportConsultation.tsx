import ExcelJS from "exceljs";

import type {
  PrescriptionResume,
} from "../../service/hospital/contracts";

import { money } from "../../service/hospital/format";
import formatDate from "../../service/formatDate";

export interface InformationsRapport {
  etablissement: string;
  periode: string;
  beneficiaire: string;
  ordonnance: string;
  recherche: string;
}

export const labelsTitre: Record<string, string> = {
  titulaire: "Titulaire",
  conjoint: "Conjoint(e)",
  conjointes: "Conjoint(e)",
  enfant: "Enfant",
};

const colonnes = [
  "N°",
  "Référence",
  "Identifiant",
  "Bénéficiaire",
  "Type",
  "Date",
  "Ordonnance",
  "Montant (Ar)",
];

/* =====================================================
 * NORMALISATION DES DONNÉES
 * ===================================================== */

function construireLignes(items: PrescriptionResume[]) {
  return items.map((item, index) => ({
    numero: index + 1,

    reference: String(item.reference),

    identifiant: String(item.identifiant),

    patient:
      item.patient?.trim() ||
      [item.noms, item.prenoms]
        .filter(Boolean)
        .join(" ") ||
      "Non renseigné",

    titre:
      labelsTitre[item.titre ?? ""] ??
      "Non renseigné",

    date: item.date.slice(0, 10),

    ordonnance: (
      item.avecOrdonnance ??
      Boolean(item.ordonnance?.trim())
    )
      ? "Oui"
      : "Non",

    montant: Number(item.montant),
  }));
}

function informations(
  info: InformationsRapport,
): string[] {
  return [
    `Période : ${info.periode}`,
    `Type de bénéficiaire : ${info.beneficiaire}`,
    `Ordonnance : ${info.ordonnance}`,
    `Recherche : ${info.recherche}`,
  ];
}

/* =====================================================
 * EXPORTATION EXCEL
 * ===================================================== */

export async function exporterConsultations(
  items: PrescriptionResume[],
  info: InformationsRapport,
): Promise<void> {
  if (!items.length) return;

  const workbook = new ExcelJS.Workbook();

  workbook.creator = "MSBC";
  workbook.created = new Date();

  const sheet = workbook.addWorksheet("Consultations", {
    pageSetup: {
      paperSize: 9,
      orientation: "landscape",
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
      margins: {
        left: 0.3,
        right: 0.3,
        top: 0.5,
        bottom: 0.5,
        header: 0.2,
        footer: 0.2,
      },
    },
  });

  const lignes = construireLignes(items);

  const montantTotal = lignes.reduce(
    (somme, ligne) => somme + ligne.montant,
    0,
  );

  const avecOrdonnance = lignes.filter(
    (ligne) => ligne.ordonnance === "Oui",
  ).length;

  sheet.columns = [
    { key: "numero", width: 7 },
    { key: "reference", width: 23 },
    { key: "identifiant", width: 24 },
    { key: "patient", width: 36 },
    { key: "titre", width: 18 },
    { key: "date", width: 17 },
    { key: "ordonnance", width: 16 },
    { key: "montant", width: 20 },
  ];

  /* EN-TÊTE PRINCIPAL */

  sheet.mergeCells("A1:H1");

  const titre = sheet.getCell("A1");

  titre.value = "MSBC — LISTE DES CONSULTATIONS";

  titre.font = {
    name: "Arial",
    bold: true,
    size: 18,
    color: { argb: "FFFFFFFF" },
  };

  titre.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF047857" },
  };

  titre.alignment = {
    horizontal: "center",
    vertical: "middle",
  };

  sheet.getRow(1).height = 38;

  /* ÉTABLISSEMENT */

  sheet.mergeCells("A2:H2");

  sheet.getCell("A2").value = info.etablissement;

  sheet.getCell("A2").font = {
    name: "Arial",
    size: 14,
    bold: true,
    color: { argb: "FF0F172A" },
  };

  sheet.getRow(2).height = 27;

  /* FILTRES APPLIQUÉS */

  informations(info).forEach((texte, index) => {
    const numero = index + 3;

    sheet.mergeCells(`A${numero}:H${numero}`);

    const cell = sheet.getCell(`A${numero}`);

    cell.value = texte;

    cell.font = {
      name: "Arial",
      size: 11,
      color: { argb: "FF475569" },
    };

    cell.alignment = {
      vertical: "middle",
      wrapText: true,
    };

    sheet.getRow(numero).height = 22;
  });

  /* RÉCAPITULATIF */

  sheet.mergeCells("A7:H7");

  sheet.getCell("A7").value =
    `${items.length} consultation(s) — ` +
    `${avecOrdonnance} avec ordonnance`;

  sheet.getCell("A7").font = {
    bold: true,
    color: { argb: "FF047857" },
  };

  sheet.getRow(7).height = 24;

  sheet.mergeCells("A8:H8");

  sheet.getCell("A8").value =
    `Montant total : ${money(montantTotal)}`;

  sheet.getCell("A8").font = {
    bold: true,
    size: 13,
    color: { argb: "FF047857" },
  };

  sheet.getRow(8).height = 25;

  /* EN-TÊTE DU TABLEAU */

  const header = sheet.getRow(10);

  header.values = colonnes;

  header.height = 28;

  header.eachCell((cell) => {
    cell.font = {
      name: "Arial",
      bold: true,
      color: { argb: "FFFFFFFF" },
    };

    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF047857" },
    };

    cell.alignment = {
      vertical: "middle",
      horizontal: "center",
    };
  });

  /* DONNÉES FILTRÉES */

  lignes.forEach((ligne, index) => {
    const row = sheet.addRow({
      ...ligne,
      date: new Date(`${ligne.date}T00:00:00Z`),
    });

    row.height = Math.max(
      24,
      Math.ceil(ligne.patient.length / 34) * 15,
    );

    row.eachCell((cell) => {
      cell.font = {
        name: "Arial",
        size: 11,
        color: { argb: "FF0F172A" },
      };

      cell.alignment = {
        vertical: "middle",
        wrapText: true,
      };

      cell.border = {
        bottom: {
          style: "thin",
          color: { argb: "FFE2E8F0" },
        },
      };

      if (index % 2 === 0) {
        cell.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: "FFF0FDF4" },
        };
      }
    });

    // Conserver les références et identifiants en texte.

    row.getCell(2).numFmt = "@";
    row.getCell(3).numFmt = "@";

    // Date Excel.

    row.getCell(6).numFmt = "dd/mm/yyyy";

    // Montant numérique.

    row.getCell(8).numFmt = '#,##0.## "Ar"';

    row.getCell(8).alignment = {
      horizontal: "right",
      vertical: "middle",
    };
  });

  /* MONTANT TOTAL */

  const derniereLigne = 10 + lignes.length;

  const totalRow = sheet.addRow([
    "",
    "",
    "",
    "",
    "",
    "",
    "TOTAL",
    {
      formula: `SUM(H11:H${derniereLigne})`,
      result: montantTotal,
    },
  ]);

  totalRow.height = 30;

  totalRow.eachCell(
    { includeEmpty: true },
    (cell) => {
      cell.font = {
        bold: true,
        size: 12,
        color: { argb: "FF047857" },
      };

      cell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FFD1FAE5" },
      };

      cell.border = {
        top: {
          style: "medium",
          color: { argb: "FF047857" },
        },
      };
    },
  );

  totalRow.getCell(8).numFmt = '#,##0.## "Ar"';

  /* CONFIGURATION EXCEL */

  sheet.autoFilter = {
    from: "A10",
    to: `H${derniereLigne}`,
  };

  sheet.views = [
    {
      state: "frozen",
      ySplit: 10,
      showGridLines: false,
    },
  ];

  sheet.pageSetup.printTitlesRow = "10:10";

  sheet.pageSetup.printArea =
    `A1:H${totalRow.number}`;

  /* TÉLÉCHARGEMENT */

  const buffer = await workbook.xlsx.writeBuffer();

  const blob = new Blob(
    [new Uint8Array(buffer)],
    {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    },
  );

  const url = URL.createObjectURL(blob);

  const link = document.createElement("a");

  link.href = url;

  link.download =
    `MSBC-consultations-${new Date()
      .toISOString()
      .slice(0, 10)}.xlsx`;

  document.body.appendChild(link);

  link.click();
  link.remove();

  window.setTimeout(
    () => URL.revokeObjectURL(url),
    1000,
  );
}

/* =====================================================
 * IMPRESSION DE LA LISTE
 * ===================================================== */

export function imprimerConsultations(
  items: PrescriptionResume[],
  info: InformationsRapport,
): void {
  if (!items.length) return;

  const popup = window.open(
    "",
    "_blank",
    "width=1200,height=850",
  );

  if (!popup) {
    throw new Error(
      "La fenêtre d’impression a été bloquée.",
    );
  }

  popup.opener = null;

  const doc = popup.document;

  const lignes = construireLignes(items);

  const montantTotal = lignes.reduce(
    (somme, ligne) => somme + ligne.montant,
    0,
  );

  const avecOrdonnance = lignes.filter(
    (ligne) => ligne.ordonnance === "Oui",
  ).length;

  doc.title = "MSBC — Liste des consultations";

  doc.documentElement.lang = "fr";

  const style = doc.createElement("style");

  style.textContent = `
    @page {
      size: A4 landscape;
      margin: 12mm;
    }

    * {
      box-sizing: border-box;
    }

    body {
      margin: 0;
      padding: 20px;
      font-family: Arial, sans-serif;
      font-size: 11px;
      color: #0f172a;
      background: white;
    }

    header {
      text-align: center;
      border-bottom: 2px solid #047857;
      padding-bottom: 14px;
      margin-bottom: 16px;
    }

    h1 {
      margin: 4px 0;
      color: #047857;
      font-size: 23px;
    }

    h2 {
      font-size: 16px;
      margin: 10px 0;
    }

    p {
      margin: 4px 0;
    }

    .informations {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 6px 15px;
      margin-bottom: 15px;
    }

    .informations p {
      overflow-wrap: anywhere;
    }

    .recapitulatif {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 12px;
      background: #f0fdf4;
      border: 1px solid #a7f3d0;
      border-radius: 5px;
      padding: 10px;
      margin-bottom: 16px;
    }

    .recapitulatif strong {
      color: #047857;
      font-size: 15px;
      display: block;
      margin-top: 4px;
    }

    table {
      width: 100%;
      border-collapse: collapse;
      table-layout: auto;
    }

    thead {
      display: table-header-group;
    }

    th {
      background: #047857;
      color: #ffffff;
      text-align: left;
      font-size: 11px;
      font-weight: bold;
    }

    th, td {
      padding: 8px 6px;
      border: 1px solid #cbd5e1;
      vertical-align: middle;
      overflow-wrap: anywhere;
    }

    tr {
      break-inside: avoid;
      page-break-inside: avoid;
    }

    tbody tr:nth-child(even) {
      background: #f0fdf4;
    }

    td:last-child {
      text-align: right;
      white-space: nowrap;
    }

    .total {
      background: #d1fae5 !important;
      color: #047857;
      font-weight: bold;
      font-size: 13px;
    }

    .total td {
      border-top: 2px solid #047857;
      padding: 12px 8px;
    }

    footer {
      margin-top: 18px;
      padding-top: 10px;
      border-top: 1px solid #cbd5e1;
      font-size: 10px;
      color: #475569;
    }

    @media print {
      body {
        padding: 0;
        print-color-adjust: exact;
        -webkit-print-color-adjust: exact;
      }
    }
  `;

  doc.head.appendChild(style);

  // Création sécurisée des éléments HTML.

  function ajouterTexte(
    parent: HTMLElement,
    tag: string,
    texte: string,
  ): HTMLElement {
    const element = doc.createElement(tag);

    element.textContent = texte;

    parent.appendChild(element);

    return element;
  }

  /* EN-TÊTE DU RAPPORT */

  const header = doc.createElement("header");

  ajouterTexte(
    header,
    "h1",
    "MSBC — TOAMASINA",
  );

  ajouterTexte(
    header,
    "p",
    "Mutuelle de Santé à Base Communautaire",
  );

  ajouterTexte(
    header,
    "h2",
    info.etablissement,
  );

  ajouterTexte(
    header,
    "h2",
    "LISTE DES CONSULTATIONS",
  );

  doc.body.appendChild(header);

  /* FILTRES APPLIQUÉS */

  const details = doc.createElement("section");

  details.className = "informations";

  informations(info).forEach((texte) => {
    ajouterTexte(details, "p", texte);
  });

  doc.body.appendChild(details);

  /* RÉCAPITULATIF FINANCIER */

  const recapitulatif = doc.createElement("section");

  recapitulatif.className = "recapitulatif";

  [
    {
      label: "Nombre de consultations",
      value: String(items.length),
    },
    {
      label: "Avec ordonnance",
      value: String(avecOrdonnance),
    },
    {
      label: "Montant total",
      value: money(montantTotal),
    },
  ].forEach(({ label, value }) => {
    const bloc = doc.createElement("div");

    ajouterTexte(bloc, "span", label);
    ajouterTexte(bloc, "strong", value);

    recapitulatif.appendChild(bloc);
  });

  doc.body.appendChild(recapitulatif);

  /* TABLEAU */

  const table = doc.createElement("table");

  const thead = table.createTHead();

  const headerRow = thead.insertRow();

  colonnes.forEach((label) => {
    const th = doc.createElement("th");

    th.textContent = label;

    headerRow.appendChild(th);
  });

  const tbody = table.createTBody();

  lignes.forEach((ligne) => {
    const row = tbody.insertRow();

    const valeurs = [
      String(ligne.numero),
      ligne.reference,
      ligne.identifiant,
      ligne.patient,
      ligne.titre,
      formatDate(ligne.date),
      ligne.ordonnance,
      money(ligne.montant),
    ];

    valeurs.forEach((value) => {
      row.insertCell().textContent = value;
    });
  });

  /* TOTAL GÉNÉRAL */

  const totalRow = tbody.insertRow();

  totalRow.className = "total";

  const labelTotal = totalRow.insertCell();

  labelTotal.colSpan = 7;

  labelTotal.textContent = "MONTANT TOTAL";

  totalRow.insertCell().textContent =
    money(montantTotal);

  doc.body.appendChild(table);

  /* PIED DE PAGE */

  const footer = doc.createElement("footer");

  ajouterTexte(
    footer,
    "p",
    `Document généré le ${new Date().toLocaleString(
      "fr-FR",
      {
        timeZone: "Indian/Antananarivo",
      },
    )}`,
  );

  ajouterTexte(
    footer,
    "p",
    "Document confidentiel — Usage interne MSBC.",
  );

  doc.body.appendChild(footer);

  /* LANCEMENT DE L'IMPRESSION */

  popup.addEventListener(
    "afterprint",
    () => popup.close(),
    { once: true },
  );

  popup.focus();
  popup.print();
}