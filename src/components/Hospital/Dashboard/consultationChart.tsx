import { useMemo, useState, type ReactElement } from "react";
import { FiCalendar, FiActivity, FiBarChart2 } from "react-icons/fi";

import ReactApexChart from "react-apexcharts";
import type { ApexOptions } from "apexcharts";

import type { ConsultationParJour } from "../../../service/hospital/contracts";

interface Props {
  annee: number;
  dateFin: string;
  consultations: ConsultationParJour[];
}

type Periode = "7" | "30" | "90" | "annee";

interface Point {
  x: number;
  y: number;
}

const JOUR = 86_400_000;

const periodes: { label: string; value: Periode }[] = [
  { label: "7 jours", value: "7" },
  { label: "30 jours", value: "30" },
  { label: "90 jours", value: "90" },
  { label: "Année", value: "annee" },
];

const nombre = (value: number): string =>
  value.toLocaleString("fr-FR", {
    maximumFractionDigits: 1,
  });

const formatJour = (timestamp: number): string =>
  new Intl.DateTimeFormat("fr-FR", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(timestamp);

export default function ConsultationChart({
  annee,
  dateFin,
  consultations,
}: Props): ReactElement {
  const [periode, setPeriode] = useState<Periode>("annee");

  /* =====================================================
   * CONSTRUCTION DES DONNÉES ANNUELLES
   * ===================================================== */

  const donneesAnnuelles = useMemo<Point[]>(() => {
    const statistiques = new Map<string, number>();

    for (const { date, total } of consultations ?? []) {
      const valeur = Number(total);

      if (!Number.isFinite(valeur) || valeur < 0) {
        continue;
      }

      statistiques.set(date, (statistiques.get(date) ?? 0) + valeur);
    }

    const debut = Date.UTC(annee, 0, 1);

    const fin = Math.min(
      Date.parse(`${dateFin}T00:00:00Z`),
      Date.UTC(annee, 11, 31),
    );

    if (!Number.isFinite(fin) || fin < debut) {
      return [];
    }

    const points: Point[] = [];

    for (let jour = debut; jour <= fin; jour += JOUR) {
      const date = new Date(jour).toISOString().slice(0, 10);

      points.push({
        x: jour,
        y: statistiques.get(date) ?? 0,
      });
    }

    return points;
  }, [annee, dateFin, consultations]);

  /* =====================================================
   * FILTRAGE DE LA PÉRIODE
   * ===================================================== */

  const points = useMemo(() => {
    if (periode === "annee") {
      return donneesAnnuelles;
    }

    return donneesAnnuelles.slice(-Number(periode));
  }, [donneesAnnuelles, periode]);

  /* =====================================================
   * INDICATEURS DE LA PÉRIODE
   * ===================================================== */

  const statistiques = useMemo(() => {
    const total = points.reduce((somme, point) => somme + point.y, 0);

    const pic = points.reduce(
      (maximum, point) => Math.max(maximum, point.y),
      0,
    );

    const moyenne = points.length ? total / points.length : 0;

    return {
      total,
      pic,
      moyenne,
    };
  }, [points]);

  /* =====================================================
   * CONFIGURATION DU GRAPHIQUE
   * ===================================================== */

  const options = useMemo<ApexOptions>(
    () => ({
      chart: {
        type: "area",
        fontFamily: "inherit",
        background: "transparent",
        foreColor: "#64748b",

        parentHeightOffset: 0,
        redrawOnParentResize: true,
        redrawOnWindowResize: true,

        zoom: {
          enabled: true,
          type: "x",
          autoScaleYaxis: true,
        },

        toolbar: {
          show: true,
          autoSelected: "zoom",

          tools: {
            download: true,
            selection: false,
            zoom: true,
            zoomin: true,
            zoomout: true,
            pan: true,
            reset: true,
          },

          export: {
            csv: {
              filename: `consultations-${annee}-${periode}`,
              headerCategory: "Date",
              headerValue: "Consultations",
              dateFormatter: (timestamp) =>
                new Date(timestamp).toISOString().slice(0, 10),
            },

            svg: {
              filename: `consultations-${annee}-${periode}`,
            },

            png: {
              filename: `consultations-${annee}-${periode}`,
            },
          },
        },

        animations: {
          enabled: false,
        },
      },

      colors: ["#059669"],

      stroke: {
        curve: "straight",
        width: periode === "annee" ? 1.8 : 2.5,
        lineCap: "round",
      },

      fill: {
        type: "gradient",

        gradient: {
          shadeIntensity: 0.2,
          inverseColors: true,
          opacityFrom: 0.28,
          opacityTo: 0.02,
          stops: [0, 100],
        },
      },

      dataLabels: {
        enabled: false,
      },

      markers: {
        size: periode === "7" ? 4 : 0,
        strokeWidth: 2,
        strokeColors: "#ffffff",

        hover: {
          size: 6,
        },
      },

      grid: {
        show: true,
        borderColor: "#e2e8f0",
        strokeDashArray: 4,

        xaxis: {
          lines: {
            show: false,
          },
        },

        yaxis: {
          lines: {
            show: true,
          },
        },

        padding: {
          top: 5,
          right: 12,
          bottom: 0,
          left: 8,
        },
      },

      xaxis: {
        type: "datetime",

        labels: {
          datetimeUTC: true,
          rotate: 0,
          hideOverlappingLabels: true,

          style: {
            fontSize: "11px",
            colors: "#64748b",
          },

          datetimeFormatter: {
            year: "yyyy",
            month: "MMM",
            day: "dd/MM",
            hour: "HH:mm",
          },
        },

        axisBorder: {
          show: false,
        },

        axisTicks: {
          show: false,
        },

        crosshairs: {
          show: true,

          stroke: {
            color: "#059669",
            width: 1,
            dashArray: 4,
          },
        },

        tooltip: {
          enabled: false,
        },
      },

      yaxis: {
        min: 0,
        decimalsInFloat: 0,
        forceNiceScale: true,

        labels: {
          style: {
            fontSize: "11px",
            colors: "#64748b",
          },
        },
      },

      tooltip: {
        enabled: true,
        theme: "light",
        shared: false,
        intersect: false,

        style: {
          fontSize: "12px",
        },

        x: {
          formatter: (value) =>
            new Intl.DateTimeFormat("fr-FR", {
              weekday: "long",
              day: "numeric",
              month: "long",
              year: "numeric",
              timeZone: "UTC",
            }).format(new Date(value)),
        },

        y: {
          formatter: (value) =>
            `${nombre(value ?? 0)} ${
              value === 1 ? "consultation" : "consultations"
            }`,
        },

        marker: {
          show: true,
        },
      },

      legend: {
        show: false,
      },

      noData: {
        text: "Aucune donnée disponible",

        style: {
          color: "#94a3b8",
          fontSize: "13px",
        },
      },

      responsive: [
        {
          breakpoint: 640,

          options: {
            chart: {
              toolbar: {
                show: true,
              },
            },

            grid: {
              padding: {
                left: 0,
                right: 5,
              },
            },

            xaxis: {
              labels: {
                style: {
                  fontSize: "10px",
                },
              },
            },
          },
        },
      ],
    }),
    [annee, periode],
  );

  const series = useMemo(
    () => [
      {
        name: "Consultations",
        data: points,
      },
    ],
    [points],
  );

  const premierJour = points.at(0);
  const dernierJour = points.at(-1);

  /* =====================================================
   * INTERFACE
   * ===================================================== */

  return (
    <div className="flex w-full min-w-0 flex-col gap-4 p-3 sm:p-4">
      {/* SÉLECTEUR DE PÉRIODE */}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
          <FiCalendar className="text-emerald-600" />

          {premierJour && dernierJour
            ? `${formatJour(premierJour.x)} – ${formatJour(dernierJour.x)} ${annee}`
            : `Année ${annee}`}
        </div>

        <div className="flex flex-wrap gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1">
          {periodes.map(({ label, value }) => (
            <button
              key={value}
              type="button"
              aria-pressed={periode === value}
              onClick={() => setPeriode(value)}
              className={`whitespace-nowrap rounded-lg px-3 py-1.5
                text-xs font-semibold transition-colors ${
                  periode === value
                    ? "bg-white text-emerald-700 shadow-sm"
                    : "text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* STATISTIQUES DE LA PÉRIODE */}

      <div className="grid grid-cols-3 gap-2 rounded-xl border border-slate-100 bg-slate-50/70 p-3">
        <div className="flex min-w-0 flex-col gap-1">
          <span className="text-xs text-slate-500">Consultations</span>

          <strong className="text-xl font-bold text-emerald-700 tabular-nums sm:text-2xl">
            {nombre(statistiques.total)}
          </strong>
        </div>

        <div className="flex min-w-0 flex-col gap-1 border-l border-slate-200 pl-3">
          <span className="text-xs text-slate-500">Moyenne / jour</span>

          <strong className="text-xl font-bold text-slate-800 tabular-nums sm:text-2xl">
            {nombre(statistiques.moyenne)}
          </strong>
        </div>

        <div className="flex min-w-0 flex-col gap-1 border-l border-slate-200 pl-3">
          <span className="text-xs text-slate-500">Pic journalier</span>

          <strong className="text-xl font-bold text-slate-800 tabular-nums sm:text-2xl">
            {nombre(statistiques.pic)}
          </strong>
        </div>
      </div>

      {/* GRAPHIQUE */}

      <div className="relative w-full min-w-0">
        {points.length ? (
          <ReactApexChart
            key={`${annee}-${periode}`}
            options={options}
            series={series}
            type="area"
            height={300}
            width="100%"
          />
        ) : (
          <div className="flex h-75 flex-col items-center justify-center gap-3 text-slate-400">
            <FiBarChart2 size={36} />

            <p className="text-sm">
              Aucune donnée disponible pour cette période.
            </p>
          </div>
        )}
      </div>

      {/* LÉGENDE */}

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
        <div className="flex items-center gap-2 text-xs font-medium text-slate-600">
          <span className="size-2.5 rounded-full bg-emerald-600" />
          Consultations enregistrées
        </div>

        <span className="flex items-center gap-1.5 text-xs text-slate-400">
          <FiActivity />
          {nombre(points.length)} jour(s) analysé(s)
        </span>
      </div>
    </div>
  );
}
