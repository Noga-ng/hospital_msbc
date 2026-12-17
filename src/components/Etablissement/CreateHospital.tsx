import { useRef, useState, type ChangeEvent, type ReactElement } from "react";

import { Link, useNavigate, useOutletContext } from "react-router";

import {
  FiArrowLeft,
  FiCheckCircle,
  FiImage,
  FiHome,
  FiUser,
  FiMapPin,
  FiClipboard,
  FiEye,
  FiEyeOff,
  FiLock,
} from "react-icons/fi";

import { motion } from "framer-motion";

import Field from "./Field";
import msbc from "../../assets/images/msbc.jpg";

import {
  cancelCreation,
  createEstablishment,
  establishmentTypes,
  INPUTS,
  type CreationSession,
} from "../../service/hospital/establishment";

import ResizeImg, { PhotoUrl } from "../../service/ResizeImg";
import { notify } from "../../service/Setups/setups";
import PhotoLink from "../../service/Setups/photoSetup";
import MyProfile from "../../service/Setups/showProfile";
import type {
  CreateEtablissement,
  EtablissementType,
} from "../../service/hospital/contracts";
import SetFormData from "../../service/formData";
import {
  MAX_PASSWORD_LENGTH,
  MIN_PASSWORD_LENGTH,
} from "../../service/passwordRules";

/* =====================================================
 * TYPES
 * ===================================================== */

type FormFields = Omit<CreateEtablissement, "type"> & {
  type: EtablissementType | "";
};

type PasswordKey = "password" | "confirmPassword";

type TextFieldKey = Exclude<
  keyof FormFields,
  "photo" | "affiliateName" | "type" | PasswordKey
>;

type FieldConfig =
  | {
      key: TextFieldKey;
      label: string;
      kind: "input";
      type?: "text" | "tel" | "email";
      placeholder?: string;
      required?: boolean;
      maxLength?: number;
      pattern?: string;
      inputMode?: "text" | "numeric" | "tel" | "email";
      autoComplete?: string;
    }
  | {
      key: "type";
      label: string;
      kind: "select";
      required?: boolean;
    }
  | {
      key: "description";
      label: string;
      kind: "textarea";
      placeholder?: string;
      rows?: number;
      required?: boolean;
    };

interface SectionConfig {
  id: string;
  title: string;
  icon: ReactElement;
  fields: FieldConfig[];
}

interface PasswordFieldError {
  password?: string;
  confirmPassword?: string;
}

/* =====================================================
 * STYLES
 * ===================================================== */

const inputClass = `
  w-full min-w-0 rounded-xl border border-slate-300
  bg-slate-50/70 px-4 py-3 text-base text-slate-900
  transition-colors hover:border-slate-400
  focus:border-teal-700 focus:bg-white
  focus:outline-none focus:ring-4 focus:ring-teal-700/10
`;

const cardClass = `
  rounded-3xl border border-[#d9e6df] bg-white
  p-5 shadow-[0_8px_30px_-22px_#23523e] sm:p-7
`;

const gridClass = "mt-4 grid gap-4 sm:grid-cols-2";

/* =====================================================
 * INITIALISATION DU FORMULAIRE
 * ===================================================== */

const initialFields: FormFields = {
  noms: "",
  type: "",
  activite: "",
  description: "",
  responsable: "",
  telephone: "",
  cin: "",
  email: "",
  adresse: "",
  ville: "",
  region: "Atsinanana",
  photo: null,
  affiliateName: "hospital",
  password: "",
  confirmPassword: "",
};

/* =====================================================
 * COLLECTION DES CHAMPS
 * ===================================================== */

const sections: SectionConfig[] = [
  {
    id: "identification",
    title: "Identification",

    icon: (
      <FiHome className="size-10 rounded-xl bg-green-50 p-2 text-green-700" />
    ),

    fields: [
      {
        key: "noms",
        label: "Nom de l’établissement",
        kind: "input",
        required: true,
        placeholder: "Ex. Centre médical du Port",
        maxLength: 160,
      },
      {
        key: "type",
        label: "Type d’établissement",
        kind: "select",
        required: true,
      },
      {
        key: "activite",
        label: "Domaine d’activité",
        kind: "input",
        placeholder: "Ex. Médecine générale",
        maxLength: 160,
      },
      {
        key: "description",
        label: "Présentation",
        kind: "textarea",
        placeholder: "Décrivez brièvement les services proposés.",
        rows: 4,
      },
    ],
  },

  {
    id: "responsable",
    title: "Responsable et coordonnées",

    icon: (
      <FiUser className="size-10 rounded-xl bg-blue-50 p-2 text-blue-700" />
    ),

    fields: [
      {
        key: "responsable",
        label: "Nom du responsable",
        kind: "input",
        required: true,
        placeholder: "Ex. RAKOTO Lala",
        autoComplete: "name",
      },
      {
        key: "telephone",
        label: "Téléphone",
        kind: "input",
        type: "tel",
        required: true,
        placeholder: "Ex. 0340000000",
        autoComplete: "tel",
      },
      {
        key: "cin",
        label: "CIN du responsable",
        kind: "input",
        placeholder: "12 chiffres sans espaces",
        inputMode: "numeric",
        pattern: "[0-9]{12}",
        maxLength: 12,
      },
      {
        key: "email",
        label: "Adresse e-mail",
        kind: "input",
        type: "email",
        placeholder: "Ex. accueil@example.org",
        autoComplete: "email",
      },
    ],
  },

  {
    id: "adresse",
    title: "Localisation de l’établissement",

    icon: (
      <FiMapPin className="size-10 rounded-xl bg-orange-50 p-2 text-orange-700" />
    ),

    fields: [
      {
        key: "adresse",
        label: "Adresse de l’établissement",
        kind: "input",
        placeholder: "Ex. Lot 12, quartier Ankirihiry",
      },
      {
        key: "ville",
        label: "Ville ou commune",
        kind: "input",
        placeholder: "Ex. Toamasina",
      },
      {
        key: "region",
        label: "Région",
        kind: "input",
        placeholder: "Ex. Atsinanana",
      },
    ],
  },
];

/* =====================================================
 * VALIDATION DU TYPE D'ÉTABLISSEMENT
 * ===================================================== */

function isEtablissementType(value: string): value is EtablissementType {
  return Object.hasOwn(establishmentTypes, value);
}

/* =====================================================
 * COMPOSANT PRINCIPAL
 * ===================================================== */

export default function CreateHospital(): ReactElement {
  const session = useOutletContext<CreationSession>();
  const navigate = useNavigate();

  const [fields, setFields] = useState<FormFields>(initialFields);

  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [created, setCreated] = useState("");

  const [preview, setPreview] = useState<string | null>(null);

  const [visible, setVisibility] = useState(false);

  const [visiblePasswords, setVisiblePasswords] = useState<
    Record<PasswordKey, boolean>
  >({
    password: false,
    confirmPassword: false,
  });

  const [errorsPasswords, setPasswordErrors] = useState<PasswordFieldError>({});

  const lock = useRef(false);
  const logoInput = useRef<HTMLInputElement>(null);

  const disabled = busy || uploading;

  const author = [session.noms, session.prenoms].filter(Boolean).join(" ");

  const typeLabel = fields.type ? establishmentTypes[fields.type] : "";

  /* =====================================================
   * MODIFICATION GÉNÉRIQUE DES CHAMPS
   * ===================================================== */

  function set<K extends keyof FormFields>(key: K, value: FormFields[K]): void {
    setFields((previous) => ({
      ...previous,
      [key]: value,
    }));

    setError("");

    if (key === "password" || key === "confirmPassword") {
      setPasswordErrors({});
    }
  }

  /* =====================================================
   * RÉCAPITULATIF
   * ===================================================== */

  const summary = [
    {
      label: "Responsable",
      value: fields.responsable,
    },
    {
      label: "Téléphone",
      value: fields.telephone,
    },
    {
      label: "Domaine d’activité",
      value: fields.activite,
    },
    {
      label: "CIN du responsable",
      value: fields.cin,
    },
    {
      label: "Localisation",
      value: [fields.adresse, fields.ville, fields.region]
        .map((value) => value.trim())
        .filter(Boolean)
        .join(", "),
    },
    {
      label: "Adresse e-mail",
      value: fields.email,
    },
  ];

  /* =====================================================
   * GESTION DE LA PHOTO
   * ===================================================== */

  const uploadPhoto = async (
    event: ChangeEvent<HTMLInputElement>,
  ): Promise<void> => {
    const file = event.target.files?.[0];

    event.target.value = "";

    if (!file || lock.current) return;

    lock.current = true;
    setUploading(true);

    try {
      // Conservation de ton système de redimensionnement.

      const resizedPhoto = await ResizeImg(file, 6);

      if (!resizedPhoto) return;

      // Aperçu uniquement destiné à l'affichage.

      const photoPreview = await PhotoUrl(resizedPhoto);

      setPreview(photoPreview);

      // Enregistrement du véritable File dans fields.

      set("photo", resizedPhoto);
    } catch (err) {
      await notify(
        "error",
        "Erreur",
        err instanceof Error
          ? err.message
          : "Impossible de téléverser la photo.",
      );
    } finally {
      setUploading(false);
      lock.current = false;
    }
  };

  function retirerPhoto(): void {
    if (logoInput.current) {
      logoInput.current.value = "";
    }

    setPreview(null);
    set("photo", null);
  }

  /* =====================================================
   * ENREGISTREMENT DE L'ÉTABLISSEMENT
   * ===================================================== */

  async function submit(
    event: React.SubmitEvent<HTMLFormElement>,
  ): Promise<void> {
    event.preventDefault();

    if (lock.current) return;

    if (!isEtablissementType(fields.type)) {
      setError("Sélectionnez un type d’établissement valide.");

      return;
    }

    const values: CreateEtablissement = {
      noms: fields.noms.trim(),
      type: fields.type,
      activite: fields.activite.trim(),
      description: fields.description?.trim() ?? "",
      responsable: fields.responsable.trim(),
      telephone: fields.telephone.trim(),
      cin: fields.cin.trim(),
      email: fields.email.trim(),
      adresse: fields.adresse.trim(),
      ville: fields.ville.trim(),
      region: fields.region.trim(),

      // File | null | undefined
      photo: fields.photo,

      affiliateName: "hospital",
      password: fields.password,
      confirmPassword: fields.confirmPassword,
    };

    if (!values.noms || !values.responsable || !values.telephone) {
      setError("Renseignez toutes les informations obligatoires.");

      return;
    }

    if (values.cin && !/^[0-9]{12}$/.test(values.cin)) {
      setError("Le numéro CIN doit contenir exactement 12 chiffres.");

      return;
    }

    const passwordErrors: PasswordFieldError = {};

    if (
      Array.from(values.password).length < MIN_PASSWORD_LENGTH ||
      Array.from(values.password).length > MAX_PASSWORD_LENGTH ||
      !values.password.trim() || /\p{Cc}/u.test(values.password)
    ) {
      passwordErrors.password = `Le mot de passe doit contenir entre 
      ${MIN_PASSWORD_LENGTH} et ${MAX_PASSWORD_LENGTH} caractères.`;
    }

    if (!values.confirmPassword) {
      passwordErrors.confirmPassword = "Confirmez le mot de passe.";
    } else if (values.password !== values.confirmPassword) {
      passwordErrors.confirmPassword =
        "Les mots de passe ne correspondent pas.";
    }

    setPasswordErrors(passwordErrors);

    if (Object.keys(passwordErrors).length > 0) {
      setError("Vérifiez les champs du mot de passe.");
      return;
    }

    lock.current = true;
    setBusy(true);
    setError("");

    try {
      const form = SetFormData(values);
      form.append("adminId", String(session.id));
      form.append("sessionType", session.type_session);

      await createEstablishment(form, session);

      setCreated(values.noms);
      setFields((previous) => ({
        ...previous,
        password: "",
        confirmPassword: "",
      }));
      setVisiblePasswords({
        password: false,
        confirmPassword: false,
      });

      // La création est confirmée. Ne jamais rejouer le mot de passe administrateur.
      try { await cancelCreation(session); } catch { setError("Établissement créé. Fermez la session temporaire avant de vous reconnecter."); }

    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Enregistrement impossible.",
      );
    } finally {
      setBusy(false);
      lock.current = false;
    }
  }

  /* =====================================================
   * ANNULATION DE LA CRÉATION
   * ===================================================== */

  async function leave(): Promise<void> {
    if (lock.current) return;

    lock.current = true;
    setBusy(true);
    setError("");

    try {
      await cancelCreation(session);

      navigate("/login", {
        replace: true,
      });
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Retour à la connexion impossible.",
      );
    } finally {
      setBusy(false);
      lock.current = false;
    }
  }

  /* =====================================================
   * GÉNÉRATION DYNAMIQUE DES CHAMPS
   * ===================================================== */

  function renderField(field: FieldConfig): ReactElement {
    switch (field.kind) {
      case "select":
        return (
          <select
            name={field.key}
            value={fields.type}
            required={field.required}
            className={inputClass}
            onChange={(e) => {
              const value = e.target.value;

              set("type", isEtablissementType(value) ? value : "");
            }}
          >
            <option value="" disabled>
              Choisir un type
            </option>

            {Object.entries(establishmentTypes).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        );

      case "textarea":
        return (
          <textarea
            name={field.key}
            value={fields[field.key] ?? ""}
            placeholder={field.placeholder}
            rows={field.rows ?? 3}
            required={field.required}
            className={`${inputClass} resize-y`}
            onChange={(e) => set(field.key, e.target.value)}
          />
        );

      case "input":
        return (
          <input
            name={field.key}
            type={field.type ?? "text"}
            value={fields[field.key] ?? ""}
            placeholder={field.placeholder}
            required={field.required}
            maxLength={field.maxLength}
            pattern={field.pattern}
            inputMode={field.inputMode}
            autoComplete={field.autoComplete}
            className={inputClass}
            onChange={(e) => set(field.key, e.target.value)}
          />
        );
    }
  }

  /* =====================================================
   * INTERFACE
   * ===================================================== */

  return (
    <main className="min-h-screen bg-[#f3f7f4] px-4 pb-12 pt-5 text-slate-900 sm:px-8 lg:px-12">
      <MyProfile
        photo={session.photo}
        visible={visible}
        setting={setVisibility}
        type="users"
      />

      <div className="mx-auto max-w-6xl">
        {/* EN-TÊTE */}

        <header className="mb-7">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#ccddd2] pb-4">
            <div className="flex items-center gap-3">
              <img
                src={msbc}
                alt="Logo MSBC"
                className="size-11 rounded-xl bg-white object-contain"
              />

              <span className="font-bold tracking-tight text-[#204d3f]">
                MSBC Toamasina
              </span>
            </div>

            <div className="flex items-center gap-2 text-sm text-slate-600">
              {session.photo ? (
                <button
                  type="button"
                  aria-label="Afficher mon profil"
                  onClick={() => setVisibility(true)}
                  className="size-10 cursor-pointer overflow-hidden rounded-xl"
                >
                  <img
                    src={PhotoLink("users", session.photo)}
                    alt={author}
                    className="size-full bg-green-700 object-cover"
                  />
                </button>
              ) : (
                <FiUser size={18} aria-hidden="true" />
              )}

              {author || "Administrateur MSBC"}
            </div>
          </div>

          <h1 className="mt-7 text-3xl font-bold tracking-tight text-[#153e35] sm:mt-9 sm:text-5xl">
            Créer un établissement
          </h1>

          <p className="mt-3 text-sm text-slate-500">
            Renseignez les informations relatives à votre établissement de
            santé.
          </p>
        </header>

        {/* CONFIRMATION */}

        {created ? (
          <section className={cardClass} role="status">
            <FiCheckCircle className="mb-3 text-green-700" size={32} />

            <h2 className="text-2xl font-bold">Établissement créé</h2>

            <p className="my-3">
              <strong>{created}</strong> a été enregistré avec succès. Reconnectez-vous avec votre compte administrateur pour accéder au nouvel établissement.
            </p>

            <Link
              className="font-semibold text-green-700 underline"
              to="/login"
              replace
            >
              Retour à la connexion
            </Link>
          </section>
        ) : (
          <motion.form
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-x-7"
            onSubmit={submit}
          >
            {/* COLLECTION DES SECTIONS */}

            <fieldset
              disabled={disabled}
              className="min-w-0 space-y-5 lg:col-start-1 lg:row-start-1"
            >
              {sections.map((section) => (
                <section key={section.id} className={cardClass}>
                  <h2 className="flex items-center gap-3 font-bold">
                    {section.icon}
                    {section.title}
                  </h2>

                  {/* LOGO DE L'ÉTABLISSEMENT */}

                  {section.id === "identification" && (
                    <div className="mt-5 rounded-2xl border border-dashed border-[#aac5b6] bg-[#f6faf7] p-4">
                      <label className="relative flex cursor-pointer flex-wrap items-center gap-3 rounded-xl focus-within:outline-2 focus-within:outline-offset-4 focus-within:outline-teal-700">
                        <input
                          ref={logoInput}
                          aria-label="Logo de l’établissement"
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          className="peer sr-only"
                          onChange={uploadPhoto}
                        />

                        <span className="grid size-14 shrink-0 place-items-center overflow-hidden rounded-xl bg-white text-teal-700 ring-1 ring-[#d9e6df]">
                          {preview ? (
                            <img
                              src={preview}
                              alt="Aperçu du logo"
                              className="size-full object-contain"
                            />
                          ) : (
                            <FiImage size={24} aria-hidden="true" />
                          )}
                        </span>

                        <span className="min-w-0 flex-1">
                          <strong className="block wrap-break-word text-sm">
                            {fields.photo?.name || "Logo de l’établissement"}
                          </strong>

                          <small className="text-slate-500">
                            {uploading
                              ? "Traitement de l’image…"
                              : "JPG, PNG ou WebP · facultatif"}
                          </small>
                        </span>

                        <span className="rounded-lg border border-[#c4d8cc] bg-white px-3 py-2 text-sm font-semibold text-teal-800">
                          {fields.photo ? "Changer" : "Choisir un logo"}
                        </span>
                      </label>

                      {fields.photo && (
                        <button
                          type="button"
                          className="mt-3 cursor-pointer text-sm font-semibold text-slate-600 underline"
                          onClick={retirerPhoto}
                        >
                          Retirer le logo
                        </button>
                      )}
                    </div>
                  )}

                  {/* COLLECTION DES CHAMPS */}

                  <div className={gridClass}>
                    {section.fields.map((field) => (
                      <div
                        key={field.key}
                        className={
                          field.kind === "textarea"
                            ? "min-w-0 sm:col-span-2"
                            : "min-w-0"
                        }
                      >
                        <Field
                          label={field.label}
                          required={Boolean(field.required)}
                        >
                          {renderField(field)}
                        </Field>
                      </div>
                    ))}
                  </div>
                </section>
              ))}

              {/* SÉCURITÉ DU COMPTE */}

              <section className={cardClass}>
                <h2 className="flex items-center gap-3 font-bold">
                  <FiLock className="size-10 rounded-xl bg-teal-50 p-2 text-teal-700" />
                  Sécurité du compte
                </h2>

                <p className="mt-2 text-sm text-slate-500">
                  Définissez le mot de passe initial de l’établissement.
                </p>

                <div className={gridClass}>
                  {INPUTS.map(({ key, label, autoComplete }) => {
                    if (key !== "password" && key !== "confirmPassword") {
                      return null;
                    }

                    const isVisible = visiblePasswords[key];
                    const fieldError = errorsPasswords[key];
                    const id = `msbc-password-${key}`;
                    const errorId = `${id}-error`;

                    return (
                      <div key={key} className="min-w-0">
                        <label
                          htmlFor={id}
                          className="mb-2 block text-sm font-semibold text-slate-700"
                        >
                          {label} <span aria-hidden="true">*</span>
                        </label>

                        <div className="relative">
                          <input
                            id={id}
                            name={key}
                            type={isVisible ? "text" : "password"}
                            autoComplete={autoComplete}
                            value={fields[key]}
                            onChange={(event) => set(key, event.target.value)}
                            aria-invalid={Boolean(fieldError)}
                            aria-describedby={
                              fieldError
                                ? `${errorId} msbc-password-rules`
                                : "msbc-password-rules"
                            }
                            required
                            disabled={disabled}
                            spellCheck={false}
                            autoCapitalize="off"
                            className={`${inputClass} pr-12 ${
                              fieldError
                                ? "border-red-400! focus:border-red-500! focus:ring-red-100!"
                                : ""
                            }`}
                          />

                          <button
                            type="button"
                            disabled={disabled}
                            className="absolute inset-y-0 right-0 grid w-12 cursor-pointer place-items-center rounded-r-xl text-slate-500 hover:text-teal-700 focus-visible:outline-2 focus-visible:outline-teal-700 disabled:opacity-50"
                            aria-label={`Afficher ou masquer : ${label.toLowerCase()}`}
                            aria-pressed={isVisible}
                            onClick={() =>
                              setVisiblePasswords((previous) => ({
                                ...previous,
                                [key]: !previous[key],
                              }))
                            }
                          >
                            {isVisible ? (
                              <FiEyeOff size={19} aria-hidden="true" />
                            ) : (
                              <FiEye size={19} aria-hidden="true" />
                            )}
                          </button>
                        </div>

                        {fieldError && (
                          <small
                            id={errorId}
                            className="mt-1 block text-sm text-red-600"
                            role="alert"
                          >
                            {fieldError}
                          </small>
                        )}
                      </div>
                    );
                  })}
                </div>

                <p
                  id="msbc-password-rules"
                  className="mt-3 text-xs leading-relaxed text-slate-500"
                >
                  Utilisez entre {MIN_PASSWORD_LENGTH} et {MAX_PASSWORD_LENGTH}{" "}
                  caractères. Les deux mots de passe doivent être identiques.
                </p>
              </section>
            </fieldset>

            {/* RÉCAPITULATIF */}

            <aside className="min-w-0 overflow-hidden rounded-3xl border border-[#cbdfd2] bg-white shadow-sm lg:sticky lg:top-5 lg:col-start-2 lg:row-span-2 lg:row-start-1">
              <div className="bg-linear-to-br from-[#123e36] to-[#206451] p-6 text-white">
                <h2 className="flex items-center gap-2 text-sm font-semibold text-emerald-100">
                  <FiClipboard aria-hidden="true" />
                  Récapitulatif
                </h2>

                <div className="mt-7 flex items-center gap-4">
                  <div className="grid size-14 shrink-0 place-items-center overflow-hidden rounded-2xl bg-white/15 ring-1 ring-white/25">
                    {preview ? (
                      <img
                        src={preview}
                        alt="Logo de l’établissement"
                        className="size-full bg-white object-contain"
                      />
                    ) : (
                      <FiHome size={26} aria-hidden="true" />
                    )}
                  </div>

                  <div className="min-w-0">
                    <strong className="block wrap-break-word text-xl leading-tight">
                      {fields.noms.trim() || "Nom de l’établissement"}
                    </strong>

                    <p className="mt-1 text-sm text-emerald-100">
                      {typeLabel || "Type d’établissement"}
                    </p>
                  </div>
                </div>
              </div>

              <dl className="divide-y divide-slate-100 px-6 py-2">
                {summary.map(({ label, value }) => (
                  <div key={label} className="py-3">
                    <dt className="text-sm text-slate-500">{label}</dt>
                    {label === "Adresse e-mail" ? (
                      <a href={`mailto:${value}`}>
                        <span
                          className="flex gap-1 items-center-safe text-black hover:text-green-500 
                        cursor-pointer hover:underline"
                        >
                          {value}
                        </span>
                      </a>
                    ) : label === "Téléphone" ? (
                      <a href={`tel:${value}`}>
                        <span
                          className="flex gap-1 items-center-safe text-black hover:text-green-500 
                        cursor-pointer hover:underline"
                        >
                          {value}
                        </span>
                      </a>
                    ) : (
                      <dd className="mt-1 wrap-break-word font-semibold text-slate-800">
                        {value.trim() || "À renseigner"}
                      </dd>
                    )}
                  </div>
                ))}
              </dl>

              {fields.description?.trim() && (
                <div className="border-t border-slate-100 px-6 py-4">
                  <h3 className="mb-2 text-sm font-semibold text-slate-500">
                    Présentation
                  </h3>

                  <p className="wrap-break-word whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
                    {fields.description}
                  </p>
                </div>
              )}

              <div className="border-t border-slate-100 bg-slate-50 px-6 py-4">
                <p className="text-xs leading-relaxed text-slate-500">
                  Vérifiez les informations renseignées avant de procéder à
                  l’enregistrement.
                </p>
              </div>
            </aside>

            {/* BOUTONS D'ACTION */}

            <div className="flex min-w-0 flex-col gap-4 lg:col-start-1">
              {error && (
                <p
                  role="alert"
                  className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"
                >
                  {error}
                </p>
              )}

              <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
                <button
                  type="button"
                  disabled={disabled}
                  onClick={leave}
                  className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 
                  rounded-xl border border-slate-200 bg-gray-100 px-5 py-3 font-semibold text-slate-600 
                  shadow-sm hover:bg-white disabled:opacity-50"
                >
                  <FiArrowLeft />
                  Annuler
                </button>

                <button
                  type="submit"
                  disabled={disabled}
                  className="cursor-pointer rounded-xl bg-[#17644e] px-6 py-3.5 font-bold text-white shadow-sm 
                  transition hover:bg-[#114f40] disabled:opacity-50"
                >
                  <span className="text-white">
                    {busy
                      ? "Traitement en cours…"
                      : uploading
                        ? "Traitement du logo…"
                        : "Enregistrer l’établissement"}
                  </span>
                </button>
              </div>
            </div>
          </motion.form>
        )}
      </div>
    </main>
  );
}
