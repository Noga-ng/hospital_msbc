import { motion, useReducedMotion } from "framer-motion";
import type { usersField } from "../createUsers/createUsers";
import type { fonctionList } from "../../service/admin/adminApi";
import {
    MAX_PASSWORD_LENGTH,
    MIN_PASSWORD_LENGTH,
} from "../../service/passwordRules";
import { useRef, useState, type ChangeEvent } from "react";
import { FiCamera, FiEye, FiEyeOff, FiSave, FiUser } from "react-icons/fi";
import type { PasswordKey } from "../../service/hospital/contracts";

interface FormUserProps {
    fields: usersField;
    submit: (event: React.SubmitEvent<HTMLFormElement>) => void;
    set: (key: keyof usersField, value: string | number) => void;
    fontionUser: fonctionList[];
    errorsPasswords: Partial<Record<PasswordKey, string>>;
    error: string;
    cancel: () => void;
    saving: boolean;
    uploadPhoto: (event: ChangeEvent<HTMLInputElement>) => void;
    preview: string | null;
    buttonText?:string;
    passwordRequired?: boolean;
}



export default function FormulaireUsers({
    fields,
    submit,
    set,
    fontionUser,
    errorsPasswords,
    error,
    cancel,
    saving,
    uploadPhoto,
    preview,
    passwordRequired = true,
    buttonText
}: FormUserProps) {

    const reducedMotion = useReducedMotion();
    const [visible, setVisible] = useState<
        Partial<Record<PasswordKey, boolean>>
    >({});
    const photoInput = useRef<HTMLInputElement>(null);

    const INPUTS: { key: PasswordKey; label: string; autoComplete: string }[] =
        [
            {
                key: "password",
                label: "mot de passe",
                autoComplete: "new-password",
            },
            {
                key: "confirmPassword",
                label: "Confirmer le nouveau mot de passe",
                autoComplete: "new-password",
            },
        ];

    return (
        <form className="admin-panel admin-form" onSubmit={submit}>
            <h2>Informations du compte</h2>
            <div className="admin-form-grid">
                <label>
                    Nom *
                    <input
                        required
                        value={fields.noms}
                        maxLength={120}
                        onChange={(e) => set("noms", e.target.value)}
                        autoComplete="off"
                    />
                </label>
                <label>
                    Prénoms *
                    <input
                        required
                        value={fields.prenoms}
                        maxLength={160}
                        onChange={(e) => set("prenoms", e.target.value)}
                        autoComplete="off"
                    />
                </label>
                <label>
                    CIN *
                    <input
                        required
                        value={fields.cin}
                        inputMode="numeric"
                        maxLength={12}
                        onChange={(e) => set("cin", e.target.value)}
                        autoComplete="off"
                    />
                </label>
                <label>
                    Téléphone *
                    <input
                        required
                        type="tel"
                        value={fields.telephone}
                        onChange={(e) => set("telephone", e.target.value)}
                        autoComplete="off"
                    />
                </label>
                <label>
                    Fonction
                    <select
                        value={fields.fonction}
                        onChange={(e) => set("fonction", Number(e.target.value))}
                    >
                        <option value="0">Sélectionnez une fonction</option>
                        {fontionUser.map((f) => (
                            <option key={f.id} title={f.description} value={f.id}>
                                {f.type}
                            </option>
                        ))}
                    </select>
                </label>
                <label className="cursor-pointer">
                    <motion.div
                        className="account-edit-photo"
                        initial={reducedMotion ? false : { opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.08 }}
                    >
                        <div className="account-edit-avatar">
                            {preview ? (
                                <img
                                    src={preview !== null ? preview : ""}
                                    alt=" "
                                />
                            ) : (
                                <span>
                                    <FiUser size={50} />
                                </span>
                            )}
                        </div>
                        <div>
                            <h3>Photo de profil</h3>
                            <p>JPG, PNG ou WebP — 5 Mo maximum.</p>
                            <button
                                className="account-btn account-btn-outline cursor-pointer"
                                type="button"
                                onClick={() => photoInput.current?.click()}
                            >
                                <FiCamera /> Changer la photo
                            </button>

                            <input
                                ref={photoInput}
                                type="file"
                                hidden
                                accept="image/png,image/jpeg,image/webp"
                                onChange={uploadPhoto}
                            />
                        </div>
                    </motion.div>
                </label>
            </div>

            <div className="admin-form-grid">
                {INPUTS.map(({ key, label, autoComplete }) => (
                    <div className="account-field" key={key}>
                        <label
                            className="flex-row!"
                            htmlFor={`msbc-password-${key}`}
                        >
                            {label} {passwordRequired && <span aria-hidden="true">*</span>}
                        </label>
                        <div className="account-password-input">
                            <input
                                id={`msbc-password-${key}`}
                                name={key}
                                type={visible[key] ? "text" : "password"}
                                autoComplete={autoComplete}
                                value={fields[key]}
                                onChange={(event) =>
                                    set(key, event.target.value)
                                }
                                aria-invalid={Boolean(errorsPasswords[key])}
                                aria-describedby={
                                    errorsPasswords[key]
                                        ? `msbc-password-error-${key}`
                                        : undefined
                                }
                                required={passwordRequired || Boolean(fields.password || fields.confirmPassword)}
                                minLength={
                                    key === "password"
                                        ? MIN_PASSWORD_LENGTH
                                        : undefined
                                }
                                maxLength={
                                    MAX_PASSWORD_LENGTH * 4
                                }
                                disabled={saving}
                                spellCheck={false}
                                autoCapitalize="off"
                            />
                            <button
                                type="button"
                                disabled={saving}
                                className="account-password-toggle cursor-pointer"
                                aria-label={`${visible[key] ? "Masquer" : "Afficher"} : ${label.toLowerCase()}`}
                                aria-pressed={Boolean(visible[key])}
                                onClick={() =>
                                    setVisible((previous) => ({
                                        ...previous,
                                        [key]: !previous[key],
                                    }))
                                }
                            >
                                {visible[key] ? <FiEyeOff /> : <FiEye />}
                            </button>
                        </div>
                        {errorsPasswords[key] && (
                            <small
                                id={`msbc-password-error-${key}`}
                                className="account-error"
                                role="alert"
                            >
                                {errorsPasswords[key]}
                            </small>
                        )}
                    </div>
                ))}
            </div>

            {error && (
                <p className="admin-error" role="alert">
                    {error}
                </p>
            )}
            <div className="admin-actions">
                <button
                    type="button"
                    onClick={cancel}
                    className="admin-primary bg-gray-400! border-red-200!"
                    disabled={saving}
                >
                    annuler
                </button>
                <button
                    type="submit"
                    className="admin-primary"
                    disabled={saving}
                >
                    <FiSave />{" "}
                    {buttonText ? buttonText : (saving ? "Création en cours…" : "Créer le compte")}
                </button>
            </div>
        </form>
    );
}
