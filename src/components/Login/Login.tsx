import { useEffect, useState, type ReactElement } from "react";
import {
  FiArrowLeft,
  FiLock,
  FiShield,
  FiUsers,
  FiHome,
  FiCheckCircle,
  FiLogIn,
  FiEyeOff,
  FiEye,
} from "react-icons/fi";
import { Link, useNavigate } from "react-router";
import { motion, AnimatePresence } from "framer-motion";

import { useAuth } from "../../Auth/UseAuth";
import msbc from "../../assets/images/msbc.jpg";
import type {
  SessionResponse,
  HospitalChoice,
  UsersFullName,
  VerificationResponse,
} from "../../Response";
import {
  application_type,
  creationAccessEndpoint,
  endPointVerification,
} from "../../service/Setups/NormalizeEnv";
import HospitalList from "./HospitalList";
import login from "../../service/apis/AuthLogin";
import { accountType, positiveId } from "../../Auth/session";
import client from "../../service/Client";
import LoginError from "./LoginError";
import { LuIdCard, LuPhone } from "react-icons/lu";
import { notify } from "../../service/Setups/setups";

const accountChoices = [
  {
    value: "administrateur",
    label: "Administrateur MSBC",
    icon: FiShield,
  },
  {
    value: "sous_users",
    label: "Utilisateurs",
    icon: FiUsers,
  },
  {
    value: "hospital",
    label: "Établissement",
    icon: FiHome,
  },
] as const;

type LoginAccountType = (typeof accountChoices)[number]["value"];

const pageVariants = {
  hidden: { opacity: 0, x: 25 },
  visible: {
    opacity: 1,
    x: 0,
    transition: { duration: 0.35, ease: "easeOut" as const },
  },
  exit: {
    opacity: 0,
    x: -20,
    transition: { duration: 0.2 },
  },
};

export default function Login(): ReactElement {
  const navigate = useNavigate();
  const { authenticated, checkSession } = useAuth();

  const [telephone, setTelephone] = useState("");
  const [hospitalName, setHospitalName] = useState("");
  const [password, setPassword] = useState("");
  const [cin, setCin] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(false);
  const [typeUsers, setTypeUsers] = useState<LoginAccountType | "">("");
  const isHospital = typeUsers === "hospital";

  const [loading, setLoading] = useState(false);
  const [submitting, setSubmit] = useState(false);
  const [error, setError] = useState("");

  const [admin, setAdmin] = useState<"administrateur" | null>(null);
  const [hospitals, setHospitals] = useState<HospitalChoice[]>([]);
  const [selectedId, setId] = useState<number | null>(null);
  const [creating, setCreating] = useState(false);

  const emptyUsers: UsersFullName = {
    noms: "",
    prenoms: "",
    fonction: "",
    photo: "",
  };

  const [user, setUser] = useState<UsersFullName>(emptyUsers);

  const destination ="/espace";

  useEffect(() => {
    if (authenticated) navigate(destination, { replace: true });
  }, [authenticated, destination, navigate]);

  const sessionRedirect = async () => {
    if (!(await checkSession()))
      setError(
        "La connexion a été reçue, mais le serveur n’a pas confirmé la session.",
      );
  };

  const handleSubmit = async (
    event: React.SubmitEvent<HTMLFormElement>,
  ): Promise<void> => {
    event.preventDefault();

    if (loading) return;

    if (!typeUsers) {
      setError("Sélectionnez un type de compte.");
      return;
    }

    const identifier = isHospital ? hospitalName.trim() : telephone.trim();

    if (!identifier) {
      setError(
        isHospital
          ? "Renseignez le nom de l’établissement."
          : "Renseignez votre numéro de téléphone.",
      );
      return;
    }

    const identity = {
      telephone: isHospital ? "" : identifier,
      hospitalName: isHospital ? identifier : "",
    };

    setLoading(true);
    setError("");

    try {
      if (!endPointVerification) {
        throw new Error(
          "Impossible de se connecter : endpoint de connexion manquant.",
        );
      }

      const response = await client.post<VerificationResponse>(
        `/${endPointVerification}`,
        {
          ...identity,
          cin,
          remember,
          password,
          type: application_type,
          type_users: typeUsers,
        },
        {
          credentials: "include",
          notifyUnauthorized: false,
        },
      );

      const data = response.data;

      if (!response.ok || data?.status !== true) {
        setError(data?.message ?? `Connexion refusée (${response.status}).`);
        return;
      }

      if (!accountType(data.type) || data.type !== typeUsers)
        throw new Error("Type de compte non reconnu.");

      if (data.type === "administrateur") {
        const available = data.hospitals ?? [];
        setHospitals(
          available.flatMap((item) => {
            const id = positiveId(item.id);
            return id ? [{ ...item, id }] : [];
          }),
        );

        if (data.users) {
          setUser(data.users);
        }

        setAdmin("administrateur");
        return;
      }

      const facilityId = positiveId(data.hospitalId);
      if (!facilityId) throw new Error("Établissement non renseigné par le serveur.");
      await login({
        ...identity,
        cin,
        password,
        remember,
        type: data.type,
        hospitalId: facilityId,
      });

      await sessionRedirect();
    } catch (loginError: unknown) {
      setError(
        loginError instanceof Error
          ? loginError.message
          : "Impossible de se connecter au serveur.",
      );
    } finally {
      setLoading(false);
    }
  };

  const handleConfirm = async (): Promise<void> => {
    if (
      submitting ||
      !selectedId ||
      !hospitals.some((item) => item.id === selectedId)
    )
      return;

    setSubmit(true);
    setError("");

    try {
      await login({
        telephone: telephone.trim(),
        cin,
        type: admin ?? "administrateur",
        remember,
        password,
        hospitalId: selectedId,
        hospitalName: "",
      });

      await sessionRedirect();
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Impossible de confirmer cette connexion.",
      );
    } finally {
      setSubmit(false);
    }
  };

  const handleCreate = async (): Promise<void> => {
    if (creating || submitting || admin !== "administrateur") return;

    setCreating(true);
    setError("");

    try {
      const response = await client.post<SessionResponse<unknown>>(
        creationAccessEndpoint,
        {
          telephone,
          cin,
          remember,
          password,
          type: "administrateur",
          affiliateName: application_type,
        },
        { credentials: "include", cache: false },
      );

      if (!response.ok || response.data?.status !== true) {
        throw new Error(
          response.data?.message ?? "Impossible d'autoriser la création.",
        );
      }

      navigate("/msbc/create-hospital", { replace: true });
      
    } catch (error) {
      await notify(
        "error",
        "Création d’établissement",
        error instanceof Error ? error.message : "Une erreur est survenue.",
      );
      return;
    } finally {
      setCreating(false);
    }
  };

  const annule = (): void => {
    setAdmin(null);
    setTelephone("");
    setHospitalName("");
    setCin("");
    setPassword("");
    setRemember(false);
    setTypeUsers("");
    setShowPassword(false);
    setId(null);
    setError("");
  };

  return (
    <main className="relative flex min-h-screen bg-[#fafaf8]">
      {/* PANNEAU DE PRÉSENTATION */}
      <section
        className="relative hidden w-[48%] flex-col justify-between overflow-hidden
       bg-green-950 p-10 text-white lg:flex xl:p-14"
      >
        <div className="absolute -right-32 -top-32 h-96 w-96 rounded-full bg-orange-500/20 blur-[100px]" />
        <div className="absolute -bottom-40 -left-32 h-96 w-96 rounded-full bg-emerald-500/10 blur-[100px]" />

        <Link to="/" className="relative flex w-fit items-center gap-3">
          <img
            src={msbc}
            alt="MSBC"
            className="h-12 w-12 rounded-xl object-cover"
          />

          <div>
            <strong className="block text-xl font-extrabold tracking-tight">
              MSBC Toamasina
            </strong>
            <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-400">
              Mutuelle de Santé
            </span>
          </div>
        </Link>

        <div className="relative max-w-xl">
          <span
            className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2 
          text-xs font-semibold text-green-300"
          >
            <FiShield size={14} />
            Plateforme de gestion sécurisée
          </span>

          <h1 className="mt-8 text-4xl font-black leading-tight tracking-tight xl:text-5xl">
            Connexion à votre
            <span className="block text-green-400">espace hospitalier.</span>
          </h1>

          <p className="mt-7 max-w-md text-sm leading-8 text-slate-400 xl:text-base">
            Retrouvez les dossiers des membres, les ordonnances et les rapports
            de votre établissement.
          </p>

          <div className="mt-10 space-y-5">
            {[
              {
                icon: FiUsers,
                title: "Gestion centralisée",
                description: "Membres et utilisateurs au même endroit.",
              },
              {
                icon: FiShield,
                title: "Accès sécurisé",
                description: "Des accès adaptés aux responsabilités.",
              },
              {
                icon: FiCheckCircle,
                title: "Suivi des activités",
                description: "Ordonnances et rapports de service.",
              },
            ].map((item) => {
              const Icon = item.icon;

              return (
                <div key={item.title} className="flex items-center gap-4">
                  <div
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl 
                  bg-white/10 text-green-400"
                  >
                    <Icon size={19} />
                  </div>

                  <div>
                    <strong className="text-sm">{item.title}</strong>
                    <p className="mt-1 text-xs text-slate-400">
                      {item.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <p className="relative text-xs text-slate-500">
          © {new Date().getFullYear()} Mutuelle de Santé à Base Communautaire ·
          Toamasina
        </p>
      </section>

      {/* PANNEAU DE CONNEXION */}
      <section className="flex min-h-screen flex-1 flex-col items-center justify-center px-5 py-8 sm:px-10 lg:px-12">
        <div className="mb-10 flex w-full max-w-md items-center justify-between lg:hidden">
          <Link to="/" className="flex items-center gap-3">
            <img
              src={msbc}
              alt="MSBC"
              className="h-10 w-10 rounded-xl object-cover"
            />
            <strong className="text-lg font-extrabold text-slate-900">
              MSBC Toamasina
            </strong>
          </Link>

          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Connexion
          </span>
        </div>

        <AnimatePresence mode="wait">
          {admin === "administrateur" ? (
            <motion.div
              key="admin-selection"
              variants={pageVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="w-full max-w-lg"
            >
              <div className="mb-7">
                <button
                  type="button"
                  onClick={annule}
                  className="mb-8 inline-flex items-center gap-2 text-sm font-semibold text-slate-500 
                  transition hover:text-green-600"
                >
                  <FiArrowLeft size={16} />
                  Retour à la connexion
                </button>

                <h2 className="text-3xl font-black tracking-tight text-slate-900">
                  Choisir un établissement
                </h2>

                <p className="mt-3 text-sm leading-7 text-slate-500">
                  Bonjour {user.noms} {user.prenoms}, sélectionnez
                  l’établissement auquel vous souhaitez accéder.
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
                <HospitalList
                  annule={annule}
                  ListStr={hospitals}
                  administrateur={{
                    noms: `${user.noms} ${user.prenoms}`,
                    fonction: user.fonction,
                    type: admin,
                    photo: user.photo,
                  }}
                  setId={setId}
                  selectedId={selectedId}
                  submitting={submitting || creating}
                  handlerConfirm={handleConfirm}
                  setError={setError}
                  error={error}
                />
                <div className="mt-6 border-t border-slate-100 pt-5">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <h3 className="text-sm font-bold text-slate-800">
                        Nouvel établissement
                      </h3>
                      <p className="mt-1 text-xs leading-5 text-slate-500">
                        Ouvrez un espace hospitalier pour un établissement
                        partenaire.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => void handleCreate()}
                      disabled={creating || submitting}
                      className="inline-flex items-center justify-center gap-2 rounded-xl
                                border border-green-200 bg-green-50 px-4 py-3 text-sm font-bold
                                text-green-700 transition hover:bg-green-600 hover:text-white
                                disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                    >
                      {creating ? (
                        <>
                          <span
                            className="h-4 w-4 animate-spin rounded-full border-2
                            border-green-600/30 border-t-green-600"
                          />
                          Préparation...
                        </>
                      ) : (
                        <span className="text-[.8em] text-slate-950 flex gap-2">
                          <FiUsers size={17} />
                          Créer un établissement
                        </span>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="login-form"
              variants={pageVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="w-full max-w-md"
            >
              <Link
                to="/"
                className="mb-10 inline-flex items-center gap-2 text-sm font-semibold text-slate-500 transition 
                hover:text-green-600"
              >
                <FiArrowLeft size={16} />
                Retour à l'accueil
              </Link>

              <div className="mb-8">
                <span className="text-xs font-bold uppercase tracking-[0.2em] text-green-600">
                  Espace adhérent
                </span>

                <h2 className="mt-3 text-3xl font-black tracking-tight text-slate-900 sm:text-4xl">
                  Bienvenue !
                </h2>

                <p className="mt-3 text-sm leading-7 text-slate-500">
                  Connectez-vous pour accéder à votre espace de gestion et
                  retrouver vos informations.
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-5">
                {/* TYPE DE COMPTE */}
                <fieldset disabled={loading} className="min-w-0">
                  <legend className="mb-2 text-sm font-semibold text-slate-700">
                    Type de compte
                  </legend>

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                    {accountChoices.map(({ value, label, icon: Icon }) => {
                      const selected = typeUsers === value;

                      return (
                        <label
                          key={value}
                          className={`relative flex min-w-0 cursor-pointer items-center gap-3
                            rounded-xl border px-3 py-3 transition
                            focus-within:ring-4 focus-within:ring-green-500/15
                            sm:flex-col sm:items-start sm:gap-2
                            ${
                              selected
                                ? "border-green-600 bg-green-50 text-green-800"
                                : "border-slate-200 bg-white text-slate-600 hover:border-green-400"
                            }
                            ${loading ? "cursor-not-allowed opacity-70" : ""}`}
                        >
                          <input
                            type="radio"
                            name="type_users"
                            value={value}
                            checked={selected}
                            required
                            onChange={() => {
                              setTypeUsers(value);
                              setError("");
                            }}
                            className="size-4 shrink-0 accent-green-600"
                          />
                          <Icon
                            size={20}
                            aria-hidden="true"
                            className="shrink-0"
                          />
                          <span className="text-xs font-semibold leading-5">
                            {label}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </fieldset>

                {/* IDENTIFIANT SELON LE TYPE DE COMPTE */}
                <div>
                  <label
                    htmlFor={isHospital ? "hospitalName" : "telephone"}
                    className="mb-2 block text-sm font-semibold text-slate-700"
                  >
                    {isHospital
                      ? "Nom de l’établissement"
                      : "Numéro de téléphone"}
                  </label>

                  <div className="group flex items-center rounded-xl border border-slate-200 bg-white transition focus-within:border-green-500 focus-within:ring-4 focus-within:ring-orange-500/10">
                    {isHospital ? (
                      <FiHome
                        className="ml-4 shrink-0 text-slate-400 transition group-focus-within:text-green-600"
                        size={19}
                      />
                    ) : (
                      <LuPhone
                        className="ml-4 shrink-0 text-slate-400 transition group-focus-within:text-green-600"
                        size={19}
                      />
                    )}

                    <input
                      key={isHospital ? "hospitalName" : "telephone"}
                      id={isHospital ? "hospitalName" : "telephone"}
                      name={isHospital ? "hospitalName" : "telephone"}
                      type={isHospital ? "text" : "tel"}
                      value={isHospital ? hospitalName : telephone}
                      onChange={(event) => {
                        if (isHospital) {
                          setHospitalName(event.target.value);
                        } else {
                          setTelephone(event.target.value);
                        }
                        setError("");
                      }}
                      placeholder={
                        isHospital
                          ? "Votre nom d’établissement"
                          : "Votre numéro de téléphone"
                      }
                      autoComplete={isHospital ? "organization" : "tel"}
                      maxLength={isHospital ? 160 : undefined}
                      disabled={loading}
                      required
                      className="h-13 w-full min-w-0 bg-transparent px-4 text-sm text-slate-800 outline-none placeholder:text-slate-400"
                    />
                  </div>
                </div>

                {/* CIN */}
                <div>
                  <label
                    htmlFor="cin"
                    className="mb-2 block text-sm font-semibold text-slate-700"
                  >
                    Numéro CIN
                  </label>

                  <div
                    className="group flex items-center rounded-xl border border-slate-200 bg-white transition 
                               focus-within:border-green-500 focus-within:ring-4 focus-within:ring-orange-500/10"
                  >
                    <LuIdCard
                      className="ml-4 shrink-0 text-slate-400 transition group-focus-within:text-green-600"
                      size={19}
                    />

                    <input
                      id="cin"
                      type="text"
                      value={cin}
                      onChange={(event) => {
                        setCin(event.target.value);
                        setError("");
                      }}
                      placeholder="Votre numéro CIN"
                      autoComplete="off"
                      required
                      className="h-13 w-full bg-transparent px-4 text-sm text-slate-800 outline-none 
                                   placeholder:text-slate-400"
                    />
                  </div>
                </div>

                {/* MOT DE PASSE */}
                <div>
                  <label
                    htmlFor="password"
                    className="mb-2 block text-sm font-semibold text-slate-700"
                  >
                    Mot de passe
                  </label>

                  <div
                    className="group flex items-center rounded-xl border border-slate-200 bg-white transition 
                               focus-within:border-green-500 focus-within:ring-4 focus-within:ring-orange-500/10"
                  >
                    <FiLock
                      className="ml-4 shrink-0 text-slate-400 transition group-focus-within:text-green-600"
                      size={19}
                    />

                    <input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(event) => {
                        setPassword(event.target.value);
                        setError("");
                      }}
                      placeholder="Votre mot de passe"
                      autoComplete="current-password"
                      required
                      className="h-13 w-full min-w-0 bg-transparent px-4 text-sm text-slate-800 outline-none 
                                   placeholder:text-slate-400"
                    />

                    <button
                      type="button"
                      onClick={() => setShowPassword((current) => !current)}
                      aria-label={
                        showPassword
                          ? "Masquer le mot de passe"
                          : "Afficher le mot de passe"
                      }
                      className="mr-3 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg 
                                   text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
                    >
                      {showPassword ? (
                        <FiEyeOff size={18} />
                      ) : (
                        <FiEye size={18} />
                      )}
                    </button>
                  </div>
                </div>

                {/* OPTIONS */}
                <div className="flex items-center justify-between gap-3">
                  <label className="flex cursor-pointer items-center gap-2.5 text-sm text-slate-600">
                    <input
                      type="checkbox"
                      checked={remember}
                      onChange={(event) => setRemember(event.target.checked)}
                      className="h-4 w-4 cursor-pointer accent-green-600"
                    />
                    Se souvenir de moi
                  </label>
                </div>

                {/* ERREUR */}
                <AnimatePresence>
                  {error && <LoginError error={error} />}
                </AnimatePresence>

                {/* SUBMIT */}
                <button
                  type="submit"
                  disabled={loading}
                  className="group flex h-13 w-full items-center justify-center gap-3 rounded-xl 
                               bg-green-600 px-6 text-sm font-bold text-white shadow-lg shadow-orange-600/20 
                               transition hover:-translate-y-0.5 hover:bg-green-700 
                               hover:shadow-xl disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
                >
                  {loading ? (
                    <>
                      <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                      <span className="text-white">
                        Vérification en cours...
                      </span>
                    </>
                  ) : (
                    <>
                      <span className="text-white flex gap-2 items-center-safe">
                        Se connecter
                        <FiLogIn
                          size={17}
                          className="transition-transform group-hover:translate-x-1"
                        />
                      </span>
                    </>
                  )}
                </button>
              </form>

              <div className="mt-8 flex items-center justify-center gap-2 text-xs text-slate-400">
                <FiLock size={13} />
                Vos informations sont protégées.
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <p className="mt-12 text-center text-[11px] text-slate-400 lg:hidden">
          © {new Date().getFullYear()} MSBC Toamasina
        </p>
      </section>
    </main>
  );
}
