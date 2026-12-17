import { useRef, type ChangeEvent, type ReactElement } from "react";
import { motion, useReducedMotion, type Variants } from "framer-motion";
import {
    FiArrowRight,
    FiCamera,
    FiRefreshCw,
    FiSave,
    FiX,
} from "react-icons/fi";

import { champsProfil, type Profile, type Champ } from "./profilCompte";

export interface UtilisateurCompte {
    id: number | string;
    fonction: string | null;
}

export type ErreursCompte = Partial<
    Record<Champ | "photo" | "description", string>
>;

interface FormulaireCompteProps {
    profile: Profile;
    user: UtilisateurCompte | null | undefined;
    photoSrc: string;
    initials: string;
    errors: ErreursCompte;
    saving: boolean;
    preparingPhoto: boolean;
    staggerContainer: Variants;
    cardReveal: Variants;

    setField: (key: Champ, value: string) => void;
    uploadPhoto: (event: ChangeEvent<HTMLInputElement>) => void | Promise<void>;
    save: (event: React.SubmitEvent<HTMLFormElement>) => void | Promise<void>;
    cancel: () => void;
}

export default function FormulaireCompte({
    profile,
    user,
    photoSrc,
    initials,
    errors,
    saving,
    preparingPhoto,
    staggerContainer,
    cardReveal,
    setField,
    uploadPhoto,
    save,
    cancel,
}: FormulaireCompteProps): ReactElement {
    const photoInput = useRef<HTMLInputElement>(null);
    const reducedMotion = useReducedMotion();

    const fonction = user?.fonction?.replaceAll("_", " ") || "Non renseignée";
    const numeroCompte =
        profile.identifiant != null ? String(profile.identifiant) : "";

    const description = profile?.description ?? "";

    function handleSubmit(event: React.SubmitEvent<HTMLFormElement>): void {
        event.preventDefault();

        if (!saving) {
            void save(event);
        }
    }

    return (
        <form onSubmit={handleSubmit} method="post" aria-busy={saving}>
            <motion.div
                className="account-edit-photo"
                initial={reducedMotion ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: reducedMotion ? 0 : 0.08 }}
            >
                <div className="account-edit-avatar">
                    {photoSrc ? (
                        <img
                            src={photoSrc}
                            alt={initials}
                            className="flex items-center-safe justify-center-safe text-3xl"
                        />
                    ) : (
                        <span>{initials}</span>
                    )}
                </div>

                <div>
                    <h3>Photo de profil</h3>
                    <p>
                        JPG, PNG ou WebP — 5 Mo maximum. Image optimisée
                        automatiquement.
                    </p>

                    <button
                        type="button"
                        className="account-btn account-btn-outline"
                        disabled={saving || preparingPhoto}
                        onClick={() => photoInput.current?.click()}
                    >
                        <FiCamera aria-hidden="true" />
                        Changer la photo
                    </button>

                    <input
                        ref={photoInput}
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        onChange={uploadPhoto}
                        hidden
                    />

                    {errors.photo && (
                        <small className="account-error" role="alert">
                            {errors.photo}
                        </small>
                    )}
                </div>
            </motion.div>

            <motion.div
                className="account-form-grid"
                variants={staggerContainer}
                initial={reducedMotion ? false : "hidden"}
                animate="visible"
            >
                {champsProfil(profile).map(
                    ({ key, label, type, required, value }) => (
                        <motion.label
                            key={key}
                            className="account-field"
                            variants={cardReveal}
                        >
                            <span>
                                {label}
                                {required && " *"}
                            </span>

                            <input
                                name={key}
                                type={type}
                                value={value}
                                disabled={saving || preparingPhoto}
                                onChange={(event) =>
                                    setField(key, event.currentTarget.value)
                                }
                                required={required}
                                aria-invalid={Boolean(errors[key])}
                                placeholder={label}
                            />

                            {errors[key] && (
                                <small className="account-error" role="alert">
                                    {errors[key]}
                                </small>
                            )}
                        </motion.label>
                    ),
                )}

                <motion.label className="account-field" variants={cardReveal}>
                    <span>Fonction</span>
                    <input type="text" value={fonction} disabled />
                </motion.label>

                <motion.label className="account-field" variants={cardReveal}>
                    <span>Numéro de compte</span>
                    <input type="text" value={numeroCompte} disabled />
                    <small>Identifiant interne non modifiable.</small>
                </motion.label>

                <motion.label
                    className="account-field full"
                    variants={cardReveal}
                >
                    <span>Description personnelle</span>

                    <textarea
                        rows={4}
                        value={description}
                        maxLength={500}
                        placeholder="Parlez de votre rôle au sein de MSBC…"
                        readOnly
                        disabled
                    />

                    {errors.description ? (
                        <small className="account-error" role="alert">
                            {errors.description}
                        </small>
                    ) : (
                        <small className="account-counter">
                            {description.length}/500 caractères
                        </small>
                    )}
                </motion.label>
            </motion.div>

            <div className="account-editor-footer">
                <button
                    type="button"
                    className="account-btn account-btn-light"
                    disabled={saving || preparingPhoto}
                    onClick={cancel}
                >
                    <FiX aria-hidden="true" />
                    Annuler
                </button>

                <button
                    type="submit"
                    className="account-btn account-btn-primary"
                    disabled={saving || preparingPhoto}
                >
                    {saving ? (
                        <>
                            <FiRefreshCw
                                className="account-spin"
                                aria-hidden="true"
                            />
                            <span>Enregistrement…</span>
                        </>
                    ) : (
                        <>
                            <FiSave aria-hidden="true" />
                            <span>Enregistrer sur le serveur</span>
                            <FiArrowRight aria-hidden="true" />
                        </>
                    )}
                </button>
            </div>
        </form>
    );
}
