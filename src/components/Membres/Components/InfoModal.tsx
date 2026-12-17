import {
    LuUsers,
    LuUser,
    LuPhone,
    LuHouse,
    LuIdCard,
    LuBriefcaseBusiness,
    LuCalendarDays,
    LuMapPin,
    LuMapPinned,
    LuClock,
    LuFingerprint,
    LuFlag,
    LuX,
    LuShieldCheck,
    LuArrowUpRight,
} from "react-icons/lu";
import {
    useEffect,
    type Dispatch,
    type ReactElement,
    type SetStateAction,
} from "react";
import { AnimatePresence, motion } from "framer-motion";

import InfoItem from "./InfoItem";
import PhotoLink from "../../../service/Setups/photoSetup";
import type { Person } from "../../../service/hospital/contracts";
import { formatMemberId } from "../../../service/hospital/memberDirectory";
import formatDate from "../../../service/formatDate";
import { BsGenderNeuter } from "react-icons/bs";

interface SectionProps {
    title: string;
    children: ReactElement | ReactElement[];
}

interface InfoProps {
    members: Person | null;
    close: () => void;
    setImage: Dispatch<SetStateAction<string>>;
    setVisibility: Dispatch<SetStateAction<boolean>>;
    consult:(id:string) =>void;
    canConsult?: boolean;
}

function InfoSection({ title, children }: SectionProps) {
    return (
        <section className="space-y-3">
            <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-400">
                <span className="h-1.5 w-1.5 rounded-full bg-orange-500" />
                {title}
            </h3>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {children}
            </div>
        </section>
    );
}

const overlayVariants = {
    hidden: { opacity: 0 },
    visible: {
        opacity: 1,
        transition: { duration: 0.2 },
    },
    exit: {
        opacity: 0,
        transition: { duration: 0.2 },
    },
};

const modalVariants = {
    hidden: {
        opacity: 0,
        scale: 0.96,
        y: 20,
    },
    visible: {
        opacity: 1,
        scale: 1,
        y: 0,
        transition: {
            duration: 0.25,
            ease: "easeOut" as const,
        },
    },
    exit: {
        opacity: 0,
        scale: 0.97,
        y: 15,
        transition: {
            duration: 0.18,
            ease: "easeIn" as const,
        },
    },
};

export default function InfoModal({
    members,
    close,
    setImage,
    setVisibility,
    consult,
    canConsult = false
}: InfoProps) {
    const member = members;
    const isEcole = member?.type === "enfant";
    const occupation = isEcole ? member?.ecole : member?.profession;
    const age = member ? member.age : "";

    useEffect(() => {
        if (!member) return;

        const handleEscape = (event: KeyboardEvent) => {
            if (event.key === "Escape") close();
        };

        document.addEventListener("keydown", handleEscape);

        return () => {
            document.removeEventListener("keydown", handleEscape);
        };
    }, [member, close]);

    const fullName = `${member?.noms ?? ""} ${member?.prenoms ?? ""}`.trim();

    return (
        <AnimatePresence>
            {member && (
                <motion.div
                    key="member-info-overlay"
                    variants={overlayVariants}
                    initial="hidden"
                    animate="visible"
                    exit="exit"
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget) close();
                    }}
                    className="fixed inset-0 z-9999 flex items-center justify-center overflow-y-auto 
          bg-green-900/60 p-3 backdrop-blur-sm sm:p-6"
                >
                    <motion.div
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="member-info-title"
                        variants={modalVariants}
                        initial="hidden"
                        animate="visible"
                        exit="exit"
                        className="relative flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl 
            bg-white shadow-2xl shadow-black/20"
                    >
                        {/* HEADER */}
                        <div className="relative shrink-0 overflow-hidden bg-green-900 px-5 py-6 sm:px-7">
                            <div className="pointer-events-none absolute -right-16 -top-24 h-56 w-56 rounded-full bg-orange-500/15 blur-3xl" />
                            <div className="pointer-events-none absolute -bottom-20 -left-16 h-48 w-48 rounded-full bg-emerald-500/10 blur-3xl" />

                            <button
                                type="button"
                                disabled={!canConsult}
          onClick={() =>consult(member.identifiant)}
                                aria-label="Enregistrer une ordonnance"
                                className="absolute right-4 top-4 z-10 flex size-fit items-center justify-center 
                rounded-xl border border-white/10 bg-white/10 cursor-pointer p-2 text-white transition hover:bg-white/20"
                            >
                                <span className="font-bold text-[.8em] text-white flex gap-1">
                                    Ordonnance
                                    <LuArrowUpRight size={10} />
                                </span>
                            </button>

                            <div className="relative flex flex-col items-center gap-4 pr-8 sm:flex-row">
                                <div className="relative shrink-0">
                                    {member.photo ? (
                                        <img
                                            src={PhotoLink(
                                                member.type === "conjointes"
                                                    ? "conjoint"
                                                    : member.type,
                                                member.photo,
                                            )}
                                            alt={fullName.charAt(0)}
                                            className="flex items-center-safe justify-center-safe text-3xl text-white 
                                            font-black h-24 w-24 rounded-2xl cursor-pointer border-4 border-white/10 object-cover shadow-xl"
                                            onClick={() => {
                                                if (!member.photo) return;
                                                setImage(member.photo);
                                                setVisibility(true);
                                            }}
                                        />
                                    ) : (
                                        <div
                                            className="flex h-24 w-24 items-center justify-center 
                                        rounded-2xl border-4 border-white/10 bg-white/10 text-white"
                                        >
                                            <LuUser size={38} />
                                        </div>
                                    )}

                                    <span
                                        className="absolute -bottom-2 -right-2 flex h-7 w-7 items-center justify-center rounded-full 
                                    border-2 border-green-900 bg-emerald-500 text-white"
                                    >
                                        <LuFingerprint size={14} />
                                    </span>
                                </div>

                                <div className="min-w-0 text-center sm:text-left">
                                    <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-green-400">
                                        Fiche du membre
                                    </span>

                                    <h2
                                        id="member-info-title"
                                        className="mt-1 wrap-break-word text-xl font-extrabold text-white sm:text-2xl"
                                    >
                                        {fullName || "Membre sans nom"}
                                    </h2>

                                    <p className="mt-2 text-xs text-slate-400">
                                        Identifiant :{" "}
                                        <span className="font-semibold text-slate-200">
                                            {member.identifiant
                                                ? formatMemberId(
                                                      member.identifiant,
                                                  ) +
                                                  (isEcole
                                                      ? "/MSBC-enf"
                                                      : member.type ===
                                                          "conjointes"
                                                        ? "/MSBC-conj"
                                                        : "/MSBC-TM")
                                                : "Non renseigné"}
                                        </span>
                                    </p>
                                </div>
                            </div>
                        </div>

                        {/* CONTENU SCROLLABLE */}
                        <div className="min-h-0 flex-1 space-y-7 overflow-y-auto overscroll-contain p-5 sm:p-7">
                            <InfoSection title="Informations personnelles">
                                <InfoItem
                                    label="Nom"
                                    value={member.noms || "Non renseigné"}
                                    icon={<LuUser size={19} />}
                                />

                                <InfoItem
                                    label="Prénoms"
                                    value={member.prenoms || "Non renseignés"}
                                    icon={<LuUsers size={19} />}
                                />

                                {member.telephone ? (
                                    <InfoItem
                                        label="Téléphone"
                                        value={member.telephone}
                                        icon={<LuPhone size={19} />}
                                    />
                                ) : (
                                    <></>
                                )}

                                {member.famille ? (
                                    <InfoItem
                                        label="Situation familiale"
                                        value={member.famille}
                                        icon={<LuHouse size={19} />}
                                    />
                                ) : (
                                    <></>
                                )}
                                {occupation ? (
                                    <InfoItem
                                        label={isEcole ? "École" : "Profession"}
                                        value={occupation || "Non renseignée"}
                                        icon={<LuBriefcaseBusiness size={19} />}
                                    />
                                ) : (
                                    <></>
                                )}
                            </InfoSection>

                            <div className="h-px bg-slate-100" />

                            <InfoSection title="Identification et état civil">
                                {member.cin ? (
                                    <InfoItem
                                        label="Numéro CIN"
                                        value={
                                            member.cin ||
                                            "Non renseigné"
                                        }
                                        icon={<LuIdCard size={19} />}
                                    />
                                ) : (
                                    <></>
                                )}

                                <InfoItem
                                    label="Date de naissance"
                                    value={
                                        formatDate(
                                            member.naissance || "",
                                            "long",
                                        ) || "Non renseignée"
                                    }
                                    icon={<LuCalendarDays size={19} />}
                                />

                                <InfoItem
                                    label="Lieu de naissance"
                                    value={
                                        member.lieuNaissance || "Non renseigné"
                                    }
                                    icon={<LuMapPin size={19} />}
                                />

                                <InfoItem
                                    label="Âge"
                                    value={age ? `${age} ans` : "Non renseigné"}
                                    icon={<LuClock size={19} />}
                                />

                                <InfoItem
                                    label="Genre"
                                    value={
                                        member.genre
                                            ? `${member.genre}`
                                            : "Non renseigné"
                                    }
                                    icon={<BsGenderNeuter size={19} />}
                                />

                                {member.delivrance ? (
                                    <InfoItem
                                        label="Date de délivrance CIN"
                                        value={
                                            member.delivrance ||
                                            "Non renseignée"
                                        }
                                        icon={<LuFingerprint size={19} />}
                                    />
                                ) : (
                                    <></>
                                )}
                            </InfoSection>

                            <div className="h-px bg-slate-100" />

                            {member.origine || member.district ? (
                                <InfoSection title="Origine géographique">
                                    <InfoItem
                                        label="Origine"
                                        value={
                                            member.origine || "Non renseignée"
                                        }
                                        icon={<LuFlag size={19} />}
                                    />

                                    <InfoItem
                                        label="District"
                                        value={
                                            member.district || "Non renseigné"
                                        }
                                        icon={<LuMapPinned size={19} />}
                                    />
                                </InfoSection>
                            ) : (
                                <></>
                            )}
                        </div>

                        {/* FOOTER FIXE */}
                        <div
                            className="flex shrink-0 flex-col gap-3 border-t border-slate-100 
            bg-slate-50 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-7"
                        >
                            <div className="flex items-center gap-2 text-xs text-slate-400">
                                <LuShieldCheck
                                    className="shrink-0 text-emerald-600"
                                    size={16}
                                />
                                Informations personnelles du membre
                            </div>

                            <button
                                type="button"
                                onClick={close}
                                className="inline-flex items-center justify-center gap-2 rounded-xl 
                                    bg-green-900 px-6 py-3 text-sm font-semibold text-white transition 
                                    hover:bg-slate-700 active:scale-[0.98] cursor-pointer"
                            >
                                <span className="text-white flex gap-1 items-center-safe">
                                    <LuX size={16} />
                                    Fermer
                                </span>
                            </button>
                        </div>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );
}
