import { useAdminAccess } from "../../Auth/access";
import { routePermissions } from "../../Auth/policy";
import { useCallback, useState, type ReactElement } from "react";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

import { BiBadgeCheck, BiMapPin, BiPhone } from "react-icons/bi";

import {
  LuBriefcaseBusiness,
  LuChevronLeft,
  LuClock3,
  LuContact,
  LuCreditCard,
  LuEye,
  LuHeart,
  LuIdCard,
  LuPhone,
  LuSparkles,
  LuUsers,
  LuArrowUpRight,
} from "react-icons/lu";

import { Link, useNavigate, useParams } from "react-router";

import {
  memberStatusLabel,
  memberStatus,
} from "../../service/hospital/memberDirectory";
import { hospitalApi } from "../../service/hospital/api";
import type { Member, Person } from "../../service/hospital/contracts";
import { useResource } from "../Hospital/useResource";

import ConjointState from "./ConjointState";
import EnfantsState from "./EnfantsState";

import LoadingState from "../Loaders/LoadingState";

import PhotoLink from "../../service/Setups/photoSetup";
import MyProfile from "../../service/Setups/showProfile";
import InfoItem from "./Components/InfoItem";
import StatItem from "./Components/StatusItems";
import InfoModal from "./Components/InfoModal";
import type { PersonnalKind } from "../../service/Type";
import { formatDateTime } from "../../service/formatDate";
import { GiFamilyHouse } from "react-icons/gi";
const excludedCategories = ["salam@", "salam@be"];

// --------------------------------------------------
// MAIN COMPONENT
// --------------------------------------------------

export default function MemberState(): ReactElement {
  const { id = "" } = useParams();
  return <MemberProfile key={id} id={id} />;
}

function MemberProfile({ id }: { id: string }): ReactElement {
  const navigate = useNavigate();
  const reduced = useReducedMotion();
  const {
    data: family,
    loading,
    error,
  } = useResource(
    useCallback(
      (idMember, signal: AbortSignal) =>
        hospitalApi.family(String(idMember), signal),
      [],
    ),
    id,
  );

  const [photo, setImage] = useState("");
  const [visible, setVisibility] = useState(false);
  const [status, setStatus] = useState<PersonnalKind>("titulaire");
  const [dataModal, setDataModal] = useState<Person | null>(null);
  const member = family?.titulaire as Member;
  const totalMember = family?.nombreDeMembre ?? 0;
  const conjoint = family?.conjoint;

  const enfants = family?.enfant ?? [];

  const hasFamily =
    !!member &&
    (Boolean(family?.conjoint !== null) ||
      !excludedCategories.includes(member.categorie?.toLowerCase() ?? ""));

  const fullname = member
    ? [member.noms, member.prenoms].filter(Boolean).join(" ")
    : "";

  const isActive = member && memberStatus(member) === "active";

  const photoUrl = member?.photo ? PhotoLink("titulaire", member.photo) : "";

  function show(type: PersonnalKind, photo: string) {
    setStatus(type);
    setImage(photo);
    setVisibility(true);
  }

  function showModal(person: Person) {
    setStatus(person.type == "conjointes" ? "conjoint" : person.type);
    setDataModal(person);
  }

  const { can } = useAdminAccess();
  const canConsult = can(...routePermissions.consultation);
  const consult = (id: string) => {
    if (!canConsult || !family?.eligible) return;
    navigate(`/consultations/nouvelle/${encodeURIComponent(id)}`, {
      replace: true,
    });
  };

  const elisible = canConsult && (family?.eligible ?? false);

  // ANIMATION
  // --------------------------------------------------

  const fadeUp = reduced
    ? {}
    : {
        initial: { opacity: 0, y: 14 },
        animate: { opacity: 1, y: 0 },
        transition: { duration: 0.3 },
      };

  // --------------------------------------------------
  // LOADING
  // --------------------------------------------------

  if (loading) {
    return <LoadingState label="Chargement de la fiche membre…" />;
  }

  // --------------------------------------------------
  // ERROR
  // --------------------------------------------------

  if (error || !member) {

    return (
      <main className="flex min-h-[65vh] items-center justify-center px-4">
        <div
          className="w-full max-w-md rounded-3xl border border-slate-100 bg-white p-8 text-center shadow-sm"
          role="alert"
        >
          <span className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-red-50 text-red-500">
            <LuUsers size={30} />
          </span>

          <h2 className="mt-5 text-xl font-bold text-slate-800">
            Fiche membre introuvable
          </h2>

          <p className="mt-2 text-sm leading-6 text-slate-500">
            {error || "Impossible de retrouver les informations de ce membre."}
          </p>

          <button
            type="button"
            onClick={() => navigate("/membres")}
            className="mt-6 inline-flex items-center gap-2 rounded-xl 
            bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-700"
          >
            <LuChevronLeft size={18} />
            Retour aux membres
          </button>
        </div>
      </main>
    );
  }

  // --------------------------------------------------
  // RENDER
  // --------------------------------------------------

  return (
    <main className="min-h-screen bg-slate-50/70 pb-12">
      {dataModal && (
        <InfoModal
          members={dataModal}
          close={() => setDataModal(null)}
          setImage={setImage}
          setVisibility={setVisibility}
          consult={consult}
          canConsult={elisible}
        />
      )}

      {/* -------------------------------------------- */}
      {/* PROFILE MODAL */}
      {/* -------------------------------------------- */}

      <AnimatePresence>
        {visible && (
          <MyProfile
            visible={visible}
            photo={photo}
            type={status}
            setting={setVisibility}
          />
        )}
      </AnimatePresence>

      <section className="mx-auto w-full max-w-362.5 px-4 py-6 sm:px-6 lg:px-8">
        {/* ------------------------------------------ */}
        {/* PAGE HEADER */}
        {/* ------------------------------------------ */}

        <motion.div
          {...fadeUp}
          className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-center"
        >
          <div>
            <Link
              to="/membres"
              className="mb-3 inline-flex items-center gap-2 text-sm font-medium 
              text-slate-500 transition hover:text-slate-900"
            >
              <LuChevronLeft size={17} />
              Retour aux membres
            </Link>

            <p className="mt-1 text-sm text-slate-500">
              Informations personnelles et composition familiale
            </p>
          </div>
        </motion.div>

        {/* ------------------------------------------ */}
        {/* PROFILE HERO */}
        {/* ------------------------------------------ */}

        <motion.section
          {...fadeUp}
          className={`relative mb-6 overflow-hidden rounded-3xl ${isActive ? "bg-green-900" : "bg-red-900"} shadow-lg`}
        >
          {/* Background decoration */}
          <div className="pointer-events-none absolute -right-20 -top-32 size-80 rounded-full bg-emerald-400/10 blur-3xl" />

          <div className="pointer-events-none absolute -bottom-32 left-1/3 size-72 rounded-full bg-blue-400/10 blur-3xl" />

          <div className="relative flex flex-col gap-6 p-5 sm:p-8 lg:flex-row lg:items-center lg:justify-between">
            {/* IDENTITY */}
            <div className="flex min-w-0 flex-col items-start gap-5 sm:flex-row sm:items-center">
              {/* PHOTO */}
              <button
                type="button"
                onClick={() => {
                  if (member.photo) {
                    show("titulaire", member.photo);
                  }
                }}
                disabled={!member.photo}
                aria-label="Afficher la photo du titulaire"
                className="group relative size-24 shrink-0 overflow-hidden rounded-2xl border-2 
                border-white/20 bg-white/10 cursor-pointer shadow-xl sm:size-28"
              >
                {photoUrl ? (
                  <img
                    src={photoUrl}
                    alt={fullname.charAt(0)}
                    className="flex size-full object-cover transition items-center-safe justify-center-safe 
                    text-white text-4xl font-black duration-500 group-hover:scale-110 cursor-pointer"
                  />
                ) : (
                  <span className="flex size-full items-center justify-center text-4xl font-bold uppercase text-white">
                    {member.noms?.slice(0, 1) ?? "?"}
                  </span>
                )}

                {member.photo && (
                  <span
                    className="absolute inset-0 flex items-center justify-center bg-black/0 
                  text-white opacity-0 transition group-hover:bg-black/30 group-hover:opacity-100"
                  >
                    <LuEye size={24} />
                  </span>
                )}
              </button>

              {/* NAME */}
              <div className="min-w-0">
                <div className="mb-3 flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                      isActive
                        ? "bg-emerald-400/15 text-emerald-300"
                        : "bg-amber-400/15 text-amber-300"
                    }`}
                  >
                    <span
                      className={`size-1.5 rounded-full ${
                        isActive ? "bg-emerald-400" : "bg-amber-400"
                      }`}
                    />

                    {memberStatusLabel(member)}
                  </span>

                  <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-medium text-slate-300">
                    Titulaire
                  </span>
                     {elisible === true && (
            <Link
              to={`/consultations/nouvelle/${encodeURIComponent(member.identifiant)}`}
              className="inline-flex items-center justify-center gap-2 self-start
              rounded-xl  border-white/10 px-1 py-1 text-sm border
              text-white shadow-sm transition-all duration-200 ease-in-out  hover:bg-white/20"
            >
             <span className="text-white transition-all group-hover:text-slate-900">Ordonnance </span>
             <LuArrowUpRight size={17} className="text-white transition-all group-hover:text-slate-900"/>
            </Link>
          )}
                </div>

                <h2 className="wrap-break-word text-2xl font-bold tracking-tight text-white sm:text-3xl">
                  {fullname}
                </h2>

                <p className="mt-2 flex flex-wrap items-center gap-2 text-sm text-slate-400">
                  <LuIdCard size={16} />

                  <span>{member.identifiant}-MSBC/TM</span>
                </p>
              </div>
            </div>

            {/* CATEGORY */}
            <div className="flex items-center gap-4 rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm lg:min-w-52">
              <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-emerald-400/15 text-emerald-300">
                <LuSparkles size={23} />
              </span>

              <div className="min-w-0">
                <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                  Catégorie
                </p>

                <p className="mt-1 truncate text-base font-bold text-white">
                  {member.categorie || "Non définie"}
                </p>
              </div> 
            </div>
          </div>
        </motion.section>

        {/* ------------------------------------------ */}
        {/* QUICK STATS */}
        {/* ------------------------------------------ */}

        <motion.div
          {...fadeUp}
          className="mb-7 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3"
        >
          <StatItem
            label="Statut du profil"
            value={memberStatusLabel(member)}
            icon={<BiBadgeCheck size={22} />}
            color={isActive ? "green" : "amber"}
          />

          <StatItem
            label="Catégorie"
            value={member.categorie || "Non définie"}
            icon={<LuSparkles size={21} />}
            color="violet"
          />

          <StatItem
            label="Nombre de famille"
            value={`${String(totalMember)} membre(s)`}
            icon={<GiFamilyHouse size={21} />}
          />
        </motion.div>

        {/* ------------------------------------------ */}
        {/* MAIN CONTENT */}
        {/* ------------------------------------------ */}

        <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-12">
          {/* ---------------------------------------- */}
          {/* PERSONAL INFORMATION */}
          {/* ---------------------------------------- */}

          <motion.section
            {...fadeUp}
            className="overflow-hidden rounded-3xl border border-slate-100 bg-white shadow-sm xl:col-span-7"
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-5 sm:px-7">
              <div className="flex items-center gap-3">
                <span className="flex size-11 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
                  <LuContact size={22} />
                </span>

                <div>
                  <h3 className="font-bold text-slate-800">
                    Informations personnelles
                  </h3>

                  <p className="mt-0.5 text-xs text-slate-400">
                    Identité et coordonnées du titulaire
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => showModal(member)}
                className="flex size-10 items-center cursor-pointer justify-center rounded-xl 
                text-slate-400 transition hover:bg-slate-100 hover:text-slate-800"
                title="Consulter les informations"
                aria-label="Consulter les informations du titulaire"
              >
                <LuEye size={18} />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 p-5 sm:grid-cols-2 sm:p-7">
              <InfoItem
                label="Nom"
                value={member.noms}
                icon={<LuUsers size={19} />}
              />

              <InfoItem
                label="Prénoms"
                value={member.prenoms}
                icon={<LuContact size={19} />}
              />

              <InfoItem
                label="Carte d'identité nationale"
                value={member.cin}
                icon={<LuCreditCard size={19} />}
              />

              <InfoItem
                label="Téléphone"
                value={member.telephone}
                icon={<BiPhone size={20} />}
              />

              <InfoItem
                label="Adresse"
                value={member.adresse}
                icon={<BiMapPin size={20} />}
              />

              <InfoItem
                label="Arrondissement"
                value={member.arrondissement}
                icon={<BiMapPin size={20} />}
              />

              <InfoItem
                label="Profession"
                value={member.profession ?? "Non renseigné"}
                icon={<LuBriefcaseBusiness size={19} />}
              />
              <InfoItem
                label="Téléphone"
                value={member.telephone}
                icon={<LuPhone size={19} />}
              />
              <InfoItem
                label="Numéro famille"
                value={member.famille}
                icon={<LuPhone size={19} />}
              />
              <InfoItem
                label="District"
                value={member.district}
                icon={<BiMapPin size={19} />}
              />
              <InfoItem
                label="Région"
                value={member.region}
                icon={<BiMapPin size={19} />}
              />
            </div>

            {/* REGISTRATION INFO */}
            <div className="mx-5 mb-5 flex flex-col gap-3 rounded-2xl bg-slate-50 p-4 sm:mx-7 sm:mb-7 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                <span className="flex size-10 items-center justify-center rounded-xl bg-white text-slate-500 shadow-sm">
                  <LuClock3 size={19} />
                </span>

                <div>
                  <p className="text-xs font-medium text-slate-400">
                    Date et heure d'inscription
                  </p>

                  <p className="mt-1 text-sm font-semibold text-slate-700">
                    {formatDateTime(member.date || member.inscription)}
                  </p>
                </div>
              </div>

              <span className="text-xs font-medium text-slate-400">
                Enregistrement MSBC
              </span>
            </div>
          </motion.section>

          {/* ---------------------------------------- */}
          {/* FAMILY */}
          {/* ---------------------------------------- */}

          {hasFamily && (
            <div className="flex flex-col gap-6 xl:col-span-5">
              {/* ------------------------------------ */}
              {/* SPOUSE */}
              {/* ------------------------------------ */}

              <motion.section
                {...fadeUp}
                className="overflow-hidden rounded-3xl border border-slate-100 bg-white shadow-sm"
              >
                <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-5">
                  <div className="flex items-center gap-3">
                    <span className="flex size-11 items-center justify-center rounded-xl bg-rose-50 text-rose-500">
                      <LuHeart size={21} />
                    </span>

                    <div>
                      <h3 className="font-bold text-slate-800">Conjoint(e)</h3>

                      <p className="text-xs text-slate-400">
                        Informations du conjoint
                      </p>
                    </div>
                  </div>
                </div>

                {!conjoint ? (
                  <div className="px-5 py-8 text-center">
                    <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-slate-50 text-slate-400">
                      <LuHeart size={24} />
                    </span>

                    <p className="mt-3 text-sm font-semibold text-slate-700">
                      Aucun conjoint enregistré
                    </p>
                  </div>
                ) : (
                  <div className="p-4 sm:p-5">
                    <ConjointState
                      conjoint={conjoint}
                      show={() => show("conjoint", conjoint.photo ?? "")}
                      showModal={() => showModal(conjoint)}
                      consult={consult}
          canConsult={elisible}
                    />
                  </div>
                )}
              </motion.section>

              {/* ------------------------------------ */}
              {/* CHILDREN */}
              {/* ------------------------------------ */}

              <motion.section
                {...fadeUp}
                className="overflow-hidden rounded-3xl border border-slate-100 bg-white shadow-sm"
              >
                <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-5">
                  <div className="flex items-center gap-3">
                    <span className="flex size-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                      <LuUsers size={21} />
                    </span>

                    <div>
                      <h3 className="font-bold text-slate-800">Enfants</h3>

                      <p className="text-xs text-slate-400">
                        Composition familiale
                      </p>
                    </div>
                  </div>
                </div>

                {/* CHILD COUNT */}
                <div className="flex items-center justify-between bg-slate-50/70 px-5 py-3">
                  <span className="text-xs font-medium text-slate-500">
                    Membres de la famille enregistrés
                  </span>

                  <span className="rounded-full bg-white px-3 py-1 text-xs font-bold text-slate-700 shadow-sm">
                    {enfants?.length} enfant
                    {enfants?.length > 1 ? "s" : ""}
                  </span>
                </div>

                {enfants?.length === 0 ? (
                  <div className="px-5 py-8 text-center">
                    <span
                      className="mx-auto flex size-14 items-center justify-center rounded-2xl 
                    bg-slate-50 text-slate-400"
                    >
                      <LuUsers size={24} />
                    </span>

                    <p className="mt-3 text-sm font-semibold text-slate-700">
                      Aucun enfant enregistré
                    </p>
                  </div>
                ) : (
                  <div className="flex flex-col gap-3 p-4 sm:p-5">
                    <AnimatePresence initial={false}>
                      {enfants.map((enfant) => (
                        <motion.div
                          key={enfant.identifiant}
                          initial={reduced ? false : { opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={reduced ? undefined : { opacity: 0, x: -10 }}
                          transition={{ duration: 0.2 }}
                          className="min-w-0"
                        >
                          <EnfantsState
                            enfant={enfant}
                            show={show}
                            consult={consult}
          canConsult={elisible}
                            showModal={() => showModal(enfant)}
                          />
                        </motion.div>
                      ))}
                    </AnimatePresence>
                  </div>
                )}
              </motion.section>
            </div>
          )}
        </div>

        {/* ------------------------------------------ */}
        {/* FOOTER */}
        {/* ------------------------------------------ */}

        <div className="mt-7 flex flex-col items-center justify-between gap-3 border-t border-slate-200 pt-5 sm:flex-row">
          <p className="text-xs text-slate-400">
            Fiche membre · MSBC Toamasina
          </p>

          <Link
            to="/membres"
            className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 transition hover:text-slate-900"
          >
            <LuChevronLeft size={17} />
            Retour à la liste
          </Link>
        </div>
      </section>
    </main>
  );
}
