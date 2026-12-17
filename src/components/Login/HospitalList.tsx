import { motion, AnimatePresence } from "framer-motion";
import { useMemo, useState } from "react";
import type { Dispatch, ReactElement, SetStateAction } from "react";
import type { HospitalChoice } from "../../Response";
import PhotoLink from "../../service/Setups/photoSetup";
import MyProfile from "../../service/Setups/showProfile";

type Props = {
  annule: () => void;
  ListStr: HospitalChoice[];
  setId: Dispatch<SetStateAction<number | null>>;
  selectedId: number | null;
  submitting: boolean;
  administrateur?: {
    noms: string;
    fonction: string;
    type: string;
    photo?: string;
  };
  handlerConfirm: () => void;
  setError: Dispatch<SetStateAction<string>>;
  error: string;
};

export default function HospitalList({
  annule,
  ListStr,
  setId,
  selectedId,
  submitting,
  administrateur,
  handlerConfirm,
  setError,
  error,
}: Props): ReactElement {
  const [search, setSearch] = useState<string>("");
  const [photo, setPhoto] = useState<string>("");
  const [visible, setVisibility] = useState<boolean>(false);
  const [dirType, setDirType] = useState<"hospital" | "users">(
    "hospital",
  );

  const filteredList = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("fr");

    if (!query) return ListStr;

    return ListStr.filter((item) =>
      [item.noms, item.identifiant, item.responsable].some((value) =>
        String(value ?? "")
          .toLocaleLowerCase("fr")
          .includes(query),
      ),
    );
  }, [ListStr, search]);

  const selected = ListStr.find((item) => item.id === selectedId);

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: "easeOut" }}
      className="login-form-container w-full! max-w-xl
        overflow-hidden rounded-3xl border border-slate-200
        bg-white shadow-xl shadow-slate-900/5"
    >
      <MyProfile
        photo={photo}
        setting={setVisibility}
        visible={visible}
        type={dirType}
      />
      {/* En-tête */}
      <header className="border-b border-slate-100 px-6 py-6">
        <div className="mb-5 flex items-center gap-3">
          <div
            className="flex size-12 shrink-0 items-center
            justify-center rounded-2xl bg-blue-50
            text-green-700"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              className="size-6"
              aria-hidden="true"
            >
              <rect x="3" y="3" width="18" height="18" rx="3" />
              <path d="M8 8h8M8 12h8M8 16h4" />
            </svg>
          </div>

          <div>
            <h2
              className="text-xl font-extrabold tracking-tight
              text-slate-800"
            >
              Choisir l’établissement
            </h2>
            <p className="text-xs text-slate-500">
              Sélectionnez votre espace de travail
            </p>
          </div>
        </div>

        {administrateur && (
          <div
            className="flex items-center gap-3 rounded-2xl
            border border-slate-100 bg-slate-50 p-3"
          >
            {administrateur.photo ? (
              <div className="block size-10 rounded-xl shrink-0 cursor-pointer overflow-hidden">
                <img
                  src={PhotoLink("users", administrateur.photo)}
                  alt={administrateur.noms.charAt(0).toUpperCase()}
                  onClick={() => {
                    setDirType("users");
                    setPhoto(administrateur.photo ?? "");
                    setVisibility(true);
                  }}
                  className="flex w-full h-full object-cover items-center-safe 
                justify-center-safe text-2xl font-black bg-green-600 text-white"
                />
              </div>
            ) : (
              <div
                className="flex size-10 shrink-0 items-center
              justify-center rounded-xl bg-green-600
              text-sm font-bold text-white"
              >
                {administrateur.noms.charAt(0).toUpperCase()}
              </div>
            )}

            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-slate-800">
                {administrateur.noms}
              </p>
              <p className="truncate text-xs text-slate-500">
                {administrateur.fonction}
              </p>
            </div>

            <span
              className="ml-auto rounded-lg bg-blue-100
              px-2 py-1 text-[10px] font-bold text-green-700"
            >
              {administrateur.type}
            </span>
          </div>
        )}
      </header>

      {/* Recherche */}
      <section className="px-6 pt-5">
        <label
          htmlFor="hospital-search"
          className="mb-2 block text-xs font-semibold text-slate-600"
        >
          Rechercher un établissement
        </label>

        <div className="relative">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            className="pointer-events-none absolute left-3.5 top-1/2
              size-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-4-4" />
          </svg>

          <input
            id="hospital-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            disabled={submitting}
            placeholder="Nom, identifiant, responsable..."
            className="w-full rounded-xl border border-slate-200
              bg-slate-50 py-3 pl-10 pr-4 text-sm
              text-slate-800 outline-none transition
              placeholder:text-slate-400
              focus:border-green-500 focus:bg-white
              focus:ring-4 focus:ring-blue-500/10"
          />
        </div>

        <div className="mt-4 flex items-center justify-between">
          <h3
            className="text-xs font-bold uppercase
            tracking-wider text-slate-500"
          >
            Établissements disponibles
          </h3>
          <span
            className="rounded-full bg-slate-100
            px-2.5 py-1 text-[11px] font-bold text-slate-600"
          >
            {filteredList.length} / {ListStr.length}
          </span>
        </div>
      </section>

      {/* Liste */}
      <div
        className="max-h-80 min-h-32 space-y-2
        overflow-y-auto overscroll-contain px-6 py-4"
      >
        {filteredList.length === 0 ? (
          <div
            className="flex flex-col items-center
            justify-center py-12 text-center"
          >
            <div
              className="mb-3 flex size-12 items-center
              justify-center rounded-full bg-slate-100
              text-xl text-slate-400"
            >
              ?
            </div>
            <p className="text-sm font-bold text-slate-700">
              Aucun établissement trouvé
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Vérifiez votre recherche.
            </p>
          </div>
        ) : (
          filteredList.map((ctx) => {
            const isSelected = selectedId === ctx.id;

            return (
              <button
                key={ctx.id}
                type="button"
                disabled={submitting}
                aria-pressed={isSelected}
                onClick={() => {
                  setId(ctx.id);
                  setError("");
                }}
                className={`group flex w-full items-center gap-3
                  rounded-2xl border p-3.5 text-left
                  transition-all duration-200
                  focus-visible:outline-none cursor-pointer
                  focus-visible:ring-2 focus-visible:ring-green-500
                  disabled:cursor-wait disabled:opacity-70
                  ${
                    isSelected
                      ? "border-green-500 bg-blue-50 ring-2 ring-blue-500/10"
                      : "border-slate-200 bg-white hover:border-blue-200 hover:bg-slate-50"
                  }`}
              >
                {ctx.photo ? (
                  <div className="block size-10 rounded-xl shrink-0 overflow-hidden">
                    <img
                      src={PhotoLink("hospital", ctx.photo)}
                      onClick={() => {
                        setDirType("hospital");
                        setPhoto(ctx.photo ?? "");
                        setVisibility(true);
                      }}
                      alt={ctx.noms.charAt(0).toUpperCase()}
                      className={`flex w-full h-full object-cover items-center-safe 
                justify-center-safe text-2xl font-black ${
                  isSelected
                    ? "bg-green-600 text-white"
                    : "bg-slate-100 text-slate-600 group-hover:bg-blue-100"
                }`}
                    />
                  </div>
                ) : (
                  <div
                    className={`flex size-11 shrink-0 items-center
                    justify-center rounded-xl text-sm font-extrabold
                    transition-colors
                    ${
                      isSelected
                        ? "bg-green-600 text-white"
                        : "bg-slate-100 text-slate-600 group-hover:bg-blue-100"
                    }`}
                  >
                    {ctx.noms.charAt(0).toUpperCase()}
                  </div>
                )}

                <div className="min-w-0 flex-1">
                  <h4
                    className="truncate text-sm font-bold
                    text-slate-800"
                  >
                    {ctx.noms}
                  </h4>

                  <p
                    className="mt-1 truncate font-mono
                    text-[11px] text-slate-500"
                  >
                    {ctx.identifiant}
                  </p>

                  <p className="mt-1 truncate text-xs text-slate-500">
                    Responsable : {ctx.responsable || "Non renseigné"}
                  </p>
                </div>

                <div
                  className={`flex size-5 shrink-0 items-center
                    justify-center rounded-full border-2 transition
                    ${
                      isSelected
                        ? "border-green-600 bg-green-600"
                        : "border-slate-300"
                    }`}
                >
                  {isSelected && (
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="white"
                      strokeWidth="3"
                      className="size-3"
                      aria-hidden="true"
                    >
                      <path d="m5 12 4 4L19 6" />
                    </svg>
                  )}
                </div>
              </button>
            );
          })
        )}
      </div>

      {/* Messages */}
      <AnimatePresence>
        {error && (
          <motion.p
            role="alert"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="mx-6 mb-3 rounded-xl bg-red-50
              p-3 text-xs text-red-700"
          >
            {error}
          </motion.p>
        )}
      </AnimatePresence>

      {/* Actions */}
      <footer
        className="border-t border-slate-100
        bg-slate-50/70 px-6 py-5"
      >
        <div className="flex flex-col-reverse gap-3 sm:flex-row">
          <button
            type="button"
            disabled={submitting}
            onClick={annule}
            className="flex-1 rounded-xl border border-slate-200
              bg-white px-5 py-3 text-sm font-semibold cursor-pointer
              text-slate-600 transition hover:bg-slate-100
              focus-visible:outline-none focus-visible:ring-2
              focus-visible:ring-slate-400 disabled:opacity-50"
          >
            Annuler
          </button>

          <button
            type="button"
            disabled={!selected || submitting}
            onClick={handlerConfirm}
            className="flex-[1.5] rounded-xl bg-green-600
              px-5 py-3 text-sm font-bold text-white
              shadow-lg shadow-blue-600/15 transition
              hover:bg-green-700 cursor-pointer
              focus-visible:outline-none focus-visible:ring-2
              focus-visible:ring-green-500
              focus-visible:ring-offset-2
              disabled:cursor-not-allowed
              disabled:bg-slate-300 disabled:shadow-none"
          >
            <p className="text-white">
              {submitting ? "Connexion..." : "Continuer"}
            </p>
          </button>
        </div>

        <p className="mt-3 text-center text-[11px] text-slate-400">
          {selected
            ? `Établissement sélectionné : ${selected.noms}`
            : "Sélectionnez un établissement pour continuer"}
        </p>
      </footer>
    </motion.div>
  );
}
