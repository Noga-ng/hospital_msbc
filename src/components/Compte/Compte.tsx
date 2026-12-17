import { useAdminAccess } from "../../Auth/access";
import { getSessionUserId } from "../../Auth/session";
import {
    useEffect,
    useMemo,
    useState,
    type ChangeEvent,
    type ReactElement,
} from "react";
import {
    motion,
    AnimatePresence,
    useReducedMotion,
    type Variants,
} from "framer-motion";
import {
    FiActivity,
    FiArrowLeft,
    FiArrowRight,
    FiCheck,
    FiCheckCircle,
    FiEdit3,
    FiFileText,
    FiInfo,
    FiLock,
    FiRefreshCw,
    FiRotateCcw,
    FiShield,
    FiUser,
} from "react-icons/fi";
import Swal from "sweetalert2";
import { useAuth } from "../../Auth/UseAuth";
import PasswordChangeForm from "./PasswordChangeForm";
import client from "../../service/Client";
import "../../assets/css/compte.css";

import "../../assets/css/compte.mobile.css";
import MyProfile from "../../service/Setups/showProfile";
import PhotoLink from "../../service/Setups/photoSetup";
import type {
    ProfileSession,
    Section,
} from "../../service/apis/Compte/compteDataSession";
import getDataSession, {
    validate,
} from "../../service/apis/Compte/compteDataSession";
import { notify, uploadPhoto } from "../../service/Setups/setups";

import FormulaireCompte, { type ErreursCompte } from "./FormulaireCompte";
import detailsUsers from "./SousUserCompte";
import detailsEtablissement from "./EtablissementCompte";
import type { FonctionUsers } from "../../Response";
import {
    cibleCompte,
    champsProfil,
    normalize,
    type Profile,
    type TypeProfil,
    type Champ,
} from "./profilCompte";

import {
    application_type,
    hospitalProfileEndpoint,
    staffProfileEndpoint,
} from "../../service/Setups/NormalizeEnv";

const staggerContainer: Variants = {
    hidden: { opacity: 0 },
    visible: {
        opacity: 1,
        transition: { staggerChildren: 0.065, delayChildren: 0.08 },
    },
};

const cardReveal: Variants = {
    hidden: { opacity: 0, y: 18, scale: 0.985 },
    visible: {
        opacity: 1,
        y: 0,
        scale: 1,
        transition: { type: "spring", stiffness: 230, damping: 24 },
    },
};

export default function Compte() {
    const { user, loading, checkSession } = useAuth();

    if (loading)
        return (
            <div className="account-state" role="status">
                Chargement du compte…
            </div>
        );

    if (!user?.type_session)
        return (
            <div className="account-state" role="alert">
                Session indisponible.
            </div>
        );

    const type = user.type_session;

    const { typeProfil, profilId, compteId } = cibleCompte(
        type,
        user.users_id,
        user.hospitalId,
    );

    if (!profilId || !compteId)
        return (
            <div className="account-state" role="alert">
                Identifiant du compte indisponible.
            </div>
        );

    return (
        <EspaceCompte
            key={JSON.stringify([type, profilId, compteId])}
            type={type}
            typeProfil={typeProfil}
            id={profilId}
            compteId={compteId}
            endpoint={
                typeProfil === "hospital"
                    ? hospitalProfileEndpoint
                    : staffProfileEndpoint
            }
            checkSession={checkSession}
        />
    );
}

type CompteProps = {
    type: FonctionUsers;
    typeProfil: TypeProfil;
    id: number;
    compteId: number;
    endpoint: string;
    checkSession: ReturnType<typeof useAuth>["checkSession"];
};

function EspaceCompte({
    type,
    typeProfil,
    id,
    compteId,
    endpoint,
    checkSession,
}: CompteProps): ReactElement {
    const { user } = useAuth();
    const reducedMotion = useReducedMotion();
    const [section, setSection] = useState<Section>("overview");
    const [draft, setDraft] = useState<Profile | null>(null);
    const [errors, setErrors] = useState<ErreursCompte>({});
    const [preparingPhoto, setPreparingPhoto] = useState(false);
    const [refreshing, setRefreshing] = useState(false);
    const [saving, setSaving] = useState(false);
    const [preview, setPreview] = useState<string | null>(null);
    const [photoFile, setPhoto] = useState<File | null>(null);

    const [visible, setVisibility] = useState<boolean>(false);
    const [data, setData] = useState<ProfileSession>();

    const [loadFailed, setLoadFailed] = useState(false);
    const [revision, setRevision] = useState(0);

    useEffect(() => {
        const controller = new AbortController();
        async function load() {
            try {
                const result = await getDataSession(
                    ["hospital", "administrateur"].includes(typeProfil)
                        ? "hospital"
                        : "sous_users",
                    id,
                    controller.signal,
                );
                if (controller.signal.aborted) return;
                if (!result) throw new Error();
                setData(result);
                setLoadFailed(false);
                setDraft(null);
                setErrors({});
                setPreview(null);
                setPhoto(null);
            } catch {
                if (!controller.signal.aborted) setLoadFailed(true);
            }
        }
        void load();
        return () => {
            controller.abort();
        };
    }, [typeProfil, type, id, revision, user]);

    useEffect(
        () => () => {
            if (preview?.startsWith("blob:")) URL.revokeObjectURL(preview);
        },
        [preview],
    );

    const base = useMemo(
        () => (data ? normalize(data, typeProfil) : null),
        [data, typeProfil],
    );
    const profile = draft ?? base;
    const hasUnsavedChanges = Boolean(
        photoFile ||
        (draft &&
            base &&
            champsProfil(base).some(
                ({ key, value }) => Reflect.get(draft, key) !== value,
            )),
    );
    const fullName =
        profile?.type === "sous_users"
            ? [profile.noms, profile.prenoms].join(" ").trim()
            : (profile?.groupes ?? "");
    const initials =
        fullName
            .split(/\s+/)
            .slice(0, 2)
            .map((word) => word.charAt(0))
            .join("")
            .toUpperCase() || "MS";
    const valeurs = profile
        ? [
              ...champsProfil(profile).map((champ) => champ.value),
              preview || profile.photo,
          ]
        : [];
    const profileCompletion = valeurs.length
        ? Math.round(
              (100 * valeurs.filter((value) => value.trim()).length) /
                  valeurs.length,
          )
        : 0;

    const setField = (key: Champ, value: string) => {
        setDraft((previous) => {
            const current = previous ?? base;
            return current && key in current
                ? { ...current, [key]: value }
                : current;
        });

        setErrors((previous) => {
            const next = { ...previous };
            delete next[key];
            return next;
        });
    };

    const { can } = useAdminAccess();
    const save = async (event: React.SubmitEvent<HTMLFormElement>) => {
        event.preventDefault();

        if (!profile || !base || saving || preparingPhoto || (profile.type === "hospital" && !can("facility.update"))) return;

        const nextErrors: ErreursCompte =
            profile.type === "sous_users" ? validate(profile) : {};

        for (const champ of champsProfil(profile)) {
            if (champ.required && !champ.value.trim())
                nextErrors[champ.key] = "Ce champ est obligatoire.";
        }

        setErrors(nextErrors);
        if (Object.keys(nextErrors).length) {
            notify(
                "error",
                "Formulaire incomplet",
                "Corrigez les champs avant l'envoi.",
            );

            return;
        }

        setSaving(true);
        try {
            if (!endpoint)
                throw new Error(
                    "La route de modification du profil doit être configurée.",
                );

            const form = new FormData();
            if (!user) return;

            if (profile.type === "sous_users")
                form.set("sousUserId", profile.identifiant || String(id));
            else form.set("id", String(id));
            form.set("userId", String(getSessionUserId(user)));
            form.set("affiliateId", String(user.hospitalId));
            form.set("type", application_type);

            for (const champ of champsProfil(profile)) {
                form.set(champ.key, champ.value);
            }
            if (photoFile) form.set("photo", photoFile);

            const response = await client.post<{
                status: boolean;
                message?: string;
            }>(endpoint, form, {
                credentials: "include",
                retries: 0,
                timeout: 20000,
            });
            if (response.status === 404 || response.status === 405)
                throw new Error(
                    "La modification du profil n'est pas disponible.",
                );
            if (!response.ok || response.data?.status !== true)
                throw new Error(
                    response.data?.message ||
                        "Le serveur n'a pas confirmé la mise à jour.",
                );
            const fresh = await checkSession();
            if (!fresh)
                throw new Error(
                    `Profil envoyé, mais la session n'a pas pu être actualisée. 
          Reconnectez-vous pour vérifier vos informations.`,
                );
            setRevision((current) => current + 1);
            setSection("overview");
            notify(
                "success",
                "Profil mis à jour",
                "La modification a été confirmée.",
            );
        } catch (cause) {
            notify(
                "error",
                "Mise à jour impossible",
                cause instanceof Error
                    ? cause.message
                    : "Impossible de contacter le serveur.",
            );
        } finally {
            setSaving(false);
        }
    };

    const cancel = () => {
        setDraft(base);
        setErrors({});
        setSection("overview");
        setPreview(null);
        setPhoto(null);
    };

    const restore = async () => {
        const confirmed = await Swal.fire({
            title: "Annuler les changements ?",
            text: "Les modifications non enregistrées seront abandonnées.",
            icon: "question",
            showCancelButton: true,
            confirmButtonText: "Réinitialiser",
            cancelButtonText: "Annuler",
            confirmButtonColor: "#147d68",
        });

        if (!confirmed.isConfirmed) return;

        cancel();
    };

    const refresh = async () => {
        setRefreshing(true);
        try {
            const ok = await checkSession();
            if (ok) setRevision((current) => current + 1);
            notify(
                ok ? "success" : "error",
                ok ? "Session actualisée" : "Session expirée",
                ok
                    ? "Les informations du serveur ont été rechargées."
                    : "Veuillez vous reconnecter.",
            );
        } catch {
            notify(
                "error",
                "Erreur réseau",
                "Impossible de joindre le serveur pour actualiser la session.",
            );
        } finally {
            setRefreshing(false);
        }
    };

    const photoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
        setPreparingPhoto(true);
        try {
            const ph = await uploadPhoto(e);
            if (ph) {
                setPreview(ph.preview);
                setPhoto(ph.photo);
                // eslint-disable-next-line @typescript-eslint/no-unused-vars
                setErrors(({ photo: _photo, ...rest }) => rest);
            }
        } catch {
            setErrors((previous) => ({
                ...previous,
                photo: "Impossible de préparer la photo.",
            }));
        } finally {
            setPreparingPhoto(false);
        }
    };

    if (loadFailed)
        return (
            <div className="account-state" role="alert">
                Impossible de charger le profil.{" "}
                <button
                    type="button"
                    onClick={() => {
                        setLoadFailed(false);
                        setRevision((current) => current + 1);
                    }}
                >
                    Réessayer
                </button>
            </div>
        );
    if (!data || !profile)
        return (
            <div className="account-state" role="status">
                Chargement du profil…
            </div>
        );

    const fonction =
        profile.type === "sous_users" ? profile.type_fonction : "Établissement";
    const details =
        profile.type === "sous_users"
            ? detailsUsers(profile)
            : detailsEtablissement(profile);
    const dossierPhoto = typeProfil === "hospital" ? "hospital" : "sous_users";
    const photoUsers =
        preview ??
        (profile.photo ? PhotoLink(dossierPhoto, profile.photo) : "");

    const show = () => {
        setVisibility(true);
    };

    return (
        <motion.main
            className="account-page"
            initial={reducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.35 }}
        >
            <MyProfile
                type={dossierPhoto}
                visible={visible}
                setting={setVisibility}
                photo={photoUsers}
            />
            <motion.div
                className="account-heading"
                initial={reducedMotion ? false : { opacity: 0, y: -12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.42, ease: "easeOut" }}
            >
                <div>
                    <span className="account-overline">
                        <span /> ESPACE PERSONNEL / PARAMÈTRES
                    </span>
                </div>
                <button
                    className="account-btn account-btn-light"
                    onClick={() => void refresh()}
                    disabled={
                        refreshing ||
                        saving ||
                        preparingPhoto ||
                        hasUnsavedChanges
                    }
                    type="button"
                >
                    <FiRefreshCw className={refreshing ? "account-spin" : ""} />{" "}
                    Actualiser
                </button>
            </motion.div>

            <motion.section
                className="account-cover"
                initial={
                    reducedMotion ? false : { opacity: 0, y: 34, scale: 0.975 }
                }
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ type: "spring", stiffness: 130, damping: 19 }}
            >
                <div className="account-cover-art" aria-hidden="true">
                    <motion.span
                        animate={
                            reducedMotion
                                ? undefined
                                : {
                                      x: [0, -18, 0],
                                      y: [0, 14, 0],
                                      scale: [1, 1.07, 1],
                                  }
                        }
                        transition={{
                            duration: 15,
                            repeat: Infinity,
                            ease: "easeInOut",
                        }}
                    />
                    <motion.span
                        animate={
                            reducedMotion
                                ? undefined
                                : { x: [0, 15, 0], y: [0, -12, 0] }
                        }
                        transition={{
                            duration: 19,
                            repeat: Infinity,
                            ease: "easeInOut",
                        }}
                    />
                    <motion.span
                        animate={
                            reducedMotion
                                ? undefined
                                : { rotate: [0, 8, 0], scale: [1, 1.04, 1] }
                        }
                        transition={{
                            duration: 17,
                            repeat: Infinity,
                            ease: "easeInOut",
                        }}
                    />
                </div>
                <div className="account-cover-top">
                    <span className="account-cover-kicker">
                        <FiShield /> MSBC TOAMASINA
                    </span>
                    <span className="account-session-dot">
                        <i /> SESSION CONNECTÉE
                    </span>
                </div>
                <motion.div
                    className="account-cover-profile"
                    variants={staggerContainer}
                    initial={reducedMotion ? false : "hidden"}
                    animate="visible"
                >
                    <motion.div
                        className="account-photo-shell"
                        variants={cardReveal}
                        whileHover={
                            reducedMotion
                                ? undefined
                                : { scale: 1.055, rotate: -2 }
                        }
                    >
                        <div className="account-photo">
                            {photoUsers ? (
                                <img
                                    src={photoUsers}
                                    alt={initials}
                                    className="flex items-center-safe justify-center-safe text-4xl font-black text-white "
                                    onClick={show}
                                />
                            ) : (
                                <span>{initials}</span>
                            )}
                        </div>
                        <span className="account-photo-status">
                            <FiCheck />
                        </span>
                    </motion.div>
                    <motion.div
                        className="account-cover-name"
                        variants={cardReveal}
                    >
                        <span className="account-mini-label">
                            {typeProfil === "hospital"
                                ? "PROFIL DE L’ÉTABLISSEMENT"
                                : "PROFIL UTILISATEUR"}
                        </span>
                        <h2>{fullName || "Utilisateur MSBC"}</h2>
                        <p>
                            <FiActivity />{" "}
                            {fonction.replaceAll("_", " ") ||
                                "Fonction non renseignée"}
                        </p>
                    </motion.div>

                    <motion.button
                        variants={cardReveal}
                        whileHover={
                            reducedMotion ? undefined : { y: -3, scale: 1.025 }
                        }
                        whileTap={reducedMotion ? undefined : { scale: 0.96 }}
                        type="button"
                        disabled={typeProfil === "hospital" && !can("facility.update")} onClick={() => setSection("edit")}
                        className="account-cover-edit"
                    >
                        <FiEdit3 /> Modifier mon profil <FiArrowRight />
                    </motion.button>
                </motion.div>
                <div
                    className="account-completion"
                    aria-label={`Profil complété à ${profileCompletion} %`}
                >
                    <span>
                        <small>PROFIL COMPLÉTÉ</small>
                        <strong>{profileCompletion}%</strong>
                    </span>
                    <div>
                        <i style={{ width: `${profileCompletion}%` }} />
                    </div>
                </div>
            </motion.section>

            <motion.div
                className="account-status-strip"
                initial={reducedMotion ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.25, duration: 0.4 }}
            >
                <span>
                    <FiCheckCircle /> Compte connecté via MSBC
                </span>
                <span>
                    <FiShield /> Informations
                </span>
                {hasUnsavedChanges && (
                    <span className="account-local-mark">
                        <FiInfo /> Modifications non enregistrées
                    </span>
                )}
            </motion.div>

            <div className="account-body">
                <motion.aside
                    className="account-side"
                    initial={reducedMotion ? false : { opacity: 0, x: -22 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.2, duration: 0.45 }}
                >
                    <div className="account-side-menu">
                        <span className="account-side-title">
                            GESTION DU COMPTE
                        </span>
                        <motion.button
                            layout
                            whileHover={{ x: reducedMotion ? 0 : 4 }}
                            whileTap={{ scale: reducedMotion ? 1 : 0.98 }}
                            className={section === "overview" ? "selected" : ""}
                            onClick={() => setSection("overview")}
                            type="button"
                        >
                            {section === "overview" && (
                                <motion.span
                                    layoutId="account-active-pill"
                                    className="account-active-pill"
                                    transition={{
                                        type: "spring",
                                        stiffness: 380,
                                        damping: 35,
                                    }}
                                />
                            )}
                            <FiUser /> Vue d’ensemble <FiArrowRight />
                        </motion.button>
                        <motion.button
                            layout
                            whileHover={{ x: reducedMotion ? 0 : 4 }}
                            whileTap={{ scale: reducedMotion ? 1 : 0.98 }}
                            className={section === "edit" ? "selected" : ""}
                            disabled={typeProfil === "hospital" && !can("facility.update")} onClick={() => setSection("edit")}
                            type="button"
                        >
                            {section === "edit" && (
                                <motion.span
                                    layoutId="account-active-pill"
                                    className="account-active-pill"
                                    transition={{
                                        type: "spring",
                                        stiffness: 380,
                                        damping: 35,
                                    }}
                                />
                            )}
                            <FiEdit3 /> Modifier le profil <FiArrowRight />
                        </motion.button>
                        <motion.button
                            layout
                            whileHover={{ x: reducedMotion ? 0 : 4 }}
                            whileTap={{ scale: reducedMotion ? 1 : 0.98 }}
                            className={section === "security" ? "selected" : ""}
                            onClick={() => setSection("security")}
                            type="button"
                        >
                            {section === "security" && (
                                <motion.span
                                    layoutId="account-active-pill"
                                    className="account-active-pill"
                                    transition={{
                                        type: "spring",
                                        stiffness: 380,
                                        damping: 35,
                                    }}
                                />
                            )}
                            <FiLock /> Sécurité <FiArrowRight />
                        </motion.button>
                    </div>

                    <div className="account-side-help">
                        <div className="account-help-icon">
                            <FiShield />
                        </div>
                        <h3>Vos données, votre contrôle</h3>
                        <p>
                            Les changements sont enregistré et validés
                            uniquement après confirmation de celui-ci.
                        </p>
                    </div>
                </motion.aside>

                <AnimatePresence mode="wait">
                    <motion.div
                        key={section}
                        className="account-panel"
                        initial={
                            reducedMotion
                                ? false
                                : { opacity: 0, x: 18, filter: "blur(4px)" }
                        }
                        animate={{ opacity: 1, x: 0, filter: "blur(0px)" }}
                        exit={
                            reducedMotion
                                ? { opacity: 0 }
                                : { opacity: 0, x: -12, filter: "blur(3px)" }
                        }
                        transition={{ duration: 0.28, ease: "easeOut" }}
                    >
                        {section === "overview" && (
                            <>
                                <header className="account-panel-head">
                                    <div>
                                        <span className="account-section-tag">
                                            <FiFileText /> VOTRE IDENTITÉ
                                        </span>
                                        <h2>Informations personnelles</h2>
                                        <p>
                                            Renseignements associés à votre
                                            espace MSBC.
                                        </p>
                                    </div>
                                    <button
                                        className="account-btn account-btn-outline"
                                        type="button"
                                        disabled={typeProfil === "hospital" && !can("facility.update")} onClick={() => setSection("edit")}
                                    >
                                        <FiEdit3 /> Modifier
                                    </button>
                                </header>

                                <motion.div
                                    className="account-details"
                                    variants={staggerContainer}
                                    initial={reducedMotion ? false : "hidden"}
                                    animate="visible"
                                >
                                    {details.map((item) => (
                                        <motion.div
                                            variants={cardReveal}
                                            whileHover={
                                                reducedMotion
                                                    ? undefined
                                                    : {
                                                          y: -3,
                                                          boxShadow:
                                                              "0 8px 28px rgba(10,70,55,.07)",
                                                      }
                                            }
                                            className="account-detail"
                                            key={item.label}
                                        >
                                            <span className="account-detail-icon">
                                                {item.icon}
                                            </span>
                                            <div>
                                                <small>{item.label}</small>
                                                <strong>
                                                    {item.value ||
                                                        "Non renseigné"}
                                                </strong>
                                            </div>
                                        </motion.div>
                                    ))}
                                </motion.div>

                                <div className="account-description">
                                    <span>
                                        <FiFileText /> À PROPOS
                                    </span>
                                    <p>
                                        {profile?.description ||
                                            "Aucune description renseignée pour ce profil."}
                                    </p>
                                </div>

                                <div className="account-panel-foot">
                                    <span>
                                        <FiInfo /> Informations
                                    </span>
                                    <button
                                        type="button"
                                        disabled={typeProfil === "hospital" && !can("facility.update")} onClick={() => setSection("edit")}
                                    >
                                        Mettre à jour mes informations{" "}
                                        <FiArrowRight />
                                    </button>
                                </div>
                            </>
                        )}

                        {section === "edit" && (typeProfil !== "hospital" || can("facility.update")) && (
                            <>
                                <header className="account-panel-head">
                                    <div>
                                        <span className="account-section-tag">
                                            <FiEdit3 /> MODIFICATION DU PROFIL
                                        </span>
                                        <h2>Modifier mes informations</h2>
                                        <p>
                                            Enregistrez pour appliquer vos
                                            modifications.
                                        </p>
                                    </div>
                                    <button
                                        className="account-btn account-btn-outline"
                                        type="button"
                                        disabled={saving || preparingPhoto}
                                        onClick={cancel}
                                    >
                                        <FiArrowLeft /> Retour
                                    </button>
                                </header>

                                <FormulaireCompte
                                    profile={profile}
                                    user={{ id, fonction }}
                                    photoSrc={photoUsers}
                                    initials={initials}
                                    errors={errors}
                                    saving={saving}
                                    preparingPhoto={preparingPhoto}
                                    staggerContainer={staggerContainer}
                                    cardReveal={cardReveal}
                                    setField={setField}
                                    uploadPhoto={photoUpload}
                                    save={save}
                                    cancel={cancel}
                                />
                            </>
                        )}

                        {section === "security" && (
                            <>
                                <header className="account-panel-head">
                                    <div>
                                        <span className="account-section-tag">
                                            <FiShield /> CONFIDENTIALITÉ ET
                                            ACCÈS
                                        </span>
                                        <h2>Sécurité du compte</h2>
                                        <p>
                                            Gérez le mot de passe de votre
                                            compte et les accès à votre session.
                                        </p>
                                    </div>
                                </header>
                                <div className="account-security-feature">
                                    <div className="account-security-symbol">
                                        <FiLock />
                                    </div>
                                    <div>
                                        <span>
                                            <FiCheckCircle /> Session
                                            authentifiée
                                        </span>
                                    </div>
                                </div>

                                <PasswordChangeForm id={compteId} type={type} />

                                <div className="account-security-row">
                                    <span className="account-detail-icon">
                                        <FiRotateCcw />
                                    </span>
                                    <div>
                                        <strong>
                                            Annuler les modifications en cours
                                        </strong>
                                        <p>
                                            Retrouver les informations
                                            confirmées.
                                        </p>
                                    </div>
                                    <button
                                        className="account-btn account-btn-outline"
                                        type="button"
                                        onClick={() => void restore()}
                                    >
                                        Restaurer
                                    </button>
                                </div>
                            </>
                        )}
                    </motion.div>
                </AnimatePresence>
            </div>
            {/* exee */}
        </motion.main>
    );
}
