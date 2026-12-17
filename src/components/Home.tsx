import { Link } from "react-router";
import {
  FiArrowRight,
  FiUsers,
  FiUserPlus,
  FiFileText,
  FiActivity,
} from "react-icons/fi";
import { motion } from "framer-motion";
import msbc from "../assets/images/msbc.jpg";
import { useAuth } from "../Auth/UseAuth";
import { LuLayoutDashboard, LuLogOut } from "react-icons/lu";
import LoadingState from "./Loaders/LoadingState";

const features = [
  {
    icon: FiUsers,
    title: "Membres et familles",
    description:
      "Recherchez un membre par nom ou par QR code et vérifiez la couverture de sa famille.",
    color: "bg-orange-50 text-orange-600",
  },
  {
    icon: FiUserPlus,
    title: "Gestion des utilisateurs",
    description:
      "Gérez votre équipe, créez des comptes utilisateurs et attribuez les permissions selon les responsabilités.",
    color: "bg-blue-50 text-blue-600",
  },
  {
    icon: FiFileText,
    title: "Ordonnances et justificatifs",
    description:
      "Enregistrez les dépenses de soins, joignez les pièces et imprimez une ordonnance.",
    color: "bg-emerald-50 text-emerald-600",
  },
  {
    icon: FiActivity,
    title: "Rapports d’activité",
    description:
      "Transmettez le bilan de fin de service ou signalez un événement exceptionnel.",
    color: "bg-violet-50 text-violet-600",
  },
];

const containerVariants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.12,
    },
  },
};

const itemVariants = {
  hidden: {
    opacity: 0,
    y: 24,
  },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.5,
      ease: "easeOut" as const,
    },
  },
};

export default function Home() {
  const { user, authenticated, logout, loading } = useAuth();
  const id = user?.users_id ?? user?.hospitalId ?? 0;

  return (
    <main className="min-h-screen min-w-screen overflow-hidden bg-[#fafaf8] text-slate-800">
      {loading && <LoadingState label="deconnexion..." compact={true} />}

      {/* HEADER */}
      <header className="mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8 lg:px-12">
        <Link to="/" className="group flex items-center gap-3">
          <img
            src={msbc}
            alt="MSBC"
            className="h-11 w-11 rounded-xl object-cover shadow-sm"
          />

          <div className="flex flex-col">
            <span className="text-lg font-extrabold tracking-tight text-slate-900">
              MSBC Toamasina
            </span>
            <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-400">
              Espace hospitalier
            </span>
          </div>
        </Link>
        {authenticated ? (
          <div className="flex gap-1 items-center-safe justify-center-safe">
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 
          bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-green-200 
          hover:bg-green-50 hover:text-green-700 cursor-pointer"
            >
              <LuLayoutDashboard size={16} />
              Tableau de bord
            </Link>
            <button
              onClick={() => logout(id)}
              className="inline-flex items-center rounded-xl border border-slate-200 
          bg-white p-3 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-green-200 
          hover:bg-green-50 hover:text-green-700 cursor-pointer"
            >
              <LuLogOut size={16} />
            </button>
          </div>
        ) : (
          <Link
            to="/login"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 
          bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-green-200 
          hover:bg-green-50 hover:text-green-700"
          >
            Se connecter
            <FiArrowRight size={16} />
          </Link>
        )}
      </header>

      {/* HERO */}
      <section className="relative mx-auto max-w-7xl px-5 pb-20 pt-16 sm:px-8 sm:pt-24 lg:px-12 lg:pb-28">
        <div className="pointer-events-none absolute -right-24 top-0 h-80 w-80 rounded-full bg-orange-200/30 blur-[100px]" />
        <div className="pointer-events-none absolute -left-32 bottom-0 h-72 w-72 rounded-full bg-emerald-200/30 blur-[100px]" />

        <motion.div
          initial={{ opacity: 0, y: 25 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, ease: "easeOut" }}
          className="relative mx-auto max-w-4xl text-center"
        >
          <h1 className="text-4xl font-black leading-[1.15] tracking-tight text-slate-900 sm:text-5xl md:text-6xl lg:text-7xl">
            Espace hospitalier
            <br />
            <span className="bg-linear-to-r from-green-800 to-green-500 bg-clip-text text-transparent">
              MSBC Toamasina
            </span>
          </h1>

          <p className="mx-auto mt-7 max-w-2xl text-base leading-8 text-slate-500 sm:text-lg">
            Vérifiez la couverture d’un membre, enregistrez une ordonnance et
            transmettez votre rapport de service.
          </p>

          <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Link
              to={authenticated ? "/dashboard" : "/login"}
              className="group inline-flex w-full items-center justify-center gap-3 rounded-xl 
              bg-green-600 px-7 py-4 text-sm font-bold text-white shadow-lg shadow-orange-600/20 
              transition hover:-translate-y-1 hover:bg-green-800 hover:shadow-xl sm:w-auto"
            >
              <span className="text-white flex gap-2 items-center-safe">
                Accéder à mon espace
                <FiArrowRight
                  className="transition-transform group-hover:translate-x-1"
                  size={18}
                />
              </span>
            </Link>

            <a
              href="#fonctionnalites"
              className="inline-flex items-center justify-center rounded-xl border border-slate-200 
              bg-white px-7 py-4 text-sm font-semibold text-slate-600 transition 
              hover:border-slate-300 hover:bg-slate-50 sm:w-auto"
            >
              Découvrir les fonctionnalités
            </a>
          </div>
        </motion.div>
      </section>

      {/* FEATURES */}
      <section
        id="fonctionnalites"
        className="border-y border-slate-100 bg-white px-5 py-20 sm:px-8 lg:px-12 lg:py-24"
      >
        <div className="mx-auto max-w-7xl">
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.2 }}
            variants={containerVariants}
            className="mx-auto mb-14 max-w-2xl text-center"
          >
            <motion.h2
              variants={itemVariants}
              className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl"
            >
              Les services de l’établissement
            </motion.h2>
          </motion.div>

          <motion.div
            variants={containerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.1 }}
            className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4"
          >
            {features.map((feature) => {
              const Icon = feature.icon;

              return (
                <motion.article
                  key={feature.title}
                  variants={itemVariants}
                  whileHover={{ y: -7 }}
                  className="group rounded-2xl border border-slate-100 bg-[#fafaf8] p-7 transition-shadow duration-300 
                  hover:border-green-100 hover:bg-white hover:shadow-xl hover:shadow-slate-200/50"
                >
                  <div
                    className={`mb-7 flex h-12 w-12 items-center justify-center rounded-xl ${feature.color}`}
                  >
                    <Icon size={23} />
                  </div>

                  <h3 className="mt-3 text-lg font-bold text-slate-900">
                    {feature.title}
                  </h3>

                  <p className="mt-3 text-sm leading-7 text-slate-500">
                    {feature.description}
                  </p>
                </motion.article>
              );
            })}
          </motion.div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-slate-200 bg-white px-5 py-7 sm:px-8 lg:px-12">
        <div
          className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 
        text-center sm:flex-row sm:text-left"
        >
          <Link to="/" className="flex items-center gap-3">
            <img
              src={msbc}
              alt="MSBC"
              className="h-9 w-9 rounded-lg object-cover"
            />
            <span className="text-sm font-bold text-slate-800">
              MSBC Toamasina
            </span>
          </Link>

          <p className="text-xs text-slate-400">
            Mutuelle de Santé à Base Communautaire · Toamasina
          </p>

          <span className="text-xs text-slate-400">
            © {new Date().getFullYear()} MSBC
          </span>
        </div>
      </footer>
    </main>
  );
}
